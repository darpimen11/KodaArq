const SHARE_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const GITHUB_REPO_URL = /^https:\/\/(?:www\.)?github\.com\/[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+\/?$/;
const SLUG_SEGMENT = /^[A-Za-z0-9_.-]+$/;

export const SHARE_LIMITS = {
    repoUrl: 300,
    analysisResult: 200000,
    summary: 2000,
    strengths: 5000,
    weaknesses: 5000,
    total: 250000,
    scopeEntries: 100,
    pathLength: 300,
};

function isString(value) {
    return typeof value === "string";
}

function normalizeOptionalString(value, maxLength) {
    if (value === undefined || value === null) return "";
    if (!isString(value)) return null;
    const trimmed = value.trim();
    return trimmed.length <= maxLength ? trimmed : null;
}

function normalizePathList(value) {
    if (value === undefined || value === null) return [];
    if (!Array.isArray(value) || value.length > SHARE_LIMITS.scopeEntries) return null;
    const normalized = [];
    for (const entry of value) {
        if (!isString(entry)) return null;
        const path = entry.trim();
        if (!path || path.length > SHARE_LIMITS.pathLength) return null;
        normalized.push(path);
    }
    return normalized;
}

function normalizeScope(value) {
    if (value === undefined || value === null) {
        return { filesRead: [], truncatedFiles: [], treeTruncated: false };
    }
    if (typeof value !== "object" || Array.isArray(value)) return null;

    const filesRead = normalizePathList(value.filesRead);
    const truncatedFiles = normalizePathList(value.truncatedFiles);
    if (!filesRead || !truncatedFiles) return null;

    return {
        filesRead,
        truncatedFiles,
        treeTruncated: Boolean(value.treeTruncated),
    };
}

export function isValidShareId(id) {
    return isString(id) && SHARE_ID.test(id.trim());
}

export function validateSharePayload(body) {
    if (!body || typeof body !== "object" || Array.isArray(body)) {
        return { ok: false, status: 400, code: "INVALID_PAYLOAD", error: "Invalid share payload." };
    }

    if (!isString(body.repoUrl)) {
        return { ok: false, status: 400, code: "INVALID_REPO_URL", error: "Missing or invalid field: repoUrl" };
    }
    const repoUrl = body.repoUrl.trim();
    if (!repoUrl || repoUrl.length > SHARE_LIMITS.repoUrl || !GITHUB_REPO_URL.test(repoUrl)) {
        return { ok: false, status: 400, code: "INVALID_REPO_URL", error: "repoUrl must be a public GitHub repository URL." };
    }

    if (!isString(body.analysisResult) || !body.analysisResult.trim()) {
        return { ok: false, status: 400, code: "INVALID_ANALYSIS", error: "Missing or invalid field: analysisResult" };
    }
    const analysisResult = body.analysisResult.trim();
    if (analysisResult.length > SHARE_LIMITS.analysisResult) {
        return { ok: false, status: 413, code: "ANALYSIS_TOO_LARGE", error: "analysisResult exceeds the maximum size." };
    }

    const summary = normalizeOptionalString(body.summary, SHARE_LIMITS.summary);
    const strengths = normalizeOptionalString(body.strengths, SHARE_LIMITS.strengths);
    const weaknesses = normalizeOptionalString(body.weaknesses, SHARE_LIMITS.weaknesses);
    if (summary === null || strengths === null || weaknesses === null) {
        return { ok: false, status: 413, code: "FIELD_TOO_LARGE", error: "One or more share fields exceed the maximum size." };
    }

    const analysisScope = normalizeScope(body.analysisScope);
    if (!analysisScope) {
        return { ok: false, status: 400, code: "INVALID_SCOPE", error: "analysisScope is invalid." };
    }

    const value = {
        repoUrl,
        analysisResult,
        summary,
        strengths,
        weaknesses,
        analysisScope,
        fallback: Boolean(body.fallback),
    };

    if (JSON.stringify(value).length > SHARE_LIMITS.total) {
        return { ok: false, status: 413, code: "PAYLOAD_TOO_LARGE", error: "Share payload exceeds the maximum size." };
    }

    return { ok: true, value };
}

export function validateBadgeSlug(slug) {
    const parts = Array.isArray(slug) ? slug : [];
    if (parts.length !== 2) return null;

    const owner = String(parts[0] || "").trim();
    const repo = String(parts[1] || "").trim().replace(/\.svg$/i, "");

    if (!owner || !repo) return null;
    if (owner.length > 100 || repo.length > 100) return null;
    if (owner === "." || owner === ".." || repo === "." || repo === "..") return null;
    if (!SLUG_SEGMENT.test(owner) || !SLUG_SEGMENT.test(repo)) return null;

    return { owner, repo };
}
