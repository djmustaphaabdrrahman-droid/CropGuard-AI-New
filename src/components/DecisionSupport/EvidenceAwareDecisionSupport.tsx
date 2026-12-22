import { useState } from "react";
import type { ReactElement } from "react";
import { useTranslation } from "react-i18next";
import {
  AlertCircle,
  CheckCircle2,
  CircleHelp,
  FileCheck2,
  FlaskConical,
  ShieldAlert,
} from "lucide-react";
import type { AcquisitionEvent } from "../../models/AcquisitionEvent";
import type { AcquisitionEventInput } from "../../models/AcquisitionEventInput";
import type {
  DetectionPipelineRun,
  DetectionResult,
} from "../../models/Detection";
import type {
  DetectionMetrics,
  MetricState,
} from "../../models/DetectionMetrics";
import type { GroundTruthAnnotationSet } from "../../models/GroundTruthAnnotation";
import type { MultimodalDataset } from "../../models/MultimodalDataset";
import type { ModelEvaluationRun } from "../../models/ModelEvaluation";
import type { DatasetReferenceResolutionReport } from "../../models/ReferenceResolver";
import { createSectorDefinitions } from "../../models/Sector";
import type { SectorResolution } from "../../models/Sector";
import type { SampleInputSet } from "../../models/SampleInputSet";
import type { SensorDataModality, SensorInput } from "../../models/SensorInput";

export interface EvidenceAwareDecisionSupportProps {
  readonly datasets?: readonly MultimodalDataset[];
  readonly sampleInputSets?: readonly SampleInputSet[];
  readonly acquisitionEvents?: readonly AcquisitionEvent[];
  readonly acquisitionEventInputs?: readonly AcquisitionEventInput[];
  readonly sensorInputs?: readonly SensorInput[];
  readonly annotationSets?: readonly GroundTruthAnnotationSet[];
  readonly detectionRuns?: readonly DetectionPipelineRun[];
  readonly modelEvaluations?: readonly ModelEvaluationRun[];
  readonly detectionMetrics?: readonly DetectionMetrics[];
  readonly referenceReports?: readonly DatasetReferenceResolutionReport[];
  readonly sectorResolution?: SectorResolution;
  readonly selectedSectorId?: string;
  readonly onSectorResolutionChange?: (resolution: SectorResolution) => void;
  readonly onSectorSelect?: (sectorId: string) => void;
}

type ReadinessState =
  | "no_records"
  | "data_incomplete"
  | "awaiting_review"
  | "reviewable_evidence"
  | "insufficient_evidence";

interface SectorEvidence {
  readonly inputs: readonly SensorInput[];
  readonly events: readonly AcquisitionEvent[];
  readonly datasets: readonly {
    readonly dataset: MultimodalDataset;
    readonly sampleId: string;
    readonly inputSetId: string;
  }[];
  readonly detections: readonly {
    readonly run: DetectionPipelineRun;
    readonly inputId: string;
  }[];
  readonly annotations: readonly {
    readonly annotationSet: GroundTruthAnnotationSet;
    readonly inputId: string;
  }[];
  readonly evaluations: readonly ModelEvaluationRun[];
}

const modalityOrder: readonly SensorDataModality[] = [
  "rgb",
  "thermal",
  "uv",
  "position",
  "motion",
  "other",
];

const inputStateLabels: Readonly<
  Record<SensorInput["availabilityStatus"], string>
> = {
  received: "sensorCenter.availability.received",
  unavailable: "sensorCenter.availability.unavailable",
  missing: "sensorCenter.availability.missing",
};

function getInputEventIds(
  input: SensorInput,
  eventInputAssociations: readonly AcquisitionEventInput[],
): readonly string[] {
  return [
    ...new Set(
      eventInputAssociations
        .filter((association) => association.inputId === input.inputId)
        .map((association) => association.eventId),
    ),
  ];
}

