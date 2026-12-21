import test from "node:test";
import assert from "node:assert/strict";
import { isValidShareId, validateBadgeSlug, validateSharePayload } from "./shareValidation.js";

const validPayload = {
    repoUrl: "https://github.com/darpimen11/KodaArq",
    analysisResult: "## RESUMO_ARQUITETURAL\nConteúdo",
    summary: "Resumo",
    strengths: "Pontos",
    weaknesses: "Fracos",
    analysisScope: {
        filesRead: ["src/App.jsx"],
        truncatedFiles: [],
        treeTruncated: false,
    },
    fallback: false,
};

test("validateSharePayload accepts a bounded payload and normalizes fields", () => {
    const result = validateSharePayload(validPayload);
    assert.equal(result.ok, true);
    assert.equal(result.value.repoUrl, validPayload.repoUrl);
    assert.deepEqual(result.value.analysisScope.filesRead, ["src/App.jsx"]);
    assert.equal(result.value.fallback, false);
});

test("validateSharePayload rejects invalid URLs, oversized content and bad scopes", () => {
    assert.equal(validateSharePayload({ ...validPayload, repoUrl: "https://evil.example/a/b" }).ok, false);
    assert.equal(validateSharePayload({ ...validPayload, repoUrl: "https://github.com/a" }).ok, false);
    assert.equal(validateSharePayload({ ...validPayload, analysisResult: "x".repeat(200001) }).status, 413);
    assert.equal(validateSharePayload({ ...validPayload, analysisScope: { filesRead: "nope" } }).ok, false);
    assert.equal(validateSharePayload({ ...validPayload, analysisScope: { filesRead: new Array(101).fill("a") } }).ok, false);
});

test("isValidShareId only accepts UUID-shaped identifiers", () => {
    assert.equal(isValidShareId("123e4567-e89b-42d3-a456-426614174000"), true);
    assert.equal(isValidShareId("not-a-uuid"), false);
    assert.equal(isValidShareId("123e4567-e89b-42d3-a456-426614174000/extra"), false);
    assert.equal(isValidShareId(null), false);
});

test("validateBadgeSlug accepts owner/repo and rejects traversal or extra segments", () => {
    assert.deepEqual(validateBadgeSlug(["darpimen11", "KodaArq.svg"]), { owner: "darpimen11", repo: "KodaArq" });
    assert.equal(validateBadgeSlug(["..", "repo"]), null);
    assert.equal(validateBadgeSlug(["owner", ".."]), null);
    assert.equal(validateBadgeSlug(["owner"]), null);
    assert.equal(validateBadgeSlug(["owner", "repo", "extra"]), null);
    assert.deepEqual(validateBadgeSlug(["owner", "repo.svg"]), { owner: "owner", repo: "repo" });
});
