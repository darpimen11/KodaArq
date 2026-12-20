/**
 * Verifica se um repositório GitHub existe e é público.
 * Uses the shared normalizer so names with dots (e.g. vercel/next.js) are accepted.
 */
import { normalizeRepoInput } from "./repoUrl.js";

export { normalizeRepoInput };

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

    const response = await fetch(`https://api.github.com/repos/${normalized.repoPath}`);

    if (response.status === 404) {
      return { canProceed: false, error: "NOT_FOUND", ...normalized };
    }
    if (response.status === 403) {
      return { canProceed: false, error: "FORBIDDEN", ...normalized };
    }
    if (!response.ok) {
      return { canProceed: false, error: "API_ERROR", ...normalized };
    }

    const repoData = await response.json();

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