function getInputSectorId(
  input: SensorInput,
  eventInputAssociations: readonly AcquisitionEventInput[],
  eventsById: ReadonlyMap<string, AcquisitionEvent>,
  resolution: SectorResolution,
): string | undefined {
  const eventIds = getInputEventIds(input, eventInputAssociations);
  const linkedEvents = eventIds
    .map((eventId) => eventsById.get(eventId))
    .filter((event): event is AcquisitionEvent => event !== undefined);
  if (
    linkedEvents.some(
      (event) =>
        event.sectorResolution !== undefined &&
        event.sectorResolution !== resolution,
    )
  ) {
    return undefined;
  }

  if (input.sectorId !== undefined) {
    return input.sectorId;
  }
  if (linkedEvents.length !== 1) {
    return undefined;
  }
  const [event] = linkedEvents;
  return event?.sectorResolution === resolution ? event.sectorId : undefined;
}

function inputMatchesDetection(
  input: SensorInput,
  run: DetectionPipelineRun,
): boolean {
  return (
    run.input.referenceId === input.inputId ||
    (input.payloadReference !== undefined &&
      run.input.referenceId === input.payloadReference)
  );
}

function inputMatchesAnnotation(
  input: SensorInput,
  annotationSet: GroundTruthAnnotationSet,
): boolean {
  return (
    annotationSet.sourceImageReference === input.inputId ||
    (input.payloadReference !== undefined &&
      annotationSet.sourceImageReference === input.payloadReference)
  );
}

function hasCandidate(detectionResult: DetectionResult | undefined): boolean {
  return (
    detectionResult?.executionStatus === "completed" &&
    detectionResult.candidates.length > 0
  );
}

function getReadinessState(
  inputs: readonly SensorInput[],
  annotations: readonly GroundTruthAnnotationSet[],
  detectionRuns: readonly DetectionPipelineRun[],
  hasAnyRecords: boolean,
): ReadinessState {
  if (!hasAnyRecords) {
    return "no_records";
  }

  const hasIncompleteInput = inputs.some(
    (input) =>
      input.availabilityStatus !== "received" ||
      input.validityStatus !== "valid",
  );
  const hasCandidates = detectionRuns.some((run) =>
    hasCandidate(run.detectionResult),
  );
  const hasReviewedAnnotation = annotations.some(
    (annotation) =>
      annotation.reviewStatus === "reviewed_complete" ||
      annotation.reviewStatus === "reviewed_incomplete",
  );
  const hasAnnotationAwaitingReview = annotations.some(
    (annotation) => annotation.reviewStatus === "not_reviewed",
  );

  if (hasIncompleteInput) {
    return "data_incomplete";
  }
  if (
    hasAnnotationAwaitingReview ||
    (hasCandidates && !hasReviewedAnnotation)
  ) {
    return "awaiting_review";
  }
  if (hasCandidates || hasReviewedAnnotation) {
    return "reviewable_evidence";
  }
  return "insufficient_evidence";
}

function InputEvidence({
  input,
}: {
  readonly input: SensorInput;
}): ReactElement {
  const { t } = useTranslation();
  return (
    <article className="decision-evidence-row">
      <div>
        <strong dir="ltr">{input.inputId}</strong>
        <span>
          {t(`sensorCenter.modalities.${input.modality}`)} ·{" "}
          {t(`sensorCenter.inputKinds.${input.inputKind}`)}
        </span>
      </div>
      <span
        className={`decision-state decision-state--${input.availabilityStatus}`}
      >
        {t(inputStateLabels[input.availabilityStatus])}
      </span>
      <span className="decision-evidence-provenance">
        {t(
          `sensorCenter.provenance.${input.provenance === "real_sensor" ? "realSensor" : input.provenance}`,
        )}
        {input.availabilityStatus === "received" &&
          ` · ${t(`sensorCenter.validity.${input.validityStatus}`)}`}
      </span>
    </article>
  );
}

