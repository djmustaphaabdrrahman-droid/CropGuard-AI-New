import { useState } from "react";
import type { ReactElement } from "react";
import { useTranslation } from "react-i18next";
import { AlertTriangle, Check, FlaskConical, Layers3 } from "lucide-react";
import type { AcquisitionEvent } from "../../models/AcquisitionEvent";
import type { DraftMultimodalDataset } from "../../models/MultimodalDataset";
import { MULTIMODAL_DATASET_SCHEMA_VERSION } from "../../models/MultimodalDataset";
import type { SampleInputSetExperimentMode } from "../../models/SampleInputSet";
import { SAMPLE_INPUT_SET_EXPERIMENT_MODES } from "../../models/SampleInputSet";
import type {
  ImageFrameModality,
  InputAvailabilityStatus,
  InputValidityStatus,
  SensorInput,
  ThermalCalibrationStatus,
  ThermalRepresentation,
} from "../../models/SensorInput";
import {
  assembleDraftSample,
  type AcquisitionAssemblyDiagnostic,
  type AssemblyResult,
} from "../../services/multimodalAcquisitionService";
import { useAcquisitionRecords } from "../../store/acquisitionRecords";

type ExperimentImageModality = Extract<ImageFrameModality, "rgb" | "thermal">;

interface ImageFrameDraft {
  readonly inputId: string;
  readonly eventInputId: string;
  readonly payloadReference: string;
  readonly sensorId: string;
  readonly availabilityStatus: InputAvailabilityStatus;
  readonly validityStatus: InputValidityStatus;
  readonly timestamp: string;
  readonly declaredFormat: string;
  readonly declaredEncoding: string;
  readonly imageWidth: string;
  readonly imageHeight: string;
  readonly declaredUnit: string;
  readonly thermalRepresentation: ThermalRepresentation;
  readonly calibrationStatus: ThermalCalibrationStatus;
  readonly emissivity: string;
}

interface AcquisitionFormState {
  readonly experimentMode: SampleInputSetExperimentMode;
  readonly datasetId: string;
  readonly datasetVersion: string;
  readonly sampleId: string;
  readonly eventId: string;
  readonly acquisitionSessionId: string;
  readonly inputSetId: string;
  readonly eventTimestamp: string;
  readonly imageFrames: Readonly<
    Record<ExperimentImageModality, ImageFrameDraft>
  >;
}

const initialImageFrameDraft: ImageFrameDraft = {
  inputId: "",
  eventInputId: "",
  payloadReference: "",
  sensorId: "",
  availabilityStatus: "received",
  validityStatus: "valid",
  timestamp: "",
  declaredFormat: "",
  declaredEncoding: "",
  imageWidth: "",
  imageHeight: "",
  declaredUnit: "",
  thermalRepresentation: "unknown",
  calibrationStatus: "unknown",
  emissivity: "",
};

const initialFormState: AcquisitionFormState = {
  experimentMode: "rgb_only",
  datasetId: "demo-acquisition-dataset",
  datasetVersion: "1",
  sampleId: "",
  eventId: "",
  acquisitionSessionId: "",
  inputSetId: "",
  eventTimestamp: "",
  imageFrames: {
    rgb: { ...initialImageFrameDraft },
    thermal: { ...initialImageFrameDraft },
  },
};

const diagnosticCodes = [
  "invalid_acquisition_event",
  "invalid_draft_dataset",
  "event_input_id_count_mismatch",
  "sparse_sensor_input",
  "invalid_sensor_input_record",
  "sparse_event_input_id",
  "context_length_mismatch",
  "sparse_context_entry",
  "input_missing",
  "input_unavailable",
  "input_invalid",
  "input_unassessed",
  "input_kind_not_image_frame",
  "unsupported_image_modality",
  "incompatible_image_modality",
  "required_valid_image_modality_missing",
  "invalid_record_shape",
  "sparse_collection_entry",
  "invalid_identity",
  "duplicate_identity",
  "wrong_namespace_reference",
  "missing_reference",
  "ambiguous_reference",
  "invalid_reference_target",
  "relationship_mismatch",
  "sector_resolution_context_unavailable",
  "duplicate_underlying_input",
] as const;

