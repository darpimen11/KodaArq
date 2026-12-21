import axios from "axios";
import { prepareSourceContent, redactSensitiveContent, selectSourceFiles } from "./repositoryFiles.js";
import { SERVICE_BRAND } from "./brand.js";

const MAX_TREE_ENTRIES = 100;

function isGitHubRateLimitError(error) {
    const status = error?.response?.status;
    const remaining = error?.response?.headers?.["x-ratelimit-remaining"];
    const message = String(error?.response?.data?.message || error?.message || "").toLowerCase();
    return status === 429 || remaining === "0" || message.includes("rate limit");
}

function rethrowRateLimit(error) {
    if (!isGitHubRateLimitError(error)) return;
    const rateLimitError = new Error("GitHub API rate limit exceeded. Configure GITHUB_TOKEN or try again later.");
    rateLimitError.status = 429;
    rateLimitError.cause = error;
    throw rateLimitError;
}

export class GitHubService {
    constructor() {
        this.baseHeaders = {
            Accept: "application/vnd.github+json",
            "User-Agent": SERVICE_BRAND.userAgent,
            ...(process.env.GITHUB_TOKEN?.trim()
                ? { Authorization: "Bearer " + process.env.GITHUB_TOKEN.trim() }
                : {}),
        };
        this.http = axios.create({
            timeout: Number(process.env.GITHUB_TIMEOUT_MS) || 10000,
            maxContentLength: 2 * 1024 * 1024,
            maxBodyLength: 2 * 1024 * 1024,
            headers: this.baseHeaders,
        });
        this.rawHttp = axios.create({
            timeout: Number(process.env.GITHUB_TIMEOUT_MS) || 10000,
            maxContentLength: 2 * 1024 * 1024,
            maxBodyLength: 2 * 1024 * 1024,
            headers: {
                Accept: "text/plain",
                "User-Agent": SERVICE_BRAND.userAgent,
            },
            responseType: "text",
            transformResponse: [(data) => data],
        });
    }

    parseRepoUrl(repoUrl) {
        let parsedUrl;
        try {
            parsedUrl = new URL(repoUrl);
        } catch {
            const error = new Error("URL de repositório inválida.");
            error.status = 400;
            throw error;
        }
        const validHosts = new Set(["github.com", "www.github.com"]);
        if (parsedUrl.protocol !== "https:" || !validHosts.has(parsedUrl.hostname.toLowerCase())) {
            const error = new Error("Apenas URLs HTTPS públicas do GitHub são suportadas.");
            error.status = 400;
            throw error;
        }
        const pathParts = parsedUrl.pathname.replace(/^\/+|\/+$/g, "").split("/");
        const owner = pathParts[0];
        const repo = pathParts[1]?.replace(/\.git$/i, "");
        if (!owner || !repo || pathParts.length !== 2 ||
            owner === "." || owner === ".." || repo === "." || repo === ".." ||
            !/^[A-Za-z0-9_.-]+$/.test(owner) || !/^[A-Za-z0-9_.-]+$/.test(repo)) {
            const error = new Error("URL de repositório inválida.");
            error.status = 400;
            throw error;
        }
        return { owner, repo };
    }

    async getRepositoryData(owner, repo) {
        try {
            const response = await this.http.get("https://api.github.com/repos/" + owner + "/" + repo);
            if (response.data?.private) {
                const error = new Error("Repositórios privados não são suportados.");
                error.status = 403;
                throw error;
            }
            return response.data;
        } catch (error) {
            rethrowRateLimit(error);
            throw error;
        }
    }

    async getLanguages(owner, repo) {
        const response = await this.http.get("https://api.github.com/repos/" + owner + "/" + repo + "/languages");
        return response.data;
    }

    async getReadme(owner, repo) {
        const response = await this.http.get(
            "https://api.github.com/repos/" + owner + "/" + repo + "/readme",
            { headers: { ...this.baseHeaders, Accept: "application/vnd.github.v3.raw" } }
        );
        return redactSensitiveContent(String(response.data || "")).slice(0, 12000);
    }

    async getRepositoryTree(owner, repo, defaultBranch = "HEAD") {
        const emptyResult = {
            tree: "",
            treePaths: [],
            sourceFiles: [],
            analysisScope: { filesRead: [], truncatedFiles: [], treeTruncated: false },
        };
        try {
            const treeUrl = "https://api.github.com/repos/" + owner + "/" + repo +
                "/git/trees/" + encodeURIComponent(defaultBranch) + "?recursive=1";
            const response = await this.http.get(treeUrl);
            const entries = Array.isArray(response.data?.tree) ? response.data.tree : [];
            const tree = entries.slice(0, MAX_TREE_ENTRIES)
                .map((item) => (item.type === "tree" ? "DIR " : "FILE ") + item.path)
                .join("\n");
            const treePaths = entries
                .filter((item) => (item.type === "blob" || item.type === "tree") && typeof item.path === "string")
                .map((item) => item.path)
                .slice(0, 400);
            const selectedFiles = selectSourceFiles(entries);
            const rawBase = "https://raw.githubusercontent.com/" +
                encodeURIComponent(owner) + "/" + encodeURIComponent(repo) + "/" +
                String(defaultBranch || "HEAD").split("/").map(encodeURIComponent).join("/") + "/";
            const fetchedFiles = await Promise.all(selectedFiles.map(async (file) => {
                try {
                    const rawUrl = rawBase + file.path.split("/").map(encodeURIComponent).join("/");
                    const rawResponse = await this.rawHttp.get(rawUrl);
                    const prepared = prepareSourceContent(rawResponse.data);
                    if (!prepared?.content.trim()) return null;
                    return { path: file.path, content: prepared.content, truncated: prepared.truncated };
                } catch (error) {
                    console.warn("[github] Could not read source file:", file.path, error?.response?.status || error?.message);
                    return null;
                }
            }));
            const sourceFiles = fetchedFiles.filter(Boolean);
            return {
                tree,
                treePaths,
                sourceFiles,
                analysisScope: {
                    filesRead: sourceFiles.map((file) => file.path),
                    truncatedFiles: sourceFiles.filter((file) => file.truncated).map((file) => file.path),
                    treeTruncated: Boolean(response.data?.truncated) || entries.length > MAX_TREE_ENTRIES,
                },
            };
        } catch (error) {
            rethrowRateLimit(error);
            console.warn("[github] Repository tree unavailable:", error?.response?.status || error?.message);
            return emptyResult;
        }
    }

    async getRepositoryInfo(repoUrl) {
        const { owner, repo } = this.parseRepoUrl(repoUrl);
        const repoData = await this.getRepositoryData(owner, repo);
        const [languages, readmeContent, treeData] = await Promise.all([
            this.getLanguages(owner, repo).catch((error) => {
                rethrowRateLimit(error);
                return {};
            }),
            this.getReadme(owner, repo).catch((error) => {
                rethrowRateLimit(error);
                return "";
            }),
            this.getRepositoryTree(owner, repo, repoData.default_branch),
        ]);
        return {
            owner, repo, repoData, languages, readmeContent,
            tree: treeData.tree,
            treePaths: treeData.treePaths,
            sourceFiles: treeData.sourceFiles,
            analysisScope: treeData.analysisScope,
        };
    }
}
