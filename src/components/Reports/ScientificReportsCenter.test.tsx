import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import { I18nextProvider } from "react-i18next";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { LanguageProvider } from "../../store";
import type { AcquisitionEvent } from "../../models/AcquisitionEvent";
import type { AcquisitionEventInput } from "../../models/AcquisitionEventInput";
import type { DetectionPipelineRun } from "../../models/Detection";
import type { DetectionMetrics } from "../../models/DetectionMetrics";
import type { GroundTruthAnnotationSet } from "../../models/GroundTruthAnnotation";
import type { ModelEvaluationRun } from "../../models/ModelEvaluation";
import type { DatasetReferenceResolutionReport } from "../../models/ReferenceResolver";
import type { SampleInputSet } from "../../models/SampleInputSet";
import type { SensorInput } from "../../models/SensorInput";
import type { DraftMultimodalDataset } from "../../models/MultimodalDataset";
import { ScientificReportsCenter } from "./ScientificReportsCenter";
import i18n from "../../i18n/config";

const event: AcquisitionEvent = {
  eventId: "event-sim-01",
  acquisitionSessionId: "session-sim-01",
  eventTimestamp: "2026-12-09T10:00:00Z",
  provenance: "synthetic",
  sectorId: "sector-03",
  sectorResolution: 8,
};

const sensorInputs: readonly SensorInput[] = [
  {
    inputId: "rgb-sim-01",
    inputKind: "image_frame",
    modality: "rgb",
    provenance: "synthetic",
    availabilityStatus: "received",
    validityStatus: "unassessed",
    timestamp: "2026-12-09T10:00:01Z",
    payloadReference: "simulated:rgb-frame",
  },
  {
    inputId: "thermal-sim-01",
    inputKind: "image_frame",
    modality: "thermal",
    provenance: "synthetic",
    availabilityStatus: "received",
    validityStatus: "valid",
    timestamp: "2026-12-09T10:00:02Z",
    thermalRepresentation: "radiometric",
    calibrationStatus: "uncalibrated",
    payloadReference: "simulated:thermal-frame",
  },
  {
    inputId: "thermal-sample-01",
    inputKind: "sensor_sample",
    modality: "thermal",
    provenance: "real_sensor",
    availabilityStatus: "unavailable",
  },
  {
    inputId: "rgb-missing-01",
    inputKind: "image_frame",
    modality: "rgb",
    provenance: "unknown",
    availabilityStatus: "missing",
  },
];

const inputRelationships: readonly AcquisitionEventInput[] = [
  {
    eventInputId: "event-input-rgb",
    eventId: event.eventId,
    inputId: "rgb-sim-01",
  },
  {
    eventInputId: "event-input-thermal",
    eventId: event.eventId,
    inputId: "thermal-sim-01",
  },
];

const sampleInputSets: readonly SampleInputSet[] = [
  {
    inputSetId: "input-set-sim-01",
    eventId: event.eventId,
    experimentMode: "rgb_thermal",
    eventInputIds: ["event-input-rgb", "event-input-thermal"],
  },
];

const datasets: readonly DraftMultimodalDataset[] = [
  {
    schemaVersion: "multimodal-v1",
    datasetId: "dataset-sim-01",
    datasetVersion: "draft-1",
    provenance: "synthetic",
    status: "draft",
    samples: [
      {
        sampleId: "sample-sim-01",
        sampleInputSetId: "input-set-sim-01",
        provenance: "synthetic",
      },
    ],
  },
];

const referenceReports: readonly DatasetReferenceResolutionReport[] = [
  {
    datasetId: "dataset-sim-01",
    datasetVersion: "draft-1",
    readiness: "indeterminate",
    finalizationEligibility: "not_assessed",
    diagnostics: [
      {
        stage: "reference_resolution",
        code: "ambiguous_reference",
        severity: "indeterminate",
        path: "datasets[0].samples[0].sampleInputSetId",
        blocksFinalization: false,
        message: "Reference cannot be resolved uniquely.",
      },
    ],
  },
];

function renderReports(): void {
  render(
    <I18nextProvider i18n={i18n}>
      <LanguageProvider>
        <ScientificReportsCenter />
      </LanguageProvider>
    </I18nextProvider>,
  );
}

