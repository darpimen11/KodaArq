import { applyApiHeaders, buildAiUnavailablePayload } from "../server/services/apiResponses.js";
import { getAiAvailability } from "../server/services/serviceState.js";
import { OpenRouterService } from "../server/services/openrouter.js";
import { AgentRouterService } from "../server/services/agentrouter.js";

const openRouterService = new OpenRouterService();
const agentRouterService = new AgentRouterService();

export default async function handler(req, res) {
    applyApiHeaders(res, req);

    if (req.method === "OPTIONS") {
        return res.status(200).end();
    }

    if (req.method !== "GET") {
        return res.status(405).json({ error: "Method not allowed" });
    }

    const lang = req.query?.lang === "pt" ? "pt" : "en";
    const availability = await getAiAvailability();
    const hasOpenRouterFallback = openRouterService.isConfigured();
    const hasAgentRouterFallback = agentRouterService.isConfigured();

    if (availability.available || hasOpenRouterFallback || hasAgentRouterFallback) {
        return res.status(200).json({
            ok: true,
            serviceUnavailable: null,
            providers: {
                agentrouter: hasAgentRouterFallback,
                openrouter: hasOpenRouterFallback,
                gemini: Boolean(process.env.GEMINI_API_KEY?.trim()),
            },
        });
    }

    return res.status(503).json(buildAiUnavailablePayload(lang, availability));
}
