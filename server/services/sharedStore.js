import { Redis } from "@upstash/redis";

let client;
let attempted = false;

/**
 * Returns a shared Upstash Redis client when the deployment provides one.
 * The client is created lazily so importing this module never fails when
 * Redis is not configured (local development, preview deployments, tests).
 */
export function getSharedRedis() {
    if (attempted) return client;
    attempted = true;

    const url = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
    const token = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;

    if (!url || !token) {
        client = null;
        return client;
    }

    try {
        client = new Redis({ url, token });
    } catch {
        client = null;
    }

    return client;
}

export function isSharedStoreConfigured() {
    return Boolean(getSharedRedis());
}

/**
 * Resets the lazy client. Used by tests and by callers that need to pick up
 * environment changes at runtime.
 */
export function resetSharedStoreForTests() {
    client = undefined;
    attempted = false;
}
