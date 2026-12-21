const DEFAULT_ALLOWED_METHODS = "GET, POST, OPTIONS";

function getAllowedOrigins() {
    return String(process.env.ALLOWED_ORIGINS || "")
        .split(",")
        .map((origin) => origin.trim())
        .filter(Boolean);
}

function requestHost(req) {
    const forwardedHost = req?.headers?.["x-forwarded-host"];
    const host = Array.isArray(forwardedHost) ? forwardedHost[0] : forwardedHost || req?.headers?.host;
    return String(host || "").split(",")[0].trim();
}

/**
 * Same-origin requests and explicitly allow-listed origins are accepted.
 * Requests without an Origin header (curl, server-to-server, GitHub Actions)
 * are not treated as cross-origin.
 */
export function isOriginAllowed(req) {
    const origin = req?.headers?.origin;
    if (!origin) return true;

    let parsed;
    try {
        parsed = new URL(origin);
    } catch {
        return false;
    }

    const host = requestHost(req);
    if (host && parsed.host === host) return true;

    return getAllowedOrigins().includes(parsed.origin);
}

export function applyApiHeaders(res, req, options = {}) {
    const origin = req?.headers?.origin;
    if (origin) {
        res.setHeader("Vary", "Origin");
        if (isOriginAllowed(req)) {
            res.setHeader("Access-Control-Allow-Origin", origin);
            res.setHeader("Access-Control-Allow-Methods", options.methods || DEFAULT_ALLOWED_METHODS);
            res.setHeader("Access-Control-Allow-Headers", "Content-Type, X-Requested-With");
            res.setHeader("Access-Control-Max-Age", "600");
        }
    }

    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("X-Frame-Options", "DENY");
    res.setHeader("Referrer-Policy", "no-referrer");
    res.setHeader("Permissions-Policy", "camera=(), microphone=(), geolocation=(), payment=()");
    res.setHeader("Cross-Origin-Opener-Policy", "same-origin");
    res.setHeader("Content-Security-Policy", "default-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'");
    res.setHeader("Cache-Control", "no-store");
}

export function buildAiUnavailablePayload(lang = "en", availability = {}) {
    const retryAfterSeconds = Number(availability.retryAfterSeconds) || 0;
    const retryAfterMinutes = retryAfterSeconds
        ? Math.max(1, Math.ceil(retryAfterSeconds / 60))
        : null;

    if (lang === "pt") {
        return {
            error: "Serviço temporariamente indisponível",
            code: "AI_TEMPORARILY_UNAVAILABLE",
            message: "As quotas da IA foram atingidas. O campo de URL foi desativado temporariamente para evitar novas falhas.",
            hint: retryAfterMinutes
                ? `Volte a tentar dentro de cerca de ${retryAfterMinutes} minuto(s).`
                : "Volte a tentar mais tarde.",
            serviceUnavailable: {
                ...availability,
                placeholder: "Site temporariamente indisponível, volte mais tarde.",
            },
        };
    }

    return {
        error: "Service temporarily unavailable",
        code: "AI_TEMPORARILY_UNAVAILABLE",
        message: "The AI quota has been exhausted. The repository URL field was temporarily disabled to prevent repeated failures.",
        hint: retryAfterMinutes
            ? `Please try again in about ${retryAfterMinutes} minute(s).`
            : "Please try again later.",
        serviceUnavailable: {
            ...availability,
            placeholder: "Site temporarily unavailable, please try again later.",
        },
    };
}
