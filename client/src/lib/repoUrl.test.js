import test from "node:test";
import assert from "node:assert/strict";
import { normalizeRepoInput } from "./repoUrl.js";

test("accepts repositories with dots and .git suffixes", () => {
  assert.equal(normalizeRepoInput("vercel/next.js").repoPath, "vercel/next.js");
  assert.equal(normalizeRepoInput("https://github.com/vercel/next.js").repoPath, "vercel/next.js");
  assert.equal(normalizeRepoInput("https://github.com/facebook/react.git/").repoPath, "facebook/react");
});

test("rejects invalid owners, traversal segments and non-GitHub hosts", () => {
  assert.equal(normalizeRepoInput("").valid, false);
  assert.equal(normalizeRepoInput("../etc").valid, false);
  assert.equal(normalizeRepoInput("owner/..").valid, false);
  assert.equal(normalizeRepoInput("https://gitlab.com/a/b").valid, false);
  assert.equal(normalizeRepoInput("owner/repo/extra").valid, false);
});
