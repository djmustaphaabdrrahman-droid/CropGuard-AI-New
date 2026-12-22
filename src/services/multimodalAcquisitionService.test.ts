import { describe, expect, it } from "vitest";
import type { AcquisitionEvent } from "../models/AcquisitionEvent";
import type {
  DraftMultimodalDataset,
  DraftMultimodalDatasetSample,
} from "../models/MultimodalDataset";
import type { SampleInputSet } from "../models/SampleInputSet";
import type { SensorInput } from "../models/SensorInput";
import {
  assembleDraftSample,
  type AssembleDraftSampleInput,
  type ExistingAcquisitionRecords,
} from "./multimodalAcquisitionService";

const acquisitionEvent: AcquisitionEvent = {
  eventId: "event-1",
  acquisitionSessionId: "session-1",
  eventTimestamp: "2025-01-01T10:00:00.000Z",
  provenance: "synthetic",
  pivotAngleDegrees: 120,
  sectorId: "sector-01",
  sectorResolution: 8,
};

const emptyExistingRecords: ExistingAcquisitionRecords = {
  acquisitionEvents: [],
  acquisitionEventInputs: [],
  sensorInputs: [],
  sampleInputSets: [],
  annotationSets: [],
};

function rgbFrame(
  inputId: string,
  state:
    | {
        readonly availabilityStatus: "received";
        readonly validityStatus: "valid" | "invalid" | "unassessed";
      }
    | {
        readonly availabilityStatus: "missing" | "unavailable";
      } = { availabilityStatus: "received", validityStatus: "valid" },
  provenance: SensorInput["provenance"] = "synthetic",
): SensorInput {
  const metadata = {
    inputId,
    provenance,
    inputKind: "image_frame",
    modality: "rgb",
  } as const;

  if (state.availabilityStatus === "received") {
    return {
      ...metadata,
      availabilityStatus: "received",
      validityStatus: state.validityStatus,
      timestamp: "2025-01-01T10:00:01.000Z",
    };
  }

  return { ...metadata, availabilityStatus: state.availabilityStatus };
}

function thermalFrame(
  inputId: string,
  state:
    | {
        readonly availabilityStatus: "received";
        readonly validityStatus: "valid" | "invalid" | "unassessed";
      }
    | {
        readonly availabilityStatus: "missing" | "unavailable";
      } = { availabilityStatus: "received", validityStatus: "valid" },
  provenance: SensorInput["provenance"] = "synthetic",
): SensorInput {
  const metadata = {
    inputId,
    provenance,
    inputKind: "image_frame",
    modality: "thermal",
    thermalRepresentation: "unknown",
    calibrationStatus: "unknown",
  } as const;

  if (state.availabilityStatus === "received") {
    return {
      ...metadata,
      availabilityStatus: "received",
      validityStatus: state.validityStatus,
      timestamp: "2025-01-01T10:00:02.000Z",
    };
  }

  return { ...metadata, availabilityStatus: state.availabilityStatus };
}

function sensorSample(inputId: string): SensorInput {
  return {
    inputId,
    provenance: "synthetic",
    inputKind: "sensor_sample",
    modality: "thermal",
    availabilityStatus: "received",
    validityStatus: "valid",
    timestamp: "2025-01-01T10:00:03.000Z",
  };
}

function dataset(
  samples: readonly DraftMultimodalDatasetSample[] = [],
  provenance: DraftMultimodalDataset["provenance"] = "synthetic",
): DraftMultimodalDataset {
  return {
    schemaVersion: "multimodal-v1",
    datasetId: "dataset-1",
    datasetVersion: "1",
    status: "draft",
    provenance,
    samples,
  };
}

function request(
  sensorInputs: readonly SensorInput[],
  experimentMode: AssembleDraftSampleInput["experimentMode"],
  overrides: Partial<AssembleDraftSampleInput> = {},
): AssembleDraftSampleInput {
  return {
    existingRecords: emptyExistingRecords,
    acquisitionEvent,
    sensorInputs,
    eventInputIds: sensorInputs.map(
      (sensorInput) => `event-input-${sensorInput.inputId}`,
    ),
    inputSetId: "input-set-1",
    experimentMode,
    dataset: dataset(),
    sample: {
      sampleId: "sample-1",
      provenance: "synthetic",
    },
    ...overrides,
  };
}

function codes(result: ReturnType<typeof assembleDraftSample>): string[] {
  return result.diagnostics.map((diagnostic) => diagnostic.code);
}

