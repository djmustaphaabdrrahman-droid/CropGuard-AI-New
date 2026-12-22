import { useRef, useState } from "react";
import type { ComponentRef, ReactElement, ReactNode } from "react";
import { useTranslation } from "react-i18next";
import {
  Activity,
  Boxes,
  ChartNoAxesCombined,
  CircleAlert,
  ClipboardCheck,
  Database,
  FileSearch,
  type LucideIcon,
  ScanSearch,
  Thermometer,
} from "lucide-react";
import type { DatasetProvenance } from "../../models/Dataset";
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
import type { ObservationProvenance } from "../../models/Observation";
import type {
  DatasetReferenceResolutionReport,
  ReferenceResolutionResult,
} from "../../models/ReferenceResolver";
import type { SampleInputSet } from "../../models/SampleInputSet";
import type { SensorInput, SensorDataModality } from "../../models/SensorInput";
import type { AcquisitionEvent } from "../../models/AcquisitionEvent";
import type { AcquisitionEventInput } from "../../models/AcquisitionEventInput";
import type {
  SensorSpatialAssociation,
  TemporalSynchronization,
} from "../../models/SensorAssociation";

export interface MultimodalDataAnalysisLabProps {
  readonly datasets?: readonly MultimodalDataset[];
  readonly sampleInputSets?: readonly SampleInputSet[];
  readonly acquisitionEvents?: readonly AcquisitionEvent[];
  readonly acquisitionEventInputs?: readonly AcquisitionEventInput[];
  readonly sensorInputs?: readonly SensorInput[];
  readonly annotationSets?: readonly GroundTruthAnnotationSet[];
  readonly detectionRuns?: readonly DetectionPipelineRun[];
  readonly modelEvaluations?: readonly ModelEvaluationRun[];
  readonly detectionMetrics?: readonly DetectionMetrics[];
  readonly referenceResolution?: ReferenceResolutionResult;
  readonly referenceReports?: readonly DatasetReferenceResolutionReport[];
  readonly temporalSynchronizations?: readonly TemporalSynchronization[];
  readonly spatialAssociations?: readonly SensorSpatialAssociation[];
}

type AnalysisArea = "inputs" | "samples" | "detections" | "evaluation";

interface AnalysisAreaDefinition {
  readonly key: AnalysisArea;
  readonly icon: LucideIcon;
}

const analysisAreas: readonly AnalysisAreaDefinition[] = [
  { key: "inputs", icon: FileSearch },
  { key: "samples", icon: Boxes },
  { key: "detections", icon: ScanSearch },
  { key: "evaluation", icon: ChartNoAxesCombined },
];

const modalityOrder: readonly SensorDataModality[] = [
  "rgb",
  "thermal",
  "uv",
  "position",
  "motion",
  "other",
];

const observationProvenanceKeys: Readonly<
  Record<ObservationProvenance, string>
> = {
  synthetic: "sensorCenter.provenance.synthetic",
  real_sensor: "sensorCenter.provenance.realSensor",
  manual: "sensorCenter.provenance.manual",
  unknown: "sensorCenter.provenance.unknown",
};

const datasetProvenanceKeys: Readonly<Record<DatasetProvenance, string>> = {
  real: "analysisLab.provenance.dataset.real",
  synthetic: "analysisLab.provenance.dataset.synthetic",
  mixed: "analysisLab.provenance.dataset.mixed",
  unknown: "analysisLab.provenance.dataset.unknown",
};

interface LabeledValueProps {
  readonly label: string;
  readonly children: ReactNode;
}

function LabeledValue({ label, children }: LabeledValueProps): ReactElement {
  return (
    <div className="analysis-lab-value">
      <dt>{label}</dt>
      <dd>{children}</dd>
    </div>
  );
}

interface EmptyWorkspaceProps {
  readonly title: string;
  readonly description: string;
}

function EmptyWorkspace({
  title,
  description,
}: EmptyWorkspaceProps): ReactElement {
  return (
    <div className="analysis-lab-empty">
      <CircleAlert size={20} strokeWidth={1.6} aria-hidden="true" />
      <h3>{title}</h3>
      <p>{description}</p>
    </div>
  );
}

interface InputDetailProps {
  readonly input: SensorInput;
}

