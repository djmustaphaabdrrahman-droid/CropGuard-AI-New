import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import type { ReactElement } from "react";
import { I18nextProvider } from "react-i18next";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import type { AcquisitionEvent } from "../../models/AcquisitionEvent";
import type { AcquisitionEventInput } from "../../models/AcquisitionEventInput";
import type { DetectionPipelineRun } from "../../models/Detection";
import type { DetectionMetrics } from "../../models/DetectionMetrics";
import type { GroundTruthAnnotationSet } from "../../models/GroundTruthAnnotation";
import type { MultimodalDataset } from "../../models/MultimodalDataset";
import type { ModelEvaluationRun } from "../../models/ModelEvaluation";
import type { ReferenceResolutionResult } from "../../models/ReferenceResolver";
import type { SampleInputSet } from "../../models/SampleInputSet";
import type { SensorInput } from "../../models/SensorInput";
import i18n from "../../i18n/config";
import { LanguageProvider, useLanguage } from "../../store";
import { MultimodalDataAnalysisLab } from "./MultimodalDataAnalysisLab";

const rgbInput: SensorInput = {
  inputId: "RGB-01",
  modality: "rgb",
  inputKind: "image_frame",
  provenance: "synthetic",
  availabilityStatus: "received",
  validityStatus: "unassessed",
  timestamp: "2026-12-01T10:00:00Z",
  payloadReference: "opaque-rgb-reference",
};

const thermalInput: SensorInput = {
  inputId: "TH-01",
  modality: "thermal",
  inputKind: "image_frame",
  provenance: "real_sensor",
  availabilityStatus: "received",
  validityStatus: "valid",
  timestamp: "2026-12-01T10:00:00Z",
  thermalRepresentation: "visualized",
  calibrationStatus: "unknown",
};

const unavailableInput: SensorInput = {
  inputId: "UV-UNAVAILABLE",
  modality: "uv",
  inputKind: "image_frame",
  provenance: "unknown",
  availabilityStatus: "unavailable",
};

const missingInput: SensorInput = {
  inputId: "POSITION-MISSING",
  modality: "position",
  inputKind: "sensor_sample",
  provenance: "manual",
  availabilityStatus: "missing",
};

const dataset: MultimodalDataset = {
  schemaVersion: "multimodal-v1",
  datasetId: "field-dataset",
  datasetVersion: "0.1",
  status: "draft",
  provenance: "real",
  samples: [
    {
      sampleId: "sample-01",
      sampleInputSetId: "input-set-01",
      provenance: "real",
      split: "training",
      splitGroupId: "group-01",
    },
  ],
};

const inputSet: SampleInputSet = {
  inputSetId: "input-set-01",
  eventId: "event-01",
  experimentMode: "rgb_thermal",
  eventInputIds: ["event-input-01", "event-input-02"],
};

const acquisitionEvent: AcquisitionEvent = {
  eventId: "event-01",
  acquisitionSessionId: "session-01",
  eventTimestamp: "2026-12-01T10:00:00Z",
  provenance: "real_sensor",
};

const eventInputs: readonly AcquisitionEventInput[] = [
  {
    eventInputId: "event-input-01",
    eventId: "event-01",
    inputId: "RGB-01",
  },
  {
    eventInputId: "event-input-02",
    eventId: "event-01",
    inputId: "TH-01",
  },
];

const annotationSet: GroundTruthAnnotationSet = {
  annotationSetId: "annotation-set-01",
  sourceImageReference: "opaque-source",
  annotationArtifactReference: "opaque-annotations",
  reviewStatus: "reviewed_complete",
  annotations: [
    {
      annotationId: "annotation-01",
      boundingBox: { x: 0.1, y: 0.2, width: 0.3, height: 0.2 },
      classReference: { status: "identified", classId: "class-unknown-to-ui" },
    },
  ],
};