describe("assembleDraftSample", () => {
  it("assembles an RGB-only draft without treating the image as scientific detection data", () => {
    const result = assembleDraftSample(
      request([rgbFrame("rgb-1")], "rgb_only"),
    );

    expect(result.status).toBe("assembled");
    if (result.status !== "assembled") {
      return;
    }

    expect(result.artifacts.acquisitionEventInputs).toEqual([
      {
        eventInputId: "event-input-rgb-1",
        eventId: acquisitionEvent.eventId,
        inputId: "rgb-1",
      },
    ]);
    expect(result.artifacts.sampleInputSet).toEqual({
      inputSetId: "input-set-1",
      eventId: acquisitionEvent.eventId,
      experimentMode: "rgb_only",
      eventInputIds: ["event-input-rgb-1"],
    });
    expect(result.artifacts.dataset.status).toBe("draft");
    expect(result.artifacts.dataset.samples).toHaveLength(1);
    expect(result.referenceReport.readiness).toBe("ready");
    expect(result.referenceReport.finalizationEligibility).toBe("not_assessed");
    expect(result.finalizationEligibility).toBe("not_assessed");
    expect(result).not.toHaveProperty("scientificEligibility");
    expect(result).not.toHaveProperty("trainingReadiness");
  });

  it("assembles a thermal-only draft and preserves thermal metadata", () => {
    const thermal: SensorInput = {
      inputId: "thermal-1",
      provenance: "real_sensor",
      inputKind: "image_frame",
      modality: "thermal",
      availabilityStatus: "received",
      validityStatus: "valid",
      timestamp: "2025-01-01T10:00:02.000Z",
      thermalRepresentation: "visualized",
      calibrationStatus: "uncalibrated",
      emissivity: 0.94,
      declaredUnit: "relative",
      payloadReference: "opaque-thermal-frame",
      imageWidth: 640,
      imageHeight: 480,
    };

    const result = assembleDraftSample(
      request([thermal], "thermal_only", {
        dataset: dataset([], "real"),
        sample: { sampleId: "sample-1", provenance: "real" },
      }),
    );

    expect(result.status).toBe("assembled");
    if (result.status !== "assembled") {
      return;
    }
    expect(result.artifacts.sensorInputs[0]).toEqual(thermal);
    expect(result.artifacts.sensorInputs[0]).not.toHaveProperty(
      "radiometricMeasurement",
    );
    expect(result.artifacts.dataset.provenance).toBe("real");
  });

  it("assembles an RGB-thermal draft without inferring synchronization or alignment", () => {
    const rgb = {
      ...rgbFrame("rgb-1"),
      pivotAngleDegrees: 10,
      sectorId: "sector-01",
    } as SensorInput;
    const thermal = {
      ...thermalFrame("thermal-1"),
      pivotAngleDegrees: 20,
      sectorId: "sector-02",
    } as SensorInput;

    const result = assembleDraftSample(
      request([rgb, thermal], "rgb_thermal", {
        sensorInputSectorResolutions: [8, 8],
      }),
    );

    expect(result.status).toBe("assembled");
    if (result.status !== "assembled") {
      return;
    }
    expect(result.artifacts.sampleInputSet.experimentMode).toBe("rgb_thermal");
    expect(result.artifacts.sensorInputs[0]).toMatchObject({
      modality: "rgb",
      timestamp: "2025-01-01T10:00:01.000Z",
      pivotAngleDegrees: 10,
      sectorId: "sector-01",
    });
    expect(result.artifacts.sensorInputs[1]).toMatchObject({
      modality: "thermal",
      timestamp: "2025-01-01T10:00:02.000Z",
      pivotAngleDegrees: 20,
      sectorId: "sector-02",
    });
    expect(result.artifacts.sampleInputSet).not.toHaveProperty(
      "synchronizationStatus",
    );
    expect(result.artifacts.sampleInputSet).not.toHaveProperty(
      "spatialAlignmentStatus",
    );
  });

  it("rejects image modalities incompatible with the declared experiment mode", () => {
    const result = assembleDraftSample(
      request([rgbFrame("rgb-1"), thermalFrame("thermal-1")], "rgb_only"),
    );

    expect(result.status).toBe("blocked");
    expect(codes(result)).toContain("incompatible_image_modality");
    expect(result).not.toHaveProperty("artifacts");
  });

  it("does not count thermal sensor samples as thermal image frames", () => {
    const result = assembleDraftSample(
      request([sensorSample("thermal-sample-1")], "thermal_only"),
    );

    expect(result.status).toBe("blocked");
    expect(codes(result)).toContain("input_kind_not_image_frame");
    expect(codes(result)).toContain("required_valid_image_modality_missing");
  });

  it("preserves missing and unavailable states without treating them as zero observations", () => {
    const missing = rgbFrame("rgb-missing", {
      availabilityStatus: "missing",
    });
    const unavailable = rgbFrame("rgb-unavailable", {
      availabilityStatus: "unavailable",
    });
    const result = assembleDraftSample(
      request([rgbFrame("rgb-valid"), missing, unavailable], "rgb_only"),
    );

    expect(result.status).toBe("assembled");
    expect(codes(result)).toEqual(
      expect.arrayContaining(["input_missing", "input_unavailable"]),
    );
    if (result.status === "assembled") {
      expect(result.artifacts.sensorInputs[1]).toEqual(missing);
      expect(result.artifacts.sensorInputs[2]).toEqual(unavailable);
      expect(result.diagnostics).toEqual(
        expect.arrayContaining([
          expect.objectContaining({ severity: "warning" }),
        ]),
      );
    }
  });

  it("does not let missing input satisfy a required image modality", () => {
    const result = assembleDraftSample(
      request(
        [rgbFrame("rgb-missing", { availabilityStatus: "missing" })],
        "rgb_only",
      ),
    );

    expect(result.status).toBe("blocked");
    expect(codes(result)).toEqual(
      expect.arrayContaining([
        "input_missing",
        "required_valid_image_modality_missing",
      ]),
    );
    expect(result).not.toHaveProperty("artifacts");
  });

  it("preserves invalid and unassessed validity states without counting them as valid frames", () => {
    const result = assembleDraftSample(
      request(
        [
          rgbFrame("rgb-valid"),
          rgbFrame("rgb-invalid", {
            availabilityStatus: "received",
            validityStatus: "invalid",
          }),
          rgbFrame("rgb-unassessed", {
            availabilityStatus: "received",
            validityStatus: "unassessed",
          }),
        ],
        "rgb_only",
      ),
    );

    expect(result.status).toBe("assembled");
    expect(codes(result)).toEqual(
      expect.arrayContaining(["input_invalid", "input_unassessed"]),
    );
    if (result.status === "assembled") {
      expect(result.artifacts.sensorInputs[1]).toMatchObject({
        availabilityStatus: "received",
        validityStatus: "invalid",
      });
      expect(result.artifacts.sensorInputs[2]).toMatchObject({
        availabilityStatus: "received",
        validityStatus: "unassessed",
      });
    }
  });

  it("reports duplicate identities and does not return a partial assembled result", () => {
    const sensors = [rgbFrame("rgb-1"), rgbFrame("rgb-1")];
    const result = assembleDraftSample(
      request(sensors, "rgb_only", {
        eventInputIds: ["event-input-1", "event-input-2"],
      }),
    );

    expect(result.status).toBe("blocked");
    expect(codes(result)).toEqual(
      expect.arrayContaining([
        "duplicate_identity",
        "ambiguous_reference",
        "duplicate_underlying_input",
      ]),
    );
    expect(result).not.toHaveProperty("artifacts");
  });

  it("rejects duplicate event-input IDs", () => {
    const result = assembleDraftSample(
      request([rgbFrame("rgb-1"), rgbFrame("rgb-2")], "rgb_only", {
        eventInputIds: ["event-input-same", "event-input-same"],
      }),
    );

    expect(result.status).toBe("blocked");
    expect(codes(result)).toContain("duplicate_identity");
    expect(result).not.toHaveProperty("artifacts");
  });

  it("surfaces broken annotation references from the reference resolver", () => {
    const sample: DraftMultimodalDatasetSample = {
      sampleId: "old-sample",
      sampleInputSetId: "old-input-set",
      provenance: "synthetic",
      annotationReferences: [
        {
          annotationSetId: "missing-annotations",
          task: "counting",
          target: { kind: "sample_input_set" },
          declaredEligibility: "eligible",
        },
      ],
    };
    const result = assembleDraftSample(
      request([rgbFrame("rgb-1")], "rgb_only", {
        dataset: dataset([sample]),
        existingRecords: {
          ...emptyExistingRecords,
          sampleInputSets: [
            {
              inputSetId: "old-input-set",
              eventId: "event-1",
              experimentMode: "rgb_only",
              eventInputIds: ["old-event-input"],
            } satisfies SampleInputSet,
          ],
        },
      }),
    );

    expect(result.status).toBe("blocked");
    expect(codes(result)).toContain("missing_reference");
    expect(result).not.toHaveProperty("artifacts");
  });

  it("rejects an input-set/event-input relationship mismatch", () => {
    const otherEvent: AcquisitionEvent = {
      ...acquisitionEvent,
      eventId: "event-2",
    };
    const otherInput = rgbFrame("existing-rgb");
    const existingSample: DraftMultimodalDatasetSample = {
      sampleId: "existing-sample",
      sampleInputSetId: "mismatched-set",
      provenance: "synthetic",
    };
    const existingRecords: ExistingAcquisitionRecords = {
      acquisitionEvents: [otherEvent],
      acquisitionEventInputs: [
        {
          eventInputId: "belongs-to-event-2",
          eventId: otherEvent.eventId,
          inputId: otherInput.inputId,
        },
      ],
      sensorInputs: [otherInput],
      sampleInputSets: [
        {
          inputSetId: "mismatched-set",
          eventId: acquisitionEvent.eventId,
          experimentMode: "rgb_only",
          eventInputIds: ["belongs-to-event-2"],
        },
      ],
      annotationSets: [],
    };
    const result = assembleDraftSample(
      request([rgbFrame("rgb-1")], "rgb_only", {
        existingRecords,
        dataset: dataset([existingSample]),
      }),
    );

    expect(result.status).toBe("blocked");
    expect(codes(result)).toContain("relationship_mismatch");
    expect(result).not.toHaveProperty("artifacts");
  });

  it("rejects event-input ID count mismatches before assembling artifacts", () => {
    const result = assembleDraftSample(
      request([rgbFrame("rgb-1")], "rgb_only", {
        eventInputIds: ["event-input-1", "event-input-extra"],
      }),
    );

    expect(result.status).toBe("blocked");
    expect(codes(result)).toContain("event_input_id_count_mismatch");
    expect(result).not.toHaveProperty("artifacts");
  });

  it("preserves explicit input and dataset provenance without mapping vocabularies", () => {
    const provenanceInputs = [
      rgbFrame("rgb-synthetic", undefined, "synthetic"),
      rgbFrame("rgb-real", undefined, "real_sensor"),
      rgbFrame("rgb-manual", undefined, "manual"),
      rgbFrame("rgb-unknown", undefined, "unknown"),
    ];
    const result = assembleDraftSample(
      request(provenanceInputs, "rgb_only", {
        dataset: dataset([], "unknown"),
        sample: { sampleId: "sample-1", provenance: "unknown" },
      }),
    );

    expect(result.status).toBe("assembled");
    if (result.status === "assembled") {
      expect(
        result.artifacts.sensorInputs.map(
          (sensorInput) => sensorInput.provenance,
        ),
      ).toEqual(["synthetic", "real_sensor", "manual", "unknown"]);
      expect(result.artifacts.dataset.provenance).toBe("unknown");
      expect(result.artifacts.dataset.samples[0].provenance).toBe("unknown");
    }
  });

  it("does not mutate the supplied records or arrays", () => {
    const sensorInputs = [rgbFrame("rgb-1"), thermalFrame("thermal-1")];
    const existingRecords = {
      ...emptyExistingRecords,
      acquisitionEvents: [{ ...acquisitionEvent }],
    };
    const input = request(sensorInputs, "rgb_thermal", {
      existingRecords,
      sensorInputSectorResolutions: [undefined, undefined],
    });
    const originalEvent = { ...input.acquisitionEvent };
    const originalSensors = input.sensorInputs.map((sensorInput) => ({
      ...sensorInput,
    }));
    const originalEventInputIds = [...input.eventInputIds];
    const originalDatasetSamples = [...input.dataset.samples];
    const originalExistingEvents = [...input.existingRecords.acquisitionEvents];

    assembleDraftSample(input);

    expect(input.acquisitionEvent).toEqual(originalEvent);
    expect(input.sensorInputs).toEqual(originalSensors);
    expect(input.eventInputIds).toEqual(originalEventInputIds);
    expect(input.dataset.samples).toEqual(originalDatasetSamples);
    expect(input.existingRecords.acquisitionEvents).toEqual(
      originalExistingEvents,
    );
    expect(input.sensorInputs).toBe(sensorInputs);
  });

  it("returns indeterminate without artifacts when sector validation context is unavailable", () => {
    const sectorInput: SensorInput = {
      ...rgbFrame("rgb-sector"),
      sectorId: "sector-01",
    };
    const result = assembleDraftSample(request([sectorInput], "rgb_only"));

    expect(result.status).toBe("indeterminate");
    expect(result.referenceReport?.readiness).toBe("indeterminate");
    expect(result).not.toHaveProperty("artifacts");
  });
});
