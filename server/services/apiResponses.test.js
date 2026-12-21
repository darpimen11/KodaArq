import test from "node:test";
import assert from "node:assert/strict";
import { applyApiHeaders, isOriginAllowed } from "./apiResponses.js";

function createResponse() {
    const headers = new Map();
    return {
        headers,
        setHeader(key, value) {
            headers.set(key.toLowerCase(), value);
        },
    };
}

test("origin checks allow same-origin and configured origins only", () => {
    const previous = process.env.ALLOWED_ORIGINS;
    delete process.env.ALLOWED_ORIGINS;
    try {
        assert.equal(isOriginAllowed({ headers: { host: "kodaarq.vercel.app", origin: "https://kodaarq.vercel.app" } }), true);
        assert.equal(isOriginAllowed({ headers: { host: "kodaarq.vercel.app", origin: "https://evil.example" } }), false);
        assert.equal(isOriginAllowed({ headers: { host: "kodaarq.vercel.app" } }), true);

        process.env.ALLOWED_ORIGINS = "https://preview.example, https://other.example";
        assert.equal(isOriginAllowed({ headers: { host: "kodaarq.vercel.app", origin: "https://preview.example" } }), true);
    } finally {
        if (previous === undefined) delete process.env.ALLOWED_ORIGINS;
        else process.env.ALLOWED_ORIGINS = previous;
    }
});

test("applyApiHeaders sets security headers and echoes only allowed origins", () => {
    const previous = process.env.ALLOWED_ORIGINS;
    delete process.env.ALLOWED_ORIGINS;
    try {
        const res = createResponse();
        applyApiHeaders(res, { headers: { host: "kodaarq.vercel.app", origin: "https://kodaarq.vercel.app" } });
        assert.equal(res.headers.get("access-control-allow-origin"), "https://kodaarq.vercel.app");
        assert.equal(res.headers.get("x-content-type-options"), "nosniff");
        assert.equal(res.headers.get("x-frame-options"), "DENY");
        assert.match(res.headers.get("content-security-policy"), /frame-ancestors 'none'/);

        const blocked = createResponse();
        applyApiHeaders(blocked, { headers: { host: "kodaarq.vercel.app", origin: "https://evil.example" } });
        assert.equal(blocked.headers.has("access-control-allow-origin"), false);
        assert.equal(blocked.headers.get("vary"), "Origin");
    } finally {
        if (previous === undefined) delete process.env.ALLOWED_ORIGINS;
        else process.env.ALLOWED_ORIGINS = previous;
    }
});
