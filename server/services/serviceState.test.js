import test from "node:test";
import assert from "node:assert/strict";
import { clearAiUnavailable, getAiAvailability, markAiUnavailable } from "./serviceState.js";
import { resetSharedStoreForTests } from "./sharedStore.js";

test("AI availability state is shared through the fallback when Redis is absent", async () => {
    const previousUrl = process.env.KV_REST_API_URL;
    const previousToken = process.env.KV_REST_API_TOKEN;
    const previousUpstashUrl = process.env.UPSTASH_REDIS_REST_URL;
    const previousUpstashToken = process.env.UPSTASH_REDIS_REST_TOKEN;
    delete process.env.KV_REST_API_URL;
    delete process.env.KV_REST_API_TOKEN;
    delete process.env.UPSTASH_REDIS_REST_URL;
    delete process.env.UPSTASH_REDIS_REST_TOKEN;
    resetSharedStoreForTests();

    try {
        await clearAiUnavailable();
        assert.equal((await getAiAvailability()).available, true);

        const marked = await markAiUnavailable({ reason: "quota_exceeded", provider: "Gemini", retryAfterMs: 60000 });
        assert.equal(marked.available, false);
        assert.equal(marked.reason, "quota_exceeded");
        assert.equal(marked.provider, "Gemini");

        const current = await getAiAvailability();
        assert.equal(current.available, false);
        assert.equal(current.provider, "Gemini");

        await clearAiUnavailable();
        assert.equal((await getAiAvailability()).available, true);
    } finally {
        if (previousUrl !== undefined) process.env.KV_REST_API_URL = previousUrl;
        if (previousToken !== undefined) process.env.KV_REST_API_TOKEN = previousToken;
        if (previousUpstashUrl !== undefined) process.env.UPSTASH_REDIS_REST_URL = previousUpstashUrl;
        if (previousUpstashToken !== undefined) process.env.UPSTASH_REDIS_REST_TOKEN = previousUpstashToken;
        resetSharedStoreForTests();
    }
});
