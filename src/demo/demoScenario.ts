import type { AcquisitionEvent } from "../models/AcquisitionEvent";
import type { AcquisitionEventInput } from "../models/AcquisitionEventInput";
import type { GroundTruthAnnotationSet } from "../models/GroundTruthAnnotation";
import type { DraftMultimodalDataset } from "../models/MultimodalDataset";
import type { DetectionPipelineRun } from "../models/Detection";
import { resolveReferences } from "../models/ReferenceResolver";
import type { SampleInputSet } from "../models/SampleInputSet";
import type { SensorInput } from "../models/SensorInput";
import type { AcquisitionRecords } from "../store/acquisitionRecords";

const acquisitionEvents: readonly AcquisitionEvent[] = [
  {
    eventId: "demo-event-01",
    acquisitionSessionId: "demo-session-01",
    eventTimestamp: "2026-03-01T10:15:00Z",
    provenance: "synthetic",
    sectorId: "sector-03",
    sectorResolution: 8,
    pivotAngleDegrees: 112.5,
  },
  {
    eventId: "demo-event-02",
    acquisitionSessionId: "demo-session-02",
    eventTimestamp: "2026-03-01T10:20:00Z",
    provenance: "synthetic",
    sectorId: "sector-11",
    sectorResolution: 16,
    pivotAngleDegrees: 236.25,
  },
  {
    eventId: "demo-event-03",
    acquisitionSessionId: "demo-session-03",
    eventTimestamp: "2026-03-01T10:25:00Z",
    provenance: "synthetic",
    sectorId: "sector-06",
    sectorResolution: 8,
    pivotAngleDegrees: 247.5,
  },
];

const sensorInputs: readonly SensorInput[] = [
  {
    inputId: "demo-rgb-01",
    inputKind: "image_frame",
    modality: "rgb",
    provenance: "synthetic",
    availabilityStatus: "received",
    validityStatus: "valid",
    timestamp: "2026-03-01T10:15:02Z",
    sectorId: "sector-03",
    payloadReference: "demo://rgb/frame-01",
    imageWidth: 1280,
    imageHeight: 720,
  },
  {
    inputId: "demo-thermal-frame-01",
    inputKind: "image_frame",
    modality: "thermal",
    provenance: "synthetic",
    availabilityStatus: "received",
    validityStatus: "unassessed",
    timestamp: "2026-03-01T10:15:04Z",
    sectorId: "sector-03",
    payloadReference: "demo://thermal/illustration-01",
    imageWidth: 640,
    imageHeight: 512,
    thermalRepresentation: "visualized",
    calibrationStatus: "unknown",
  },
  {
    inputId: "demo-rgb-02",
    inputKind: "image_frame",
    modality: "rgb",
    provenance: "synthetic",
    availabilityStatus: "received",
    validityStatus: "invalid",
    timestamp: "2026-03-01T10:20:02Z",
    sectorId: "sector-11",
    payloadReference: "demo://rgb/frame-02",
  },
  {
    inputId: "demo-thermal-sample-01",
    inputKind: "sensor_sample",
    modality: "thermal",
    provenance: "synthetic",
    availabilityStatus: "unavailable",
    sectorId: "sector-11",
  },
  {
    inputId: "demo-uv-missing-01",
    inputKind: "sensor_sample",
    modality: "uv",
    provenance: "synthetic",
    availabilityStatus: "missing",
    sectorId: "sector-06",
  },
];

const acquisitionEventInputs: readonly AcquisitionEventInput[] = [
  {
    eventInputId: "demo-association-01",
    eventId: "demo-event-01",
    inputId: "demo-rgb-01",
  },
  {
    eventInputId: "demo-association-02",
    eventId: "demo-event-01",
    inputId: "demo-thermal-frame-01",
  },
  {
    eventInputId: "demo-association-03",
    eventId: "demo-event-02",
    inputId: "demo-rgb-02",
  },
  {
    eventInputId: "demo-association-04",
    eventId: "demo-event-02",
    inputId: "demo-thermal-sample-01",
  },
  {
    eventInputId: "demo-association-05",
    eventId: "demo-event-03",
    inputId: "demo-uv-missing-01",
  },
];

const sampleInputSets: readonly SampleInputSet[] = [
  {
    inputSetId: "demo-input-set-rgb",
    eventId: "demo-event-01",
    experimentMode: "rgb_only",
    eventInputIds: ["demo-association-01"],
  },
  {
    inputSetId: "demo-input-set-thermal",
    eventId: "demo-event-01",
    experimentMode: "thermal_only",
    eventInputIds: ["demo-association-02"],
  },
  {
    inputSetId: "demo-input-set-paired",
    eventId: "demo-event-01",
    experimentMode: "rgb_thermal",
    eventInputIds: ["demo-association-01", "demo-association-02"],
  },
];

const annotationSets: readonly GroundTruthAnnotationSet[] = [
  {
    annotationSetId: "demo-annotation-unreviewed",
    sourceImageReference: "demo://rgb/frame-01",
    annotationArtifactReference: "demo://annotations/not-reviewed",
    reviewStatus: "not_reviewed",
  },
];

const datasets: readonly DraftMultimodalDataset[] = [
  {
    schemaVersion: "multimodal-v1",
    datasetId: "demo-dataset",
    datasetVersion: "1.0.0",
    status: "draft",
    provenance: "synthetic",
    samples: [
      {
        sampleId: "demo-sample-rgb",
        sampleInputSetId: "demo-input-set-rgb",
        provenance: "synthetic",
        annotationReferences: [
          {
            annotationSetId: "demo-annotation-unreviewed",
            task: "detection_localization",
            target: { kind: "sample_input_set" },
            declaredEligibility: "not_assessed",
          },
        ],
      },
      {
        sampleId: "demo-sample-thermal",
        sampleInputSetId: "demo-input-set-thermal",
        provenance: "synthetic",
      },
      {
        sampleId: "demo-sample-paired",
        sampleInputSetId: "demo-input-set-paired",
        provenance: "synthetic",
      },
    ],
  },
];

const referenceResolution = resolveReferences({
  acquisitionEvents,
  acquisitionEventInputs,
  sensorInputs,
  sampleInputSets,
  annotationSets,
  datasets,
  sensorInputSectorResolutions: [8, 8, 16, 16, 8],
});

export interface DemoScenario {
  readonly records: AcquisitionRecords;
  readonly detectionRuns: readonly DetectionPipelineRun[];
}

export const demoScenario: DemoScenario = {
  records: {
    datasets,
    acquisitionEvents,
    acquisitionEventInputs,
    sensorInputs,
    sampleInputSets,
    annotationSets,
    referenceReports: referenceResolution.datasetReports,
  },
  detectionRuns: [
    {
      input: {
        referenceId: "demo-rgb-01",
        dataType: "image_frame",
        provenance: "synthetic",
        sensorSource: "rgb",
      },
      preprocessingStatus: "completed",
      detectionResult: {
        executionStatus: "completed",
        candidates: [
          {
            candidateId: "demo-candidate-a",
            boundingBox: { x: 0.21, y: 0.28, width: 0.12, height: 0.1 },
          },
          {
            candidateId: "demo-candidate-b",
            boundingBox: { x: 0.63, y: 0.51, width: 0.09, height: 0.08 },
          },
        ],
      },
    },
  ],
};
