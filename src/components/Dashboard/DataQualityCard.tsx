import type { ReactElement } from "react";
import { useTranslation } from "react-i18next";
import { Database } from "lucide-react";

interface DataQualityCardProps {
  detailed?: boolean;
}

export function DataQualityCard({
  detailed = false,
}: DataQualityCardProps): ReactElement {
  const { t } = useTranslation();

  if (!detailed) {
    return (
      <article className="summary-card">
        <div className="summary-card-top">
          <span className="summary-label">{t("dataQuality.title")}</span>
          <Database className="summary-symbol" size={16} aria-hidden="true" />
        </div>
        <div className="summary-value">{t("status.notEvaluated")}</div>
        <div className="summary-note">{t("dashboard.qualityUnavailable")}</div>
      </article>
    );
  }

  return (
    <article className="panel">
      <div className="panel-heading">
        <div>
          <h2 className="panel-title">{t("dataQuality.title")}</h2>
          <p className="panel-subtitle">{t("dataQuality.description")}</p>
        </div>
      </div>
      <div className="data-state">
        <Database
          size={22}
          strokeWidth={1.6}
          className="text-primary-light"
          aria-hidden="true"
        />
        <div className="data-state-title">{t("status.notEvaluated")}</div>
        <p className="data-state-copy">{t("dataQuality.noMeasurements")}</p>
      </div>
      <div className="px-4 pb-4">
        <div className="notice">{t("dataQuality.qualityNotice")}</div>
      </div>
    </article>
  );
}