describe("ScientificReportsCenter", () => {
  beforeEach(async () => {
    await i18n.changeLanguage("en");
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    document.documentElement.lang = "";
    document.documentElement.dir = "";
  });

  it("explains the empty session without presenting invented measurements", () => {
    renderReports();

    expect(
      screen.getByRole("heading", {
        level: 2,
        name: "Scientific Reports Center",
      }),
    ).toBeTruthy();
    expect(screen.getByText("No session records supplied")).toBeTruthy();
    expect(screen.getByText("Triticum durum")).toBeTruthy();
    expect(screen.getByText("Triticum aestivum")).toBeTruthy();
    expect(screen.getByText("Hordeum vulgare")).toBeTruthy();
    expect(screen.getAllByText(/field validation/i).length).toBeGreaterThan(0);
    expect(screen.queryByText(/°C/)).toBeNull();
    expect(screen.queryByText(/accuracy: \d/i)).toBeNull();
  });

  it("reports supplied events, relationships, provenance, state, and reference diagnostics", () => {
    render(
      <I18nextProvider i18n={i18n}>
        <LanguageProvider>
          <ScientificReportsCenter
            acquisitionEvents={[event]}
            acquisitionEventInputs={inputRelationships}
            sampleInputSets={sampleInputSets}
            sensorInputs={sensorInputs}
            datasets={datasets}
            referenceReports={referenceReports}
          />
        </LanguageProvider>
      </I18nextProvider>,
    );

    const acquisitionSection = screen
      .getByRole("heading", { name: "Supplied acquisition records" })
      .closest("article");
    expect(acquisitionSection).not.toBeNull();
    expect(
      within(acquisitionSection as HTMLElement).getByText("event-sim-01"),
    ).toBeTruthy();
    expect(
      within(acquisitionSection as HTMLElement).getAllByText(
        "Synthetic (declared)",
      ).length,
    ).toBeGreaterThan(0);
    expect(
      within(acquisitionSection as HTMLElement).getByText(
        "Real-sensor provenance (declared)",
      ),
    ).toBeTruthy();
    expect(
      within(acquisitionSection as HTMLElement).getByText(
        "RGB imaging, Thermal imaging and samples",
      ),
    ).toBeTruthy();
    expect(
      within(acquisitionSection as HTMLElement).getByText(
        "sector-03 · pivot-relative, 8 sectors",
      ),
    ).toBeTruthy();
    expect(
      within(acquisitionSection as HTMLElement).getByText("Unavailable"),
    ).toBeTruthy();
    expect(
      within(acquisitionSection as HTMLElement).getByText("Missing"),
    ).toBeTruthy();
    expect(
      within(acquisitionSection as HTMLElement).getByText("Unassessed"),
    ).toBeTruthy();

    const analysisSection = screen
      .getByRole("heading", { name: "Dataset quality and supplied analysis" })
      .closest("article");
    expect(analysisSection).not.toBeNull();
    expect(
      within(analysisSection as HTMLElement).getByText(
        "Reference graph indeterminate",
      ),
    ).toBeTruthy();
    expect(
      within(analysisSection as HTMLElement).getByText("ambiguous_reference"),
    ).toBeTruthy();
    expect(
      within(analysisSection as HTMLElement).getByText(
        "Finalization eligibility not assessed",
      ),
    ).toBeTruthy();
    expect(
      within(analysisSection as HTMLElement).getByText(
        "No detection records were supplied.",
      ),
    ).toBeTruthy();
  });

  it("shows thermal metadata by input kind without producing a thermogram or temperature", () => {
    render(
      <I18nextProvider i18n={i18n}>
        <LanguageProvider>
          <ScientificReportsCenter sensorInputs={sensorInputs} />
        </LanguageProvider>
      </I18nextProvider>,
    );

    expect(screen.getByText("Radiometric (declared)")).toBeTruthy();
    expect(screen.getByText("Uncalibrated (declared)")).toBeTruthy();
    expect(screen.getByText("Thermal scalar sample")).toBeTruthy();
    expect(screen.getAllByText("Not applicable").length).toBeGreaterThan(0);
    expect(
      screen.getByText(/do not establish pest presence or species identity/i),
    ).toBeTruthy();
    expect(screen.queryByRole("img")).toBeNull();
    expect(screen.queryByText(/°C/)).toBeNull();
  });

  it("shows candidate, annotation, and evaluation records only as supplied", () => {
    const detectionRuns: readonly DetectionPipelineRun[] = [
      {
        input: {
          referenceId: "rgb-sim-01",
          dataType: "image_frame",
          provenance: "synthetic",
        },
        preprocessingStatus: "completed",
        detectionResult: {
          executionStatus: "completed",
          candidates: [
            {
              candidateId: "candidate-declared-01",
              boundingBox: { x: 0.1, y: 0.2, width: 0.2, height: 0.2 },
            },
          ],
        },
      },
    ];
    const annotationSets: readonly GroundTruthAnnotationSet[] = [
      {
        annotationSetId: "annotation-not-reviewed",
        sourceImageReference: "rgb-sim-01",
        annotationArtifactReference: "opaque:annotation-artifact",
        reviewStatus: "not_reviewed",
      },
    ];
    const modelEvaluations: readonly ModelEvaluationRun[] = [
      {
        evaluationId: "evaluation-supplied-01",
        modelMetadata: { modelId: "model-metadata-only", version: "v1" },
        datasetId: "dataset-sim-01",
        datasetVersion: "draft-1",
        datasetSplit: "test",
        status: "completed",
        groundTruthReference: "opaque:ground-truth",
        predictionReference: "opaque:predictions",
      },
    ];
    const detectionMetrics: readonly DetectionMetrics[] = [
      {
        evaluationId: "evaluation-supplied-01",
        counts: { truePositives: 2, falsePositives: 1, falseNegatives: 1 },
        precision: { status: "calculated", value: 0.67 },
        recall: { status: "undefined", reason: "Declared reason" },
        f1Score: { status: "not_calculated" },
        matchingProtocol: {
          matchingPolicyId: "policy",
          matchingPolicyVersion: "1",
          iouThreshold: 0.5,
          matchingMode: "class_agnostic",
          duplicatePredictionPolicyId: "duplicates",
        },
      },
    ];

    render(
      <I18nextProvider i18n={i18n}>
        <LanguageProvider>
          <ScientificReportsCenter
            detectionRuns={detectionRuns}
            annotationSets={annotationSets}
            modelEvaluations={modelEvaluations}
            detectionMetrics={detectionMetrics}
          />
        </LanguageProvider>
      </I18nextProvider>,
    );

    expect(screen.getByText("1 candidate detections (supplied)")).toBeTruthy();
    expect(screen.getByText("Not reviewed")).toBeTruthy();
    expect(screen.getByText("evaluation-supplied-01")).toBeTruthy();
    expect(screen.getByText("2 / 1 / 1")).toBeTruthy();
    expect(screen.getByText("0.67")).toBeTruthy();
    expect(screen.getByText("Undefined: Declared reason")).toBeTruthy();
    expect(screen.getByText("Not calculated")).toBeTruthy();
    expect(screen.queryByText("species")).toBeNull();
  });

  it("supports Arabic RTL and English LTR report rendering", async () => {
    await i18n.changeLanguage("ar");
    renderReports();
    expect(
      screen.getByRole("heading", { level: 2, name: "مركز التقارير العلمية" }),
    ).toBeTruthy();
    expect(
      screen.getByRole("checkbox", { name: "نظرة عامة على المشروع" }),
    ).toBeTruthy();
    expect(document.documentElement.dir).toBe("rtl");

    cleanup();
    await i18n.changeLanguage("en");
    renderReports();
    expect(
      screen.getByRole("heading", {
        level: 2,
        name: "Scientific Reports Center",
      }),
    ).toBeTruthy();
    expect(document.documentElement.dir).toBe("ltr");
  });

  it("prints selected report content and omits unchecked sections", () => {
    const printSpy = vi.spyOn(window, "print").mockImplementation(() => {});
    renderReports();

    const acquisitionToggle = screen.getByRole("checkbox", {
      name: "Acquisition",
    });
    fireEvent.click(acquisitionToggle);
    expect(
      screen.queryByRole("heading", { name: "Supplied acquisition records" }),
    ).toBeNull();
    expect(
      screen.getByRole("heading", {
        name: "Project scope and capability boundaries",
      }),
    ).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Print report" }));
    expect(printSpy).toHaveBeenCalledOnce();
  });
});
