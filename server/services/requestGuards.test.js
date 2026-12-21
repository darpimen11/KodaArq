import test from "node:test";
import assert from "node:assert/strict";
import { acquireRequestGuard, getClientIp, resetRequestGuardsForTests } from "./requestGuards.js";

test("getClientIp prefers platform headers and ignores spoofed forwarded-for by default", () => {
    const previousVercel = process.env.VERCEL;
    const previousTrust = process.env.TRUST_PROXY;
    delete process.env.VERCEL;
    delete process.env.TRUST_PROXY;

    try {
        assert.equal(
            getClientIp({ headers: { "x-real-ip": "203.0.113.9", "x-forwarded-for": "1.2.3.4" }, socket: { remoteAddress: "127.0.0.1" } }),
            "203.0.113.9"
        );
        assert.equal(
            getClientIp({ headers: { "x-forwarded-for": "1.2.3.4" }, socket: { remoteAddress: "127.0.0.1" } }),
            "127.0.0.1"
        );
        assert.equal(getClientIp({ headers: { "x-real-ip": "not-an-ip" }, socket: { remoteAddress: "::1" } }), "::1");
        assert.equal(getClientIp({ headers: {} }), "unknown");
    } finally {
        if (previousVercel !== undefined) process.env.VERCEL = previousVercel;
        if (previousTrust !== undefined) process.env.TRUST_PROXY = previousTrust;
    }
});

test("request guard enforces per-window and concurrency limits in memory", async () => {
    resetRequestGuardsForTests();
    const req = { headers: { "x-real-ip": "198.51.100.7" }, socket: { remoteAddress: "127.0.0.1" } };
    const options = { namespace: "guard-test", maxPerWindow: 2, maxConcurrent: 1 };

    const first = await acquireRequestGuard(req, options);
    assert.equal(first.ok, true);

    const concurrent = await acquireRequestGuard(req, options);
    assert.equal(concurrent.ok, false);
    assert.equal(concurrent.status, 429);
    assert.equal(concurrent.payload.code, "TOO_MANY_CONCURRENT_REQUESTS");

    await first.release();

    const second = await acquireRequestGuard(req, options);
    assert.equal(second.ok, true);
    await second.release();

    const third = await acquireRequestGuard(req, options);
    assert.equal(third.ok, false);
    assert.equal(third.payload.code, "RATE_LIMITED");
});