function InputDetail({ input }: InputDetailProps): ReactElement {
  const { t } = useTranslation();
  const isThermalImage =
    input.inputKind === "image_frame" && input.modality === "thermal";
  const isThermalSample =
    input.inputKind === "sensor_sample" && input.modality === "thermal";

  return (
    <dl className="analysis-lab-metadata">
      <LabeledValue label={t("sensorCenter.metadata.inputId")}>
        <code dir="ltr">{input.inputId}</code>
      </LabeledValue>
      <LabeledValue label={t("sensorCenter.metadata.modality")}>
        {t(`sensorCenter.modalities.${input.modality}`)}
      </LabeledValue>
      <LabeledValue label={t("sensorCenter.metadata.inputKind")}>
        {t(`sensorCenter.inputKinds.${input.inputKind}`)}
      </LabeledValue>
      <LabeledValue label={t("sensorCenter.metadata.availability")}>
        {t(`sensorCenter.availability.${input.availabilityStatus}`)}
      </LabeledValue>
      <LabeledValue label={t("sensorCenter.metadata.validity")}>
        {input.availabilityStatus === "received"
          ? t(`sensorCenter.validity.${input.validityStatus}`)
          : t("sensorCenter.states.notApplicable")}
      </LabeledValue>
      <LabeledValue label={t("sensorCenter.metadata.provenance")}>
        {t(observationProvenanceKeys[input.provenance])}
      </LabeledValue>
      {input.sensorId !== undefined && (
        <LabeledValue label={t("sensorCenter.metadata.sensorId")}>
          <code dir="ltr">{input.sensorId}</code>
        </LabeledValue>
      )}
      {input.availabilityStatus === "received" && (
        <LabeledValue label={t("sensorCenter.metadata.timestamp")}>
          <time dateTime={input.timestamp} dir="ltr">
            {input.timestamp}
          </time>
        </LabeledValue>
      )}
      {input.inputKind === "image_frame" && (
        <>
          {input.imageWidth !== undefined && (
            <LabeledValue label={t("sensorCenter.metadata.imageWidth")}>
              <bdi dir="ltr">{input.imageWidth}</bdi>
            </LabeledValue>
          )}
          {input.imageHeight !== undefined && (
            <LabeledValue label={t("sensorCenter.metadata.imageHeight")}>
              <bdi dir="ltr">{input.imageHeight}</bdi>
            </LabeledValue>
          )}
        </>
      )}
      {input.declaredUnit !== undefined && (
        <LabeledValue label={t("sensorCenter.metadata.declaredUnit")}>
          {input.declaredUnit}
        </LabeledValue>
      )}
      {isThermalImage && (
        <>
          <LabeledValue label={t("sensorCenter.thermal.representation")}>
            {t(
              `sensorCenter.thermal.representations.${input.thermalRepresentation ?? "notProvided"}`,
            )}
          </LabeledValue>
          <LabeledValue label={t("sensorCenter.thermal.calibration")}>
            {t(
              `sensorCenter.thermal.calibrationStates.${input.calibrationStatus ?? "notProvided"}`,
            )}
          </LabeledValue>
          <LabeledValue label={t("sensorCenter.thermal.emissivity")}>
            {input.emissivity === undefined ? (
              t("sensorCenter.states.notProvided")
            ) : (
              <bdi dir="ltr">{input.emissivity}</bdi>
            )}
          </LabeledValue>
        </>
      )}
      {isThermalSample && (
        <LabeledValue label={t("sensorCenter.thermal.representation")}>
          {t("analysisLab.thermal.sampleNotImage")}
        </LabeledValue>
      )}
      {input.payloadReference !== undefined && (
        <LabeledValue label={t("sensorCenter.metadata.opaquePayloadReference")}>
          <code dir="ltr">{input.payloadReference}</code>
        </LabeledValue>
      )}
    </dl>
  );
}

interface MetricValueProps {
  readonly metric: MetricState | undefined;
}

