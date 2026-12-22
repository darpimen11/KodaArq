import { GitHubService } from "../services/github.js";
import { GeminiService } from "../services/gemini.js";
import { OpenRouterService } from "../services/openrouter.js";
import { AgentRouterService } from "../services/agentrouter.js";
import { buildAiUnavailablePayload, isOriginAllowed } from "../services/apiResponses.js";
import { buildClientVisuals } from "../services/clientVisuals.js";
import { acquireRequestGuard } from "../services/requestGuards.js";
import { getAiAvailability, markAiUnavailable } from "../services/serviceState.js";

const githubService = new GitHubService();
const geminiService = new GeminiService();
const openRouterService = new OpenRouterService();
const agentRouterService = new AgentRouterService();

function getErrorHint(status, isAiError = false) {
    switch (status) {
        case 400: return "Use uma URL pública válida do GitHub no formato https://github.com/owner/repo.";
        case 401: return isAiError
            ? "Chave de API do provedor de IA inválida ou sem créditos (Google/OpenRouter/AgentRouter)."
            : "Chave do GitHub (GITHUB_TOKEN) inválida configurada no backend.";
        case 403: return "Acesso negado pela API. Verifique as credenciais e permissões.";
        case 404: return "Repositório ou recurso não encontrado.";
        case 408: return "A análise demorou demasiado tempo. Tente novamente.";
        case 413: return "A solicitação excede o limite permitido.";
        case 422: return "Não foi possível recuperar ficheiros de código suficientes para uma análise fundamentada.";
        case 429: return "Muitas tentativas em pouco tempo. Aguarde antes de tentar de novo.";
        default: return "Tente novamente mais tarde.";
    }
}

function sanitizeErrorDetails(error) {
    const message = error?.response?.data?.error?.message ||
        error?.response?.data?.message || error?.message || "Internal error";
    return String(message).slice(0, 240);
}

function parseRetryAfterMs(error) {
    const seconds = Number(error?.response?.headers?.["retry-after"]);
    return Number.isFinite(seconds) && seconds > 0 ? seconds * 1000 : undefined;
}

function isAiProviderError(error) {
    const requestUrl = String(error?.config?.url || error?.response?.config?.url || "");
    const message = String(error?.response?.data?.error?.message || error?.message || "").toLowerCase();
    return requestUrl.includes("generativelanguage.googleapis.com") ||
        requestUrl.includes("openrouter.ai") ||
        requestUrl.includes("agentrouter.org") ||
        ["gemini", "claude", "anthropic", "openai", "openrouter", "agentrouter", "deepseek"].some((term) => message.includes(term));
}

function isAiQuotaError(error) {
    const status = error?.status || error?.response?.status;
    const message = String(error?.response?.data?.error?.message || error?.message || "").toLowerCase();
    const providerStatus = String(error?.response?.data?.error?.status || "").toLowerCase();
    const hasQuotaSignal = providerStatus.includes("quota") || message.includes("quota") ||
        message.includes("exceeded your current quota") || message.includes("billing");
    const resourceExhausted = providerStatus.includes("resource_exhausted") &&
        ["quota", "billing", "daily limit", "per day"].some((term) => message.includes(term));
    return isAiProviderError(error) && (hasQuotaSignal || resourceExhausted || (status === 429 && hasQuotaSignal));
}

function getAiProviderHint(lang = "en") {
    return lang === "pt"
        ? "Falha temporária no provedor de IA. Tente novamente em instantes."
        : "Temporary AI provider failure. Please try again shortly.";
}

function normalizeAnalysisScope(repoInfo) {
    const scope = repoInfo?.analysisScope || {};
    return {
        filesRead: Array.isArray(scope.filesRead) ? scope.filesRead : [],
        truncatedFiles: Array.isArray(scope.truncatedFiles) ? scope.truncatedFiles : [],
        treeTruncated: Boolean(scope.treeTruncated),
    };
}

