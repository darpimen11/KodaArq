const OWNER_RE = /^[A-Za-z0-9](?:[A-Za-z0-9-]{0,38})$/;
const REPO_RE = /^[A-Za-z0-9._-]+$/;

function isValidSegment(owner, repo) {
  if (!OWNER_RE.test(owner) || !REPO_RE.test(repo)) return false;
  if (repo === "." || repo === "..") return false;
  return true;
}

function buildResult(owner, repo) {
  const cleanRepo = repo.replace(/\.git$/i, "");
  if (!isValidSegment(owner, cleanRepo)) {
    return { valid: false, error: "INVALID_FORMAT" };
  }
  return {
    valid: true,
    owner,
    repo: cleanRepo,
    repoPath: `${owner}/${cleanRepo}`,
    repoUrl: `https://github.com/${owner}/${cleanRepo}`,
  };
}

/**
 * Accepts a full https://github.com/owner/repo URL or owner/repo shorthand.
 * Repository names may contain dots (for example vercel/next.js) and trailing .git.
 */
export function normalizeRepoInput(input) {
  const value = String(input || "").trim();
  if (!value) {
    return { valid: false, error: "INVALID_FORMAT" };
  }

  const urlMatch = value.match(/^https:\/\/github\.com\/([^/\s]+)\/([^/\s]+?)\/?(?:\.git)?\/?$/i);
  if (urlMatch) {
    return buildResult(urlMatch[1], urlMatch[2]);
  }

  const pathMatch = value.match(/^([^/\s]+)\/([^/\s]+?)\/?$/);
  if (pathMatch) {
    return buildResult(pathMatch[1], pathMatch[2]);
  }

  return { valid: false, error: "INVALID_FORMAT" };
}

export function isValidRepoInput(input) {
  return normalizeRepoInput(input).valid;
}
