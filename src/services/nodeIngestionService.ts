import type { AcquisitionEvent } from "../models/AcquisitionEvent";
import { MULTIMODAL_DATASET_SCHEMA_VERSION } from "../models/MultimodalDataset";
import type { DraftMultimodalDataset } from "../models/MultimodalDataset";
import { validateNodePayload } from "../models/NodePayload";
import type { NodeFrame, NodePayload } from "../models/NodePayload";
import type { SampleInputSetExperimentMode } from "../models/SampleInputSet";
import type { SensorInput } from "../models/SensorInput";
import { assembleDraftSample } from "./multimodalAcquisitionService";
import type {
  AssemblyResult,
  ExistingAcquisitionRecords,
} from "./multimodalAcquisitionService";

export interface NodeIngestionOptions {
  readonly datasetId: string;
  readonly datasetVersion: string;
  readonly existingRecords: ExistingAcquisitionRecords;
  readonly currentDataset?: DraftMultimodalDataset;
  /**
   * Bundle files the importer has read and confirmed non-empty and decodable
   * as images. Only these frames become "valid"; this is a technical integrity
   * check and says nothing about scientific quality. Other frames stay
   * "unassessed", which the assembly blocks for a required modality.
   */
  readonly verifiedFiles?: ReadonlySet<string>;
}

export type NodeIngestionResult =
  | { readonly status: "rejected"; readonly errors: readonly string[] }
  | {
      readonly status: "processed";
      readonly assembly: AssemblyResult;
      /** Files the importer must read from the bundle, keyed by payloadReference. */
      readonly payloadFiles: Readonly<Record<string, string>>;
    };

export function experimentModeFor(
  payload: NodePayload,
): SampleInputSetExperimentMode {
  const { rgb, thermal } = payload.frames;
  if (rgb && thermal) return "rgb_thermal";
  return rgb ? "rgb_only" : "thermal_only";
}

function frameToInput(
  payload: NodePayload,
  modality: "rgb" | "thermal",
  frame: NodeFrame,
  verified: boolean,
): SensorInput {
  const base = {
    inputId: `${payload.captureId}-${modality}`,
    provenance: "real_sensor" as const,
    inputKind: "image_frame" as const,
    sensorId: `${payload.nodeId}-${modality}`,
    availabilityStatus: "received" as const,
    // "valid" only when the importer confirmed file integrity (see verifiedFiles).
    validityStatus: verified ? ("valid" as const) : ("unassessed" as const),
    timestamp: frame.timestamp,
    payloadReference: frame.file,
    ...(frame.width !== undefined ? { imageWidth: frame.width } : {}),
    ...(frame.height !== undefined ? { imageHeight: frame.height } : {}),
    ...(frame.format !== undefined ? { declaredFormat: frame.format } : {}),
    ...(payload.pivotAngleDegrees !== undefined
      ? { pivotAngleDegrees: payload.pivotAngleDegrees }
      : {}),
    ...(payload.sectorId !== undefined ? { sectorId: payload.sectorId } : {}),
  };
  if (modality === "rgb") return { ...base, modality: "rgb" };
  return {
    ...base,
    modality: "thermal",
    thermalRepresentation: frame.thermal?.representation ?? "unknown",
    calibrationStatus: frame.thermal?.calibration ?? "unknown",
    ...(frame.thermal?.unit !== undefined
      ? { declaredUnit: frame.thermal.unit }
      : {}),
    ...(frame.thermal?.emissivity !== undefined
      ? { emissivity: frame.thermal.emissivity }
      : {}),
  };
}

/**
 * Converts one node capture into an acquisition draft sample with
 * real_sensor provenance and runs it through the standard assembly.
 * Success establishes structural consistency only.
 */
export function ingestNodePayload(
  rawPayload: unknown,
  options: NodeIngestionOptions,
): NodeIngestionResult {
  const validation = validateNodePayload(rawPayload);
  if (!validation.isValid) {
    return { status: "rejected", errors: validation.errors };
  }
  const payload = rawPayload as NodePayload;

  const frames: { modality: "rgb" | "thermal"; frame: NodeFrame }[] = [];
  if (payload.frames.rgb)
    frames.push({ modality: "rgb", frame: payload.frames.rgb });
  if (payload.frames.thermal) {
    frames.push({ modality: "thermal", frame: payload.frames.thermal });
  }

  const acquisitionEvent: AcquisitionEvent = {
    eventId: payload.captureId,
    acquisitionSessionId: payload.sessionId,
    eventTimestamp: payload.capturedAt,
    provenance: "real_sensor",
    ...(payload.pivotAngleDegrees !== undefined
      ? { pivotAngleDegrees: payload.pivotAngleDegrees }
      : {}),
    ...(payload.sectorId !== undefined && payload.sectorResolution !== undefined
      ? {
          sectorId: payload.sectorId,
          sectorResolution: payload.sectorResolution,
        }
      : {}),
  };

  const sensorInputs = frames.map(({ modality, frame }) =>
    frameToInput(
      payload,
      modality,
      frame,
      options.verifiedFiles?.has(frame.file) ?? false,
    ),
  );
  const dataset: DraftMultimodalDataset = options.currentDataset ?? {
    schemaVersion: MULTIMODAL_DATASET_SCHEMA_VERSION,
    datasetId: options.datasetId,
    datasetVersion: options.datasetVersion,
    status: "draft",
    provenance: "real",
    samples: [],
  };

  const assembly = assembleDraftSample({
    existingRecords: options.existingRecords,
    acquisitionEvent,
    sensorInputs,
    eventInputIds: frames.map(
      ({ modality }) => `${payload.captureId}-${modality}-link`,
    ),
    inputSetId: `${payload.captureId}-set`,
    experimentMode: experimentModeFor(payload),
    dataset,
    sample: { sampleId: `${payload.captureId}-sample`, provenance: "real" },
    ...(payload.sectorResolution !== undefined
      ? {
          sensorInputSectorResolutions: sensorInputs.map(() =>
            payload.sectorId !== undefined
              ? payload.sectorResolution
              : undefined,
          ),
        }
      : {}),
  });

  const payloadFiles: Record<string, string> = {};
  for (const { frame } of frames) payloadFiles[frame.file] = frame.file;
  return { status: "processed", assembly, payloadFiles };
}
