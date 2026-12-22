import type { CSSProperties, ReactElement } from "react";
import { useTranslation } from "react-i18next";
import {
  ArrowUpRight,
  Database,
  FileStack,
  Radio,
  ScanLine,
} from "lucide-react";
import { ScientificVisualization } from "./ScientificVisualization";
import type { SectorResolution } from "../../models/Sector";
import type { AcquisitionRecords } from "../../store/acquisitionRecords";
import { demoScenario } from "../../demo/demoScenario";

interface DashboardOverviewProps {
  readonly records: AcquisitionRecords;
  readonly demoMode: boolean;
  readonly sectorResolution: SectorResolution;
  readonly selectedSectorNumber: number;
  readonly sectionId?: string;
}

export function DashboardOverview({
  records,
  demoMode,
  sectorResolution,
  selectedSectorNumber,
  sectionId = "overview",
}: DashboardOverviewProps): ReactElement {
  const { t, i18n } = useTranslation();
  const numberFormat = new Intl.NumberFormat(i18n.language);
  const recordMetrics = [
    {
      label: t("dashboard.metrics.events"),
      value: records.acquisitionEvents.length,
      icon: Radio,
      href: "#acquisition",
    },
    {
      label: t("dashboard.metrics.inputs"),
      value: records.sensorInputs.length,
      icon: ScanLine,
      href: "#sensor-monitoring",
    },
    {
      label: t("dashboard.metrics.inputSets"),
      value: records.sampleInputSets.length,
      icon: FileStack,
      href: "#data-analysis",
    },
    {
      label: t("dashboard.metrics.datasets"),
      value: records.datasets.length,
      icon: Database,
      href: "#data-analysis",
    },
  ];

  return (
    <div className="command-dashboard" id={sectionId}>
      <header className="dashboard-hero">
        <div className="dashboard-hero-copy">
          <p className="eyebrow">{t("dashboard.eyebrow")}</p>
          <h1 className="page-title">
            {t(
              sectionId === "field-monitoring"
                ? "navigation.field"
                : "dashboard.title",
            )}
          </h1>
          <p className="page-description">{t("dashboard.subtitle")}</p>
          <div className="dashboard-hero-actions">
            <a className="dashboard-primary-action" href="#sector-analysis">
              <span>{t("dashboard.openSectorAnalysis")}</span>
              <ArrowUpRight size={16} aria-hidden="true" />
            </a>
            <a className="dashboard-secondary-action" href="#data-analysis">
              {t("navigation.analysis")}
            </a>
          </div>
        </div>
        <section
          className={`dashboard-session-readout${demoMode ? " is-demo" : ""}`}
        >
          <span className="readout-label">
            {t(
              demoMode ? "demo.activeTitle" : "dashboard.sessionReadout.label",
            )}
          </span>
          <strong>
            {demoMode
              ? t("demo.synthetic")
              : t("dashboard.sessionReadout.sessionOnly")}
          </strong>
          <span>{t("dashboard.sessionReadout.disclaimer")}</span>
          <span className="readout-divider" aria-hidden="true" />
          <span className="readout-label">
            {t("dashboard.sessionReadout.sectorResolution")}
          </span>
          <strong>
            {t("dashboard.sessionReadout.sectors", {
              count: sectorResolution,
            })}
          </strong>
        </section>
      </header>

      <section
        className="dashboard-record-manifest"
        aria-label={t("dashboard.monitoringSummary")}
        role="region"
      >
        {recordMetrics.map(({ label, value, icon: Icon, href }, index) => (
          <a
            className="manifest-metric"
            href={href}
            key={label}
            style={{ "--metric-index": index } as CSSProperties}
          >
            <span className="manifest-metric-icon">
              <Icon size={16} strokeWidth={1.7} aria-hidden="true" />
            </span>
            <span className="manifest-metric-value">
              {numberFormat.format(value)}
            </span>
            <span className="manifest-metric-label">{label}</span>
          </a>
        ))}
      </section>

      <section className="dashboard-workbench">
        <div className="dashboard-field-workspace">
          <div className="dashboard-section-heading">
            <div>
              <p className="eyebrow">{t("dashboard.fieldKicker")}</p>
              <h2>{t("dashboard.fieldTitle")}</h2>
            </div>
            <span className="dashboard-neutral-state">
              {t("status.noPhysicalControl")}
            </span>
          </div>
          <ScientificVisualization
            variant="preview"
            resolution={sectorResolution}
            selectedSectorNumber={selectedSectorNumber}
          />
        </div>

        <aside className="dashboard-evidence-rail">
          <div className="dashboard-section-heading">
            <div>
              <p className="eyebrow">{t("dashboard.evidenceKicker")}</p>
              <h2>{t("dashboard.evidenceTitle")}</h2>
            </div>
          </div>
          {demoMode ? (
            <div className="demo-visual-stack">
              <figure className="demo-visual-card">
                <div className="demo-visual-image">
                  <img
                    src="/demo/rgb-illustration.svg"
                    alt={t("dashboard.demoVisual.rgbAlt")}
                  />
                  {demoScenario.detectionRuns[0]?.detectionResult
                    ?.executionStatus === "completed" &&
                    demoScenario.detectionRuns[0].detectionResult.candidates.map(
                      (candidate) => (
                        <span
                          key={candidate.candidateId}
                          className="demo-candidate-box"
                          aria-hidden="true"
                          style={{
                            left: `${candidate.boundingBox.x * 100}%`,
                            top: `${candidate.boundingBox.y * 100}%`,
                            width: `${candidate.boundingBox.width * 100}%`,
                            height: `${candidate.boundingBox.height * 100}%`,
                          }}
                        >
                          <span>
                            {t("dashboard.demoVisual.candidate", {
                              candidate: candidate.candidateId
                                .slice(-1)
                                .toUpperCase(),
                            })}
                          </span>
                        </span>
                      ),
                    )}
                  <span className="demo-visual-stamp">
                    {t("demo.synthetic")}
                  </span>
                </div>
                <figcaption>
                  <strong>{t("dashboard.demoVisual.rgbTitle")}</strong>
                  <span>{t("dashboard.demoVisual.rgbDescription")}</span>
                </figcaption>
              </figure>
              <figure className="demo-visual-card demo-thermal-card">
                <div className="demo-visual-image">
                  <img
                    src="/demo/thermal-illustration.svg"
                    alt={t("dashboard.demoVisual.thermalAlt")}
                  />
                  <span className="demo-visual-stamp">
                    {t("demo.synthetic")}
                  </span>
                </div>
                <figcaption>
                  <strong>{t("dashboard.demoVisual.thermalTitle")}</strong>
                  <span>{t("dashboard.demoVisual.thermalDescription")}</span>
                </figcaption>
              </figure>
              <p className="dashboard-evidence-caveat">
                {t("dashboard.demoVisual.caveat")}
              </p>
            </div>
          ) : records.sensorInputs.length > 0 ? (
            <div className="dashboard-evidence-empty">
              <Radio size={19} aria-hidden="true" />
              <strong>{t("dashboard.evidenceSupplied")}</strong>
              <p>{t("dashboard.evidenceReferenceOnly")}</p>
            </div>
          ) : (
            <div className="dashboard-evidence-empty">
              <Database size={19} aria-hidden="true" />
              <strong>{t("dashboard.dataStatusUnavailable")}</strong>
              <p>{t("dashboard.dataStatusBoundary")}</p>
            </div>
          )}
        </aside>
      </section>
    </div>
  );
}
