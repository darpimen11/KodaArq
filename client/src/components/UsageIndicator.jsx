import React from "react";
import { useUsageTracker } from "../hooks/useUsageTracker";
import { useI18n } from "../useI18n";

export function UsageIndicator() {
  const { hasUserKey, remainingRequests, hasReachedLimit } = useUsageTracker();
  const { t } = useI18n();

  const baseClasses = "inline-flex items-center gap-2 min-h-[44px] px-4 py-2 rounded-full text-xs sm:text-sm font-semibold transition-colors duration-200 border";

  if (hasUserKey) {
    return (
      <div role="status" aria-label={t("apiKey.usage.aria")} className={`${baseClasses} bg-elevated border-line text-ink-secondary`}>
        <span aria-hidden="true">🔑</span>
        <span>{t("apiKey.usage.userKey")}</span>
      </div>
    );
  }

  const statusClasses = hasReachedLimit
    ? "badge-status badge-danger"
    : "badge-status badge-info";

  return (
    <div role="status" aria-label={t("apiKey.usage.aria")} className={`${baseClasses} ${statusClasses}`}>
      <span aria-hidden="true">{hasReachedLimit ? "❌" : "⚡"}</span>
      <span>
        {hasReachedLimit
          ? `0 ${t("apiKey.usage.remaining")}`
          : `${remainingRequests} ${t("apiKey.usage.remaining")}`}
      </span>
    </div>
  );
}