interface TextFieldProps {
  readonly id: string;
  readonly label: string;
  readonly value: string;
  readonly onChange: (value: string) => void;
  readonly type?: "text" | "number";
  readonly hint?: string;
  readonly dir?: "auto" | "ltr";
}

function TextField({
  id,
  label,
  value,
  onChange,
  type = "text",
  hint,
  dir,
}: TextFieldProps): ReactElement {
  return (
    <label className="acquisition-field" htmlFor={id}>
      <span>{label}</span>
      <input
        id={id}
        type={type}
        value={value}
        dir={dir}
        onChange={(event): void => onChange(event.currentTarget.value)}
        aria-describedby={hint ? `${id}-hint` : undefined}
      />
      {hint && (
        <small id={`${id}-hint`} className="acquisition-field-hint">
          {hint}
        </small>
      )}
    </label>
  );
}

interface SelectFieldProps<T extends string> {
  readonly id: string;
  readonly label: string;
  readonly value: T;
  readonly options: readonly T[];
  readonly translationPrefix: string;
  readonly onChange: (value: T) => void;
}

function SelectField<T extends string>({
  id,
  label,
  value,
  options,
  translationPrefix,
  onChange,
}: SelectFieldProps<T>): ReactElement {
  const { t } = useTranslation();
  return (
    <label className="acquisition-field" htmlFor={id}>
      <span>{label}</span>
      <select
        id={id}
        value={value}
        onChange={(event): void => {
          const selected = options.find(
            (option) => option === event.currentTarget.value,
          );
          if (selected !== undefined) {
            onChange(selected);
          }
        }}
      >
        {options.map((option) => (
          <option value={option} key={option}>
            {t(`${translationPrefix}.${option}`)}
          </option>
        ))}
      </select>
    </label>
  );
}

function optionalNumber(value: string): number | undefined {
  return value.trim() === "" ? undefined : Number(value);
}

function makeImageFrame(
  modality: ExperimentImageModality,
  draft: ImageFrameDraft,
): SensorInput {
  const sharedMetadata = {
    inputId: draft.inputId.trim(),
    provenance: "synthetic" as const,
    ...(draft.sensorId.trim() ? { sensorId: draft.sensorId.trim() } : {}),
    ...(draft.payloadReference.trim()
      ? { payloadReference: draft.payloadReference.trim() }
      : {}),
    ...(draft.declaredFormat.trim()
      ? { declaredFormat: draft.declaredFormat.trim() }
      : {}),
    ...(draft.declaredEncoding.trim()
      ? { declaredEncoding: draft.declaredEncoding.trim() }
      : {}),
    ...(optionalNumber(draft.imageWidth) !== undefined
      ? { imageWidth: optionalNumber(draft.imageWidth) }
      : {}),
    ...(optionalNumber(draft.imageHeight) !== undefined
      ? { imageHeight: optionalNumber(draft.imageHeight) }
      : {}),
  };

  if (modality === "thermal") {
    const metadata = {
      ...sharedMetadata,
      inputKind: "image_frame" as const,
      modality: "thermal" as const,
      thermalRepresentation: draft.thermalRepresentation,
      calibrationStatus: draft.calibrationStatus,
      ...(draft.declaredUnit.trim()
        ? { declaredUnit: draft.declaredUnit.trim() }
        : {}),
      ...(optionalNumber(draft.emissivity) !== undefined
        ? { emissivity: optionalNumber(draft.emissivity) }
        : {}),
    };
    return draft.availabilityStatus === "received"
      ? {
          ...metadata,
          availabilityStatus: "received",
          validityStatus: draft.validityStatus,
          timestamp: draft.timestamp.trim(),
        }
      : {
          ...metadata,
          availabilityStatus: draft.availabilityStatus,
        };
  }

  const metadata = {
    ...sharedMetadata,
    inputKind: "image_frame" as const,
    modality: "rgb" as const,
  };
  return draft.availabilityStatus === "received"
    ? {
        ...metadata,
        availabilityStatus: "received",
        validityStatus: draft.validityStatus,
        timestamp: draft.timestamp.trim(),
      }
    : {
        ...metadata,
        availabilityStatus: draft.availabilityStatus,
      };
}

