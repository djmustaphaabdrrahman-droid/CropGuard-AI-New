import type { ReactElement } from "react";
import { useTranslation } from "react-i18next";
import { Database } from "lucide-react";
import type { SensorInput } from "../../models/SensorInput";

interface DataQualityCardProps {
  detailed?: boolean;
  sensorInputs?: readonly SensorInput[];
}

export function DataQualityCard({
  detailed = false,
  sensorInputs = [],
}: DataQualityCardProps): ReactElement {
  const { t, i18n } = useTranslation();
  const counts = {
    received: sensorInputs.filter(
      (input) => input.availabilityStatus === "received",
    ).length,
    unavailable: sensorInputs.filter(
      (input) => input.availabilityStatus === "unavailable",
    ).length,
    missing: sensorInputs.filter(
      (input) => input.availabilityStatus === "missing",
    ).length,
    invalid: sensorInputs.filter(
      (input) =>
        input.availabilityStatus === "received" &&
        input.validityStatus === "invalid",
    ).length,
    unassessed: sensorInputs.filter(
      (input) =>
        input.availabilityStatus === "received" &&
        input.validityStatus === "unassessed",
    ).length,
  };

  if (!detailed) {
    return (
      <article className="summary-card">
        <div className="summary-card-top">
          <span className="summary-label">{t("dataQuality.title")}</span>
          <Database className="summary-symbol" size={16} aria-hidden="true" />
        </div>
        <div className="summary-value">{t("status.notEvaluated")}</div>
        <div className="summary-note">
          {sensorInputs.length > 0
            ? t("dataQuality.suppliedRecords", { count: sensorInputs.length })
            : t("dashboard.qualityUnavailable")}
        </div>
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
        <p className="data-state-copy">
          {sensorInputs.length > 0
            ? t("dataQuality.suppliedRecords", { count: sensorInputs.length })
            : t("dataQuality.noMeasurements")}
        </p>
      </div>
      {sensorInputs.length > 0 && (
        <dl className="data-quality-states">
          {(
            [
              "received",
              "unavailable",
              "missing",
              "invalid",
              "unassessed",
            ] as const
          ).map((state) => (
            <div key={state}>
              <dt>{t(`dataQuality.states.${state}`)}</dt>
              <dd>
                {new Intl.NumberFormat(i18n.language).format(counts[state])}
              </dd>
            </div>
          ))}
        </dl>
      )}
      <div className="px-4 pb-4">
        <div className="notice">{t("dataQuality.qualityNotice")}</div>
      </div>
    </article>
  );
}
