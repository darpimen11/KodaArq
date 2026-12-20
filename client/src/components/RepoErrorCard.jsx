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
    <div role="alert" className="animate-fade-in max-w-3xl mx-auto mb-8 p-5 rounded-[1.6rem] bg-danger/[0.08] border border-danger/20 backdrop-blur-sm">
      <div className="flex items-start gap-4">
        <div className="text-3xl leading-none" aria-hidden="true">{icon}</div>
        <div className="flex-1">
          <h3 className="text-base font-bold text-text">{t(`repoError.${safeType}.title`)}</h3>
          <p className="text-sm text-text-muted mt-1">{t(`repoError.${safeType}.description`)}</p>

          <div className="mt-4 text-xs text-text-muted space-y-1">
            <p className="font-semibold text-text">{t("repoError.checklistTitle")}</p>
            <p>• {t("repoError.checklist1")}</p>
            <p>• {t("repoError.checklist2")}</p>
            <p>• {t("repoError.checklist3")}</p>
          </div>

          <div className="mt-4">
            <p className="text-xs text-text-muted mb-2">{t("repoError.examplesTitle")}</p>
            <div className="flex flex-wrap gap-2">
              {EXAMPLES.map((repo) => (
                <button
                  key={repo}
                  type="button"
                  onClick={() => onUseExample?.(repo)}
                  className="min-h-[44px] px-3 py-2 rounded-lg text-xs bg-white/[0.05] border border-white/[0.08] text-text-muted hover:text-text hover:border-primary/30 transition-all cursor-pointer"
                >
                  {repo}
                </button>
              ))}
            </div>
          </div>

          <button
            type="button"
            onClick={onRetry}
            className="mt-5 min-h-[44px] px-4 py-2 rounded-lg text-xs font-semibold bg-primary/15 border border-primary/25 text-primary-light hover:bg-primary/25 transition-all cursor-pointer"
          >
            {t("repoError.retry")}
          </button>
        </div>
      </div>
    </div>
  );
}