function diagnosticStageLabel(
  diagnostic: AcquisitionAssemblyDiagnostic,
  translate: (key: string) => string,
): string {
  if (diagnostic.stage === "assembly") {
    return translate("acquisition.diagnostics.stages.assembly");
  }
  if (diagnostic.stage === "composition_validation") {
    return translate("acquisition.diagnostics.stages.composition_validation");
  }
  return translate(`analysisLab.samples.diagnosticStages.${diagnostic.stage}`);
}

function AssemblyDiagnostics({
  result,
}: {
  readonly result: AssemblyResult;
}): ReactElement {
  const { t } = useTranslation();
  const isAssembled = result.status === "assembled";
  const resultTitle = isAssembled
    ? t("acquisition.result.assembled")
    : result.status === "indeterminate"
      ? t("acquisition.result.indeterminate")
      : t("acquisition.result.blocked");
  const diagnostics = result.diagnostics;

  return (
    <section
      className={`acquisition-result${isAssembled ? " is-success" : " is-blocked"}`}
      aria-live="polite"
      aria-labelledby="acquisition-result-title"
    >
      <header className="acquisition-result-heading">
        {isAssembled ? (
          <Check size={18} aria-hidden="true" />
        ) : (
          <AlertTriangle size={18} aria-hidden="true" />
        )}
        <h3 id="acquisition-result-title">{resultTitle}</h3>
      </header>
      {isAssembled && (
        <>
          <p>{t("acquisition.result.draftOnly")}</p>
          <dl className="acquisition-result-records">
            <div>
              <dt>{t("acquisition.fields.datasetId")}</dt>
              <dd dir="ltr">{result.artifacts.dataset.datasetId}</dd>
            </div>
            <div>
              <dt>{t("acquisition.fields.sampleId")}</dt>
              <dd dir="ltr">
                {result.artifacts.dataset.samples.at(-1)?.sampleId}
              </dd>
            </div>
            <div>
              <dt>{t("acquisition.fields.eventId")}</dt>
              <dd dir="ltr">{result.artifacts.acquisitionEvent.eventId}</dd>
            </div>
            <div>
              <dt>{t("acquisition.result.referenceReadiness")}</dt>
              <dd>
                {t(
                  `analysisLab.samples.referenceReadiness.${result.referenceReport.readiness}`,
                )}
              </dd>
            </div>
          </dl>
          <p className="acquisition-finalization-note">
            {t("acquisition.result.finalizationNotAssessed")}
          </p>
        </>
      )}
      {diagnostics.length === 0 ? (
        <p className="acquisition-no-diagnostics">
          {t("acquisition.diagnostics.none")}
        </p>
      ) : (
        <div className="acquisition-diagnostic-list">
          <h4>{t("acquisition.diagnostics.title")}</h4>
          {diagnostics.map((diagnostic, index) => {
            const knownCode = diagnosticCodes.some(
              (code) => code === diagnostic.code,
            );
            return (
              <article
                className={`acquisition-diagnostic acquisition-diagnostic--${diagnostic.severity}`}
                key={`${diagnostic.code}-${diagnostic.path}-${index}`}
              >
                <div>
                  <strong>
                    {t(
                      knownCode
                        ? `acquisition.diagnostics.codes.${diagnostic.code}`
                        : "acquisition.diagnostics.codes.other",
                    )}
                  </strong>
                  <span>{diagnosticStageLabel(diagnostic, t)}</span>
                  <span>
                    {t(
                      `acquisition.diagnostics.severity.${diagnostic.severity}`,
                    )}
                  </span>
                </div>
                <code dir="ltr">{diagnostic.path}</code>
                {diagnostic.referenceId && (
                  <code dir="ltr">{diagnostic.referenceId}</code>
                )}
                <small>
                  {diagnostic.blocksFinalization
                    ? t("analysisLab.samples.blocksFinalization")
                    : t("analysisLab.samples.doesNotBlockFinalization")}
                </small>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}

function ImageFrameEditor({
  modality,
  draft,
  onChange,
}: {
  readonly modality: ExperimentImageModality;
  readonly draft: ImageFrameDraft;
  readonly onChange: (next: ImageFrameDraft) => void;
}): ReactElement {
  const { t } = useTranslation();
  const prefix = `acquisition.inputs.${modality}`;
  const id = (field: string): string => `acquisition-${modality}-${field}`;
  const set = <K extends keyof ImageFrameDraft>(
    key: K,
    value: ImageFrameDraft[K],
  ): void => onChange({ ...draft, [key]: value });
  const isThermal = modality === "thermal";
  const isReceived = draft.availabilityStatus === "received";

  return (
    <fieldset className="acquisition-input-fieldset">
      <legend>{t(`${prefix}.title`)}</legend>
      <div className="acquisition-input-kind">
        <Layers3 size={15} aria-hidden="true" />
        <span>{t("acquisition.inputKind.imageFrame")}</span>
        <small>{t("acquisition.inputKind.imageFrameDescription")}</small>
      </div>
      <div className="acquisition-field-grid">
        <TextField
          id={id("input-id")}
          label={t("acquisition.fields.inputId")}
          value={draft.inputId}
          dir="ltr"
          onChange={(value): void => set("inputId", value)}
        />
        <TextField
          id={id("event-input-id")}
          label={t("acquisition.fields.eventInputId")}
          value={draft.eventInputId}
          dir="ltr"
          onChange={(value): void => set("eventInputId", value)}
        />
        <TextField
          id={id("payload-reference")}
          label={t("acquisition.fields.payloadReference")}
          value={draft.payloadReference}
          dir="auto"
          hint={t("acquisition.fields.payloadReferenceHint")}
          onChange={(value): void => set("payloadReference", value)}
        />
        <TextField
          id={id("sensor-id")}
          label={t("acquisition.fields.sensorId")}
          value={draft.sensorId}
          dir="ltr"
          hint={t("acquisition.fields.sensorIdHint")}
          onChange={(value): void => set("sensorId", value)}
        />
        <SelectField
          id={id("availability")}
          label={t("sensorCenter.metadata.availability")}
          value={draft.availabilityStatus}
          options={["received", "unavailable", "missing"]}
          translationPrefix="sensorCenter.availability"
          onChange={(value): void => set("availabilityStatus", value)}
        />
        {isReceived && (
          <>
            <SelectField
              id={id("validity")}
              label={t("sensorCenter.metadata.validity")}
              value={draft.validityStatus}
              options={["valid", "invalid", "unassessed"]}
              translationPrefix="sensorCenter.validity"
              onChange={(value): void => set("validityStatus", value)}
            />
            <TextField
              id={id("timestamp")}
              label={t("acquisition.fields.inputTimestamp")}
              value={draft.timestamp}
              dir="ltr"
              hint={t("acquisition.fields.inputTimestampHint")}
              onChange={(value): void => set("timestamp", value)}
            />
          </>
        )}
        <TextField
          id={id("format")}
          label={t("sensorCenter.metadata.format")}
          value={draft.declaredFormat}
          onChange={(value): void => set("declaredFormat", value)}
        />
        <TextField
          id={id("encoding")}
          label={t("sensorCenter.metadata.encoding")}
          value={draft.declaredEncoding}
          onChange={(value): void => set("declaredEncoding", value)}
        />
        <TextField
          id={id("width")}
          label={t("sensorCenter.metadata.imageWidth")}
          value={draft.imageWidth}
          type="number"
          onChange={(value): void => set("imageWidth", value)}
        />
        <TextField
          id={id("height")}
          label={t("sensorCenter.metadata.imageHeight")}
          value={draft.imageHeight}
          type="number"
          onChange={(value): void => set("imageHeight", value)}
        />
        {isThermal && (
          <>
            <SelectField
              id={id("representation")}
              label={t("sensorCenter.thermal.representation")}
              value={draft.thermalRepresentation}
              options={["radiometric", "visualized", "unknown"]}
              translationPrefix="sensorCenter.thermal.representations"
              onChange={(value): void => set("thermalRepresentation", value)}
            />
            <SelectField
              id={id("calibration")}
              label={t("sensorCenter.thermal.calibration")}
              value={draft.calibrationStatus}
              options={["calibrated", "uncalibrated", "unknown"]}
              translationPrefix="sensorCenter.thermal.calibrationStates"
              onChange={(value): void => set("calibrationStatus", value)}
            />
            <TextField
              id={id("emissivity")}
              label={t("sensorCenter.thermal.emissivity")}
              value={draft.emissivity}
              type="number"
              hint={t("acquisition.fields.emissivityHint")}
              onChange={(value): void => set("emissivity", value)}
            />
            <TextField
              id={id("declared-unit")}
              label={t("sensorCenter.metadata.declaredUnit")}
              value={draft.declaredUnit}
              onChange={(value): void => set("declaredUnit", value)}
            />
          </>
        )}
      </div>
      {isThermal && (
        <p className="acquisition-thermal-note">
          {t("acquisition.thermalBoundary")}
        </p>
      )}
    </fieldset>
  );
}

export function AcquisitionWorkspace(): ReactElement {
  const { t } = useTranslation();
  const { records, addAssembledDraftSample } = useAcquisitionRecords();
  const [form, setForm] = useState<AcquisitionFormState>(initialFormState);
  const [result, setResult] = useState<AssemblyResult | null>(null);

  const updateFrame = (
    modality: ExperimentImageModality,
    next: ImageFrameDraft,
  ): void => {
    setForm((current) => ({
      ...current,
      imageFrames: { ...current.imageFrames, [modality]: next },
    }));
  };

  const activeImageModalities: readonly ExperimentImageModality[] =
    form.experimentMode === "rgb_only"
      ? ["rgb"]
      : form.experimentMode === "thermal_only"
        ? ["thermal"]
        : ["rgb", "thermal"];

  const handleSubmit = (event: { preventDefault(): void }): void => {
    event.preventDefault();
    const activeFrames = activeImageModalities.map((modality) => ({
      modality,
      draft: form.imageFrames[modality],
    }));
    const currentDataset = records.datasets.find(
      (dataset) =>
        dataset.datasetId === form.datasetId.trim() &&
        dataset.datasetVersion === form.datasetVersion.trim(),
    );
    const dataset: DraftMultimodalDataset = currentDataset ?? {
      schemaVersion: MULTIMODAL_DATASET_SCHEMA_VERSION,
      datasetId: form.datasetId.trim(),
      datasetVersion: form.datasetVersion.trim(),
      status: "draft",
      provenance: "synthetic",
      samples: [],
    };
    const acquisitionEvent: AcquisitionEvent = {
      eventId: form.eventId.trim(),
      acquisitionSessionId: form.acquisitionSessionId.trim(),
      eventTimestamp: form.eventTimestamp.trim(),
      provenance: "synthetic",
    };
    const sensorInputs = activeFrames.map(({ modality, draft }) =>
      makeImageFrame(modality, draft),
    );
    const assemblyResult = assembleDraftSample({
      existingRecords: {
        acquisitionEvents: records.acquisitionEvents,
        acquisitionEventInputs: records.acquisitionEventInputs,
        sensorInputs: records.sensorInputs,
        sampleInputSets: records.sampleInputSets,
        annotationSets: records.annotationSets,
      },
      acquisitionEvent,
      sensorInputs,
      eventInputIds: activeFrames.map(({ draft }) => draft.eventInputId.trim()),
      inputSetId: form.inputSetId.trim(),
      experimentMode: form.experimentMode,
      dataset,
      sample: {
        sampleId: form.sampleId.trim(),
        provenance: "synthetic",
      },
    });

    setResult(assemblyResult);
    if (assemblyResult.status === "assembled") {
      addAssembledDraftSample(assemblyResult);
    }
  };

  const updateField = <K extends keyof AcquisitionFormState>(
    key: K,
    value: AcquisitionFormState[K],
  ): void => setForm((current) => ({ ...current, [key]: value }));

  return (
    <section
      className="acquisition-workspace section-anchor"
      id="acquisition"
      aria-labelledby="acquisition-title"
    >
      <header className="acquisition-hero">
        <div>
          <p className="acquisition-eyebrow">{t("acquisition.eyebrow")}</p>
          <h2 id="acquisition-title">{t("acquisition.title")}</h2>
          <p>{t("acquisition.description")}</p>
        </div>
        <div className="acquisition-simulation-badge">
          <FlaskConical size={17} aria-hidden="true" />
          <span>
            <strong>{t("acquisition.simulationLabel")}</strong>
            <small>{t("acquisition.noHardware")}</small>
          </span>
        </div>
      </header>

      <div className="acquisition-boundary-note">
        <AlertTriangle size={16} aria-hidden="true" />
        <p>{t("acquisition.scientificBoundary")}</p>
      </div>

      <form
        className="acquisition-form"
        aria-label={t("acquisition.formLabel")}
        onChange={(): void => setResult(null)}
        onSubmit={handleSubmit}
      >
        <section className="acquisition-form-section">
          <div className="acquisition-section-heading">
            <div>
              <p>{t("acquisition.experimentKicker")}</p>
              <h3>{t("acquisition.experimentTitle")}</h3>
            </div>
          </div>
          <div className="acquisition-field-grid">
            <SelectField
              id="acquisition-experiment-mode"
              label={t("acquisition.fields.experimentMode")}
              value={form.experimentMode}
              options={SAMPLE_INPUT_SET_EXPERIMENT_MODES}
              translationPrefix="acquisition.experimentModes"
              onChange={(value): void => updateField("experimentMode", value)}
            />
            <TextField
              id="acquisition-dataset-id"
              label={t("acquisition.fields.datasetId")}
              value={form.datasetId}
              dir="ltr"
              onChange={(value): void => updateField("datasetId", value)}
            />
            <TextField
              id="acquisition-dataset-version"
              label={t("acquisition.fields.datasetVersion")}
              value={form.datasetVersion}
              dir="ltr"
              onChange={(value): void => updateField("datasetVersion", value)}
            />
            <TextField
              id="acquisition-sample-id"
              label={t("acquisition.fields.sampleId")}
              value={form.sampleId}
              dir="ltr"
              onChange={(value): void => updateField("sampleId", value)}
            />
            <TextField
              id="acquisition-event-id"
              label={t("acquisition.fields.eventId")}
              value={form.eventId}
              dir="ltr"
              onChange={(value): void => updateField("eventId", value)}
            />
            <TextField
              id="acquisition-session-id"
              label={t("acquisition.fields.acquisitionSessionId")}
              value={form.acquisitionSessionId}
              dir="ltr"
              onChange={(value): void =>
                updateField("acquisitionSessionId", value)
              }
            />
            <TextField
              id="acquisition-input-set-id"
              label={t("acquisition.fields.inputSetId")}
              value={form.inputSetId}
              dir="ltr"
              onChange={(value): void => updateField("inputSetId", value)}
            />
            <TextField
              id="acquisition-event-timestamp"
              label={t("acquisition.fields.eventTimestamp")}
              value={form.eventTimestamp}
              dir="ltr"
              hint={t("acquisition.fields.eventTimestampHint")}
              onChange={(value): void => updateField("eventTimestamp", value)}
            />
          </div>
        </section>

        <section className="acquisition-form-section">
          <div className="acquisition-section-heading">
            <div>
              <p>{t("acquisition.inputsKicker")}</p>
              <h3>{t("acquisition.inputsTitle")}</h3>
            </div>
            <span>{t("acquisition.syntheticProvenance")}</span>
          </div>
          <p className="acquisition-section-description">
            {t("acquisition.inputReferenceBoundary")}
          </p>
          {activeImageModalities.map((modality) => (
            <ImageFrameEditor
              key={modality}
              modality={modality}
              draft={form.imageFrames[modality]}
              onChange={(next): void => updateFrame(modality, next)}
            />
          ))}
          <aside className="acquisition-input-kind-note">
            <Layers3 size={16} aria-hidden="true" />
            <p>
              <strong>{t("acquisition.inputKind.scalarSampleTitle")}</strong>{" "}
              {t("acquisition.inputKind.scalarSampleBoundary")}
            </p>
          </aside>
        </section>

        <div className="acquisition-form-actions">
          <button type="submit" className="acquisition-submit-button">
            {t("acquisition.actions.assemble")}
          </button>
          <p>{t("acquisition.draftOnlyNotice")}</p>
        </div>
      </form>

      {result && <AssemblyDiagnostics result={result} />}
    </section>
  );
}