export async function analyzeRepository(req, res) {
    const lang = req.body?.lang === "pt" ? "pt" : "en";

    if (!isOriginAllowed(req)) {
        return res.status(403).json({
            error: lang === "pt" ? "Origem não autorizada" : "Origin not allowed",
            code: "ORIGIN_NOT_ALLOWED",
            hint: lang === "pt"
                ? "Esta API só aceita pedidos da aplicação KodaArq ou de origens configuradas."
                : "This API only accepts requests from the KodaArq app or configured origins.",
        });
    }

    const availability = await getAiAvailability();
    const openRouterEnabled = openRouterService.isConfigured();
    const agentRouterEnabled = agentRouterService.isConfigured();
    if (!availability.available && !openRouterEnabled && !agentRouterEnabled) {
        return res.status(503).json(buildAiUnavailablePayload(lang, availability));
    }

    const guard = await acquireRequestGuard(req, { namespace: "analyze", lang });
    if (!guard.ok) {
        if (guard.retryAfterSeconds) res.setHeader("Retry-After", String(guard.retryAfterSeconds));
        return res.status(guard.status).json(guard.payload);
    }

    let repoData;
    let languages;
    let readmeContent = "";
    let prompt = "";
    let visuals = null;
    let analysisScope = { filesRead: [], truncatedFiles: [], treeTruncated: false };
    let agentRouterFailure = null;
    let openRouterFailure = null;

    try {
        const { repoUrl } = req.body || {};
        if (!repoUrl || typeof repoUrl !== "string") {
            return res.status(400).json({
                error: "repoUrl is required.",
                code: "INVALID_REPOSITORY_URL",
                hint: getErrorHint(400),
            });
        }

        const repoInfo = await githubService.getRepositoryInfo(repoUrl);
        repoData = repoInfo.repoData;
        languages = repoInfo.languages;
        readmeContent = repoInfo.readmeContent;
        analysisScope = normalizeAnalysisScope(repoInfo);
        visuals = buildClientVisuals({ repoData, languages, treePaths: repoInfo.treePaths });

        if (!analysisScope.filesRead.length) {
            return res.status(422).json({
                error: lang === "pt"
                    ? "Não foi possível obter ficheiros de código para analisar este repositório."
                    : "No analyzable source files could be retrieved from this repository.",
                code: "NO_SOURCE_FILES",
                hint: getErrorHint(422),
                analysisScope,
            });
        }

        prompt = geminiService.buildPrompt(
            repoData, languages, readmeContent, repoInfo.tree, repoInfo.sourceFiles, lang
        );

        if (agentRouterEnabled) {
            try {
                const analysis = await agentRouterService.generateAnalysis(prompt, lang);
                return res.json({
                    analysis, analysisScope, fallback: false, provider: "agentrouter",
                    serviceUnavailable: null, ...visuals,
                });
            } catch (agentRouterError) {
                const agentProviderMessage = agentRouterError?.response?.data?.error?.message ||
                    agentRouterError?.response?.data?.message || agentRouterError?.message || "unknown";
                agentRouterFailure = {
                    status: agentRouterError?.response?.status || agentRouterError?.status || null,
                    code: agentRouterError?.response?.data?.error?.code || agentRouterError?.code || null,
                    message: String(agentProviderMessage).slice(0, 240),
                };
                console.error("[analyze] AgentRouter failed, trying fallback providers:", {
                    message: String(agentProviderMessage).slice(0, 240),
                    status: agentRouterError?.response?.status || agentRouterError?.status || null,
                    code: agentRouterError?.response?.data?.error?.code || agentRouterError?.code || null,
                });
            }
        }

        if (!availability.available && openRouterEnabled) {
            const analysis = await openRouterService.generateAnalysis(prompt, lang);
            return res.json({
                analysis, analysisScope, fallback: true, provider: "openrouter",
                serviceUnavailable: null, ...visuals,
            });
        }

        const analysis = await geminiService.generateAnalysis(prompt, lang);
        return res.json({ analysis, analysisScope, serviceUnavailable: null, ...visuals });
    } catch (error) {
        const statusCode = error.status || error.response?.status || 500;
        console.error("[analyze] Error caught:", {
            message: String(error?.message || "unknown").slice(0, 200),
            statusCode,
            providerStatus: error?.response?.data?.error?.status || null,
            providerCode: error?.response?.data?.error?.code || null,
        });

        const canUseOpenRouter = isAiProviderError(error) &&
            openRouterService.isConfigured() && Boolean(prompt) && Boolean(repoData) && Boolean(languages);
        if (canUseOpenRouter) {
            try {
                const analysis = await openRouterService.generateAnalysis(prompt, lang);
                return res.json({
                    analysis, analysisScope, fallback: true, provider: "openrouter",
                    serviceUnavailable: null, ...visuals,
                });
            } catch (openRouterError) {
                openRouterFailure = {
                    status: openRouterError?.response?.status || openRouterError?.status || null,
                    code: openRouterError?.response?.data?.error?.code || openRouterError?.code || null,
                    message: String(openRouterError?.response?.data?.error?.message || openRouterError?.message || "unknown").slice(0, 240),
                };
                console.error("[analyze] OpenRouter fallback failed:", {
                    message: String(openRouterError?.message || "unknown").slice(0, 200),
                    responseStatus: openRouterError?.response?.status || null,
                });
            }
        }

        if (isAiQuotaError(error)) {
            const unavailableState = await markAiUnavailable({
                reason: "quota_exceeded", provider: "AI", retryAfterMs: parseRetryAfterMs(error),
            });
            return res.status(503).json(buildAiUnavailablePayload(lang, unavailableState));
        }

        const useFallback = isAiProviderError(error) && repoData && languages &&
            [400, 401, 403, 404, 408, 429, 500, 502, 503, 504].includes(statusCode);
        if (useFallback) {
            const reason = error?.response?.data?.error?.status || error?.message || "internal error";
            const analysis = geminiService.buildFallbackAnalysis(
                repoData, languages, readmeContent, String(reason), lang, analysisScope
            );
            return res.json({
                analysis, analysisScope, fallback: true, serviceUnavailable: null,
                ...(req.query?.debug === "1" ? {
                    debug: {
                        agentrouter: agentRouterFailure,
                        openrouter: openRouterFailure,
                        lastError: { status: statusCode, message: sanitizeErrorDetails(error) },
                    },
                } : {}),
                ...visuals,
            });
        }

        const isAiError = isAiProviderError(error);
        return res.status(statusCode).json({
            error: lang === "pt" ? "Erro ao analisar repositório" : "Error analyzing repository",
            code: error.code || "ANALYZE_FAILED",
            details: sanitizeErrorDetails(error),
            hint: isAiError && statusCode !== 401
                ? getAiProviderHint(lang)
                : getErrorHint(statusCode, isAiError),
            analysisScope,
        });
    } finally {
        await guard.release?.();
    }
}
