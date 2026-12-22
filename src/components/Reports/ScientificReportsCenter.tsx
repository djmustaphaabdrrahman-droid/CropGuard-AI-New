import { useState } from "react";
import type { ReactElement } from "react";
import { useTranslation } from "react-i18next";
import {
  ClipboardList,
  FileText,
  Printer,
  ShieldAlert,
  Thermometer,
} from "lucide-react";
import type { AcquisitionEvent } from "../../models/AcquisitionEvent";
import type { AcquisitionEventInput } from "../../models/AcquisitionEventInput";
import type { DetectionPipelineRun } from "../../models/Detection";
import type {
  DetectionMetrics,
  MetricState,
} from "../../models/DetectionMetrics";
import type { GroundTruthAnnotationSet } from "../../models/GroundTruthAnnotation";
import type { ModelEvaluationRun } from "../../models/ModelEvaluation";
import type { MultimodalDataset } from "../../models/MultimodalDataset";
import type { DatasetReferenceResolutionReport } from "../../models/ReferenceResolver";
import type { SampleInputSet } from "../../models/SampleInputSet";
import type { SensorInput } from "../../models/SensorInput";

export interface ScientificReportsCenterProps {
  readonly datasets?: readonly MultimodalDataset[];
  readonly acquisitionEvents?: readonly AcquisitionEvent[];
  readonly acquisitionEventInputs?: readonly AcquisitionEventInput[];
  readonly sampleInputSets?: readonly SampleInputSet[];
  readonly sensorInputs?: readonly SensorInput[];
  readonly annotationSets?: readonly GroundTruthAnnotationSet[];
  readonly detectionRuns?: readonly DetectionPipelineRun[];
  readonly modelEvaluations?: readonly ModelEvaluationRun[];
  readonly detectionMetrics?: readonly DetectionMetrics[];
  readonly referenceReports?: readonly DatasetReferenceResolutionReport[];
  readonly demoMode?: boolean;
}

const reportSections = [
  "overview",
  "acquisition",
  "analysis",
  "thermal",
  "evidence",
] as const;

type ReportSection = (typeof reportSections)[number];

function metricText(
  metric: MetricState | undefined,
  formatNumber: (value: number) => string,
  translate: (key: string, options?: Record<string, unknown>) => string,
): string {
  if (!metric) {
    return translate("reports.analysis.notSupplied");
  }
  if (metric.status === "calculated") {
    return formatNumber(metric.value);
  }
  if (metric.status === "undefined" || metric.status === "unavailable") {
    return `${translate(`reports.analysis.metricStates.${metric.status}`)}: ${metric.reason}`;
  }
  return translate(`reports.analysis.metricStates.${metric.status}`);
}

