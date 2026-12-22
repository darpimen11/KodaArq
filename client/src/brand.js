/**
 * Single source of truth for KodaArq brand identity and client persistence keys.
 * Server-side equivalents live in server/services/brand.js.
 */
export const BRAND = {
  name: "KodaArq",
  tagline: {
    en: "AI-powered repository analysis and architecture overview from a bounded file sample.",
    pt: "Análise de repositórios e visão de arquitetura com IA a partir de uma amostra limitada de ficheiros.",
  },
  description: {
    en: "KodaArq reviews a bounded sample of up to 8 files from a public GitHub repository using AI, then returns an architectural summary, stack overview, strengths, weaknesses, improvement suggestions, and beginner tasks.",
    pt: "O KodaArq revê uma amostra limitada de até 8 ficheiros de um repositório público do GitHub com IA e devolve um resumo arquitetural, visão da stack, pontos fortes, pontos fracos, sugestões de melhoria e tarefas para iniciantes.",
  },
  url: "https://kodaarq.vercel.app",
  repoUrl: "https://github.com/darpimen11/KodaArq",
  exportPrefix: "kodaarq",
  author: {
    name: "Dário Pimentel",
    github: "https://github.com/darpimen11",
    linkedin: "https://linkedin.com/in/darpimen11",
  },
};

export const STORAGE = {
  lang: "kodaarq-lang",
  theme: "kodaarq-theme",
  usage: "kodaarq_usage",
  userApiKey: "kodaarq_user_key",
  userProvider: "kodaarq_user_provider",
  keyValidated: "kodaarq_key_validated",
  history: "kodaarq-history",
  outage: "kodaarq-ai-outage",
  lastUserRequest: "kodaarq_last_user_request",
  usageCookie: "kodaarq_usage_cookie",
  storageEvent: "kodaarq:storage-updated",
  cachePrefix: "kodaarq_cache_v1_",
};

/**
 * Legacy RepoLens keys kept only for one-time, idempotent migration in migrateLegacyStorage().
 */
export const LEGACY_STORAGE = {
  lang: "repolens-lang",
  usage: "repolens_usage",
  userApiKey: "repolens_user_key",
  userProvider: "repolens_user_provider",
  keyValidated: "repolens_key_validated",
  usageCookie: "repolens_usage_cookie",
  history: "repolens-history",
  outage: "repolens-ai-outage",
  lastUserRequest: "repolens_last_user_request",
  cachePrefixes: ["cache_"],
};

function readCookieFrom(cookieDocument, name) {
  try {
    const match = String(cookieDocument?.cookie || "")
      .split(";")
      .map((chunk) => chunk.trim())
      .find((chunk) => chunk.startsWith(`${name}=`));
    if (!match) return null;
    return decodeURIComponent(match.slice(name.length + 1));
  } catch {
    return null;
  }
}

/**
 * Migrates legacy RepoLens localStorage/cookie values to KodaArq keys.
 * Safe to call on every startup: existing KodaArq values always win and legacy keys are removed.
 */
export function migrateLegacyStorage(storage, cookieDocument) {
  const targetStorage = storage ?? (typeof window !== "undefined" ? window.localStorage : null);
  const targetDocument = cookieDocument ?? (typeof document !== "undefined" ? document : null);

  if (targetStorage) {
    const pairs = [
      [LEGACY_STORAGE.lang, STORAGE.lang],
      [LEGACY_STORAGE.usage, STORAGE.usage],
      [LEGACY_STORAGE.userApiKey, STORAGE.userApiKey],
      [LEGACY_STORAGE.userProvider, STORAGE.userProvider],
      [LEGACY_STORAGE.keyValidated, STORAGE.keyValidated],
      [LEGACY_STORAGE.history, STORAGE.history],
      [LEGACY_STORAGE.outage, STORAGE.outage],
      [LEGACY_STORAGE.lastUserRequest, STORAGE.lastUserRequest],
    ];

    for (const [legacyKey, currentKey] of pairs) {
      try {
        const legacyValue = targetStorage.getItem(legacyKey);
        if (legacyValue === null) continue;
        if (targetStorage.getItem(currentKey) === null) {
          targetStorage.setItem(currentKey, legacyValue);
        }
        targetStorage.removeItem(legacyKey);
      } catch {
        // Ignore storage failures; app remains usable without persistence.
      }
    }

    // Old unversioned analysis cache is invalidated instead of migrated.
    try {
      const legacyKeys = [];
      for (let i = 0; i < targetStorage.length; i += 1) {
        const key = targetStorage.key(i);
        if (key && LEGACY_STORAGE.cachePrefixes.some((prefix) => key.startsWith(prefix))) {
          legacyKeys.push(key);
        }
      }
      legacyKeys.forEach((key) => targetStorage.removeItem(key));
    } catch {
      // Ignore storage enumeration failures.
    }
  }

  if (targetDocument) {
    try {
      const legacyCookie = readCookieFrom(targetDocument, LEGACY_STORAGE.usageCookie);
      if (legacyCookie !== null) {
        if (readCookieFrom(targetDocument, STORAGE.usageCookie) === null) {
          targetDocument.cookie = `${STORAGE.usageCookie}=${encodeURIComponent(legacyCookie)}; path=/; max-age=${60 * 60 * 24 * 7}; samesite=lax`;
        }
        targetDocument.cookie = `${LEGACY_STORAGE.usageCookie}=; path=/; max-age=0; samesite=lax`;
      }
    } catch {
      // Ignore cookie failures.
    }
  }
}
