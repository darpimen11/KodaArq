import { getSharedRedis } from "./sharedStore.js";

const DEFAULT_OUTAGE_WINDOW_MS = 15 * 60 * 1000;
const SHARED_STATE_KEY = "kodaarq:ai:unavailable";

const state = {
    aiUnavailableUntil: 0,
    reason: "",
    provider: "AI",
};

function normalizeRetryAfterMs(retryAfterMs) {
    if (!Number.isFinite(retryAfterMs) || retryAfterMs <= 0) {
        return Number(process.env.AI_OUTAGE_WINDOW_MS) || DEFAULT_OUTAGE_WINDOW_MS;
    }

    return Math.max(retryAfterMs, 60 * 1000);
}

function snapshot(aiUnavailableUntil, reason, provider) {
    const retryAfterMs = Math.max(0, aiUnavailableUntil - Date.now());
    return {
        available: retryAfterMs === 0,
        reason: retryAfterMs === 0 ? "" : reason,
        provider: retryAfterMs === 0 ? "AI" : provider,
        until: aiUnavailableUntil || null,
        retryAfterMs,
        retryAfterSeconds: Math.ceil(retryAfterMs / 1000),
    };
}

async function readSharedState() {
    const redis = getSharedRedis();
    if (!redis) return null;

    try {
        const raw = await redis.get(SHARED_STATE_KEY);
        if (!raw) return null;
        const parsed = typeof raw === "string" ? JSON.parse(raw) : raw;
        const until = Number(parsed?.until);
        if (!Number.isFinite(until) || until <= 0) return null;
        return {
            until,
            reason: String(parsed?.reason || ""),
            provider: String(parsed?.provider || "AI"),
        };
    } catch {
        return null;
    }
}

export async function markAiUnavailable({ reason = "quota_exceeded", provider = "AI", retryAfterMs } = {}) {
    const until = Date.now() + normalizeRetryAfterMs(retryAfterMs);
    state.aiUnavailableUntil = until;
    state.reason = reason;
    state.provider = provider;

    const redis = getSharedRedis();
    if (redis) {
        try {
            const ttlSeconds = Math.max(60, Math.ceil((until - Date.now()) / 1000));
            await redis.set(
                SHARED_STATE_KEY,
                JSON.stringify({ until, reason, provider }),
                { ex: ttlSeconds }
            );
        } catch {
            // Shared state is best-effort; the local instance keeps working.
        }
    }

    return snapshot(until, reason, provider);
}

export async function clearAiUnavailable() {
    state.aiUnavailableUntil = 0;
    state.reason = "";
    state.provider = "AI";

    const redis = getSharedRedis();
    if (redis) {
        try {
            await redis.del(SHARED_STATE_KEY);
        } catch {
            // Ignore shared-store failures.
        }
    }
}

export async function getAiAvailability() {
    const shared = await readSharedState();
    const until = shared?.until || state.aiUnavailableUntil;

    if (until && until <= Date.now()) {
        await clearAiUnavailable();
        return snapshot(0, "", "AI");
    }

    return snapshot(until || 0, shared?.reason || state.reason, shared?.provider || state.provider);
}
