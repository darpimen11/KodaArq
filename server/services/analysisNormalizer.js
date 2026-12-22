const SECTION_MAP = {
    resumo_arquitetural: "RESUMO_ARQUITETURAL",
    resumo: "RESUMO_ARQUITETURAL",
    arquitetural: "RESUMO_ARQUITETURAL",
    arquitetura: "RESUMO_ARQUITETURAL",
    visao_geral: "RESUMO_ARQUITETURAL",
    overview: "RESUMO_ARQUITETURAL",
    stack: "STACK",
    tecnologias: "STACK",
    tech_stack: "STACK",
    stack_tecnologica: "STACK",
    pilha_tecnologica: "STACK",
    pontos_fortes: "PONTOS_FORTES",
    fortes: "PONTOS_FORTES",
    strengths: "PONTOS_FORTES",
    pontos_fracos: "PONTOS_FRACOS",
    fracos: "PONTOS_FRACOS",
    weaknesses: "PONTOS_FRACOS",
    fraquezas: "PONTOS_FRACOS",
    sugestoes_melhoria: "SUGESTOES_MELHORIA",
    sugestoes: "SUGESTOES_MELHORIA",
    melhorias: "SUGESTOES_MELHORIA",
    suggestions: "SUGESTOES_MELHORIA",
    recomendacoes: "SUGESTOES_MELHORIA",
    tarefas_iniciantes: "TAREFAS_INICIANTES",
    tarefas: "TAREFAS_INICIANTES",
    iniciantes: "TAREFAS_INICIANTES",
    good_first_issues: "TAREFAS_INICIANTES",
    beginner_tasks: "TAREFAS_INICIANTES",
};

export const REQUIRED_SECTION_KEYS = [
    "RESUMO_ARQUITETURAL",
    "STACK",
    "PONTOS_FORTES",
    "PONTOS_FRACOS",
    "SUGESTOES_MELHORIA",
    "TAREFAS_INICIANTES",
];

/**
 * Post-process model output to normalize headers into the expected ## SECTION_KEY format.
 * Handles ### 1. Resumo Arquitetural, **Resumo Arquitetural**, ## Resumo Arquitetural, etc.
 */
export function normalizeAnalysisText(text) {
    if (!text) return text;

    const normalize = (str) =>
        str
            .toLowerCase()
            .normalize("NFD")
            .replace(/[\u0300-\u036f]/g, "")
            .replace(/[^a-z0-9]+/g, "_")
            .replace(/^_|_$/g, "");

    const headerRegex = /^(#{2,4}\s*)?(\d+[\.\)\-]\s*)?(\*{2})?([A-Za-zÀ-ÿ][A-Za-zÀ-ÿ\s_/\-]+?)(\*{2})?\s*$/;

    const lines = text.split("\n");
    const result = [];
    const usedKeys = new Set();

    for (let i = 0; i < lines.length; i++) {
        const line = lines[i];
        const trimmed = line.trim();

        if (/^-{3,}$/.test(trimmed)) continue;

        const match = trimmed.match(headerRegex);
        if (match) {
            const headerText = match[4].trim();
            const normalizedKey = normalize(headerText);

            let canonicalKey = null;
            if (SECTION_MAP[normalizedKey]) {
                canonicalKey = SECTION_MAP[normalizedKey];
            } else {
                for (const [mapKey, mapVal] of Object.entries(SECTION_MAP)) {
                    if (normalizedKey.includes(mapKey) || mapKey.includes(normalizedKey)) {
                        canonicalKey = mapVal;
                        break;
                    }
                }
            }

            if (canonicalKey && !usedKeys.has(canonicalKey)) {
                usedKeys.add(canonicalKey);
                result.push(`## ${canonicalKey}`);
                continue;
            }
        }

        if (usedKeys.size === 0 && !trimmed.startsWith("## ")) {
            continue;
        }

        result.push(line);
    }

    const normalized = result.join("\n").trim();
    if (!normalized || usedKeys.size === 0) {
        return text;
    }

    return normalized;
}

export function countNormalizedSections(text) {
    if (!text || typeof text !== "string") return 0;
    return REQUIRED_SECTION_KEYS.filter((key) => text.includes(`## ${key}`)).length;
}