function MetricEvidence({
  metric,
}: {
  readonly metric: MetricState | undefined;
}): ReactElement {
  const { t } = useTranslation();
  if (!metric) {
    return <span>{t("analysisLab.metrics.noRecord")}</span>;
  }
  return (
    <span
      className={`decision-metric-state decision-metric-state--${metric.status}`}
    >
      {metric.status === "calculated" ? (
        <>
          <strong>{t("analysisLab.metrics.states.calculated")}</strong>{" "}
          <bdi dir="ltr">{metric.value}</bdi>
        </>
      ) : (
        t(`analysisLab.metrics.states.${metric.status}`)
      )}
      {(metric.status === "undefined" || metric.status === "unavailable") && (
        <small>{metric.reason}</small>
      )}
    </span>
  );
}

export function EvidenceAwareDecisionSupport({
  datasets = [],
  sampleInputSets = [],
  acquisitionEvents = [],
  acquisitionEventInputs = [],
  sensorInputs = [],
  annotationSets = [],
  detectionRuns = [],
  modelEvaluations = [],
  detectionMetrics = [],
  referenceReports = [],
  sectorResolution: suppliedResolution,
  selectedSectorId: suppliedSelectedSectorId,
  onSectorResolutionChange,
  onSectorSelect,
}: EvidenceAwareDecisionSupportProps): ReactElement {
  const { t } = useTranslation();
  const [localResolution, setLocalResolution] = useState<SectorResolution>(8);
  const [localSelectedSectorId, setLocalSelectedSectorId] =
    useState("sector-01");
  const resolution = suppliedResolution ?? localResolution;
  const selectedSectorId = suppliedSelectedSectorId ?? localSelectedSectorId;
  const sectors = createSectorDefinitions(resolution);
  const eventsById = new Map(
    acquisitionEvents.map((event) => [event.eventId, event]),
  );
  const hasAnyRecords = [
    datasets,
    sampleInputSets,
    acquisitionEvents,
    acquisitionEventInputs,
    sensorInputs,
    annotationSets,
    detectionRuns,
    modelEvaluations,
    referenceReports,
  ].some((records) => records.length > 0);

  const inputSectorById = new Map(
    sensorInputs.map((input) => [
      input.inputId,
      getInputSectorId(input, acquisitionEventInputs, eventsById, resolution),
    ]),
  );
  const sectorEvidence = (sectorId: string): SectorEvidence => {
    const inputs = sensorInputs.filter(
      (input) => inputSectorById.get(input.inputId) === sectorId,
    );
    const inputIds = new Set(inputs.map((input) => input.inputId));
    const eventIds = new Set(
      acquisitionEventInputs
        .filter((association) => inputIds.has(association.inputId))
        .map((association) => association.eventId),
    );
    const directlyDeclaredEvents = acquisitionEvents.filter(
      (event) =>
        event.sectorId === sectorId && event.sectorResolution === resolution,
    );
    const events = [
      ...new Map(
        [...directlyDeclaredEvents, ...eventIds]
          .map((event) =>
            typeof event === "string" ? eventsById.get(event) : event,
          )
          .filter((event): event is AcquisitionEvent => event !== undefined)
          .map((event) => [event.eventId, event]),
      ).values(),
    ];
    const linkedEventIds = new Set(events.map((event) => event.eventId));
    const linkedInputSetIds = new Set(
      sampleInputSets
        .filter((inputSet) => linkedEventIds.has(inputSet.eventId))
        .map((inputSet) => inputSet.inputSetId),
    );
    const linkedDatasets = datasets.flatMap((dataset) =>
      dataset.samples.flatMap((sample) =>
        linkedInputSetIds.has(sample.sampleInputSetId)
          ? [
              {
                dataset,
                sampleId: sample.sampleId,
                inputSetId: sample.sampleInputSetId,
              },
            ]
          : [],
      ),
    );

    return {
      inputs,
      events,
      datasets: linkedDatasets,
      detections: detectionRuns.flatMap((run) => {
        const input = inputs.find((candidate) =>
          inputMatchesDetection(candidate, run),
        );
        return input ? [{ run, inputId: input.inputId }] : [];
      }),
      annotations: annotationSets.flatMap((annotationSet) => {
        const input = inputs.find((candidate) =>
          inputMatchesAnnotation(candidate, annotationSet),
        );
        return input ? [{ annotationSet, inputId: input.inputId }] : [];
      }),
      evaluations: modelEvaluations.filter((evaluation) =>
        linkedDatasets.some(
          ({ dataset }) =>
            dataset.datasetId === evaluation.datasetId &&
            dataset.datasetVersion === evaluation.datasetVersion,
        ),
      ),
    };
  };
  const selectedEvidence = sectorEvidence(selectedSectorId);
  const recordsByModality = (
    modality: SensorDataModality,
  ): readonly SensorInput[] =>
    selectedEvidence.inputs.filter((input) => input.modality === modality);
  const sectorHasEvidence =
    selectedEvidence.inputs.length > 0 ||
    selectedEvidence.events.length > 0 ||
    selectedEvidence.datasets.length > 0;
  const readiness = getReadinessState(
    sensorInputs,
    annotationSets,
    detectionRuns,
    hasAnyRecords,
  );
  const candidateRuns = detectionRuns.filter((run) =>
    hasCandidate(run.detectionResult),
  );
  const reviewedAnnotationSets = annotationSets.filter(
    (annotationSet) =>
      annotationSet.reviewStatus === "reviewed_complete" ||
      annotationSet.reviewStatus === "reviewed_incomplete",
  );

  return (
    <section
      className="decision-workspace section-anchor"
      id="decision-support"
      aria-labelledby="decision-workspace-title"
    >
      <header className="decision-hero">
        <div>
          <p className="decision-eyebrow">{t("decisionSupport.eyebrow")}</p>
          <h2 id="decision-workspace-title">{t("navigation.decisions")}</h2>
          <p>{t("decisionSupport.subtitle")}</p>
        </div>
        <div className={`decision-readiness decision-readiness--${readiness}`}>
          <CircleHelp size={17} aria-hidden="true" />
          <span>
            <small>{t("decisionSupport.readinessLabel")}</small>
            <strong>{t(`decisionSupport.readiness.${readiness}`)}</strong>
          </span>
        </div>
      </header>

      <div className="decision-safety-boundary">
        <ShieldAlert size={16} aria-hidden="true" />
        <p>{t("decisionSupport.safetyNotice")}</p>
      </div>

      <section
        className="decision-evidence-overview"
        aria-labelledby="decision-evidence-overview-title"
      >
        <header className="decision-section-heading">
          <div>
            <p>{t("decisionSupport.evidenceKicker")}</p>
            <h3 id="decision-evidence-overview-title">
              {t("decisionSupport.evidenceTitle")}
            </h3>
          </div>
          <span>
            {hasAnyRecords
              ? t("decisionSupport.source.supplied")
              : t("decisionSupport.source.none")}
          </span>
        </header>
        {!hasAnyRecords ? (
          <div className="decision-empty-state">
            <AlertCircle size={19} aria-hidden="true" />
            <div>
              <strong>{t("decisionSupport.emptyTitle")}</strong>
              <p>{t("decisionSupport.emptyDescription")}</p>
            </div>
          </div>
        ) : (
          <div className="decision-modality-grid">
            {modalityOrder.map((modality) => {
              const inputs = sensorInputs.filter(
                (input) => input.modality === modality,
              );
              return (
                <article className="decision-modality" key={modality}>
                  <h4>{t(`sensorCenter.modalities.${modality}`)}</h4>
                  {inputs.length === 0 ? (
                    <p>{t("decisionSupport.noModalityRecords")}</p>
                  ) : (
                    <ul>
                      {inputs.map((input, index) => (
                        <li key={`${input.inputId}-${index}`}>
                          <code dir="ltr">{input.inputId}</code>
                          <span>
                            {t(inputStateLabels[input.availabilityStatus])}
                            {` · ${t(
                              `sensorCenter.provenance.${input.provenance === "real_sensor" ? "realSensor" : input.provenance}`,
                            )}`}
                            {input.availabilityStatus === "received"
                              ? ` · ${t(`sensorCenter.validity.${input.validityStatus}`)}`
                              : ""}
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                </article>
              );
            })}
          </div>
        )}
        {hasAnyRecords && (
          <p className="decision-missing-boundary">
            {t("decisionSupport.missingDataBoundary")}
          </p>
        )}
      </section>

      <section className="decision-sector-workspace">
        <header className="decision-section-heading">
          <div>
            <p>{t("decisionSupport.sectorKicker")}</p>
            <h3>{t("decisionSupport.sectorTitle")}</h3>
            <p>{t("decisionSupport.sectorDescription")}</p>
          </div>
          <label
            className="decision-resolution-field"
            htmlFor="decision-sector-resolution"
          >
            <span>{t("sectorAnalysis.resolutionLabel")}</span>
            <select
              id="decision-sector-resolution"
              value={resolution}
              onChange={(event): void => {
                const nextResolution = Number(event.currentTarget.value);
                if (nextResolution === 8 || nextResolution === 16) {
                  const selectedNumber = Number(selectedSectorId.slice(-2));
                  const clampedSectorId = `sector-${String(
                    Math.min(Math.max(1, selectedNumber), nextResolution),
                  ).padStart(2, "0")}`;
                  if (onSectorResolutionChange) {
                    onSectorResolutionChange(nextResolution);
                  } else {
                    setLocalResolution(nextResolution);
                  }
                  if (onSectorSelect) {
                    onSectorSelect(clampedSectorId);
                  } else {
                    setLocalSelectedSectorId(clampedSectorId);
                  }
                }
              }}
            >
              {[8, 16].map((count) => (
                <option value={count} key={count}>
                  {t("sectorAnalysis.resolutionOption", {
                    count,
                    angle: 360 / count,
                  })}
                </option>
              ))}
            </select>
          </label>
        </header>
        <p className="decision-coordinate-note">
          {t("decisionSupport.coordinateBoundary")}
        </p>
        <p className="decision-coordinate-note">
          {t("decisionSupport.multimodalBoundary")}
        </p>
        <div
          className="decision-sector-grid"
          role="group"
          aria-label={t("decisionSupport.sectorSelector")}
        >
          {sectors.map((sector) => {
            const evidence = sectorEvidence(sector.id);
            const hasEvidence =
              evidence.inputs.length > 0 ||
              evidence.events.length > 0 ||
              evidence.datasets.length > 0;
            return (
              <button
                className={`decision-sector-button${selectedSectorId === sector.id ? " is-selected" : ""}${hasEvidence ? " has-evidence" : ""}`}
                key={sector.id}
                type="button"
                aria-pressed={selectedSectorId === sector.id}
                onClick={(): void => {
                  if (onSectorSelect) {
                    onSectorSelect(sector.id);
                  } else {
                    setLocalSelectedSectorId(sector.id);
                  }
                }}
              >
                <strong>
                  {t("sectors.sectorNumber", { value: sector.number })}
                </strong>
                <span>
                  {t(
                    hasEvidence
                      ? "decisionSupport.sectorEvidencePresent"
                      : "decisionSupport.sectorEvidenceAbsent",
                  )}
                </span>
              </button>
            );
          })}
        </div>

        <article className="decision-sector-detail" aria-live="polite">
          <header>
            <div>
              <p>{t("decisionSupport.selectedSector")}</p>
              <h4 dir="ltr">{selectedSectorId}</h4>
            </div>
            <span className="decision-sector-angle">
              {t("sectorAnalysis.relativeLocationValue", {
                value: Number(selectedSectorId.slice(-2)),
                start:
                  ((Number(selectedSectorId.slice(-2)) - 1) * 360) / resolution,
                end: (Number(selectedSectorId.slice(-2)) * 360) / resolution,
              })}
            </span>
          </header>
          {!sectorHasEvidence ? (
            <p className="decision-sector-empty">
              {t("decisionSupport.noSectorEvidence")}
            </p>
          ) : (
            <div className="decision-sector-records">
              {modalityOrder.map((modality) => {
                const inputs = recordsByModality(modality);
                return (
                  <section key={modality}>
                    <h5>{t(`sensorCenter.modalities.${modality}`)}</h5>
                    {inputs.length === 0 ? (
                      <p className="decision-no-record">
                        {t("decisionSupport.noSectorModalityRecord")}
                      </p>
                    ) : (
                      inputs.map((input) => (
                        <InputEvidence key={input.inputId} input={input} />
                      ))
                    )}
                  </section>
                );
              })}
              {selectedEvidence.events.map((event) => (
                <section key={event.eventId}>
                  <h5>{t("decisionSupport.acquisitionEvents")}</h5>
                  <article className="decision-evidence-row">
                    <div>
                      <strong dir="ltr">{event.eventId}</strong>
                      <span>
                        {t("analysisLab.samples.eventProvenance")}:{" "}
                        {t(
                          `sensorCenter.provenance.${event.provenance === "real_sensor" ? "realSensor" : event.provenance}`,
                        )}
                      </span>
                    </div>
                    {event.pivotAngleDegrees !== undefined && (
                      <span className="decision-evidence-provenance" dir="ltr">
                        {event.pivotAngleDegrees}°
                      </span>
                    )}
                  </article>
                </section>
              ))}
              {selectedEvidence.datasets.length > 0 && (
                <section>
                  <h5>{t("decisionSupport.datasetSamples")}</h5>
                  {selectedEvidence.datasets.map((record, index) => (
                    <article
                      className="decision-evidence-row"
                      key={`${record.dataset.datasetId}-${record.sampleId}-${index}`}
                    >
                      <div>
                        <strong dir="ltr">{record.sampleId}</strong>
                        <span dir="ltr">
                          {record.dataset.datasetId} · {record.inputSetId}
                        </span>
                      </div>
                      <span className="decision-evidence-provenance">
                        {t(
                          `analysisLab.provenance.dataset.${record.dataset.provenance}`,
                        )}
                      </span>
                    </article>
                  ))}
                </section>
              )}
              {selectedEvidence.evaluations.length > 0 && (
                <section>
                  <h5>{t("decisionSupport.modelEvaluations")}</h5>
                  {selectedEvidence.evaluations.map((evaluation, index) => (
                    <EvaluationEvidence
                      key={`${evaluation.evaluationId}-${index}`}
                      evaluation={evaluation}
                      metrics={detectionMetrics.find(
                        (metric) =>
                          metric.evaluationId === evaluation.evaluationId,
                      )}
                    />
                  ))}
                </section>
              )}
              <section>
                <h5>{t("decisionSupport.candidateDetections")}</h5>
                {selectedEvidence.detections.length === 0 ? (
                  <p className="decision-no-record">
                    {t("decisionSupport.noDetectionRecords")}
                  </p>
                ) : (
                  selectedEvidence.detections.map(({ run, inputId }, index) => (
                    <article
                      className="decision-evidence-row"
                      key={`${run.input.referenceId}-${index}`}
                    >
                      <div>
                        <strong dir="ltr">{run.input.referenceId}</strong>
                        <span dir="ltr">{inputId}</span>
                      </div>
                      <span className="decision-evidence-provenance">
                        {run.detectionResult
                          ? t(
                              `analysisLab.detections.status.${run.detectionResult.executionStatus}`,
                            )
                          : t("analysisLab.states.notAssessed")}
                      </span>
                      {run.detectionResult?.executionStatus === "completed" &&
                        run.detectionResult.candidates.map((candidate) => {
                          const classification =
                            run.detectionResult?.executionStatus === "completed"
                              ? run.detectionResult.classifications?.find(
                                  (result) =>
                                    result.candidateId ===
                                    candidate.candidateId,
                                )
                              : undefined;
                          return (
                            <span
                              className="decision-candidate"
                              key={candidate.candidateId}
                            >
                              {t("decisionSupport.candidateId")}:{" "}
                              <code dir="ltr">{candidate.candidateId}</code>
                              {classification && (
                                <span>
                                  {t("decisionSupport.declaredClassification")}:{" "}
                                  {classification.label}
                                </span>
                              )}
                            </span>
                          );
                        })}
                    </article>
                  ))
                )}
              </section>
              <section>
                <h5>{t("decisionSupport.humanReview")}</h5>
                {selectedEvidence.annotations.length === 0 ? (
                  <p className="decision-no-record">
                    {t("decisionSupport.noAnnotationRecords")}
                  </p>
                ) : (
                  selectedEvidence.annotations.map(
                    ({ annotationSet, inputId }, index) => (
                      <article
                        className="decision-evidence-row"
                        key={`${annotationSet.annotationSetId}-${index}`}
                      >
                        <div>
                          <strong dir="ltr">
                            {annotationSet.annotationSetId}
                          </strong>
                          <span dir="ltr">{inputId}</span>
                          {"reason" in annotationSet &&
                            annotationSet.reason && (
                              <small>{annotationSet.reason}</small>
                            )}
                        </div>
                        <span className="decision-review-state">
                          {t(
                            `analysisLab.groundTruth.status.${annotationSet.reviewStatus}`,
                          )}
                        </span>
                      </article>
                    ),
                  )
                )}
                <p className="decision-review-note">
                  {t("decisionSupport.reviewStatusBoundary")}
                </p>
              </section>
              <section>
                <h5>{t("decisionSupport.classificationAndCounting")}</h5>
                <p className="decision-no-record">
                  {t("decisionSupport.classificationCountingBoundary")}
                </p>
              </section>
            </div>
          )}
        </article>
      </section>

      <section className="decision-support-matrix">
        <header className="decision-section-heading">
          <div>
            <p>{t("decisionSupport.scientificStatesKicker")}</p>
            <h3>{t("decisionSupport.scientificStatesTitle")}</h3>
          </div>
        </header>
        <div className="decision-state-grid">
          <article>
            <FlaskConical size={16} aria-hidden="true" />
            <h4>{t("decisionSupport.states.candidateDetection")}</h4>
            <p>
              {candidateRuns.length > 0
                ? t("decisionSupport.stateDescriptions.candidatePresent")
                : t("decisionSupport.stateDescriptions.candidateAbsent")}
            </p>
          </article>
          <article>
            <FileCheck2 size={16} aria-hidden="true" />
            <h4>{t("decisionSupport.states.groundTruthReview")}</h4>
            <p>
              {reviewedAnnotationSets.length > 0
                ? t(
                    "decisionSupport.stateDescriptions.reviewedAnnotationPresent",
                  )
                : t(
                    "decisionSupport.stateDescriptions.reviewedAnnotationAbsent",
                  )}
            </p>
          </article>
          <article>
            <CheckCircle2 size={16} aria-hidden="true" />
            <h4>{t("decisionSupport.states.modelEvaluation")}</h4>
            <p>
              {modelEvaluations.length > 0
                ? t(
                    "decisionSupport.stateDescriptions.evaluationRecordsPresent",
                  )
                : t("decisionSupport.stateDescriptions.evaluationAbsent")}
            </p>
          </article>
          <article>
            <CircleHelp size={16} aria-hidden="true" />
            <h4>{t("decisionSupport.states.counting")}</h4>
            <p>{t("decisionSupport.stateDescriptions.countingAbsent")}</p>
          </article>
        </div>
        {modelEvaluations.length > 0 && (
          <div className="decision-reference-reports">
            <h4>{t("decisionSupport.modelEvaluations")}</h4>
            {modelEvaluations.map((evaluation, index) => (
              <EvaluationEvidence
                key={`${evaluation.evaluationId}-${index}`}
                evaluation={evaluation}
                metrics={detectionMetrics.find(
                  (metric) => metric.evaluationId === evaluation.evaluationId,
                )}
              />
            ))}
          </div>
        )}
        {referenceReports.length > 0 && (
          <div className="decision-reference-reports">
            <h4>{t("decisionSupport.referenceDiagnostics")}</h4>
            {referenceReports.map((report, index) => (
              <article
                className="decision-evidence-row"
                key={`${report.datasetId}-${report.datasetVersion}-${index}`}
              >
                <div>
                  <strong dir="ltr">
                    {report.datasetId} · {report.datasetVersion}
                  </strong>
                  <span>
                    {t("analysisLab.samples.finalizationNotAssessed")}
                  </span>
                </div>
                <span className="decision-review-state">
                  {t(
                    `analysisLab.samples.referenceReadiness.${report.readiness}`,
                  )}
                </span>
              </article>
            ))}
          </div>
        )}
      </section>

      <footer className="decision-conclusion-boundary">
        <ShieldAlert size={16} aria-hidden="true" />
        <p>{t("decisionSupport.conclusionBoundary")}</p>
      </footer>
    </section>
  );
}

function EvaluationEvidence({
  evaluation,
  metrics,
}: {
  readonly evaluation: ModelEvaluationRun;
  readonly metrics: DetectionMetrics | undefined;
}): ReactElement {
  const { t } = useTranslation();
  return (
    <article className="decision-evidence-row decision-evaluation-row">
      <div>
        <strong dir="ltr">{evaluation.evaluationId}</strong>
        <span>
          {t("analysisLab.evaluation.model")}:{" "}
          {evaluation.modelMetadata.modelId} ·{" "}
          {evaluation.modelMetadata.version}
        </span>
        <span dir="ltr">
          {evaluation.datasetId} · {evaluation.datasetVersion}
        </span>
        {"reason" in evaluation && evaluation.reason && (
          <small>{evaluation.reason}</small>
        )}
        {evaluation.limitations?.map((limitation, index) => (
          <small key={`${evaluation.evaluationId}-limitation-${index}`}>
            {limitation}
          </small>
        ))}
      </div>
      <span className="decision-review-state">
        {t(`analysisLab.evaluation.status.${evaluation.status}`)}
      </span>
      <span>
        {t("analysisLab.evaluation.split")}:{" "}
        {t(`analysisLab.samples.splits.${evaluation.datasetSplit}`)}
      </span>
      {metrics ? (
        <div className="decision-evaluation-metrics">
          <span>
            {t("analysisLab.evaluation.tp")}: {metrics.counts.truePositives}
          </span>
          <span>
            {t("analysisLab.evaluation.fp")}: {metrics.counts.falsePositives}
          </span>
          <span>
            {t("analysisLab.evaluation.fn")}: {metrics.counts.falseNegatives}
          </span>
          {(
            [
              ["precision", metrics.precision],
              ["recall", metrics.recall],
              ["f1Score", metrics.f1Score],
            ] as const
          ).map(([key, metric]) => (
            <span key={key}>
              {t(`analysisLab.metrics.${key}`)}:{" "}
              <MetricEvidence metric={metric} />
            </span>
          ))}
          <small>{t("analysisLab.evaluation.metricsAreDeclared")}</small>
        </div>
      ) : (
        <span>{t("analysisLab.evaluation.metricsUnavailable")}</span>
      )}
    </article>
  );
}
