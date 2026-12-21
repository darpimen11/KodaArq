import { getSharedRedis } from "./sharedStore.js";

const WINDOW_MS = 60 * 1000;
const DEFAULT_MAX_REQUESTS_PER_WINDOW = Number(process.env.MAX_REQUESTS_PER_MINUTE) || 15;
const DEFAULT_MAX_CONCURRENT_PER_IP = Number(process.env.MAX_CONCURRENT_REQUESTS_PER_IP) || 2;
const CONCURRENT_TTL_SECONDS = 120;

const memoryBuckets = new Map();

const IPV4 = /^(?:(?:25[0-5]|2[0-4]\d|1?\d?\d)\.){3}(?:25[0-5]|2[0-4]\d|1?\d?\d)$/;
const IPV6 = /^[0-9a-f:.]+$/i;

function stripPort(value) {
    const input = String(value || "").trim();
    if (!input) return "";
    if (input.startsWith("[")) {
        const end = input.indexOf("]");
        return end > 0 ? input.slice(1, end) : input;
    }
    if (IPV4.test(input)) return input;
    const lastColon = input.lastIndexOf(":");
    if (lastColon > 0 && input.indexOf(":") === lastColon && IPV4.test(input.slice(0, lastColon))) {
        return input.slice(0, lastColon);
    }
    return input;
}

function isValidIp(value) {
    const candidate = stripPort(value);
    if (!candidate) return false;
    if (IPV4.test(candidate)) return true;
    if (!candidate.includes(":") || !IPV6.test(candidate)) return false;
    // Reject malformed IPv6 such as ":::" or too many groups.
    const groups = candidate.split("::");
    if (groups.length > 2) return false;
    const parts = candidate.split(":");
    return parts.length <= 8 && parts.every((part) => part === "" || /^[0-9a-f]{1,4}$/i.test(part));
}

function firstForwardedValue(header) {
    const value = Array.isArray(header) ? header[0] : header;
    return String(value || "").split(",")[0].trim();
}

/**
 * Resolves the client IP without trusting a client-controlled header.
 *
 * On Vercel, `x-real-ip` is set by the platform edge. `x-forwarded-for` is only
 * consulted when the deployment explicitly opts in (`TRUST_PROXY=1`) or when
 * Vercel is detected. Standalone/local requests use the socket address.
 */
export function getClientIp(req) {
    const candidates = [
        firstForwardedValue(req?.headers?.["x-real-ip"]),
        firstForwardedValue(req?.headers?.["x-vercel-forwarded-for"]),
    ];

    if (process.env.VERCEL || process.env.TRUST_PROXY === "1") {
        candidates.push(firstForwardedValue(req?.headers?.["x-forwarded-for"]));
    }

    candidates.push(req?.ip, req?.socket?.remoteAddress, req?.connection?.remoteAddress);

    for (const candidate of candidates) {
        if (isValidIp(candidate)) return stripPort(candidate);
    }

    return "unknown";
}

function guardError(code, lang = "en", retryAfterSeconds = 60) {
    const isPt = lang === "pt";
    if (code === "TOO_MANY_CONCURRENT_REQUESTS") {
        return {
            ok: false,
            status: 429,
            retryAfterSeconds,
            payload: {
                error: isPt ? "Demasiados pedidos em simultâneo" : "Too many concurrent requests",
                code,
                hint: isPt
                    ? "Aguarde a análise atual terminar antes de iniciar outra."
                    : "Wait for the current analysis to finish before starting another.",
                retryAfterSeconds,
            },
        };
    }

    return {
        ok: false,
        status: 429,
        retryAfterSeconds,
        payload: {
            error: isPt ? "Demasiados pedidos" : "Too many requests",
            code: "RATE_LIMITED",
            hint: isPt
                ? "Tente novamente em alguns instantes."
                : "Please try again in a few moments.",
            retryAfterSeconds,
        },
    };
}

function pruneOldRequests(now, entries = []) {
    return entries.filter((timestamp) => now - timestamp < WINDOW_MS);
}

function acquireMemoryGuard(ip, namespace, maxPerWindow, maxConcurrent, lang) {
    const now = Date.now();
    const key = `${namespace}:${ip}`;
    const bucket = memoryBuckets.get(key) || { timestamps: [], active: 0 };
    bucket.timestamps = pruneOldRequests(now, bucket.timestamps);

    if (bucket.timestamps.length >= maxPerWindow) {
        memoryBuckets.set(key, bucket);
        return guardError("RATE_LIMITED", lang);
    }

    if (bucket.active >= maxConcurrent) {
        return guardError("TOO_MANY_CONCURRENT_REQUESTS", lang);
    }

    bucket.timestamps.push(now);
    bucket.active += 1;
    memoryBuckets.set(key, bucket);

    return {
        ok: true,
        release: () => {
            const current = memoryBuckets.get(key);
            if (!current) return;
            current.active = Math.max(0, current.active - 1);
            // Keep the timestamp window so releasing a request does not reset the rate limit.
            memoryBuckets.set(key, current);
        },
    };
}

async function acquireSharedGuard(redis, ip, namespace, maxPerWindow, maxConcurrent, lang) {
    const windowKey = `kodaarq:rl:${namespace}:${ip}`;
    const concurrentKey = `kodaarq:cc:${namespace}:${ip}`;

    const windowCount = await redis.incr(windowKey);
    if (windowCount === 1) {
        await redis.expire(windowKey, 60);
    }
    if (windowCount > maxPerWindow) {
        return guardError("RATE_LIMITED", lang);
    }

    const activeCount = await redis.incr(concurrentKey);
    if (activeCount === 1) {
        await redis.expire(concurrentKey, CONCURRENT_TTL_SECONDS);
    }
    if (activeCount > maxConcurrent) {
        await redis.decr(concurrentKey);
        return guardError("TOO_MANY_CONCURRENT_REQUESTS", lang);
    }

    return {
        ok: true,
        release: async () => {
            try {
                const remaining = await redis.decr(concurrentKey);
                if (remaining <= 0) {
                    await redis.del(concurrentKey);
                }
            } catch {
                // The TTL cleans up a stale counter if the release fails.
            }
        },
    };
}

/**
 * Applies a per-IP request and concurrency guard.
 *
 * When Upstash Redis is configured the counters are shared across serverless
 * instances. Otherwise an in-memory fallback keeps local development and
 * single-instance deployments working.
 */
export async function acquireRequestGuard(req, options = {}) {
    const ip = getClientIp(req);
    const namespace = String(options.namespace || "analyze");
    const lang = options.lang === "pt" ? "pt" : "en";
    const maxPerWindow = Number(options.maxPerWindow) || DEFAULT_MAX_REQUESTS_PER_WINDOW;
    const maxConcurrent = Number(options.maxConcurrent) || DEFAULT_MAX_CONCURRENT_PER_IP;

    const redis = getSharedRedis();
    if (redis) {
        try {
            return await acquireSharedGuard(redis, ip, namespace, maxPerWindow, maxConcurrent, lang);
        } catch {
            // Fall through to the local guard if the shared store is unreachable.
        }
    }

    return acquireMemoryGuard(ip, namespace, maxPerWindow, maxConcurrent, lang);
}

export function resetRequestGuardsForTests() {
    memoryBuckets.clear();
}