function MetricValue({ metric }: MetricValueProps): ReactElement {
  const { t } = useTranslation();
  if (!metric) {
    return <span>{t("analysisLab.metrics.noRecord")}</span>;
  }

  return (
    <span
      className={`analysis-metric-state analysis-metric-state--${metric.status}`}
    >
      {metric.status === "calculated" ? (
        <>
          <strong>{t("analysisLab.metrics.states.calculated")}</strong>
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

function DetectionResultContent({
  result,
}: {
  readonly result: DetectionResult | undefined;
}): ReactElement {
  const { t } = useTranslation();
  if (!result) {
    return (
      <p className="analysis-lab-muted">
        {t("analysisLab.detections.noResult")}
      </p>
    );
  }

  if (result.executionStatus !== "completed") {
    return (
      <div className="analysis-lab-status-copy">
        <strong>
          {t(`analysisLab.detections.status.${result.executionStatus}`)}
        </strong>
        <p>{result.reason}</p>
      </div>
    );
  }

  if (result.candidates.length === 0) {
    return (
      <p className="analysis-lab-muted">
        {t("analysisLab.detections.completedWithoutCandidates")}
      </p>
    );
  }

  return (
    <div className="analysis-lab-table-wrap">
      <table className="analysis-lab-table">
        <thead>
          <tr>
            <th>{t("analysisLab.detections.candidateId")}</th>
            <th>{t("analysisLab.detections.boundingBox")}</th>
            <th>{t("analysisLab.detections.detectionConfidence")}</th>
            <th>{t("analysisLab.detections.classification")}</th>
            <th>{t("analysisLab.detections.classificationConfidence")}</th>
          </tr>
        </thead>
        <tbody>
          {result.candidates.map((candidate) => {
            const classification = result.classifications?.find(
              (item) => item.candidateId === candidate.candidateId,
            );
            const { x, y, width, height } = candidate.boundingBox;
            return (
              <tr key={candidate.candidateId}>
                <td>
                  <code dir="ltr">{candidate.candidateId}</code>
                </td>
                <td>
                  <code dir="ltr">
                    x {x}, y {y}, w {width}, h {height}
                  </code>
                </td>
                <td>
                  {candidate.confidenceScore === undefined ? (
                    t("analysisLab.states.notProvided")
                  ) : (
                    <bdi dir="ltr">{candidate.confidenceScore}</bdi>
                  )}
                </td>
                <td>
                  {classification ? (
                    <span>
                      {classification.label}
                      <small className="analysis-lab-field-note">
                        {t("analysisLab.detections.declaredClassLabel")}
                      </small>
                    </span>
                  ) : (
                    t("analysisLab.detections.noClassification")
                  )}
                </td>
                <td>
                  {!classification ||
                  classification.confidenceScore === undefined ? (
                    t("analysisLab.states.notProvided")
                  ) : (
                    <bdi dir="ltr">{classification.confidenceScore}</bdi>
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function GroundTruthList({
  annotationSets,
}: {
  readonly annotationSets: readonly GroundTruthAnnotationSet[];
}): ReactElement {
  const { t } = useTranslation();
  if (annotationSets.length === 0) {
    return (
      <p className="analysis-lab-muted">
        {t("analysisLab.groundTruth.noSets")}
      </p>
    );
  }

  return (
    <div className="analysis-lab-record-list">
      {annotationSets.map((annotationSet, index) => (
        <article
          className="analysis-lab-record"
          key={`${annotationSet.annotationSetId}-${index}`}
        >
          <div className="analysis-lab-record-heading">
            <code dir="ltr">{annotationSet.annotationSetId}</code>
            <span className="analysis-lab-status-pill">
              {t(
                `analysisLab.groundTruth.status.${annotationSet.reviewStatus}`,
              )}
            </span>
          </div>
          <p>
            {annotationSet.annotations === undefined
              ? t("analysisLab.groundTruth.annotationCountUnavailable")
              : t("analysisLab.groundTruth.annotationCount", {
                  count: annotationSet.annotations.length,
                })}
          </p>
          {"reason" in annotationSet && annotationSet.reason && (
            <p className="analysis-lab-record-reason">{annotationSet.reason}</p>
          )}
          {annotationSet.annotations?.map((annotation) => (
            <div
              className="analysis-lab-annotation"
              key={annotation.annotationId}
            >
              <code dir="ltr">{annotation.annotationId}</code>
              <span>
                {annotation.classReference.status === "identified"
                  ? t("analysisLab.groundTruth.declaredClass", {
                      classId: annotation.classReference.classId,
                    })
                  : t("analysisLab.groundTruth.unresolvedClass")}
              </span>
            </div>
          ))}
        </article>
      ))}
    </div>
  );
}

export function MultimodalDataAnalysisLab({
  datasets = [],
  sampleInputSets = [],
  acquisitionEvents = [],
  acquisitionEventInputs = [],
  sensorInputs = [],
  annotationSets = [],
  detectionRuns = [],
  modelEvaluations = [],
  detectionMetrics = [],
  referenceResolution,
  referenceReports = [],
  temporalSynchronizations = [],
  spatialAssociations = [],
}: MultimodalDataAnalysisLabProps): ReactElement {
  const { t } = useTranslation();
  const [activeArea, setActiveArea] = useState<AnalysisArea>("inputs");
  const [selectedModality, setSelectedModality] =
    useState<SensorDataModality>("rgb");
  const [selectedInputIndex, setSelectedInputIndex] = useState(0);
  const [selectedSampleIndex, setSelectedSampleIndex] = useState(0);
  const [selectedDetectionIndex, setSelectedDetectionIndex] = useState(0);
  const analysisAreaTabRefs = useRef<Array<ComponentRef<"button"> | null>>([]);

  const selectedInputs = sensorInputs.filter(
    (input) => input.modality === selectedModality,
  );
  const selectedInput = selectedInputs[selectedInputIndex];
  const datasetSamples = datasets.flatMap((dataset) =>
    dataset.samples.map((sample) => ({ dataset, sample })),
  );
  const selectedDatasetSample = datasetSamples[selectedSampleIndex];
  const selectedInputSets = selectedDatasetSample
    ? sampleInputSets.filter(
        (inputSet) =>
          inputSet.inputSetId === selectedDatasetSample.sample.sampleInputSetId,
      )
    : [];
  const selectedDetectionRun = detectionRuns[selectedDetectionIndex];
  const selectedDetectionResult = selectedDetectionRun?.detectionResult;
  const hasSuppliedRecords =
    referenceResolution !== undefined ||
    referenceReports.length > 0 ||
    [
      datasets,
      sampleInputSets,
      acquisitionEvents,
      acquisitionEventInputs,
      sensorInputs,
      annotationSets,
      detectionRuns,
      modelEvaluations,
      detectionMetrics,
      temporalSynchronizations,
      spatialAssociations,
    ].some((records) => records.length > 0);
  const allDatasetReports =
    referenceResolution?.datasetReports ?? referenceReports;
  const selectedDatasetReport = selectedDatasetSample
    ? allDatasetReports.filter(
        (report) =>
          report.datasetId === selectedDatasetSample.dataset.datasetId &&
          report.datasetVersion ===
            selectedDatasetSample.dataset.datasetVersion,
      )
    : allDatasetReports;

  const selectAreaAt = (index: number): void => {
    const area = analysisAreas[index];
    if (area) {
      setActiveArea(area.key);
      analysisAreaTabRefs.current[index]?.focus();
    }
  };

  return (
    <section
      className="analysis-lab section-anchor"
      aria-labelledby="analysis-lab-title"
    >
      <header className="analysis-lab-hero">
        <div className="analysis-lab-hero-copy">
          <p className="analysis-lab-eyebrow">{t("analysisLab.eyebrow")}</p>
          <h2 id="analysis-lab-title">{t("analysisLab.title")}</h2>
          <p>{t("analysisLab.description")}</p>
        </div>
        <div className="analysis-lab-availability">
          <Database size={17} strokeWidth={1.7} aria-hidden="true" />
          <span>
            <small>{t("analysisLab.dataSourceLabel")}</small>
            <strong>
              {t(
                hasSuppliedRecords
                  ? "analysisLab.recordsSupplied"
                  : "analysisLab.noRecordsByDefault",
              )}
            </strong>
          </span>
        </div>
      </header>

      <nav
        className="analysis-lab-navigation"
        role="tablist"
        aria-label={t("analysisLab.navigationLabel")}
        aria-orientation="horizontal"
      >
        {analysisAreas.map(({ key, icon: Icon }, index) => (
          <button
            className={`analysis-lab-tab${activeArea === key ? " is-active" : ""}`}
            id={`analysis-lab-tab-${key}`}
            key={key}
            ref={(element): void => {
              analysisAreaTabRefs.current[index] = element;
            }}
            type="button"
            role="tab"
            aria-selected={activeArea === key}
            aria-controls={`analysis-lab-panel-${key}`}
            tabIndex={activeArea === key ? 0 : -1}
            onClick={(): void => setActiveArea(key)}
            onKeyDown={(event): void => {
              const isRtl = document.documentElement.dir === "rtl";
              const nextKey = isRtl ? "ArrowLeft" : "ArrowRight";
              const previousKey = isRtl ? "ArrowRight" : "ArrowLeft";
              if (event.key === nextKey) {
                event.preventDefault();
                selectAreaAt((index + 1) % analysisAreas.length);
              } else if (event.key === previousKey) {
                event.preventDefault();
                selectAreaAt(
                  (index - 1 + analysisAreas.length) % analysisAreas.length,
                );
              } else if (event.key === "Home") {
                event.preventDefault();
                selectAreaAt(0);
              } else if (event.key === "End") {
                event.preventDefault();
                selectAreaAt(analysisAreas.length - 1);
              }
            }}
          >
            <Icon size={16} strokeWidth={1.7} aria-hidden="true" />
            <span>{t(`analysisLab.areas.${key}`)}</span>
          </button>
        ))}
      </nav>

      <div
        className="analysis-lab-workspace"
        role="tabpanel"
        id={`analysis-lab-panel-${activeArea}`}
        aria-labelledby={`analysis-lab-tab-${activeArea}`}
        key={activeArea}
      >
        {activeArea === "inputs" && (
          <div className="analysis-lab-inputs-area">
            <header className="analysis-lab-area-heading">
              <div>
                <p className="analysis-lab-section-kicker">
                  {t("analysisLab.inputs.kicker")}
                </p>
                <h3>{t("analysisLab.inputs.title")}</h3>
                <p>{t("analysisLab.inputs.description")}</p>
              </div>
              <span className="analysis-lab-total">
                {t("analysisLab.inputs.recordCount", {
                  count: sensorInputs.length,
                })}
              </span>
            </header>
            <nav
              className="analysis-lab-modality-tabs"
              aria-label={t("sensorCenter.modalityNavigation")}
            >
              {modalityOrder.map((modality) => (
                <button
                  className={
                    selectedModality === modality ? "is-selected" : undefined
                  }
                  key={modality}
                  type="button"
                  aria-pressed={selectedModality === modality}
                  onClick={(): void => {
                    setSelectedModality(modality);
                    setSelectedInputIndex(0);
                  }}
                >
                  {modality === "thermal" ? (
                    <Thermometer size={14} aria-hidden="true" />
                  ) : (
                    <Activity size={14} aria-hidden="true" />
                  )}
                  {t(`sensorCenter.modalities.${modality}`)}
                  <small>
                    {
                      sensorInputs.filter(
                        (input) => input.modality === modality,
                      ).length
                    }
                  </small>
                </button>
              ))}
            </nav>
            <div className="analysis-lab-inspector">
              <div className="analysis-lab-input-list">
                <h4>{t("analysisLab.inputs.recordsTitle")}</h4>
                {selectedInputs.length === 0 ? (
                  <EmptyWorkspace
                    title={t("analysisLab.inputs.emptyTitle")}
                    description={t("analysisLab.inputs.emptyDescription")}
                  />
                ) : (
                  selectedInputs.map((input, index) => (
                    <button
                      className={`analysis-lab-input-entry${index === selectedInputIndex ? " is-selected" : ""}`}
                      key={`${input.inputId}-${index}`}
                      type="button"
                      aria-pressed={index === selectedInputIndex}
                      onClick={(): void => setSelectedInputIndex(index)}
                    >
                      <span>
                        <strong dir="ltr">{input.inputId}</strong>
                        <small>
                          {t(`sensorCenter.inputKinds.${input.inputKind}`)}
                        </small>
                      </span>
                      <span className="analysis-lab-entry-state">
                        {t(
                          `sensorCenter.availability.${input.availabilityStatus}`,
                        )}
                      </span>
                    </button>
                  ))
                )}
              </div>
              <aside className="analysis-lab-detail-panel">
                {selectedInput ? (
                  <>
                    <div className="analysis-lab-panel-heading">
                      <p className="analysis-lab-section-kicker">
                        {t("analysisLab.inputs.metadataKicker")}
                      </p>
                      <h4>{t("analysisLab.inputs.metadataTitle")}</h4>
                    </div>
                    <InputDetail input={selectedInput} />
                    {selectedInput.modality === "thermal" && (
                      <p className="analysis-lab-scientific-note">
                        {t("analysisLab.thermal.scientificBoundary")}
                      </p>
                    )}
                  </>
                ) : (
                  <div className="analysis-lab-detail-empty">
                    {selectedModality === "thermal" ? (
                      <Thermometer size={20} aria-hidden="true" />
                    ) : (
                      <FileSearch size={20} aria-hidden="true" />
                    )}
                    <p>{t("analysisLab.inputs.selectRecord")}</p>
                    {selectedModality === "thermal" && (
                      <p>{t("analysisLab.thermal.emptyGuidance")}</p>
                    )}
                  </div>
                )}
              </aside>
            </div>
          </div>
        )}

        {activeArea === "samples" && (
          <div className="analysis-lab-samples-area">
            <header className="analysis-lab-area-heading">
              <div>
                <p className="analysis-lab-section-kicker">
                  {t("analysisLab.samples.kicker")}
                </p>
                <h3>{t("analysisLab.samples.title")}</h3>
                <p>{t("analysisLab.samples.description")}</p>
              </div>
              <span className="analysis-lab-total">
                {t("analysisLab.samples.datasetCount", {
                  count: datasets.length,
                })}
              </span>
            </header>
            {datasetSamples.length === 0 ? (
              <EmptyWorkspace
                title={t("analysisLab.samples.emptyTitle")}
                description={t("analysisLab.samples.emptyDescription")}
              />
            ) : (
              <div className="analysis-lab-explorer">
                <div className="analysis-lab-record-list">
                  {datasetSamples.map(({ dataset, sample }, index) => (
                    <button
                      className={`analysis-lab-sample-entry${index === selectedSampleIndex ? " is-selected" : ""}`}
                      key={`${dataset.datasetId}-${sample.sampleId}-${index}`}
                      type="button"
                      aria-pressed={index === selectedSampleIndex}
                      onClick={(): void => setSelectedSampleIndex(index)}
                    >
                      <span>
                        <strong dir="ltr">{sample.sampleId}</strong>
                        <small dir="ltr">{dataset.datasetId}</small>
                      </span>
                      <span className="analysis-lab-entry-state">
                        {t(datasetProvenanceKeys[sample.provenance])}
                      </span>
                    </button>
                  ))}
                </div>
                {selectedDatasetSample && (
                  <div className="analysis-lab-sample-details">
                    <div className="analysis-lab-dataset-strip">
                      <span>
                        <small>{t("analysisLab.samples.dataset")}</small>
                        <strong dir="ltr">
                          {selectedDatasetSample.dataset.datasetId}
                        </strong>
                      </span>
                      <span>
                        <small>{t("analysisLab.samples.version")}</small>
                        <strong dir="ltr">
                          {selectedDatasetSample.dataset.datasetVersion}
                        </strong>
                      </span>
                      <span>
                        <small>{t("analysisLab.samples.status")}</small>
                        <strong>
                          {t(
                            `analysisLab.samples.datasetStatus.${selectedDatasetSample.dataset.status}`,
                          )}
                        </strong>
                      </span>
                      <span>
                        <small>{t("analysisLab.samples.provenance")}</small>
                        <strong>
                          {t(
                            datasetProvenanceKeys[
                              selectedDatasetSample.dataset.provenance
                            ],
                          )}
                        </strong>
                      </span>
                    </div>
                    <section className="analysis-lab-linkage">
                      <h4>{t("analysisLab.samples.sampleRecord")}</h4>
                      <dl className="analysis-lab-metadata">
                        <LabeledValue label={t("analysisLab.samples.sampleId")}>
                          <code dir="ltr">
                            {selectedDatasetSample.sample.sampleId}
                          </code>
                        </LabeledValue>
                        <LabeledValue
                          label={t("analysisLab.samples.sampleProvenance")}
                        >
                          {t(
                            datasetProvenanceKeys[
                              selectedDatasetSample.sample.provenance
                            ],
                          )}
                        </LabeledValue>
                        <LabeledValue label={t("analysisLab.samples.split")}>
                          {selectedDatasetSample.sample.split
                            ? t(
                                `analysisLab.samples.splits.${selectedDatasetSample.sample.split}`,
                              )
                            : t("analysisLab.states.notAssigned")}
                        </LabeledValue>
                        <LabeledValue
                          label={t("analysisLab.samples.inputSetId")}
                        >
                          <code dir="ltr">
                            {selectedDatasetSample.sample.sampleInputSetId}
                          </code>
                        </LabeledValue>
                      </dl>
                    </section>
                    <section className="analysis-lab-linkage">
                      <h4>{t("analysisLab.samples.inputSets")}</h4>
                      {selectedInputSets.length === 0 ? (
                        <p className="analysis-lab-muted">
                          {t("analysisLab.samples.noInputSet")}
                        </p>
                      ) : (
                        selectedInputSets.map((inputSet, index) => {
                          const event = acquisitionEvents.find(
                            (item) => item.eventId === inputSet.eventId,
                          );
                          const eventLinks = inputSet.eventInputIds.map(
                            (eventInputId) => ({
                              eventInputId,
                              association: acquisitionEventInputs.find(
                                (item) => item.eventInputId === eventInputId,
                              ),
                            }),
                          );
                          return (
                            <article
                              className="analysis-lab-record"
                              key={`${inputSet.inputSetId}-${index}`}
                            >
                              <div className="analysis-lab-record-heading">
                                <code dir="ltr">{inputSet.inputSetId}</code>
                                <span className="analysis-lab-status-pill">
                                  {t(
                                    `analysisLab.samples.experimentModes.${inputSet.experimentMode}`,
                                  )}
                                </span>
                              </div>
                              <dl className="analysis-lab-metadata">
                                <LabeledValue
                                  label={t(
                                    "analysisLab.samples.acquisitionEvent",
                                  )}
                                >
                                  <code dir="ltr">{inputSet.eventId}</code>
                                </LabeledValue>
                                {event && (
                                  <>
                                    <LabeledValue
                                      label={t(
                                        "analysisLab.samples.acquisitionSession",
                                      )}
                                    >
                                      <code dir="ltr">
                                        {event.acquisitionSessionId}
                                      </code>
                                    </LabeledValue>
                                    <LabeledValue
                                      label={t("analysisLab.samples.eventTime")}
                                    >
                                      <time
                                        dateTime={event.eventTimestamp}
                                        dir="ltr"
                                      >
                                        {event.eventTimestamp}
                                      </time>
                                    </LabeledValue>
                                    <LabeledValue
                                      label={t(
                                        "analysisLab.samples.eventProvenance",
                                      )}
                                    >
                                      {t(
                                        observationProvenanceKeys[
                                          event.provenance
                                        ],
                                      )}
                                    </LabeledValue>
                                  </>
                                )}
                              </dl>
                              {!event && (
                                <p className="analysis-lab-muted">
                                  {t("analysisLab.samples.eventNotSupplied")}
                                </p>
                              )}
                              <div className="analysis-lab-association-list">
                                {eventLinks.map(
                                  ({ eventInputId, association }) => {
                                    const input = association
                                      ? sensorInputs.find(
                                          (item) =>
                                            item.inputId ===
                                            association.inputId,
                                        )
                                      : undefined;
                                    return (
                                      <div
                                        className="analysis-lab-association-row"
                                        key={eventInputId}
                                      >
                                        <span>
                                          <small>
                                            {t(
                                              "analysisLab.samples.eventInputAssociation",
                                            )}
                                          </small>
                                          <code dir="ltr">{eventInputId}</code>
                                        </span>
                                        {association ? (
                                          <span>
                                            <small>
                                              {t(
                                                "analysisLab.samples.sensorInputReference",
                                              )}
                                            </small>
                                            <code dir="ltr">
                                              {association.inputId}
                                            </code>
                                            <small>
                                              {t(
                                                "analysisLab.samples.associationEventId",
                                              )}
                                              :{" "}
                                              <code dir="ltr">
                                                {association.eventId}
                                              </code>
                                            </small>
                                            {input && (
                                              <small>
                                                {t(
                                                  `sensorCenter.modalities.${input.modality}`,
                                                )}{" "}
                                                ·{" "}
                                                {t(
                                                  `sensorCenter.inputKinds.${input.inputKind}`,
                                                )}
                                              </small>
                                            )}
                                            {!input && (
                                              <small>
                                                {t(
                                                  "analysisLab.samples.sensorInputNotSupplied",
                                                )}
                                              </small>
                                            )}
                                            {association.eventId !==
                                              inputSet.eventId && (
                                              <small className="analysis-lab-record-reason">
                                                {t(
                                                  "analysisLab.samples.associationEventMismatch",
                                                )}
                                              </small>
                                            )}
                                          </span>
                                        ) : (
                                          <span className="analysis-lab-muted">
                                            {t(
                                              "analysisLab.samples.associationNotSupplied",
                                            )}
                                          </span>
                                        )}
                                      </div>
                                    );
                                  },
                                )}
                              </div>
                              {eventLinks.some(({ association }) =>
                                association
                                  ? temporalSynchronizations.some((sync) =>
                                      sync.inputs.some(
                                        (timing) =>
                                          timing.inputId ===
                                          association.inputId,
                                      ),
                                    ) ||
                                    spatialAssociations.some(
                                      (spatial) =>
                                        spatial.inputId === association.inputId,
                                    )
                                  : false,
                              ) && (
                                <div className="analysis-lab-declarations">
                                  <h5>
                                    {t(
                                      "analysisLab.samples.associationDeclarations",
                                    )}
                                  </h5>
                                  {eventLinks.map(
                                    ({ eventInputId, association }) => {
                                      if (!association) {
                                        return null;
                                      }
                                      const temporal =
                                        temporalSynchronizations.find((sync) =>
                                          sync.inputs.some(
                                            (timing) =>
                                              timing.inputId ===
                                              association.inputId,
                                          ),
                                        );
                                      const spatial = spatialAssociations.find(
                                        (item) =>
                                          item.inputId === association.inputId,
                                      );
                                      if (!temporal && !spatial) {
                                        return null;
                                      }
                                      return (
                                        <div
                                          className="analysis-lab-association-row"
                                          key={`${eventInputId}-declaration`}
                                        >
                                          <code dir="ltr">
                                            {association.inputId}
                                          </code>
                                          {temporal && (
                                            <span>
                                              {t(
                                                "analysisLab.samples.synchronization",
                                              )}
                                              :{" "}
                                              {t(
                                                `analysisLab.samples.synchronizationStates.${temporal.synchronizationStatus ?? "unknown"}`,
                                              )}
                                            </span>
                                          )}
                                          {spatial && (
                                            <span>
                                              {t(
                                                "analysisLab.samples.spatialAssociation",
                                              )}
                                              :{" "}
                                              {t(
                                                `analysisLab.samples.spatialStates.${spatial.associationStatus ?? "unknown"}`,
                                              )}
                                            </span>
                                          )}
                                        </div>
                                      );
                                    },
                                  )}
                                </div>
                              )}
                            </article>
                          );
                        })
                      )}
                    </section>
                    {(referenceResolution || referenceReports.length > 0) && (
                      <section className="analysis-lab-linkage">
                        <h4>{t("analysisLab.samples.referenceDiagnostics")}</h4>
                        {(selectedDatasetReport ?? []).length === 0 ? (
                          <p className="analysis-lab-muted">
                            {t("analysisLab.samples.noDatasetReport")}
                          </p>
                        ) : (
                          (selectedDatasetReport ?? []).map((report) => (
                            <article
                              className="analysis-lab-record"
                              key={`${report.datasetId}-${report.datasetVersion}`}
                            >
                              <div className="analysis-lab-record-heading">
                                <code dir="ltr">
                                  {report.datasetId} · {report.datasetVersion}
                                </code>
                                <span className="analysis-lab-status-pill">
                                  {t(
                                    `analysisLab.samples.referenceReadiness.${report.readiness}`,
                                  )}
                                </span>
                              </div>
                              <p className="analysis-lab-muted">
                                {t(
                                  "analysisLab.samples.finalizationNotAssessed",
                                )}
                              </p>
                              {report.diagnostics.length === 0 ? (
                                <p className="analysis-lab-muted">
                                  {t("analysisLab.samples.noDiagnostics")}
                                </p>
                              ) : (
                                report.diagnostics.map((diagnostic, index) => (
                                  <p
                                    className="analysis-lab-diagnostic"
                                    key={`${diagnostic.code}-${index}`}
                                  >
                                    <strong>{diagnostic.code}</strong>
                                    <span>
                                      {t(
                                        `analysisLab.samples.diagnosticStages.${diagnostic.stage}`,
                                      )}{" "}
                                      ·{" "}
                                      {t(
                                        `analysisLab.samples.diagnosticSeverity.${diagnostic.severity}`,
                                      )}
                                    </span>
                                    {diagnostic.referenceId && (
                                      <code dir="ltr">
                                        {diagnostic.referenceId}
                                      </code>
                                    )}
                                    <span>{diagnostic.message}</span>
                                    <span>
                                      {diagnostic.blocksFinalization
                                        ? t(
                                            "analysisLab.samples.blocksFinalization",
                                          )
                                        : t(
                                            "analysisLab.samples.doesNotBlockFinalization",
                                          )}
                                    </span>
                                  </p>
                                ))
                              )}
                            </article>
                          ))
                        )}
                      </section>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {activeArea === "detections" && (
          <div className="analysis-lab-detections-area">
            <header className="analysis-lab-area-heading">
              <div>
                <p className="analysis-lab-section-kicker">
                  {t("analysisLab.detections.kicker")}
                </p>
                <h3>{t("analysisLab.detections.title")}</h3>
                <p>{t("analysisLab.detections.description")}</p>
              </div>
              <span className="analysis-lab-total">
                {t("analysisLab.detections.runCount", {
                  count: detectionRuns.length,
                })}
              </span>
            </header>
            {detectionRuns.length === 0 ? (
              <EmptyWorkspace
                title={t("analysisLab.detections.emptyTitle")}
                description={t("analysisLab.detections.emptyDescription")}
              />
            ) : (
              <div className="analysis-lab-detection-workspace">
                <div className="analysis-lab-record-list">
                  {detectionRuns.map((run, index) => (
                    <button
                      className={`analysis-lab-sample-entry${index === selectedDetectionIndex ? " is-selected" : ""}`}
                      key={`${run.input.referenceId}-${index}`}
                      type="button"
                      aria-pressed={index === selectedDetectionIndex}
                      onClick={(): void => setSelectedDetectionIndex(index)}
                    >
                      <span>
                        <strong dir="ltr">{run.input.referenceId}</strong>
                        <small>{run.input.dataType}</small>
                      </span>
                      <span className="analysis-lab-entry-state">
                        {run.detectionResult
                          ? t(
                              `analysisLab.detections.status.${run.detectionResult.executionStatus}`,
                            )
                          : t("analysisLab.states.notAssessed")}
                      </span>
                    </button>
                  ))}
                </div>
                {selectedDetectionRun && (
                  <div className="analysis-lab-detection-details">
                    <div className="analysis-lab-record analysis-lab-run-summary">
                      <div className="analysis-lab-record-heading">
                        <h4>{t("analysisLab.detections.runInput")}</h4>
                        <span className="analysis-lab-status-pill">
                          {t(
                            `analysisLab.detections.preprocessing.${selectedDetectionRun.preprocessingStatus}`,
                          )}
                        </span>
                      </div>
                      <dl className="analysis-lab-metadata">
                        <LabeledValue
                          label={t("analysisLab.detections.inputReference")}
                        >
                          <code dir="ltr">
                            {selectedDetectionRun.input.referenceId}
                          </code>
                        </LabeledValue>
                        <LabeledValue
                          label={t("analysisLab.detections.inputProvenance")}
                        >
                          {t(
                            observationProvenanceKeys[
                              selectedDetectionRun.input.provenance
                            ],
                          )}
                        </LabeledValue>
                        <LabeledValue
                          label={t("analysisLab.detections.modelMetadata")}
                        >
                          {selectedDetectionRun.modelMetadata ? (
                            <code dir="ltr">
                              {selectedDetectionRun.modelMetadata.modelId}
                              {selectedDetectionRun.modelMetadata.version
                                ? ` · ${selectedDetectionRun.modelMetadata.version}`
                                : ""}
                            </code>
                          ) : (
                            t("analysisLab.states.notProvided")
                          )}
                        </LabeledValue>
                      </dl>
                      <p className="analysis-lab-scientific-note">
                        {t("analysisLab.detections.modelMetadataBoundary")}
                      </p>
                    </div>
                    <section className="analysis-lab-linkage">
                      <h4>{t("analysisLab.detections.candidateDetections")}</h4>
                      <DetectionResultContent
                        result={selectedDetectionResult}
                      />
                    </section>
                    <section className="analysis-lab-linkage">
                      <h4>{t("analysisLab.groundTruth.title")}</h4>
                      <p className="analysis-lab-section-description">
                        {t("analysisLab.groundTruth.description")}
                      </p>
                      <GroundTruthList annotationSets={annotationSets} />
                    </section>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {activeArea === "evaluation" && (
          <div className="analysis-lab-evaluation-area">
            <header className="analysis-lab-area-heading">
              <div>
                <p className="analysis-lab-section-kicker">
                  {t("analysisLab.evaluation.kicker")}
                </p>
                <h3>{t("analysisLab.evaluation.title")}</h3>
                <p>{t("analysisLab.evaluation.description")}</p>
              </div>
              <span className="analysis-lab-total">
                {t("analysisLab.evaluation.runCount", {
                  count: modelEvaluations.length,
                })}
              </span>
            </header>
            {modelEvaluations.length === 0 ? (
              <EmptyWorkspace
                title={t("analysisLab.evaluation.emptyTitle")}
                description={t("analysisLab.evaluation.emptyDescription")}
              />
            ) : (
              <div className="analysis-lab-evaluation-list">
                {modelEvaluations.map((evaluation, index) => {
                  const metrics = detectionMetrics.find(
                    (metric) => metric.evaluationId === evaluation.evaluationId,
                  );
                  return (
                    <article
                      className="analysis-lab-evaluation-record"
                      key={`${evaluation.evaluationId}-${index}`}
                    >
                      <header className="analysis-lab-record-heading">
                        <div>
                          <p className="analysis-lab-section-kicker">
                            {t("analysisLab.evaluation.evaluationId")}
                          </p>
                          <h4 dir="ltr">{evaluation.evaluationId}</h4>
                        </div>
                        <span className="analysis-lab-status-pill">
                          {t(
                            `analysisLab.evaluation.status.${evaluation.status}`,
                          )}
                        </span>
                      </header>
                      <dl className="analysis-lab-metadata">
                        <LabeledValue label={t("analysisLab.evaluation.model")}>
                          <code dir="ltr">
                            {evaluation.modelMetadata.modelId} ·{" "}
                            {evaluation.modelMetadata.version}
                          </code>
                        </LabeledValue>
                        <LabeledValue
                          label={t("analysisLab.evaluation.dataset")}
                        >
                          <code dir="ltr">
                            {evaluation.datasetId} · {evaluation.datasetVersion}
                          </code>
                        </LabeledValue>
                        <LabeledValue label={t("analysisLab.evaluation.split")}>
                          {t(
                            `analysisLab.samples.splits.${evaluation.datasetSplit}`,
                          )}
                        </LabeledValue>
                      </dl>
                      {evaluation.status !== "completed" &&
                        "reason" in evaluation &&
                        evaluation.reason && (
                          <p className="analysis-lab-record-reason">
                            {evaluation.reason}
                          </p>
                        )}
                      {evaluation.limitations?.map(
                        (limitation, limitationIndex) => (
                          <p
                            className="analysis-lab-muted"
                            key={`${evaluation.evaluationId}-limitation-${limitationIndex}`}
                          >
                            {limitation}
                          </p>
                        ),
                      )}
                      {metrics ? (
                        <div className="analysis-lab-metrics">
                          <div className="analysis-lab-counts">
                            <span>
                              <small>{t("analysisLab.evaluation.tp")}</small>
                              <strong dir="ltr">
                                {metrics.counts.truePositives}
                              </strong>
                            </span>
                            <span>
                              <small>{t("analysisLab.evaluation.fp")}</small>
                              <strong dir="ltr">
                                {metrics.counts.falsePositives}
                              </strong>
                            </span>
                            <span>
                              <small>{t("analysisLab.evaluation.fn")}</small>
                              <strong dir="ltr">
                                {metrics.counts.falseNegatives}
                              </strong>
                            </span>
                          </div>
                          <div className="analysis-lab-metric-grid">
                            {(
                              [
                                ["precision", metrics.precision],
                                ["recall", metrics.recall],
                                ["f1Score", metrics.f1Score],
                              ] as const
                            ).map(([key, metric]) => (
                              <div
                                className="analysis-lab-metric-cell"
                                key={key}
                              >
                                <small>{t(`analysisLab.metrics.${key}`)}</small>
                                <MetricValue metric={metric} />
                              </div>
                            ))}
                          </div>
                          <p className="analysis-lab-muted">
                            {t("analysisLab.metrics.ratioNote")}
                          </p>
                          <p className="analysis-lab-muted">
                            {t("analysisLab.evaluation.metricsAreDeclared")}
                          </p>
                        </div>
                      ) : (
                        <p className="analysis-lab-muted">
                          {t("analysisLab.evaluation.metricsUnavailable")}
                        </p>
                      )}
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>
      <footer className="analysis-lab-boundary">
        <ClipboardCheck size={14} aria-hidden="true" />
        <span>{t("analysisLab.scientificBoundary")}</span>
      </footer>
    </section>
  );
}
