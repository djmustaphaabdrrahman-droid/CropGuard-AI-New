import type { ReactElement } from "react";
import { useTranslation } from "react-i18next";
import {
  AlertTriangle,
  BrainCircuit,
  Database,
  FlaskConical,
  LockKeyhole,
  Radio,
  ShieldAlert,
} from "lucide-react";

const sectorIllustrations = [48, 72, 58, 84];

export function AnalysisSection(): ReactElement {
  const { t } = useTranslation();

  return (
    <section className="mt-4 space-y-4 section-anchor" id="data-analysis">
      <div className="dashboard-grid">
        <article className="panel">
          <div className="panel-heading">
            <div>
              <h2 className="panel-title">{t("analysis.trendTitle")}</h2>
              <p className="panel-subtitle">{t("analysis.trendDescription")}</p>
            </div>
            <span className="demo-badge">
              {t("visualization.simulatedData")}
            </span>
          </div>
          <div className="panel-content">
            <div className="notice mb-3">
              {t("analysis.syntheticChartNotice")}
            </div>
            <div className="chart-wrap">
              <svg
                className="chart"
                viewBox="0 0 480 190"
                role="img"
                aria-label={t("analysis.chartAccessibleLabel")}
              >
                {[28, 62, 96, 130, 164].map((y) => (
                  <g key={y}>
                    <line
                      className="chart-grid"
                      x1="42"
                      y1={y}
                      x2="462"
                      y2={y}
                    />
                    <text className="chart-label" x="5" y={y + 3}>
                      {100 - ((y - 28) / 136) * 100}
                    </text>
                  </g>
                ))}
                <path
                  className="chart-line-a"
                  d="M 48 122 C 92 116, 104 74, 148 83 S 205 123, 250 92 S 312 77, 350 88 S 410 55, 456 61"
                />
                <path
                  className="chart-line-b"
                  d="M 48 92 C 90 101, 105 112, 148 105 S 206 74, 250 100 S 310 118, 350 106 S 411 119, 456 98"
                />
                {[
                  ["1", 48],
                  ["2", 150],
                  ["3", 252],
                  ["4", 354],
                  ["5", 456],
                ].map(([label, x]) => (
                  <text
                    className="chart-label"
                    key={label}
                    x={x}
                    y="183"
                    textAnchor="middle"
                  >
                    {t("analysis.samplePoint", { value: label })}
                  </text>
                ))}
              </svg>
            </div>
            <div className="flex flex-wrap gap-4 mt-2">
              <div className="legend-row">
                <span className="legend-swatch center" aria-hidden="true" />
                {t("analysis.syntheticSeries", { value: "A" })}
              </div>
              <div className="legend-row">
                <span
                  className="legend-swatch arm"
                  style={{ backgroundColor: "#8299a5" }}
                  aria-hidden="true"
                />
                {t("analysis.syntheticSeries", { value: "B" })}
              </div>
            </div>
          </div>
        </article>

        <article className="panel">
          <div className="panel-heading">
            <div>
              <h2 className="panel-title">{t("analysis.sectorComparison")}</h2>
              <p className="panel-subtitle">
                {t("analysis.sectorComparisonDescription")}
              </p>
            </div>
            <span className="demo-badge">
              {t("visualization.simulatedData")}
            </span>
          </div>
          <div className="panel-content">
            <div className="notice mb-3">
              {t("analysis.syntheticChartNotice")}
            </div>
            <div
              className="chart-comparison"
              role="img"
              aria-label={t("analysis.sectorChartAccessibleLabel")}
            >
              {sectorIllustrations.map((value, index) => (
                <div className="comparison-row" key={index}>
                  <span>{t("sectors.sectorNumber", { value: index + 1 })}</span>
                  <div className="comparison-track">
                    <div
                      className="comparison-fill"
                      style={{ width: `${value}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
            <p className="text-[10px] text-text-muted mt-4">
              {t("analysis.illustrativeIndex")}
            </p>
          </div>
        </article>
      </div>

      <article className="panel section-anchor" id="decision-support">
        <div className="panel-heading">
          <div>
            <h2 className="panel-title">{t("navigation.decisions")}</h2>
            <p className="panel-subtitle">{t("decisionSupport.subtitle")}</p>
          </div>
          <span className="demo-badge">{t("status.unavailable")}</span>
        </div>
        <div className="panel-content">
          <div className="notice notice-warning">
            <BrainCircuit
              size={16}
              className="flex-shrink-0"
              aria-hidden="true"
            />
            <span>{t("decisionSupport.unavailable")}</span>
          </div>
          <p className="data-state-copy mt-3">
            {t("decisionSupport.safetyNotice")}
          </p>
        </div>
      </article>

      <article className="panel">
        <div className="panel-heading">
          <div>
            <h2 className="panel-title">{t("limitations.title")}</h2>
            <p className="panel-subtitle">{t("limitations.subtitle")}</p>
          </div>
          <AlertTriangle
            size={17}
            className="text-warning"
            aria-hidden="true"
          />
        </div>
        <div className="panel-content">
          <div className="limitation-grid">
            {[
              { key: "synthetic", icon: FlaskConical },
              { key: "sensors", icon: Radio },
              { key: "model", icon: Database },
              { key: "prescription", icon: ShieldAlert },
              { key: "control", icon: LockKeyhole },
            ].map(({ key, icon: Icon }) => (
              <div className="limitation-item" key={key}>
                <div className="limitation-heading">
                  <Icon
                    size={14}
                    className="text-primary-light"
                    aria-hidden="true"
                  />
                  {t(`limitations.${key}.title`)}
                </div>
                <p className="limitation-copy">
                  {t(`limitations.${key}.description`)}
                </p>
              </div>
            ))}
          </div>
        </div>
      </article>
    </section>
  );
}