export function ScientificReportsCenter({
  datasets = [],
  acquisitionEvents = [],
  acquisitionEventInputs = [],
  sampleInputSets = [],
  sensorInputs = [],
  annotationSets = [],
  detectionRuns = [],
  modelEvaluations = [],
  detectionMetrics = [],
  referenceReports = [],
  demoMode = false,
}: ScientificReportsCenterProps): ReactElement {
  const { t, i18n } = useTranslation();
  const [selectedSections, setSelectedSections] = useState<
    ReadonlySet<ReportSection>
  >(() => new Set(reportSections));
  const numberFormat = new Intl.NumberFormat(i18n.language);
  const formatNumber = (value: number): string => numberFormat.format(value);
  const inputsById = new Map(
    sensorInputs.map((input) => [input.inputId, input]),
  );
  const inputIdsByEvent = new Map<string, Set<string>>();

  for (const association of acquisitionEventInputs) {
    const eventInputIds = inputIdsByEvent.get(association.eventId) ?? new Set();
    eventInputIds.add(association.inputId);
    inputIdsByEvent.set(association.eventId, eventInputIds);
  }

  const recordsSupplied =
    datasets.length +
      acquisitionEvents.length +
      acquisitionEventInputs.length +
      sampleInputSets.length +
      sensorInputs.length +
      annotationSets.length +
      detectionRuns.length +
      modelEvaluations.length +
      detectionMetrics.length +
      referenceReports.length >
    0;
  const thermalInputs = sensorInputs.filter(
    (input) => input.modality === "thermal",
  );
  const inputAvailabilityCounts = {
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
  const toggleSection = (section: ReportSection): void => {
    setSelectedSections((current) => {
      const next = new Set(current);
      if (next.has(section)) {
        next.delete(section);
      } else {
        next.add(section);
      }
      return next;
    });
  };

  return (
    <section className="scientific-reports section-anchor" id="reports">
      <header className="scientific-reports-hero">
        <div className="scientific-reports-hero-copy">
          <p className="scientific-reports-eyebrow">{t("reports.eyebrow")}</p>
          <h2>{t("reports.title")}</h2>
          <p>{t("reports.description")}</p>
        </div>
        <div className="scientific-reports-hero-aside">
          <FileText size={18} aria-hidden="true" />
          <span>
            <small>{t("reports.scopeLabel")}</small>
            <strong>{t("reports.sessionScope")}</strong>
          </span>
        </div>
      </header>

      {demoMode && (
        <aside className="scientific-report-demo-notice" role="note">
          <strong>{t("demo.synthetic")}</strong>
          <p>{t("demo.reportNotice")}</p>
        </aside>
      )}

      <div className="scientific-reports-controls">
        <fieldset className="scientific-reports-selector">
          <legend>{t("reports.sectionSelector")}</legend>
          {reportSections.map((section) => (
            <label key={section}>
              <input
                type="checkbox"
                checked={selectedSections.has(section)}
                onChange={(): void => toggleSection(section)}
              />
              <span>{t(`reports.sections.${section}`)}</span>
            </label>
          ))}
        </fieldset>
        <button
          className="scientific-reports-print"
          type="button"
          disabled={selectedSections.size === 0}
          onClick={(): void => window.print()}
        >
          <Printer size={15} aria-hidden="true" />
          {t("reports.print")}
        </button>
      </div>

      {!recordsSupplied && (
        <div className="scientific-reports-empty" role="status">
          <ClipboardList size={19} aria-hidden="true" />
          <div>
            <strong>{t("reports.emptyTitle")}</strong>
            <p>{t("reports.emptyDescription")}</p>
          </div>
        </div>
      )}

      <div className="scientific-reports-document">
        {selectedSections.has("overview") && (
          <article className="scientific-report-section">
            <div className="scientific-report-heading">
              <span>01</span>
              <div>
                <p>{t("reports.sections.overview")}</p>
                <h3>{t("reports.overview.title")}</h3>
              </div>
            </div>
            <p className="scientific-report-intro">
              {t("reports.overview.scope")}
            </p>
            <h4>{t("reports.overview.cropsTitle")}</h4>
            <ul className="scientific-report-crops">
              <li>
                <i>Triticum durum</i>
              </li>
              <li>
                <i>Triticum aestivum</i>
              </li>
              <li>
                <i>Hordeum vulgare</i>
              </li>
            </ul>
            <div className="scientific-report-capabilities">
              <div>
                <strong>{t("reports.overview.implementedTitle")}</strong>
                <p>{t("reports.overview.implemented")}</p>
              </div>
              <div>
                <strong>{t("reports.overview.simulatedTitle")}</strong>
                <p>{t("reports.overview.simulated")}</p>
              </div>
              <div>
                <strong>{t("reports.overview.futureTitle")}</strong>
                <p>{t("reports.overview.future")}</p>
              </div>
            </div>
          </article>
        )}

        {selectedSections.has("acquisition") && (
          <article className="scientific-report-section">
            <div className="scientific-report-heading">
              <span>02</span>
              <div>
                <p>{t("reports.sections.acquisition")}</p>
                <h3>{t("reports.acquisition.title")}</h3>
              </div>
            </div>
            {acquisitionEvents.length === 0 ? (
              <p className="scientific-report-empty">
                {t("reports.acquisition.noEvents")}
              </p>
            ) : (
              <div className="scientific-report-table-wrap">
                <table className="scientific-report-table">
                  <thead>
                    <tr>
                      <th>{t("reports.acquisition.event")}</th>
                      <th>{t("reports.acquisition.timestamp")}</th>
                      <th>{t("reports.acquisition.provenance")}</th>
                      <th>{t("reports.acquisition.modalities")}</th>
                      <th>{t("reports.acquisition.inputSets")}</th>
                      <th>{t("reports.acquisition.sector")}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {acquisitionEvents.map((event) => {
                      const associatedIds = [
                        ...(inputIdsByEvent.get(event.eventId) ?? []),
                      ];
                      const modalities = [
                        ...new Set(
                          associatedIds
                            .map((inputId) => inputsById.get(inputId)?.modality)
                            .filter(
                              (
                                modality,
                              ): modality is NonNullable<typeof modality> =>
                                modality !== undefined,
                            ),
                        ),
                      ];
                      const eventInputSets = sampleInputSets.filter(
                        (inputSet) => inputSet.eventId === event.eventId,
                      );
                      return (
                        <tr key={event.eventId}>
                          <td>
                            <code>{event.eventId}</code>
                            <small>
                              {t("reports.acquisition.session")}:{" "}
                              {event.acquisitionSessionId}
                            </small>
                          </td>
                          <td>
                            <bdi dir="ltr">{event.eventTimestamp}</bdi>
                          </td>
                          <td>{t(`reports.provenance.${event.provenance}`)}</td>
                          <td>
                            {modalities.length > 0
                              ? modalities
                                  .map((modality) =>
                                    t(`sensorCenter.modalities.${modality}`),
                                  )
                                  .join(", ")
                              : t("reports.acquisition.notDeclared")}
                          </td>
                          <td>
                            {eventInputSets.length > 0
                              ? eventInputSets
                                  .map(
                                    (inputSet) =>
                                      `${inputSet.inputSetId} (${t(
                                        `reports.acquisition.modes.${inputSet.experimentMode}`,
                                      )})`,
                                  )
                                  .join("; ")
                              : t("reports.acquisition.notDeclared")}
                          </td>
                          <td>
                            {event.sectorId !== undefined
                              ? event.sectorResolution !== undefined
                                ? t("reports.acquisition.relativeSector", {
                                    sector: event.sectorId,
                                    resolution: event.sectorResolution,
                                  })
                                : t(
                                    "reports.acquisition.relativeSectorUnknownResolution",
                                    { sector: event.sectorId },
                                  )
                              : t("reports.acquisition.notDeclared")}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}

            <h4>{t("reports.acquisition.inputsTitle")}</h4>
            {sensorInputs.length === 0 ? (
              <p className="scientific-report-empty">
                {t("reports.acquisition.noInputs")}
              </p>
            ) : (
              <div className="scientific-report-table-wrap">
                <table className="scientific-report-table">
                  <thead>
                    <tr>
                      <th>{t("reports.acquisition.input")}</th>
                      <th>{t("reports.acquisition.modality")}</th>
                      <th>{t("reports.acquisition.availability")}</th>
                      <th>{t("reports.acquisition.validity")}</th>
                      <th>{t("reports.acquisition.provenance")}</th>
                      <th>{t("reports.acquisition.timestamp")}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {sensorInputs.map((input) => (
                      <tr key={input.inputId}>
                        <td>
                          <code>{input.inputId}</code>
                        </td>
                        <td>
                          {t(`sensorCenter.modalities.${input.modality}`)}
                        </td>
                        <td>
                          {t(
                            `sensorCenter.availability.${input.availabilityStatus}`,
                          )}
                        </td>
                        <td>
                          {input.availabilityStatus === "received"
                            ? t(
                                `reports.acquisition.validityStates.${input.validityStatus}`,
                              )
                            : t("reports.acquisition.notApplicable")}
                        </td>
                        <td>{t(`reports.provenance.${input.provenance}`)}</td>
                        <td>
                          {input.availabilityStatus === "received" ? (
                            <bdi dir="ltr">{input.timestamp}</bdi>
                          ) : (
                            t("reports.acquisition.notAvailable")
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            <p className="scientific-report-note">
              {t("reports.acquisition.relationshipBoundary")}
            </p>
          </article>
        )}

        {selectedSections.has("analysis") && (
          <article className="scientific-report-section">
            <div className="scientific-report-heading">
              <span>03</span>
              <div>
                <p>{t("reports.sections.analysis")}</p>
                <h3>{t("reports.analysis.title")}</h3>
              </div>
            </div>
            <div className="scientific-report-counts">
              <p>
                <strong>{formatNumber(datasets.length)}</strong>
                {t("reports.analysis.datasetCount")}
              </p>
              <p>
                <strong>
                  {formatNumber(inputAvailabilityCounts.received)}
                </strong>
                {t("reports.analysis.receivedInputs")}
              </p>
              <p>
                <strong>{formatNumber(annotationSets.length)}</strong>
                {t("reports.analysis.annotationSets")}
              </p>
              <p>
                <strong>{formatNumber(detectionRuns.length)}</strong>
                {t("reports.analysis.detectionRuns")}
              </p>
              <p>
                <strong>{formatNumber(modelEvaluations.length)}</strong>
                {t("reports.analysis.evaluations")}
              </p>
            </div>
            <p className="scientific-report-status-line">
              {t("reports.analysis.inputStates", {
                unavailable: formatNumber(inputAvailabilityCounts.unavailable),
                missing: formatNumber(inputAvailabilityCounts.missing),
                invalid: formatNumber(inputAvailabilityCounts.invalid),
                unassessed: formatNumber(inputAvailabilityCounts.unassessed),
              })}
            </p>
            <h4>{t("reports.analysis.datasetsTitle")}</h4>
            {datasets.length === 0 ? (
              <p className="scientific-report-empty">
                {t("reports.analysis.noDatasets")}
              </p>
            ) : (
              <div className="scientific-report-table-wrap">
                <table className="scientific-report-table">
                  <thead>
                    <tr>
                      <th>{t("reports.analysis.dataset")}</th>
                      <th>{t("reports.analysis.status")}</th>
                      <th>{t("reports.analysis.provenance")}</th>
                      <th>{t("reports.analysis.samples")}</th>
                      <th>{t("reports.analysis.referenceStatus")}</th>
                      <th>{t("reports.analysis.referenceDiagnostics")}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {datasets.map((dataset) => {
                      const report = referenceReports.find(
                        (candidate) =>
                          candidate.datasetId === dataset.datasetId &&
                          candidate.datasetVersion === dataset.datasetVersion,
                      );
                      return (
                        <tr
                          key={`${dataset.datasetId}:${dataset.datasetVersion}`}
                        >
                          <td>
                            <code>{dataset.datasetId}</code>
                            <small>{dataset.datasetVersion}</small>
                          </td>
                          <td>
                            {t(
                              `reports.analysis.datasetStates.${dataset.status}`,
                            )}
                          </td>
                          <td>
                            {t(
                              `reports.analysis.provenanceStates.${dataset.provenance}`,
                            )}
                          </td>
                          <td>{formatNumber(dataset.samples.length)}</td>
                          <td>
                            {report
                              ? t(
                                  `reports.analysis.referenceStates.${report.readiness}`,
                                )
                              : t("reports.analysis.notSupplied")}
                            <small>
                              {report
                                ? t("reports.analysis.finalizationNotAssessed")
                                : ""}
                            </small>
                          </td>
                          <td>
                            {report ? (
                              report.diagnostics.length > 0 ? (
                                <>
                                  <span>
                                    {t("reports.analysis.diagnosticCount", {
                                      count: report.diagnostics.length,
                                    })}
                                  </span>
                                  {report.diagnostics.map((diagnostic) => (
                                    <small
                                      key={`${diagnostic.path}:${diagnostic.code}`}
                                    >
                                      <code>{diagnostic.code}</code>
                                      {" · "}
                                      {t(
                                        `analysisLab.samples.diagnosticSeverity.${diagnostic.severity}`,
                                      )}
                                      {" · "}
                                      {t(
                                        `analysisLab.samples.diagnosticStages.${diagnostic.stage}`,
                                      )}
                                    </small>
                                  ))}
                                </>
                              ) : (
                                t("reports.analysis.noDiagnostics")
                              )
                            ) : (
                              t("reports.analysis.notSupplied")
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}

            <h4>{t("reports.analysis.annotationsTitle")}</h4>
            {annotationSets.length === 0 ? (
              <p className="scientific-report-empty">
                {t("reports.analysis.noAnnotations")}
              </p>
            ) : (
              <ul className="scientific-report-record-list">
                {annotationSets.map((annotation) => (
                  <li key={annotation.annotationSetId}>
                    <code>{annotation.annotationSetId}</code>
                    <span>
                      {t(
                        `analysisLab.groundTruth.status.${annotation.reviewStatus}`,
                      )}
                    </span>
                    <span>
                      {Array.isArray(annotation.annotations)
                        ? t("analysisLab.groundTruth.annotationCount", {
                            count: annotation.annotations.length,
                          })
                        : t(
                            "analysisLab.groundTruth.annotationCountUnavailable",
                          )}
                    </span>
                  </li>
                ))}
              </ul>
            )}

            <h4>{t("reports.analysis.detectionsTitle")}</h4>
            {detectionRuns.length === 0 ? (
              <p className="scientific-report-empty">
                {t("reports.analysis.noDetections")}
              </p>
            ) : (
              <ul className="scientific-report-record-list">
                {detectionRuns.map((run, index) => (
                  <li key={`${run.input.referenceId}:${index}`}>
                    <code>{run.input.referenceId}</code>
                    <span>
                      {t(
                        `analysisLab.detections.preprocessing.${run.preprocessingStatus}`,
                      )}
                    </span>
                    <span>
                      {run.detectionResult
                        ? t(
                            `analysisLab.detections.status.${run.detectionResult.executionStatus}`,
                          )
                        : t("reports.analysis.notSupplied")}
                    </span>
                    {run.detectionResult &&
                    run.detectionResult.executionStatus !== "completed" ? (
                      <small>
                        {t("reports.analysis.declaredReason")}:{" "}
                        {run.detectionResult.reason}
                      </small>
                    ) : null}
                    <span>
                      {run.detectionResult?.executionStatus === "completed"
                        ? t("reports.analysis.candidateCount", {
                            count: run.detectionResult.candidates.length,
                          })
                        : ""}
                    </span>
                    {run.detectionResult?.executionStatus === "completed" &&
                    (run.detectionResult.classifications?.length ?? 0) > 0 ? (
                      <span>
                        {t("reports.analysis.classifications")}:{" "}
                        {run.detectionResult.classifications
                          ?.map((classification) => classification.label)
                          .join(", ")}
                      </span>
                    ) : null}
                  </li>
                ))}
              </ul>
            )}

            <h4>{t("reports.analysis.evaluationsTitle")}</h4>
            {modelEvaluations.length === 0 ? (
              <p className="scientific-report-empty">
                {t("reports.analysis.noEvaluations")}
              </p>
            ) : (
              <div className="scientific-report-table-wrap">
                <table className="scientific-report-table">
                  <thead>
                    <tr>
                      <th>{t("reports.analysis.evaluation")}</th>
                      <th>{t("reports.analysis.dataset")}</th>
                      <th>{t("reports.analysis.status")}</th>
                      <th>{t("reports.analysis.split")}</th>
                      <th>{t("reports.analysis.countsLabel")}</th>
                      <th>{t("analysisLab.metrics.precision")}</th>
                      <th>{t("analysisLab.metrics.recall")}</th>
                      <th>{t("analysisLab.metrics.f1Score")}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {modelEvaluations.map((evaluation) => {
                      const metrics = detectionMetrics.find(
                        (candidate) =>
                          candidate.evaluationId === evaluation.evaluationId,
                      );
                      return (
                        <tr key={evaluation.evaluationId}>
                          <td>
                            <code>{evaluation.evaluationId}</code>
                            <small>{evaluation.modelMetadata.modelId}</small>
                          </td>
                          <td>
                            <code>{evaluation.datasetId}</code>
                            <small>{evaluation.datasetVersion}</small>
                          </td>
                          <td>
                            {t(
                              `analysisLab.evaluation.status.${evaluation.status}`,
                            )}
                            {"reason" in evaluation ? (
                              <small>
                                {t("reports.analysis.declaredReason")}:{" "}
                                {evaluation.reason}
                              </small>
                            ) : null}
                            {evaluation.limitations?.map((limitation) => (
                              <small key={limitation}>{limitation}</small>
                            ))}
                          </td>
                          <td>
                            {t(
                              `analysisLab.samples.splits.${evaluation.datasetSplit}`,
                            )}
                          </td>
                          <td>
                            {metrics
                              ? `${formatNumber(metrics.counts.truePositives)} / ${formatNumber(metrics.counts.falsePositives)} / ${formatNumber(metrics.counts.falseNegatives)}`
                              : t("reports.analysis.notSupplied")}
                          </td>
                          <td>
                            {metricText(metrics?.precision, formatNumber, t)}
                          </td>
                          <td>
                            {metricText(metrics?.recall, formatNumber, t)}
                          </td>
                          <td>
                            {metricText(metrics?.f1Score, formatNumber, t)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
            <p className="scientific-report-note">
              {t("reports.analysis.metricsBoundary")}
            </p>
          </article>
        )}

        {selectedSections.has("thermal") && (
          <article className="scientific-report-section">
            <div className="scientific-report-heading">
              <span>04</span>
              <div>
                <p>{t("reports.sections.thermal")}</p>
                <h3>{t("reports.thermal.title")}</h3>
              </div>
              <Thermometer size={18} aria-hidden="true" />
            </div>
            {thermalInputs.length === 0 ? (
              <p className="scientific-report-empty">
                {t("reports.thermal.noInputs")}
              </p>
            ) : (
              <div className="scientific-report-table-wrap">
                <table className="scientific-report-table">
                  <thead>
                    <tr>
                      <th>{t("reports.acquisition.input")}</th>
                      <th>{t("reports.thermal.inputType")}</th>
                      <th>{t("reports.acquisition.availability")}</th>
                      <th>{t("reports.thermal.representation")}</th>
                      <th>{t("reports.thermal.calibration")}</th>
                      <th>{t("reports.acquisition.provenance")}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {thermalInputs.map((input) => (
                      <tr key={input.inputId}>
                        <td>
                          <code>{input.inputId}</code>
                        </td>
                        <td>
                          {t(`reports.thermal.inputKinds.${input.inputKind}`)}
                        </td>
                        <td>
                          {t(
                            `sensorCenter.availability.${input.availabilityStatus}`,
                          )}
                        </td>
                        <td>
                          {input.inputKind === "image_frame"
                            ? t(
                                `reports.thermal.representations.${input.thermalRepresentation ?? "unknown"}`,
                              )
                            : t("reports.thermal.notApplicable")}
                        </td>
                        <td>
                          {input.inputKind === "image_frame"
                            ? t(
                                `reports.thermal.calibrationStates.${input.calibrationStatus ?? "unknown"}`,
                              )
                            : t("reports.thermal.notApplicable")}
                        </td>
                        <td>{t(`reports.provenance.${input.provenance}`)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            <p className="scientific-report-note">
              {t("reports.thermal.boundary")}
            </p>
          </article>
        )}

        {selectedSections.has("evidence") && (
          <article className="scientific-report-section">
            <div className="scientific-report-heading">
              <span>05</span>
              <div>
                <p>{t("reports.sections.evidence")}</p>
                <h3>{t("reports.evidence.title")}</h3>
              </div>
              <ShieldAlert size={18} aria-hidden="true" />
            </div>
            <p className="scientific-report-intro">
              {recordsSupplied
                ? t("reports.evidence.recordsPresent")
                : t("reports.evidence.noRecords")}
            </p>
            <ul className="scientific-report-gaps">
              {acquisitionEvents.length === 0 && (
                <li>{t("reports.evidence.gaps.events")}</li>
              )}
              {sensorInputs.length === 0 && (
                <li>{t("reports.evidence.gaps.inputs")}</li>
              )}
              {thermalInputs.length === 0 && (
                <li>{t("reports.evidence.gaps.thermal")}</li>
              )}
              {datasets.length === 0 && (
                <li>{t("reports.evidence.gaps.datasets")}</li>
              )}
              {referenceReports.length === 0 && (
                <li>{t("reports.evidence.gaps.referenceReports")}</li>
              )}
              {detectionRuns.length === 0 && (
                <li>{t("reports.evidence.gaps.detections")}</li>
              )}
              {annotationSets.length === 0 && (
                <li>{t("reports.evidence.gaps.annotations")}</li>
              )}
              {modelEvaluations.length === 0 && (
                <li>{t("reports.evidence.gaps.evaluation")}</li>
              )}
            </ul>
            <div className="scientific-report-caveat">
              <ShieldAlert size={16} aria-hidden="true" />
              <p>{t("reports.evidence.validationBoundary")}</p>
            </div>
          </article>
        )}
      </div>
    </section>
  );
}
