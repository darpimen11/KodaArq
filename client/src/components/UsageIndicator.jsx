import React from "react";
import { useUsageTracker } from "../hooks/useUsageTracker";
import { useI18n } from "../useI18n";

export function UsageIndicator() {
  const { hasUserKey, remainingRequests, hasReachedLimit } = useUsageTracker();
  const { t } = useI18n();

  const baseClasses = "inline-flex items-center gap-0.5 whitespace-nowrap rounded-full border px-1.5 py-1 text-xs font-medium tabular-nums shrink-0";

  if (hasUserKey) {
    return (
      <div
        role="status"
        aria-label={t("apiKey.usage.aria")}
        className={`${baseClasses} border-line bg-subtle text-ink-secondary`}
      >
        <span aria-hidden="true">⚡</span>
        <span className="whitespace-nowrap">{t("topbar.quota.key")}</span>
      </div>
    );
  }

  const quotaLabel = hasReachedLimit
    ? t("topbar.quota.zero")
    : remainingRequests === 1
      ? t("topbar.quota.one")
      : t("topbar.quota.other").replace("{count}", String(remainingRequests));

  return (
    <div
      role="status"
      aria-label={t("apiKey.usage.aria")}
      className={`${baseClasses} ${hasReachedLimit ? "border-warn/30 bg-subtle text-warn" : "border-line bg-subtle text-ink-secondary"}`}
    >
      <span aria-hidden="true">⚡</span>
      <span className="whitespace-nowrap">{quotaLabel}</span>
    </div>
  );
}
