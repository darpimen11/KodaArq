/**
 * Builds the bounded, non-sensitive repository visuals returned by /api/analyze.
 * The client uses this payload to render stats and SVG visualizations without
 * making additional unauthenticated GitHub API calls from the browser.
 */

export const MAX_CLIENT_TREE_PATHS = 400;
export const MAX_CLIENT_LANGUAGES = 30;

const REPO_TEXT_FIELDS = ["full_name", "html_url", "description", "homepage", "pushed_at", "created_at", "default_branch"];
const REPO_NUMBER_FIELDS = ["stargazers_count", "forks_count", "open_issues_count", "subscribers_count", "watchers_count", "size"];
const REPO_BOOLEAN_FIELDS = ["archived", "disabled", "has_issues", "has_wiki"];

function cleanText(value, maxLength) {
    if (typeof value !== "string") return null;
    return value.slice(0, maxLength);
}

export function buildClientRepoData(repoData) {
    if (!repoData || typeof repoData !== "object") return null;

    const clean = {};
    for (const field of REPO_TEXT_FIELDS) {
        const value = cleanText(repoData[field], field === "description" ? 500 : 300);
        if (value !== null) clean[field] = value;
    }
    for (const field of REPO_NUMBER_FIELDS) {
        if (Number.isFinite(repoData[field])) clean[field] = repoData[field];
    }
    for (const field of REPO_BOOLEAN_FIELDS) {
        if (typeof repoData[field] === "boolean") clean[field] = repoData[field];
    }

    const avatarUrl = cleanText(repoData.owner?.avatar_url, 300);
    if (avatarUrl && /^https:\/\//i.test(avatarUrl)) {
        clean.owner = { avatar_url: avatarUrl };
    }

    const licenseId = cleanText(repoData.license?.spdx_id, 60);
    clean.license = licenseId ? { spdx_id: licenseId } : null;

    clean.topics = Array.isArray(repoData.topics)
        ? repoData.topics
            .filter((topic) => typeof topic === "string")
            .map((topic) => topic.slice(0, 60))
            .slice(0, 20)
        : [];

    return clean;
}

export function buildClientVisuals({ repoData, languages, treePaths } = {}) {
    const cleanLanguages = {};
    if (languages && typeof languages === "object") {
        for (const [name, bytes] of Object.entries(languages).slice(0, MAX_CLIENT_LANGUAGES)) {
            if (typeof name === "string" && Number.isFinite(bytes) && bytes > 0) {
                cleanLanguages[name.slice(0, 60)] = bytes;
            }
        }
    }

    const cleanTreePaths = Array.isArray(treePaths)
        ? treePaths
            .filter((path) => typeof path === "string" && path.length > 0 && path.length <= 300)
            .slice(0, MAX_CLIENT_TREE_PATHS)
        : [];

    return {
        repoData: buildClientRepoData(repoData),
        languages: cleanLanguages,
        treePaths: cleanTreePaths,
    };
}
