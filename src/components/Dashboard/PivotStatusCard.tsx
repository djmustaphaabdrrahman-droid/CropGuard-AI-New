import type { ReactElement } from "react";
import { useTranslation } from "react-i18next";
import { Sprout } from "lucide-react";

export function PivotStatusCard(): ReactElement {
  const { t } = useTranslation();

  return (
    <article className="summary-card">
      <div className="summary-card-top">
        <span className="summary-label">{t("dashboard.fieldMonitoring")}</span>
        <Sprout className="summary-symbol" size={16} aria-hidden="true" />
      </div>
      <div className="summary-value">{t("status.notConfigured")}</div>
      <div className="summary-note">{t("dashboard.fieldUnavailable")}</div>
    </article>
  );
}
