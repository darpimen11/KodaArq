import { applyApiHeaders } from "../../server/services/apiResponses.js";
import { acquireRequestGuard } from "../../server/services/requestGuards.js";
import { getSharedRedis } from "../../server/services/sharedStore.js";
import { isValidShareId } from "../../server/services/shareValidation.js";

export default async function handler(req, res) {
  applyApiHeaders(res, req);

  if (req.method === "OPTIONS") {
    return res.status(200).end();
  }

  if (req.method !== "GET") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const guard = await acquireRequestGuard(req, {
    namespace: "share-read",
    maxPerWindow: 60,
    maxConcurrent: 10,
  });
  if (!guard.ok) {
    if (guard.retryAfterSeconds) res.setHeader("Retry-After", String(guard.retryAfterSeconds));
    return res.status(guard.status).json(guard.payload);
  }

  try {
    const { id } = req.query;
    if (!isValidShareId(id)) {
      return res.status(400).json({ error: "Invalid share id", code: "INVALID_SHARE_ID" });
    }

    const redis = getSharedRedis();
    if (!redis) {
      return res.status(503).json({
        error: "Share links are not configured on this deployment.",
        code: "SHARE_UNAVAILABLE",
      });
    }

    const raw = await redis.get(`share:${id.trim()}`);
    if (!raw) {
      return res.status(404).json({ error: "Share not found", code: "SHARE_NOT_FOUND" });
    }

    // @upstash/redis auto-parses JSON strings; handle both cases.
    const data = typeof raw === "string" ? JSON.parse(raw) : raw;
    return res.status(200).json(data);
  } catch (error) {
    console.error("[share] Fetch failed:", String(error?.message || "unknown").slice(0, 200));
    return res.status(500).json({ error: "Failed to retrieve shared analysis", code: "SHARE_FETCH_FAILED" });
  } finally {
    await guard.release?.();
  }
}
