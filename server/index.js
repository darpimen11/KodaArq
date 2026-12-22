import "dotenv/config";
import express from "express";
import analyzeRouter from "./routes/analyze.js";
import { applyApiHeaders, buildAiUnavailablePayload } from "./services/apiResponses.js";
import { getAiAvailability } from "./services/serviceState.js";
import { OpenRouterService } from "./services/openrouter.js";
import { AgentRouterService } from "./services/agentrouter.js";

const app = express();
app.disable("x-powered-by");
const openRouterService = new OpenRouterService();
const agentRouterService = new AgentRouterService();

// Middleware (CORS and security headers are applied per-request below)
app.use(express.json({ limit: "16kb" }));
app.use((req, res, next) => {
    applyApiHeaders(res, req);
    next();
});

// Health check
app.get("/health", async (_req, res) => {
    const availability = await getAiAvailability();
    return res.json({
        ok: true,
        ai: availability,
    });
});

app.get("/status", async (req, res) => {
    const lang = req.query?.lang === "pt" ? "pt" : "en";
    const availability = await getAiAvailability();
    const hasOpenRouterFallback = openRouterService.isConfigured();
    const hasAgentRouterFallback = agentRouterService.isConfigured();

    if (availability.available || hasOpenRouterFallback || hasAgentRouterFallback) {
        return res.json({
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
});

// Routes
app.use("/analyze", analyzeRouter);

// Start server
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
    console.log(`Servidor rodando na porta ${PORT}`);
});
