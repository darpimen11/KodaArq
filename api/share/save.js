import crypto from "crypto";
import { applyApiHeaders, isOriginAllowed } from "../../server/services/apiResponses.js";
import { acquireRequestGuard } from "../../server/services/requestGuards.js";
import { getSharedRedis } from "../../server/services/sharedStore.js";
import { validateSharePayload } from "../../server/services/shareValidation.js";

const SHARE_TTL = 2592000; // 30 days in seconds

export default async function handler(req, res) {
  applyApiHeaders(res, req);

  if (req.method === "OPTIONS") {
    return res.status(200).end();
  }

  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  if (!isOriginAllowed(req)) {
    return res.status(403).json({ error: "Origin not allowed", code: "ORIGIN_NOT_ALLOWED" });
  }

  const guard = await acquireRequestGuard(req, {
    namespace: "share-save",
    maxPerWindow: 10,
    maxConcurrent: 2,
  });
  if (!guard.ok) {
    if (guard.retryAfterSeconds) res.setHeader("Retry-After", String(guard.retryAfterSeconds));
    return res.status(guard.status).json(guard.payload);
  }

  try {
    const redis = getSharedRedis();
    if (!redis) {
      return res.status(503).json({
        error: "Share links are not configured on this deployment.",
        code: "SHARE_UNAVAILABLE",
      });
    }

    const validation = validateSharePayload(req.body);
    if (!validation.ok) {
      return res.status(validation.status).json({
        error: validation.error,
        code: validation.code,
      });
    }

    const id = crypto.randomUUID();
    await redis.set(`share:${id}`, JSON.stringify(validation.value), { ex: SHARE_TTL });

    return res.status(200).json({ id, url: `/share/${id}` });
  } catch (error) {
    console.error("[share] Save failed:", String(error?.message || "unknown").slice(0, 200));
    return res.status(500).json({ error: "Failed to save shared analysis", code: "SHARE_SAVE_FAILED" });
  } finally {
    await guard.release?.();
  }
}
