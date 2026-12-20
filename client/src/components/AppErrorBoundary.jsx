import React from "react";
import { STORAGE } from "../brand.js";
import { translations } from "../i18n-context.js";

function getCopy() {
  let lang = "en";
  try {
    const stored = localStorage.getItem(STORAGE.lang);
    if (stored === "pt" || stored === "en") lang = stored;
  } catch {
    // Ignore storage failures
  }
  const t = (key) => translations[lang]?.[key] ?? translations.en[key] ?? key;
  return { t };
}

export class AppErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch() {
    // Avoid logging user data or provider details.
  }

  handleReload = () => {
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      const { t } = getCopy();
      return (
        <main className="min-h-screen bg-surface flex items-center justify-center px-4">
          <div role="alert" className="max-w-lg w-full p-6 rounded-2xl border border-warning/20 bg-warning/[0.06] text-center">
            <h1 className="text-lg font-semibold text-text mb-2">{t("errorBoundary.title")}</h1>
            <p className="text-sm text-text-muted mb-5">{t("errorBoundary.desc")}</p>
            <button
              type="button"
              onClick={this.handleReload}
              className="min-h-[44px] px-4 py-2 rounded-lg bg-primary-dark text-white text-sm font-semibold hover:bg-primary transition-colors cursor-pointer"
            >
              {t("errorBoundary.reload")}
            </button>
          </div>
        </main>
      );
    }

    return this.props.children;
  }
}
