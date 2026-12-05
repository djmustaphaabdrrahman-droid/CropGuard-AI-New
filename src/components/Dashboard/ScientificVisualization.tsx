import type { ReactElement } from "react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import {
  clampSectorNumber,
  createSectorDefinitions,
  type SectorResolution,
} from "../../models/Sector";

const center = 200;
const fieldRadius = 164;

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

export function ScientificVisualization(): ReactElement {
  const { t } = useTranslation();
  const [resolution, setResolution] = useState<SectorResolution>(8);
  const [selectedSectorNumber, setSelectedSectorNumber] = useState(1);
  const sectors = createSectorDefinitions(resolution);
  const selectedSector =
    sectors[clampSectorNumber(selectedSectorNumber, resolution) - 1];

  return (
    <article className="panel visualization-panel sector-analysis-panel mt-4">
      <header className="panel-heading">
        <div>
          <h2 className="panel-title">{t("sectorAnalysis.title")}</h2>
          <p className="panel-subtitle">{t("sectorAnalysis.subtitle")}</p>
        </div>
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
                setSelectedSectorNumber((current) =>
                  clampSectorNumber(current, nextResolution),
                );
                setResolution(nextResolution);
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
        </div>
      </header>

      <div className="sector-analysis-content">
        <svg
          className="sector-map-svg"
          viewBox="0 0 400 400"
          role="group"
          aria-label={t("sectorAnalysis.fieldDiagramLabel", {
            count: resolution,
          })}
        >
          <circle
            cx={center}
            cy={center}
            r={fieldRadius}
            className="sector-map-field"
          />
          {sectors.map((sector) => {
            const start = polarPoint(fieldRadius, sector.startAngleDegrees);
            const end = polarPoint(fieldRadius, sector.endAngleDegrees);
            const label = polarPoint(
              126,
              (sector.startAngleDegrees + sector.endAngleDegrees) / 2,
            );
            const sectorNumber = sector.number;
            const formattedSectorNumber = String(sectorNumber).padStart(2, "0");
            const isSelected = selectedSector.id === sector.id;

            return (
              <g
                key={sector.id}
                className="sector-map-sector"
                role="button"
                tabIndex={0}
                aria-pressed={isSelected}
                aria-label={t("sectorAnalysis.selectSector", {
                  value: formattedSectorNumber,
                })}
                onClick={(): void => setSelectedSectorNumber(sectorNumber)}
                onKeyDown={(event): void => {
                  if (event.key === "Enter" || event.key === " ") {
                    event.preventDefault();
                    setSelectedSectorNumber(sectorNumber);
                  }
                }}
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
                  className="sector-map-label"
                  direction="ltr"
                >
                  {formattedSectorNumber}
                </text>
              </g>
            );
          })}
          {[1, 2, 3].map((index) => (
            <circle
              key={`ring-${index}`}
              cx={center}
              cy={center}
              r={fieldRadius * (index / 4)}
              className="sector-map-ring"
            />
          ))}
          <g
            className="sector-map-reference-arm"
            transform={`rotate(24 ${center} ${center})`}
            aria-hidden="true"
          >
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
          <section
            className="sector-details-panel"
            aria-labelledby="sector-details-title"
          >
            <div className="sector-details-heading">
              <div>
                <h3 className="sector-details-title" id="sector-details-title">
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
                <dd>{t("sectorAnalysis.noObservation")}</dd>
              </div>
              <div className="sector-detail-row">
                <dt>{t("sectorAnalysis.dataAvailability")}</dt>
                <dd>{t("sectorAnalysis.insufficientData")}</dd>
              </div>
              <div className="sector-detail-row">
                <dt>{t("sectorAnalysis.dataProvenance")}</dt>
                <dd>{t("sectorAnalysis.noDataSource")}</dd>
              </div>
              <div className="sector-detail-row">
                <dt>{t("sectorAnalysis.analysisStatus")}</dt>
                <dd>{t("sectorAnalysis.analysisUnavailable")}</dd>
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

          <section
            className="sector-legend"
            aria-label={t("sectorAnalysis.legendTitle")}
          >
            <h3 className="sector-legend-title">
              {t("sectorAnalysis.legendTitle")}
            </h3>
            <div className="sector-legend-row">
              <span className="sector-legend-swatch" aria-hidden="true" />
              <span>{t("visualization.fieldSectors")}</span>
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
