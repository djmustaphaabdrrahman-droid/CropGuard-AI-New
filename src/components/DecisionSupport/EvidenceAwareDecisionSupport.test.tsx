import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import type { ComponentProps } from "react";
import { I18nextProvider } from "react-i18next";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import type { AcquisitionEvent } from "../../models/AcquisitionEvent";
import type { AcquisitionEventInput } from "../../models/AcquisitionEventInput";
import type { DetectionPipelineRun } from "../../models/Detection";
import type { DetectionMetrics } from "../../models/DetectionMetrics";
import type { GroundTruthAnnotationSet } from "../../models/GroundTruthAnnotation";
import type { ModelEvaluationRun } from "../../models/ModelEvaluation";
import type { MultimodalDataset } from "../../models/MultimodalDataset";
import type { SampleInputSet } from "../../models/SampleInputSet";
import type { SensorInput } from "../../models/SensorInput";
import { LanguageProvider } from "../../store";
import i18n from "../../i18n/config";
import { EvidenceAwareDecisionSupport } from "./EvidenceAwareDecisionSupport";

const rgbInput: SensorInput = {
  inputId: "rgb-sector-01",
  modality: "rgb",
  inputKind: "image_frame",
  provenance: "synthetic",
  availabilityStatus: "received",
  validityStatus: "valid",
  timestamp: "2026-12-01T10:00:00Z",
  payloadReference: "rgb-payload-sector-01",
  sectorId: "sector-01",
};

const thermalInput: SensorInput = {
  inputId: "thermal-sector-01",
  modality: "thermal",
  inputKind: "image_frame",
  provenance: "synthetic",
  availabilityStatus: "received",
  validityStatus: "unassessed",
  timestamp: "2026-12-01T10:00:00Z",
  thermalRepresentation: "unknown",
  calibrationStatus: "unknown",
  sectorId: "sector-01",
};

const sectorEvent: AcquisitionEvent = {
  eventId: "event-sector-01",
  acquisitionSessionId: "session-sector-01",
  eventTimestamp: "2026-12-01T10:00:00Z",
  provenance: "synthetic",
  pivotAngleDegrees: 31,
  sectorId: "sector-01",
  sectorResolution: 8,
};

const sector16Event: AcquisitionEvent = {
  eventId: "event-sector-16",
  acquisitionSessionId: "session-sector-16",
  eventTimestamp: "2026-12-01T10:01:00Z",
  provenance: "synthetic",
  sectorId: "sector-16",
  sectorResolution: 16,
};

const sectorAssociations: readonly AcquisitionEventInput[] = [
  {
    eventInputId: "event-input-rgb-01",
    eventId: sectorEvent.eventId,
    inputId: rgbInput.inputId,
  },
  {
    eventInputId: "event-input-thermal-01",
    eventId: sectorEvent.eventId,
    inputId: thermalInput.inputId,
  },
];

const candidateRun: DetectionPipelineRun = {
  input: {
    referenceId: rgbInput.inputId,
    dataType: "rgb_image_frame",
    provenance: "synthetic",
  },
  preprocessingStatus: "completed",
  detectionResult: {
    executionStatus: "completed",
    candidates: [
      {
        candidateId: "candidate-declared-01",
        boundingBox: { x: 0.1, y: 0.2, width: 0.3, height: 0.25 },
      },
    ],
  },
};

const reviewedAnnotation: GroundTruthAnnotationSet = {
  annotationSetId: "reviewed-set-01",
  sourceImageReference: rgbInput.inputId,
  annotationArtifactReference: "annotation-artifact-01",
  reviewStatus: "reviewed_complete",
  annotations: [],
};

const dataset: MultimodalDataset = {
  schemaVersion: "multimodal-v1",
  datasetId: "dataset-sector-01",
  datasetVersion: "1",
  status: "draft",
  provenance: "synthetic",
  samples: [
    {
      sampleId: "sample-sector-01",
      sampleInputSetId: "set-sector-16",
      provenance: "synthetic",
    },
  ],
};

const sampleInputSet: SampleInputSet = {
  inputSetId: "set-sector-16",
  eventId: sector16Event.eventId,
  experimentMode: "rgb_only",
  eventInputIds: ["event-input-rgb-16"],
};

const evaluation: ModelEvaluationRun = {
  evaluationId: "evaluation-sector-16",
  modelMetadata: { modelId: "declared-model", version: "1" },
  datasetId: dataset.datasetId,
  datasetVersion: dataset.datasetVersion,
  datasetSplit: "test",
  status: "completed",
  groundTruthReference: "ground-truth-reference",
  predictionReference: "prediction-reference",
};

