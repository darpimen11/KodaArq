import test from "node:test";
import assert from "node:assert/strict";
import { decodeGitHubBlob, isEligibleSourceFile, prepareSourceContent, redactSensitiveContent, selectSourceFiles } from "./repositoryFiles.js";

test("only source and safe configuration files are eligible", () => {
    assert.equal(isEligibleSourceFile("src/App.tsx"), true);
    assert.equal(isEligibleSourceFile("server/controllers/analyze.js"), true);
    assert.equal(isEligibleSourceFile("package.json"), true);
    assert.equal(isEligibleSourceFile(".env.example"), false);
    assert.equal(isEligibleSourceFile("config/credentials.json"), false);
    assert.equal(isEligibleSourceFile("node_modules/react/index.js"), false);
    assert.equal(isEligibleSourceFile("dist/app.js"), false);
    assert.equal(isEligibleSourceFile("package-lock.json"), false);
});

test("source selection respects file count and byte budgets", () => {
    const entries = [
        { type: "blob", path: "src/App.tsx", sha: "a", size: 5000 },
        { type: "blob", path: "server/services/auth.js", sha: "b", size: 4000 },
        { type: "blob", path: "package.json", sha: "c", size: 1000 },
        { type: "blob", path: ".env", sha: "d", size: 300 },
        { type: "blob", path: "large.ts", sha: "e", size: 50000 },
        { type: "tree", path: "src", sha: "f", size: 0 },
    ];
    const selected = selectSourceFiles(entries, { maxFiles: 2, maxTotalBytes: 6000 });
    assert.equal(selected.length, 2);
    assert.ok(selected.reduce((sum, file) => sum + file.size, 0) <= 6000);
    assert.ok(selected.every((file) => !file.path.startsWith(".")));
});

test("blob decoding redacts credentials and reports truncation", () => {
    const source = 'const apiKey = "sk-123456789012345678901234";\nconsole.log("safe");';
    const encoded = Buffer.from(source, "utf8").toString("base64");
    const decoded = decodeGitHubBlob({ encoding: "base64", content: encoded }, 20);
    assert.ok(decoded);
    assert.equal(decoded.truncated, true);
    assert.doesNotMatch(decoded.content, /sk-123456789012345678901234/);
});

test("private key material is redacted", () => {
    const value = "-----BEGIN PRIVATE KEY-----\nsecret-material\n-----END PRIVATE KEY-----";
    assert.match(redactSensitiveContent(value), /REDACTED PRIVATE KEY/);
});

test("common token formats and bearer headers are redacted", () => {
    const source = [
        'Authorization: Bearer abcdefghijklmnop1234567890',
        'stripe = "sk_live_1234567890abcdef1234"',
        'password: supersecretvalue123',
    ].join("\n");
    const redacted = redactSensitiveContent(source);
    assert.doesNotMatch(redacted, /abcdefghijklmnop1234567890/);
    assert.doesNotMatch(redacted, /sk_live_1234567890abcdef1234/);
    assert.doesNotMatch(redacted, /supersecretvalue123/);
});

test("raw source preparation strips BOM, rejects binary content, and reports truncation", () => {
    const prepared = prepareSourceContent("\uFEFFconst value = 1;", 10);
    assert.deepEqual(prepared, { content: "const valu", truncated: true });
    assert.equal(prepareSourceContent("binary\u0000content"), null);
    assert.equal(prepareSourceContent("\u0001\u0002\u0003\u0004\u0005\u0006\u0007\u0008text"), null);
});
