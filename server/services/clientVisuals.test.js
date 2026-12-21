import test from "node:test";
import assert from "node:assert/strict";
import {
    MAX_CLIENT_TREE_PATHS,
    buildClientRepoData,
    buildClientVisuals,
} from "./clientVisuals.js";

test("buildClientRepoData whitelists visualization fields", () => {
    const result = buildClientRepoData({
        full_name: "darpimen11/KodaArq",
        html_url: "https://github.com/darpimen11/KodaArq",
        description: "A".repeat(800),
        stargazers_count: 12,
        forks_count: 3,
        archived: false,
        has_issues: true,
        owner: { avatar_url: "https://avatars.githubusercontent.com/u/1", login: "darpimen11" },
        license: { spdx_id: "MIT", name: "MIT License", body: "long" },
        topics: ["react", 42, "vite"],
        permissions: { admin: true },
        default_branch: "main",
    });

    assert.equal(result.full_name, "darpimen11/KodaArq");
    assert.equal(result.description.length, 500);
    assert.equal(result.stargazers_count, 12);
    assert.equal(result.archived, false);
    assert.equal(result.has_issues, true);
    assert.deepEqual(result.owner, { avatar_url: "https://avatars.githubusercontent.com/u/1" });
    assert.deepEqual(result.license, { spdx_id: "MIT" });
    assert.deepEqual(result.topics, ["react", "vite"]);
    assert.equal(result.permissions, undefined);
    assert.equal(result.login, undefined);
});

test("buildClientRepoData rejects non-https avatar URLs and empty input", () => {
    assert.equal(buildClientRepoData(null), null);
    const result = buildClientRepoData({ owner: { avatar_url: "javascript:alert(1)" } });
    assert.equal(result.owner, undefined);
    assert.equal(result.license, null);
});

test("buildClientVisuals bounds languages and tree paths", () => {
    const languages = {};
    for (let i = 0; i < 40; i += 1) languages[`Lang${i}`] = i + 1;
    languages.Bad = "nope";

    const treePaths = Array.from({ length: MAX_CLIENT_TREE_PATHS + 25 }, (_, i) => `src/file-${i}.js`);
    treePaths.push(123, "x".repeat(400));

    const visuals = buildClientVisuals({ repoData: { full_name: "a/b" }, languages, treePaths });

    assert.equal(Object.keys(visuals.languages).length, 30);
    assert.equal(visuals.languages.Bad, undefined);
    assert.equal(visuals.treePaths.length, MAX_CLIENT_TREE_PATHS);
    assert.equal(visuals.treePaths[0], "src/file-0.js");
    assert.equal(visuals.repoData.full_name, "a/b");
});

test("buildClientVisuals handles missing data", () => {
    const visuals = buildClientVisuals();
    assert.deepEqual(visuals, { repoData: null, languages: {}, treePaths: [] });
});
