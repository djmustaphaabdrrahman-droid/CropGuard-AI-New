import type { ReactElement } from "react";
import { useTranslation } from "react-i18next";
import { Radio, Thermometer, Droplets, Gauge, Wind } from "lucide-react";

interface SensorAvailabilityCardProps {
  detailed?: boolean;
}

const sensorCategories = [
  { key: "temperature", icon: Thermometer },
  { key: "humidity", icon: Droplets },
  { key: "soilMoisture", icon: Droplets },
  { key: "pressure", icon: Gauge },
  { key: "flowRate", icon: Gauge },
  { key: "windSpeed", icon: Wind },
  { key: "windDirection", icon: Wind },
];

export function SensorAvailabilityCard({
  detailed = false,
}: SensorAvailabilityCardProps): ReactElement {
  const { t } = useTranslation();

  if (!detailed) {
    return (
      <article className="summary-card">
        <div className="summary-card-top">
          <span className="summary-label">
            {t("dashboard.sensorAvailability")}
          </span>
          <Radio className="summary-symbol" size={16} aria-hidden="true" />
        </div>
        <div className="summary-value">{t("status.notConnected")}</div>
        <div className="summary-note">{t("sensors.noConnectedSensors")}</div>
      </article>
    );
  }

  return (
    <article className="panel">
      <div className="panel-heading">
        <div>
          <h2 className="panel-title">{t("sensors.title")}</h2>
          <p className="panel-subtitle">
            {t("sensors.availabilityDescription")}
          </p>
        </div>
        <span className="category-status">{t("status.notConnected")}</span>
      </div>
      <div className="panel-content">
        <div
          className="sensor-table"
          role="table"
          aria-label={t("sensors.title")}
        >
          <div className="sensor-table-head" role="row">
            <span role="columnheader">{t("sensors.category")}</span>
            <span role="columnheader">{t("sensors.availability")}</span>
            <span role="columnheader">{t("sensors.dataQuality")}</span>
            <span role="columnheader">{t("sensors.lastUpdate")}</span>
          </div>
          {sensorCategories.map(({ key, icon: Icon }) => (
            <div className="category-row sensor-table-row" key={key} role="row">
              <div className="sensor-table-cell sensor-name-cell" role="cell">
                <span className="sensor-cell-label">
                  {t("sensors.category")}
                </span>
                <span className="flex items-center gap-2">
                  <Icon
                    size={15}
                    strokeWidth={1.7}
                    className="text-primary-light"
                    aria-hidden="true"
                  />
                  <span className="category-name">{t(`sensors.${key}`)}</span>
                </span>
              </div>
              <div className="sensor-table-cell" role="cell">
                <span className="sensor-cell-label">
                  {t("sensors.availability")}
                </span>
                <span className="category-status">
                  {t("status.notConfigured")}
                </span>
              </div>
              <div className="sensor-table-cell" role="cell">
                <span className="sensor-cell-label">
                  {t("sensors.dataQuality")}
                </span>
                <span className="sensor-table-value">
                  {t("status.notEvaluated")}
                </span>
              </div>
              <div className="sensor-table-cell" role="cell">
                <span className="sensor-cell-label">
                  {t("sensors.lastUpdate")}
                </span>
                <span className="sensor-table-value">
                  {t("sensors.noReadings")}
                </span>
              </div>
            </div>
          ))}
        </div>
        <div className="notice notice-warning mt-3">
          <span>{t("sensors.missingDataNotice")}</span>
        </div>
      </div>
    </article>
  );
}
