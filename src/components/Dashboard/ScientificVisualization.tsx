import type { ReactElement } from "react";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { ExternalLink, Pause, Play } from "lucide-react";
import {
  clampSectorNumber,
  createSectorDefinitions,
  type SectorResolution,
} from "../../models/Sector";

const center = 200;
const fieldRadius = 164;

interface ScientificVisualizationProps {
  variant?: "full" | "preview";
  resolution?: SectorResolution;
  selectedSectorNumber?: number;
  onResolutionChange?: (resolution: SectorResolution) => void;
  onSectorSelect?: (sectorNumber: number) => void;
}

function polarPoint(
  radius: number,
  clockwiseFromNorth: number,
): [number, number] {
  const radians = ((clockwiseFromNorth - 90) * Math.PI) / 180;
  return [
    center + radius * Math.cos(radians),
    center + radius * Math.sin(radians),
  ];
}

export function ScientificVisualization({
  variant = "full",
  resolution: suppliedResolution,
  selectedSectorNumber: suppliedSelectedSectorNumber,
  onResolutionChange,
  onSectorSelect,
}: ScientificVisualizationProps): ReactElement {
  const { t } = useTranslation();
  const isPreview = variant === "preview";
  const [localResolution, setLocalResolution] = useState<SectorResolution>(8);
  const [localSelectedSectorNumber, setLocalSelectedSectorNumber] = useState(1);
  const [isSimulating, setIsSimulating] = useState(false);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);
  const resolution = suppliedResolution ?? localResolution;
  const selectedSectorNumber =
    suppliedSelectedSectorNumber ?? localSelectedSectorNumber;
  const sectors = createSectorDefinitions(resolution);
  const selectedSector =
    sectors[clampSectorNumber(selectedSectorNumber, resolution) - 1];

  useEffect(() => {
    if (typeof window.matchMedia !== "function") {
      return;
    }

    const motionPreference = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    );
    const updateMotionPreference = (): void => {
      setPrefersReducedMotion(motionPreference.matches);
      if (motionPreference.matches) {
        setIsSimulating(false);
      }
    };

    updateMotionPreference();
    motionPreference.addEventListener("change", updateMotionPreference);
    return (): void =>
      motionPreference.removeEventListener("change", updateMotionPreference);
  }, []);

  return (
    <article
      className={`panel visualization-panel sector-analysis-panel${isPreview ? " sector-analysis-preview" : ""}`}
      aria-label={isPreview ? t("dashboard.sectorPreviewTitle") : undefined}
    >
      <header className="panel-heading">
        <div>
          <h2 className="panel-title">
            {t(
              isPreview
                ? "dashboard.sectorPreviewTitle"
                : "sectorAnalysis.visualizationTitle",
            )}
          </h2>
          <p className="panel-subtitle">
            {t(
              isPreview
                ? "dashboard.sectorPreviewDescription"
                : "sectorAnalysis.subtitle",
            )}
          </p>
        </div>
        {isPreview ? (
          <a className="sector-preview-link" href="#sector-analysis">
            <span>{t("dashboard.openSectorAnalysis")}</span>
            <ExternalLink size={15} aria-hidden="true" />
          </a>
        ) : (
          <div className="sector-analysis-controls">
            <label
              className="sector-resolution-label"
              htmlFor="sector-resolution"
            >
              {t("sectorAnalysis.resolutionLabel")}
            </label>
            <select
              className="sector-resolution-select"
              id="sector-resolution"
              value={resolution}
              onChange={(event): void => {
                const nextResolution = Number(event.currentTarget.value);
                if (nextResolution === 8 || nextResolution === 16) {
                  const clampedSectorNumber = clampSectorNumber(
                    selectedSectorNumber,
                    nextResolution,
                  );
                  if (onResolutionChange) {
                    onResolutionChange(nextResolution);
                  } else {
                    setLocalResolution(nextResolution);
                  }
                  if (onSectorSelect) {
                    onSectorSelect(clampedSectorNumber);
                  } else {
                    setLocalSelectedSectorNumber(clampedSectorNumber);
                  }
                }
              }}
            >
              <option value={8}>
                {t("sectorAnalysis.resolutionOption", {
                  count: 8,
                  angle: 45,
                })}
              </option>
              <option value={16}>
                {t("sectorAnalysis.resolutionOption", {
                  count: 16,
                  angle: 22.5,
                })}
              </option>
            </select>
            <div className="pivot-simulation-control">
              <span className="pivot-simulation-label">
                {t("sectorAnalysis.simulation.label")}
              </span>
              <button
                className="pivot-simulation-button"
                type="button"
                aria-pressed={isSimulating}
                disabled={prefersReducedMotion}
                onClick={(): void => setIsSimulating((current) => !current)}
              >
                {isSimulating ? (
                  <Pause size={13} aria-hidden="true" />
                ) : (
                  <Play size={13} aria-hidden="true" />
                )}
                <span>
                  {prefersReducedMotion
                    ? t("sectorAnalysis.simulation.reducedMotion")
                    : t(
                        isSimulating
                          ? "sectorAnalysis.simulation.pause"
                          : "sectorAnalysis.simulation.play",
                      )}
                </span>
              </button>
            </div>
          </div>
        )}
      </header>

      <div className="sector-analysis-content">
        <svg
          className="sector-map-svg"
          viewBox="0 0 400 400"
          role={isPreview ? "img" : "group"}
          aria-label={t(
            isPreview
              ? "dashboard.sectorPreviewDiagramLabel"
              : "sectorAnalysis.fieldDiagramLabel",
            { count: resolution },
          )}
        >
          <circle
            cx={center}
            cy={center}
            r={fieldRadius}
            className="sector-map-field"
          />
          {[1, 2, 3].map((index) => (
            <circle
              key={`ring-${index}`}
              cx={center}
              cy={center}
              r={fieldRadius * (index / 4)}
              className="sector-map-ring"
            />
          ))}
          {sectors.map((sector) => {
            const start = polarPoint(fieldRadius, sector.startAngleDegrees);
            const end = polarPoint(fieldRadius, sector.endAngleDegrees);
            const label = polarPoint(
              126,
              (sector.startAngleDegrees + sector.endAngleDegrees) / 2,
            );
            const sectorNumber = sector.number;
            const formattedSectorNumber = String(sectorNumber).padStart(2, "0");
            const isSelected = !isPreview && selectedSector.id === sector.id;

            return (
              <g
                key={sector.id}
                className={`sector-map-sector${isPreview ? " sector-map-sector-preview" : ""}`}
                role={isPreview ? undefined : "button"}
                tabIndex={isPreview ? undefined : 0}
                aria-pressed={isPreview ? undefined : isSelected}
                aria-label={
                  isPreview
                    ? undefined
                    : t("sectorAnalysis.selectSector", {
                        value: formattedSectorNumber,
                      })
                }
                onClick={
                  isPreview
                    ? undefined
                    : (): void => {
                        if (onSectorSelect) {
                          onSectorSelect(sectorNumber);
                        } else {
                          setLocalSelectedSectorNumber(sectorNumber);
                        }
                      }
                }
                onKeyDown={
                  isPreview
                    ? undefined
                    : (event): void => {
                        if (event.key === "Enter" || event.key === " ") {
                          event.preventDefault();
                          if (onSectorSelect) {
                            onSectorSelect(sectorNumber);
                          } else {
                            setLocalSelectedSectorNumber(sectorNumber);
                          }
                        }
                      }
                }
              >
                <path
                  d={`M ${center} ${center} L ${start[0]} ${start[1]} A ${fieldRadius} ${fieldRadius} 0 0 1 ${end[0]} ${end[1]} Z`}
                  className={`sector-map-shape${isSelected ? " selected" : ""}`}
                />
                <text
                  x={label[0]}
                  y={label[1]}
                  textAnchor="middle"
                  dominantBaseline="middle"
                  className={`sector-map-label${isSelected ? " selected" : ""}`}
                  direction="ltr"
                >
                  {formattedSectorNumber}
                </text>
              </g>
            );
          })}
          <g
            className={`sector-map-reference-arm${isSimulating ? " is-simulating" : ""}`}
            aria-hidden="true"
          >
            <path
              d="M 200 36 A 164 164 0 0 1 315.9 84.1"
              className="sector-map-sweep"
            />
            <line
              x1={center}
              y1={center}
              x2={center}
              y2={center - fieldRadius}
            />
            {[38, 68, 98, 128, 158].map((distance) => (
              <circle key={distance} cx={center} cy={center - distance} r="3" />
            ))}
            <circle cx={center} cy={center - fieldRadius} r="4" />
          </g>
          <circle cx={center} cy={center} r="8" className="sector-map-pivot" />
          <circle
            cx={center}
            cy={center}
            r="2"
            className="sector-map-pivot-core"
          />
        </svg>

        <div className="sector-analysis-sidebar">
          {isPreview ? (
            <section
              className="sector-preview-status"
              aria-label={t("sectorAnalysis.detailsTitle")}
            >
              <p className="sector-preview-selected">
                {t("dashboard.sectorPreviewLayout", { count: resolution })}
              </p>
              <div className="sector-preview-state">
                <span>{t("sectorAnalysis.observationStatus")}</span>
                <strong>{t("sectorAnalysis.noObservation")}</strong>
              </div>
              <p>{t("sectorAnalysis.missingDataNotice")}</p>
            </section>
          ) : (
            <section
              className="sector-details-panel"
              aria-labelledby="sector-details-title"
            >
              <div className="sector-details-heading">
                <div>
                  <h3
                    className="sector-details-title"
                    id="sector-details-title"
                  >
                    {t("sectorAnalysis.detailsTitle")}
                  </h3>
                  <p className="sector-details-sector">
                    {t("sectors.sectorNumber", {
                      value: String(selectedSector.number).padStart(2, "0"),
                    })}
                  </p>
                </div>
              </div>
              <dl className="sector-details-list">
                <div className="sector-detail-row">
                  <dt>{t("sectorAnalysis.sectorIdentifier")}</dt>
                  <dd dir="ltr">{selectedSector.id}</dd>
                </div>
                <div className="sector-detail-row">
                  <dt>{t("sectorAnalysis.observationStatus")}</dt>
                  <dd className="sector-detail-status">
                    {t("sectorAnalysis.noObservation")}
                  </dd>
                </div>
                <div className="sector-detail-row">
                  <dt>{t("sectorAnalysis.dataAvailability")}</dt>
                  <dd className="sector-detail-status">
                    {t("sectorAnalysis.insufficientData")}
                  </dd>
                </div>
                <div className="sector-detail-row">
                  <dt>{t("sectorAnalysis.dataProvenance")}</dt>
                  <dd>{t("sectorAnalysis.noDataSource")}</dd>
                </div>
                <div className="sector-detail-row">
                  <dt>{t("sectorAnalysis.analysisStatus")}</dt>
                  <dd className="sector-detail-status">
                    {t("sectorAnalysis.analysisUnavailable")}
                  </dd>
                </div>
                <div className="sector-detail-row">
                  <dt>{t("sectorAnalysis.relativeLocation")}</dt>
                  <dd>
                    {t("sectorAnalysis.relativeLocationValue", {
                      value: String(selectedSector.number).padStart(2, "0"),
                      start: selectedSector.startAngleDegrees,
                      end: selectedSector.endAngleDegrees,
                    })}
                  </dd>
                </div>
              </dl>
            </section>
          )}

          <section
            className="sector-legend"
            aria-label={t("sectorAnalysis.legendTitle")}
          >
            <h3 className="sector-legend-title">
              {t("sectorAnalysis.legendTitle")}
            </h3>
            <div className="sector-legend-row">
              <span className="sector-legend-swatch" aria-hidden="true" />
              <span>{t("sectorAnalysis.sectorBoundaryLegend")}</span>
            </div>
            <div className="sector-legend-row">
              <span
                className="sector-legend-swatch selected"
                aria-hidden="true"
              />
              <span>{t("sectorAnalysis.selectedSectorLegend")}</span>
            </div>
            <div className="sector-legend-row">
              <span className="sector-legend-swatch pivot" aria-hidden="true" />
              <span>{t("visualization.pivotCenter")}</span>
            </div>
          </section>

          <div className="sector-analysis-notice">
            <p>{t("sectorAnalysis.missingDataNotice")}</p>
            <p>{t("sectorAnalysis.decisionNotice")}</p>
          </div>
        </div>
      </div>
    </article>
  );
}
