import React from "react";
import { useI18n } from "../useI18n";

const ERROR_ICONS = {
  INVALID_FORMAT: "❌",
  NOT_FOUND: "❌",
  PRIVATE: "🔒",
  EMPTY: "📭",
  FORBIDDEN: "⏳",
  NETWORK_ERROR: "🌐",
  API_ERROR: "❌",
};

const EXAMPLES = ["facebook/react", "vercel/next.js", "vuejs/core"];

export default function RepoErrorCard({ type = "API_ERROR", onRetry, onUseExample }) {
  const { t } = useI18n();
  const safeType = ERROR_ICONS[type] ? type : "API_ERROR";
  const icon = ERROR_ICONS[safeType];

  return (
    <div role="alert" className="animate-fade-in max-w-3xl mx-auto mb-8 p-5 rounded-xl panel border-danger/30">
      <div className="flex items-start gap-4">
        <div className="text-2xl leading-none" aria-hidden="true">{icon}</div>
        <div className="flex-1 min-w-0">
          <h3 className="text-base font-bold text-ink">{t(`repoError.${safeType}.title`)}</h3>
          <p className="text-sm text-ink-secondary mt-1">{t(`repoError.${safeType}.description`)}</p>

          <div className="mt-4 text-sm text-ink-secondary space-y-1">
            <p className="font-semibold text-ink">{t("repoError.checklistTitle")}</p>
            <p>• {t("repoError.checklist1")}</p>
            <p>• {t("repoError.checklist2")}</p>
            <p>• {t("repoError.checklist3")}</p>
          </div>

          <div className="mt-4">
            <p className="text-sm text-ink-secondary mb-2">{t("repoError.examplesTitle")}</p>
            <div className="flex flex-wrap gap-2">
              {EXAMPLES.map((repo) => (
                <button
                  key={repo}
                  type="button"
                  onClick={() => onUseExample?.(repo)}
                  className="btn-secondary font-mono"
                >
                  {repo}
                </button>
              ))}
            </div>
          </div>

          <button
            type="button"
            onClick={onRetry}
            className="btn-primary mt-5 text-xs"
          >
            {t("repoError.retry")}
          </button>
        </div>
      </div>
    </div>
  );
}
