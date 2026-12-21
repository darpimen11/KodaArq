/**
 * Shared GitHub REST helper for the client.
 *
 * Repository metadata, languages and tree data are requested by several
 * components during one analysis. A short-lived in-memory cache deduplicates
 * those requests and keeps GitHub's unauthenticated rate limit healthy.
 * Uses the shared normalizer so names with dots (e.g. vercel/next.js) are accepted.
 */
import { normalizeRepoInput } from "./repoUrl.js";

export { normalizeRepoInput };

const DEFAULT_TTL_MS = 5 * 60 * 1000;
const MAX_CACHE_ENTRIES = 40;
const cache = new Map();

export function clearGithubCacheForTests() {
  cache.clear();
}

function resolveRepo(input) {
  const normalized = normalizeRepoInput(input);
  if (!normalized.valid) return null;
  return {
    ...normalized,
    apiBase: `https://api.github.com/repos/${normalized.repoPath}`,
  };
}

/**
 * Fetches a GitHub JSON endpoint with in-flight deduplication and a short TTL.
 * Returns `{ ok, status, data }` so callers can inspect 404/403 responses
 * without throwing. Network failures reject and are not cached.
 */
export function fetchGithubJson(url, { ttlMs = DEFAULT_TTL_MS } = {}) {
  const now = Date.now();
  const cached = cache.get(url);
  if (cached && cached.expiresAt > now) {
    return cached.promise;
  }

  const promise = fetch(url)
    .then(async (response) => {
      let data = null;
      if (response.ok) {
        data = await response.json().catch(() => null);
      }
      return { ok: response.ok, status: response.status, data };
    })
    .catch((error) => {
      cache.delete(url);
      throw error;
    });

  cache.set(url, { expiresAt: now + ttlMs, promise });
  if (cache.size > MAX_CACHE_ENTRIES) {
    const oldestKey = cache.keys().next().value;
    cache.delete(oldestKey);
  }

  return promise;
}

export async function getRepoMetadata(input) {
  const repo = resolveRepo(input);
  if (!repo) return null;
  return fetchGithubJson(repo.apiBase);
}

export async function getRepoLanguages(input) {
  const repo = resolveRepo(input);
  if (!repo) return null;
  try {
    const response = await fetchGithubJson(`${repo.apiBase}/languages`);
    return response.ok && response.data && typeof response.data === "object"
      ? response.data
      : null;
  } catch {
    return null;
  }
}

export async function getRepoTreePaths(input) {
  const repo = resolveRepo(input);
  if (!repo) return null;

  try {
    const recursive = await fetchGithubJson(`${repo.apiBase}/git/trees/HEAD?recursive=1`);
    if (recursive.ok && recursive.data?.tree && !recursive.data.truncated) {
      const paths = recursive.data.tree
        .filter((item) => item.type === "blob" || item.type === "tree")
        .map((item) => item.path);
      if (paths.length > 0) return paths;
    }

    // Fallback: non-recursive (top-level only) for huge repositories.
    const fallback = await fetchGithubJson(`${repo.apiBase}/git/trees/HEAD`);
    if (fallback.ok && fallback.data?.tree) {
      const paths = fallback.data.tree.map((item) =>
        item.type === "tree" ? `${item.path}/_` : item.path
      );
      if (paths.length > 0) return paths;
    }
    return null;
  } catch {
    return null;
  }
}

export async function checkRepoExists(input) {
  const validation = await validateRepoBeforeAnalysis(input);
  return { exists: validation.canProceed, error: validation.error, ...validation };
}

export async function validateRepoBeforeAnalysis(input) {
  try {
    const normalized = normalizeRepoInput(input);
    if (!normalized.valid) {
      return { canProceed: false, error: "INVALID_FORMAT" };
    }

    const response = await getRepoMetadata(normalized.repoPath);
    if (!response) {
      return { canProceed: false, error: "API_ERROR", ...normalized };
    }

    if (response.status === 404) {
      return { canProceed: false, error: "NOT_FOUND", ...normalized };
    }
    if (response.status === 403) {
      return { canProceed: false, error: "FORBIDDEN", ...normalized };
    }
    if (!response.ok || !response.data) {
      return { canProceed: false, error: "API_ERROR", ...normalized };
    }

    const repoData = response.data;

    if (repoData?.private) {
      return { canProceed: false, error: "PRIVATE", ...normalized, repoData };
    }
    if (Number(repoData?.size || 0) === 0) {
      return { canProceed: false, error: "EMPTY", ...normalized, repoData };
    }

    return { canProceed: true, error: null, ...normalized, repoData };
  } catch {
    return { canProceed: false, error: "NETWORK_ERROR" };
  }
}
