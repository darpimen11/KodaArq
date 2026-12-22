import React, { useState } from "react";
import { useApiKeyManager } from "../hooks/useApiKeyManager";
import { useI18n } from "../useI18n";

export function ApiKeySettings() {
  const { hasApiKey, removeApiKey } = useApiKeyManager();
  const { t } = useI18n();
  const [confirming, setConfirming] = useState(false);

  if (!hasApiKey) return null;

  return (
    <div className="max-w-4xl lg:max-w-5xl mx-auto mb-8 animate-fade-in">
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 p-5 rounded-2xl panel">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 bg-soft rounded-xl flex items-center justify-center border border-line text-struct shrink-0">
            <svg className="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M21 2l-2 2m-7.61 7.61a5.5 5.5 0 1 1-7.778 7.778 5.5 5.5 0 0 1 7.777-7.777zm0 0L15.5 7.5m0 0l3 3L22 7l-3-3L15.5 7.5z" />
            </svg>
          </div>
          <div>
            <h3 className="text-sm font-semibold text-ink">{t("apiKey.settings.title")}</h3>
            <p className="text-xs text-ink-muted mt-0.5">{t("apiKey.settings.desc")}</p>
          </div>
        </div>

        {confirming ? (
          <div className="w-full sm:w-auto flex flex-col sm:flex-row items-center gap-2" role="group" aria-label={t("apiKey.settings.confirmTitle")}>
            <p className="text-xs text-ink-muted sm:max-w-[220px]">{t("apiKey.settings.confirm")}</p>
            <div className="flex gap-2 shrink-0">
              <button
                type="button"
                onClick={() => {
                  removeApiKey();
                  setConfirming(false);
                }}
                className="btn-secondary text-danger border-danger/30 hover:text-danger hover:border-danger/60"
              >
                {t("apiKey.settings.confirmRemove")}
              </button>
              <button
                type="button"
                onClick={() => setConfirming(false)}
                className="btn-secondary"
              >
                {t("apiKey.settings.cancel")}
              </button>
            </div>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setConfirming(true)}
            className="w-full sm:w-auto btn-secondary text-danger border-danger/30 hover:text-danger hover:border-danger/60"
          >
            {t("apiKey.settings.remove")}
          </button>
        )}
      </div>
    </div>
  );
}
