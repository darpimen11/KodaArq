import test from "node:test";
import assert from "node:assert/strict";
import {
    AgentRouterService,
    AGENTROUTER_DEFAULT_MODEL,
    AGENTROUTER_DEFAULT_API_URL,
    AGENTROUTER_DEFAULT_USER_AGENT,
} from "./agentrouter.js";

const FULL_ANALYSIS = [
    "### 1. Resumo Arquitetural",
    "- [Observed] `index.js` is the entry point.",
    "",
    "**Stack**",
    "- Node.js.",
    "",
    "## Pontos Fortes",
    "- Clear structure in `index.js`.",
    "",
    "## Pontos Fracos",
    "- Missing tests.",
    "",
    "## Sugestões de Melhoria",
    "- Add unit tests.",
    "",
    "## Tarefas para Iniciantes",
    "- Read `index.js`.",
].join("\n");

function withEnv(overrides, fn) {
    const previous = {};
    for (const key of Object.keys(overrides)) {
        previous[key] = process.env[key];
        if (overrides[key] === undefined) delete process.env[key];
        else process.env[key] = overrides[key];
    }
    const cleanup = () => {
        for (const [key, value] of Object.entries(previous)) {
            if (value === undefined) delete process.env[key];
            else process.env[key] = value;
        }
    };
    try {
        const result = fn();
        if (result && typeof result.then === "function") {
            return result.finally(cleanup);
        }
        cleanup();
        return result;
    } catch (error) {
        cleanup();
        throw error;
    }
}

test("AgentRouter uses deepseek-v4.1-flash and the documented gateway defaults", () => {
    withEnv({
        AGENTROUTER_API_KEY: "test-key",
        AGENTROUTER_MODEL: undefined,
        AGENTROUTER_API_URL: undefined,
        AGENTROUTER_USER_AGENT: undefined,
    }, () => {
        const service = new AgentRouterService();
        assert.equal(service.isConfigured(), true);
        assert.deepEqual(service.modelCandidates, [AGENTROUTER_DEFAULT_MODEL]);
        assert.equal(AGENTROUTER_DEFAULT_MODEL, "deepseek-v4.1-flash");
        assert.equal(service.apiUrl, AGENTROUTER_DEFAULT_API_URL);
        assert.equal(service.userAgent, AGENTROUTER_DEFAULT_USER_AGENT);
    });
});

test("AgentRouter is not configured without an API key", () => {
    withEnv({ AGENTROUTER_API_KEY: undefined }, () => {
        const service = new AgentRouterService();
        assert.equal(service.isConfigured(), false);
    });
});

test("AgentRouter sends the OpenAI-compatible request and normalizes sections", async () => {
    await withEnv({ AGENTROUTER_API_KEY: "test-key", AGENTROUTER_MODEL: "deepseek-v4.1-flash" }, async () => {
        const service = new AgentRouterService();
        const calls = [];
        service.http.post = async (url, body) => {
            calls.push({ url, body });
            return {
                data: {
                    choices: [{ message: { content: FULL_ANALYSIS } }],
                },
            };
        };

        const result = await service.generateAnalysis("Review this repo", "en");
        assert.equal(calls.length, 1);
        assert.equal(calls[0].url, AGENTROUTER_DEFAULT_API_URL);
        assert.equal(calls[0].body.model, "deepseek-v4.1-flash");
        assert.equal(calls[0].body.messages[0].role, "system");
        assert.match(calls[0].body.messages[1].content, /Review this repo/);
        assert.match(result, /## RESUMO_ARQUITETURAL/);
        assert.match(result, /## PONTOS_FORTES/);
        assert.match(result, /## TAREFAS_INICIANTES/);
    });
});

test("AgentRouter tries configured fallback models on a retryable no-channel error", async () => {
    await withEnv({
        AGENTROUTER_API_KEY: "test-key",
        AGENTROUTER_MODEL: "deepseek-v4.1-flash",
        AGENTROUTER_FALLBACK_MODELS: "deepseek-v4.1-flash-fallback",
    }, async () => {
        const service = new AgentRouterService();
        const models = [];
        service.http.post = async (_url, body) => {
            models.push(body.model);
            if (models.length === 1) {
                const error = new Error("no available channel");
                error.response = { status: 503, data: { error: { message: "no available channel" } } };
                throw error;
            }
            return { data: { choices: [{ message: { content: FULL_ANALYSIS } }] } };
        };

        const result = await service.generateAnalysis("Review", "en");
        assert.deepEqual(models, ["deepseek-v4.1-flash", "deepseek-v4.1-flash-fallback"]);
        assert.match(result, /## RESUMO_ARQUITETURAL/);
    });
});

test("AgentRouter throws non-retryable auth errors", async () => {
    await withEnv({ AGENTROUTER_API_KEY: "bad-key", AGENTROUTER_MODEL: "deepseek-v4.1-flash" }, async () => {
        const service = new AgentRouterService();
        service.http.post = async () => {
            const error = new Error("unauthorized client detected");
            error.response = { status: 401, data: { error: { message: "unauthorized client detected" } } };
            throw error;
        };

        await assert.rejects(() => service.generateAnalysis("Review", "en"), /unauthorized client detected/);
    });
});

test("AgentRouter rejects incomplete responses instead of forcing them", async () => {
    await withEnv({ AGENTROUTER_API_KEY: "test-key", AGENTROUTER_MODEL: "deepseek-v4.1-flash" }, async () => {
        const service = new AgentRouterService();
        service.http.post = async () => ({
            data: { choices: [{ message: { content: "Only a short generic answer." } }] },
        });

        await assert.rejects(() => service.generateAnalysis("Review", "en"), /incomplete analysis/);
    });
});