const detectionRun: DetectionPipelineRun = {
  input: {
    referenceId: "RGB-01",
    dataType: "rgb_image_frame",
    provenance: "synthetic",
  },
  preprocessingStatus: "completed",
  modelMetadata: { modelId: "declared-model", version: "0.1" },
  detectionResult: {
    executionStatus: "completed",
    candidates: [
      {
        candidateId: "candidate-01",
        boundingBox: { x: 0.1, y: 0.2, width: 0.3, height: 0.2 },
        confidenceScore: 0.91,
      },
    ],
    classifications: [
      {
        candidateId: "candidate-01",
        label: "declared-label",
        confidenceScore: 0.72,
      },
    ],
  },
};

const evaluation: ModelEvaluationRun = {
  evaluationId: "evaluation-01",
  modelMetadata: { modelId: "declared-model", version: "0.1" },
  datasetId: "field-dataset",
  datasetVersion: "0.1",
  datasetSplit: "test",
  status: "completed",
  groundTruthReference: "ground-truth-ref",
  predictionReference: "prediction-ref",
};

const metrics: DetectionMetrics = {
  evaluationId: "evaluation-01",
  counts: { truePositives: 2, falsePositives: 1, falseNegatives: 3 },
  precision: { status: "calculated", value: 0.6667 },
  recall: { status: "undefined", reason: "No applicable positive reference." },
  f1Score: { status: "not_calculated" },
  matchingProtocol: {
    matchingPolicyId: "declared-policy",
    matchingPolicyVersion: "1",
    iouThreshold: 0.5,
    matchingMode: "class_aware",
    duplicatePredictionPolicyId: "declared-duplicate-policy",
  },
};

const resolutionResult: ReferenceResolutionResult = {
  indexes: {
    acquisitionEvents: new Map(),
    acquisitionEventInputs: new Map(),
    sensorInputs: new Map(),
    sampleInputSets: new Map(),
    annotationSets: new Map(),
  },
  diagnostics: [],
  datasetReports: [
    {
      datasetId: "field-dataset",
      datasetVersion: "0.1",
      readiness: "indeterminate",
      finalizationEligibility: "not_assessed",
      diagnostics: [
        {
          stage: "reference_resolution",
          code: "missing_reference",
          severity: "indeterminate",
          path: "samples[0].annotationReferences[0]",
          referenceId: "annotation-set-missing",
          referenceNamespace: "ground_truth_annotation_set",
          blocksFinalization: false,
          message: "Referenced annotation record not present.",
        },
      ],
    },
  ],
  unresolvedPolicies: [],
};

function LanguageTestControls(): ReactElement {
  const { setLanguage } = useLanguage();

  return (
    <div>
      <button type="button" onClick={() => setLanguage("ar")}>
        Use Arabic
      </button>
      <button type="button" onClick={() => setLanguage("en")}>
        Use English
      </button>
    </div>
  );
}

function renderLab(
  props: {
    datasets?: readonly MultimodalDataset[];
    sampleInputSets?: readonly SampleInputSet[];
    acquisitionEvents?: readonly AcquisitionEvent[];
    acquisitionEventInputs?: readonly AcquisitionEventInput[];
    sensorInputs?: readonly SensorInput[];
    annotationSets?: readonly GroundTruthAnnotationSet[];
    detectionRuns?: readonly DetectionPipelineRun[];
    modelEvaluations?: readonly ModelEvaluationRun[];
    detectionMetrics?: readonly DetectionMetrics[];
    referenceResolution?: ReferenceResolutionResult;
    includeLanguageControls?: boolean;
  } = {},
): ReturnType<typeof render> {
  const { includeLanguageControls, ...labProps } = props;
  return render(
    <I18nextProvider i18n={i18n}>
      <LanguageProvider>
        {includeLanguageControls && <LanguageTestControls />}
        <MultimodalDataAnalysisLab {...labProps} />
      </LanguageProvider>
    </I18nextProvider>,
  );
}