const declaredMetrics: DetectionMetrics = {
  evaluationId: evaluation.evaluationId,
  counts: { truePositives: 2, falsePositives: 1, falseNegatives: 3 },
  precision: { status: "not_calculated" },
  recall: { status: "undefined", reason: "Declared as undefined" },
  f1Score: { status: "unavailable", reason: "Metric unavailable" },
  matchingProtocol: {
    matchingPolicyId: "test-policy",
    matchingPolicyVersion: "1",
    iouThreshold: 0.5,
    matchingMode: "class_aware",
    duplicatePredictionPolicyId: "test-duplicates",
  },
};

async function renderWorkspace(
  props: ComponentProps<typeof EvidenceAwareDecisionSupport> = {},
  locale: "en" | "ar" = "en",
): Promise<void> {
  await i18n.changeLanguage(locale);
  render(
    <I18nextProvider i18n={i18n}>
      <LanguageProvider>
        <EvidenceAwareDecisionSupport {...props} />
      </LanguageProvider>
    </I18nextProvider>,
  );
  await waitFor(() => {
    expect(document.documentElement.lang).toBe(locale);
    expect(document.documentElement.dir).toBe(locale === "ar" ? "rtl" : "ltr");
  });
}

describe("EvidenceAwareDecisionSupport", () => {
  beforeEach(async () => {
    await i18n.changeLanguage("en");
  });

  afterEach(() => {
    cleanup();
    document.documentElement.lang = "";
    document.documentElement.dir = "";
  });

  it("shows a clear empty evidence state without scores or conclusions", async () => {
    await renderWorkspace();

    expect(screen.getByText("No records available")).toBeTruthy();
    expect(screen.getByText("No evidence records available")).toBeTruthy();
    expect(
      screen.getByText(
        "No records explicitly link to this sector. This is not evidence of pest absence.",
      ),
    ).toBeTruthy();
    expect(screen.queryByText(/readiness score/i)).toBeNull();
    expect(screen.queryByText(/pest detected/i)).toBeNull();
    expect(screen.getByText(/conclusions remain insufficient/i)).toBeTruthy();
    expect(screen.getAllByRole("button", { name: /Sector \d+/ })).toHaveLength(
      8,
    );
  });

  it("preserves missing, unavailable, invalid, and unassessed input states", async () => {
    const inputs: readonly SensorInput[] = [
      {
        inputId: "missing-input",
        modality: "rgb",
        inputKind: "image_frame",
        provenance: "manual",
        availabilityStatus: "missing",
      },
      {
        inputId: "unavailable-input",
        modality: "thermal",
        inputKind: "image_frame",
        provenance: "unknown",
        availabilityStatus: "unavailable",
      },
      {
        inputId: "invalid-input",
        modality: "uv",
        inputKind: "image_frame",
        provenance: "manual",
        availabilityStatus: "received",
        validityStatus: "invalid",
        timestamp: "2026-12-01T10:00:00Z",
      },
      {
        inputId: "unassessed-input",
        modality: "motion",
        inputKind: "sensor_sample",
        provenance: "synthetic",
        availabilityStatus: "received",
        validityStatus: "unassessed",
        timestamp: "2026-12-01T10:00:01Z",
      },
    ];
    await renderWorkspace({ sensorInputs: inputs });

    expect(screen.getByText("Data incomplete")).toBeTruthy();
    expect(screen.getByText(/Missing\s+·\s+Manual/)).toBeTruthy();
    expect(screen.getByText(/Unavailable\s+·\s+Unknown/)).toBeTruthy();
    expect(screen.getByText(/Declared invalid/)).toBeTruthy();
    expect(screen.getByText(/Unassessed/)).toBeTruthy();
    expect(screen.getByText(/does not establish pest absence/i)).toBeTruthy();
  });

  it("marks candidate detections as awaiting review without treating them as ground truth", async () => {
    await renderWorkspace({
      sensorInputs: [rgbInput],
      detectionRuns: [candidateRun],
    });

    expect(screen.getByText("Evidence awaiting review")).toBeTruthy();
    const sectorDetail = document.querySelector(".decision-sector-detail");
    expect(sectorDetail).not.toBeNull();
    expect(
      within(sectorDetail as HTMLElement).getByText("candidate-declared-01"),
    ).toBeTruthy();
    expect(
      within(sectorDetail as HTMLElement).getByText(
        "No ground-truth annotation record is explicitly linked to this sector's inputs.",
      ),
    ).toBeTruthy();
    expect(
      screen.getByText(/not a reviewed ground-truth annotation/i),
    ).toBeTruthy();
    expect(screen.queryByText(/species identified/i)).toBeNull();
  });

  it("shows reviewed annotations without implying model evaluation", async () => {
    await renderWorkspace({
      sensorInputs: [rgbInput],
      annotationSets: [reviewedAnnotation],
    });

    const sectorDetail = document.querySelector(".decision-sector-detail");
    expect(sectorDetail).not.toBeNull();
    expect(
      within(sectorDetail as HTMLElement).getByText("Reviewed complete"),
    ).toBeTruthy();
    expect(
      screen.getByText("Evidence available for scientific review"),
    ).toBeTruthy();
    expect(
      screen.getByText("No model evaluation record is supplied."),
    ).toBeTruthy();
    expect(
      screen.getByText(
        "No count or density estimate is supported by supplied records.",
      ),
    ).toBeTruthy();
  });

  it("keeps RGB and Thermal records separate and does not infer synchronization", async () => {
    await renderWorkspace({
      sensorInputs: [rgbInput, thermalInput],
      acquisitionEvents: [sectorEvent],
      acquisitionEventInputs: sectorAssociations,
    });

    const selected = document.querySelector(".decision-sector-detail");
    expect(selected).not.toBeNull();
    expect(
      within(selected as HTMLElement).getByText("rgb-sector-01"),
    ).toBeTruthy();
    expect(
      within(selected as HTMLElement).getByText("thermal-sector-01"),
    ).toBeTruthy();
    expect(
      screen.getByText(/do not establish temporal synchronization/i),
    ).toBeTruthy();
    expect(screen.queryByText("Declared synchronized")).toBeNull();
    expect(screen.queryByText(/georeferenced map/i)).toBeNull();
  });

  it("uses sector relationships for traceability and supports the 8/16 layouts", async () => {
    const sector16Input: SensorInput = {
      ...rgbInput,
      inputId: "rgb-sector-16",
      sectorId: "sector-16",
    };
    await renderWorkspace({
      sensorInputs: [rgbInput, sector16Input],
      acquisitionEvents: [sectorEvent, sector16Event],
      acquisitionEventInputs: [
        ...sectorAssociations.slice(0, 1),
        {
          eventInputId: "event-input-rgb-16",
          eventId: "event-sector-16",
          inputId: sector16Input.inputId,
        },
      ],
      datasets: [dataset],
      sampleInputSets: [sampleInputSet],
      modelEvaluations: [evaluation],
      detectionMetrics: [declaredMetrics],
    });

    const sectorDetail = document.querySelector(".decision-sector-detail");
    expect(sectorDetail).not.toBeNull();
    expect(
      within(sectorDetail as HTMLElement).getByText("rgb-sector-01"),
    ).toBeTruthy();
    fireEvent.change(screen.getByLabelText("Sector resolution"), {
      target: { value: "16" },
    });
    expect(screen.getAllByRole("button", { name: /Sector \d+/ })).toHaveLength(
      16,
    );
    fireEvent.click(
      within(
        screen.getByRole("group", { name: "Sector evidence selector" }),
      ).getAllByRole("button")[15] as HTMLElement,
    );
    expect(
      within(sectorDetail as HTMLElement).getByText("rgb-sector-16"),
    ).toBeTruthy();
    expect(screen.getByText("sample-sector-01")).toBeTruthy();
    expect(
      within(sectorDetail as HTMLElement).getByText("evaluation-sector-16"),
    ).toBeTruthy();
    expect(
      within(sectorDetail as HTMLElement).getByText("Not calculated"),
    ).toBeTruthy();
    expect(
      within(sectorDetail as HTMLElement).getByText("Undefined"),
    ).toBeTruthy();
    expect(
      within(sectorDetail as HTMLElement).getByText("Unavailable"),
    ).toBeTruthy();
    expect(
      within(sectorDetail as HTMLElement).queryByText("rgb-sector-01"),
    ).toBeNull();
    expect(screen.getByText(/clockwise from north/i)).toBeTruthy();
  });

  it.each([
    ["en", "Decision Support", "Evidence availability by modality", "ltr"],
    ["ar", "دعم القرار", "توفر الأدلة حسب النمط", "rtl"],
  ] as const)(
    "renders translated evidence labels and correct direction in %s",
    async (locale, eyebrow, heading, direction) => {
      await renderWorkspace({}, locale);
      expect(screen.getByRole("heading", { name: heading })).toBeTruthy();
      expect(document.documentElement.dir).toBe(direction);
      expect(
        screen.queryByText("decisionSupport.readiness.no_records"),
      ).toBeNull();
    },
  );
});
