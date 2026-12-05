import type { ReactElement } from "react";
import { useTranslation } from "react-i18next";
import { Gauge } from "lucide-react";

export function SectorMonitoringCard(): ReactElement {
  const { t } = useTranslation();

  return (
    <article className="summary-card">
      <div className="summary-card-top">
        <span className="summary-label">
          {t("dashboard.pivotSystemStatus")}
        </span>
        <Gauge className="summary-symbol" size={16} aria-hidden="true" />
      </div>
      <div className="summary-value">{t("status.notConnected")}</div>
      <div className="summary-note">{t("dashboard.pivotUnavailable")}</div>
    </article>
  );
}
