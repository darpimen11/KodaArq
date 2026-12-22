import React, { useState } from "react";
import { useApiKeyManager } from "../hooks/useApiKeyManager";
import { useI18n } from "../useI18n";

export function ApiKeySettings() {
  const { hasApiKey, removeApiKey } = useApiKeyManager();
  const { t } = useI18n();
  const [confirming, setConfirming] = useState(false);

  if (!hasApiKey) return null;

  return (
    <div className="mt-3 animate-fade-in">
      {confirming ? (
        <div className="flex flex-col sm:flex-row sm:items-center gap-2 py-2 border-t border-line" role="group" aria-label={t("apiKey.settings.confirmTitle")}>
          <p className="text-sm text-ink-secondary flex-1">{t("apiKey.settings.confirm")}</p>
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
        <div className="flex items-center justify-between gap-3 py-2 border-t border-line">
          <p className="text-xs text-ink-muted">
            <span className="text-ink font-medium">{t("apiKey.settings.title")}</span>
            {" · "}
            {t("apiKey.settings.desc")}
          </p>
          <button
            type="button"
            onClick={() => setConfirming(true)}
            className="btn-secondary text-danger border-danger/30 hover:text-danger hover:border-danger/60 shrink-0"
          >
            {t("apiKey.settings.remove")}
          </button>
        </div>
      )}
    </div>
  );
}