describe("MultimodalDataAnalysisLab", () => {
  beforeEach(async () => {
    await i18n.changeLanguage("en");
  });

  afterEach(() => {
    cleanup();
    document.documentElement.lang = "";
    document.documentElement.dir = "";
  });

  it("renders a useful empty lab without fabricated records or charts", () => {
    renderLab();

    expect(
      screen.getByRole("heading", {
        level: 2,
        name: "Multimodal Data Analysis Lab",
      }),
    ).toBeTruthy();
    expect(
      screen.getByText("No records are connected to this view."),
    ).toBeTruthy();
    expect(screen.getByText("No records for this modality")).toBeTruthy();
    expect(screen.queryByRole("img")).toBeNull();
    expect(screen.getAllByRole("tab")).toHaveLength(4);
    expect(
      screen.getByText(
        "No results are synthesized. Missing inputs or annotations do not establish pest absence; identifiers and timestamps alone do not prove synchronization or spatial alignment.",
      ),
    ).toBeTruthy();
    fireEvent.click(screen.getByRole("tab", { name: "Sample explorer" }));
    expect(screen.queryByText("Reference-resolution report")).toBeNull();
  });

  it("shows supplied RGB and thermal metadata while preserving provenance and input kinds", () => {
    const { container } = renderLab({ sensorInputs: [rgbInput, thermalInput] });

    expect(screen.getByText("Synthetic demonstration")).toBeTruthy();
    expect(screen.getByText("Unassessed")).toBeTruthy();
    expect(container.querySelector("img")).toBeNull();

    fireEvent.click(
      screen.getByRole("button", { name: /Thermal imaging and samples/ }),
    );
    expect(screen.getByText("Visualized (declared)")).toBeTruthy();
    expect(screen.getByText("Unknown")).toBeTruthy();
    expect(screen.getByText("Real sensor (declared provenance)")).toBeTruthy();
    expect(
      screen.getByText(
        /Visualized thermal imagery may not retain original temperature information/,
      ),
    ).toBeTruthy();
  });

  it("keeps unavailable and missing inputs separate and does not invent validity", () => {
    renderLab({ sensorInputs: [unavailableInput, missingInput] });

    fireEvent.click(
      screen.getByRole("button", { name: /UV imaging and samples/ }),
    );
    const uvDetailPanel = screen.getByRole("complementary");
    expect(within(uvDetailPanel).getByText("Unavailable")).toBeTruthy();
    expect(within(uvDetailPanel).getByText("Unknown")).toBeTruthy();
    expect(screen.queryByText("Unassessed")).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: /Position inputs/ }));
    const positionDetailPanel = screen.getByRole("complementary");
    expect(within(positionDetailPanel).getByText("Missing")).toBeTruthy();
    expect(within(positionDetailPanel).getByText("Manual")).toBeTruthy();
    expect(screen.getAllByText("Sensor sample")).toHaveLength(2);
  });

  it("distinguishes dataset samples, input sets, events, and declared input relationships", () => {
    renderLab({
      datasets: [dataset],
      sampleInputSets: [inputSet],
      acquisitionEvents: [acquisitionEvent],
      acquisitionEventInputs: eventInputs,
      sensorInputs: [rgbInput, thermalInput],
      referenceResolution: resolutionResult,
    });

    fireEvent.click(screen.getByRole("tab", { name: "Sample explorer" }));
    expect(
      screen.getByText("Caller-supplied records are shown below."),
    ).toBeTruthy();
    expect(screen.getAllByText("sample-01")).toHaveLength(2);
    expect(screen.getByText("RGB + Thermal declared")).toBeTruthy();
    expect(screen.getAllByText("event-01")).toHaveLength(3);
    expect(screen.getByText("event-input-01")).toBeTruthy();
    expect(screen.getByText("RGB-01")).toBeTruthy();
    expect(
      screen.getByText("Referenced annotation record not present."),
    ).toBeTruthy();
    expect(
      screen.getByText(
        "Reference graph readiness is not finalization eligibility; finalization eligibility remains not assessed.",
      ),
    ).toBeTruthy();
    expect(screen.queryByText("Declared synchronized")).toBeNull();
  });

  it("keeps candidate detection confidence separate from classification confidence and annotation status", () => {
    renderLab({
      detectionRuns: [detectionRun],
      annotationSets: [annotationSet],
    });

    fireEvent.click(
      screen.getByRole("tab", { name: "Detections and annotations" }),
    );
    const candidateTable = screen.getByRole("table");
    const row = within(candidateTable).getByRole("row", {
      name: /candidate-01/,
    });
    expect(within(row).getByText("0.91")).toBeTruthy();
    expect(within(row).getByText("0.72")).toBeTruthy();
    expect(within(row).getByText("declared-label")).toBeTruthy();
    expect(
      screen.getByText(
        "Model metadata is descriptive only and does not establish that a model was trained or scientifically validated.",
      ),
    ).toBeTruthy();
    expect(screen.getByText("Reviewed complete")).toBeTruthy();
    expect(
      screen.getByText("Declared class ID: class-unknown-to-ui"),
    ).toBeTruthy();
  });

  it("displays supplied evaluation counts and metric states without recalculation", () => {
    renderLab({
      modelEvaluations: [evaluation],
      detectionMetrics: [metrics],
    });

    fireEvent.click(screen.getByRole("tab", { name: "Model evaluation" }));
    expect(screen.getByText("Test")).toBeTruthy();
    expect(screen.getByText("2")).toBeTruthy();
    expect(screen.getByText("Calculated")).toBeTruthy();
    expect(screen.getByText("0.6667")).toBeTruthy();
    expect(screen.getByText("Undefined")).toBeTruthy();
    expect(screen.getByText("Not calculated")).toBeTruthy();
    expect(
      screen.getByText(
        "Counts and metric states are displayed as supplied; no matching, calculation, or independent verification is performed here.",
      ),
    ).toBeTruthy();
  });

  it("represents unavailable metric states and missing metric records explicitly", () => {
    const unavailableMetrics: DetectionMetrics = {
      ...metrics,
      precision: {
        status: "unavailable",
        reason: "Evaluation artifact is not available.",
      },
    };
    const anotherEvaluation: ModelEvaluationRun = {
      ...evaluation,
      evaluationId: "evaluation-02",
      status: "incomplete",
      groundTruthReference: "partial-ground-truth",
      predictionReference: "partial-predictions",
      limitations: ["Incomplete reference material."],
    };

    renderLab({
      modelEvaluations: [evaluation, anotherEvaluation],
      detectionMetrics: [unavailableMetrics],
    });

    fireEvent.click(screen.getByRole("tab", { name: "Model evaluation" }));
    expect(screen.getByText("Unavailable")).toBeTruthy();
    expect(
      screen.getByText("Evaluation artifact is not available."),
    ).toBeTruthy();
    expect(
      screen.getByText(
        "No DetectionMetrics record references this evaluation ID; metric values are unavailable.",
      ),
    ).toBeTruthy();
    expect(screen.getByText("Incomplete")).toBeTruthy();
  });

  it("renders translated Arabic RTL and English LTR workspaces", async () => {
    renderLab({ includeLanguageControls: true });

    expect(document.documentElement.dir).toBe("ltr");
    fireEvent.click(screen.getByRole("button", { name: "Use Arabic" }));
    await waitFor(() => expect(document.documentElement.dir).toBe("rtl"));
    expect(
      screen.getByRole("heading", {
        level: 2,
        name: "مختبر تحليل البيانات متعددة الوسائط",
      }),
    ).toBeTruthy();
    expect(screen.queryByText("analysisLab.title")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Use English" }));
    await waitFor(() => expect(document.documentElement.dir).toBe("ltr"));
    expect(
      screen.getByRole("heading", {
        level: 2,
        name: "Multimodal Data Analysis Lab",
      }),
    ).toBeTruthy();
  });
});
