import test from "node:test";
import assert from "node:assert/strict";
import {
  clearGithubCacheForTests,
  fetchGithubJson,
  getRepoLanguages,
  getRepoTreePaths,
  validateRepoBeforeAnalysis,
} from "./githubClient.js";

function jsonResponse(body, status = 200) {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => body,
  };
}

test("fetchGithubJson deduplicates concurrent requests and caches successes", async () => {
  clearGithubCacheForTests();
  const originalFetch = globalThis.fetch;
  let calls = 0;
  globalThis.fetch = async () => {
    calls += 1;
    return jsonResponse({ name: "KodaArq" });
  };

  try {
    const [first, second] = await Promise.all([
      fetchGithubJson("https://api.github.com/repos/darpimen11/KodaArq"),
      fetchGithubJson("https://api.github.com/repos/darpimen11/KodaArq"),
    ]);
    assert.equal(calls, 1);
    assert.deepEqual(first, second);
    assert.equal(first.data.name, "KodaArq");

    await fetchGithubJson("https://api.github.com/repos/darpimen11/KodaArq");
    assert.equal(calls, 1);
  } finally {
    globalThis.fetch = originalFetch;
    clearGithubCacheForTests();
  }
});

test("network failures are not cached", async () => {
  clearGithubCacheForTests();
  const originalFetch = globalThis.fetch;
  let calls = 0;
  globalThis.fetch = async () => {
    calls += 1;
    if (calls === 1) throw new Error("offline");
    return jsonResponse({ ok: true });
  };

  try {
    await assert.rejects(() => fetchGithubJson("https://api.github.com/repos/a/b"));
    const second = await fetchGithubJson("https://api.github.com/repos/a/b");
    assert.equal(calls, 2);
    assert.equal(second.ok, true);
  } finally {
    globalThis.fetch = originalFetch;
    clearGithubCacheForTests();
  }
});

test("validateRepoBeforeAnalysis reuses the cached metadata request", async () => {
  clearGithubCacheForTests();
  const originalFetch = globalThis.fetch;
  let calls = 0;
  globalThis.fetch = async (url) => {
    calls += 1;
    if (String(url).endsWith("/repos/darpimen11/KodaArq")) {
      return jsonResponse({ name: "KodaArq", size: 1200, private: false });
    }
    return jsonResponse({}, 404);
  };

  try {
    const validation = await validateRepoBeforeAnalysis("https://github.com/darpimen11/KodaArq");
    assert.equal(validation.canProceed, true);
    assert.equal(validation.repoPath, "darpimen11/KodaArq");
    assert.equal(calls, 1);
  } finally {
    globalThis.fetch = originalFetch;
    clearGithubCacheForTests();
  }
});

test("getRepoTreePaths falls back to a non-recursive tree when truncated", async () => {
  clearGithubCacheForTests();
  const originalFetch = globalThis.fetch;
  const requested = [];
  globalThis.fetch = async (url) => {
    requested.push(String(url));
    if (String(url).includes("recursive=1")) {
      return jsonResponse({ tree: [{ type: "blob", path: "a.js" }], truncated: true });
    }
    return jsonResponse({ tree: [{ type: "tree", path: "src" }, { type: "blob", path: "README.md" }] });
  };

  try {
    const paths = await getRepoTreePaths("darpimen11/KodaArq");
    assert.deepEqual(paths, ["src/_", "README.md"]);
    assert.equal(requested.length, 2);
  } finally {
    globalThis.fetch = originalFetch;
    clearGithubCacheForTests();
  }
});

test("getRepoLanguages returns null for invalid input or errors", async () => {
  clearGithubCacheForTests();
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () => jsonResponse({ JavaScript: 100 });
  try {
    assert.deepEqual(await getRepoLanguages("darpimen11/KodaArq"), { JavaScript: 100 });
    assert.equal(await getRepoLanguages("not a repo"), null);
  } finally {
    globalThis.fetch = originalFetch;
    clearGithubCacheForTests();
  }
});
