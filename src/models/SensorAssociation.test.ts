import { describe, expect, it } from "vitest";
import type { ImageFrameInput } from "./SensorInput";
import {
  SPATIAL_ASSOCIATION_STATUSES,
  SYNCHRONIZATION_STATUSES,
  validateSensorInputTiming,
  validateSensorSpatialAssociation,
  validateTemporalSynchronization,
} from "./SensorAssociation";
import type {
  SensorInputTiming,
  SensorSpatialAssociation,
  TemporalSynchronization,
} from "./SensorAssociation";

const sensorInput: ImageFrameInput = {
  inputKind: "image_frame",
  inputId: "input-rgb-01",
  modality: "rgb",
  availabilityStatus: "received",
  validityStatus: "valid",
  provenance: "unknown",
  timestamp: "2026-12-03T12:00:00.000Z",
};

describe("sensor synchronization and spatial association contracts", () => {
  it("accepts capture timestamps without receipt timestamps", () => {
    const timing: SensorInputTiming = {
      inputId: sensorInput.inputId,
      captureTimestamp: "2026-12-03T12:00:00.000Z",
    };

    expect(validateSensorInputTiming(timing).isValid).toBe(true);
    expect("receiptTimestamp" in timing).toBe(false);
  });

  it("accepts receipt timestamps without capture timestamps", () => {
    const timing: SensorInputTiming = {
      inputId: sensorInput.inputId,
      receiptTimestamp: "2026-12-03T12:00:02.000Z",
    };

    expect(validateSensorInputTiming(timing).isValid).toBe(true);
    expect("captureTimestamp" in timing).toBe(false);
  });

  it("preserves separate clock-source identifiers for each sensor input", () => {
    const synchronization: TemporalSynchronization = {
      inputs: [
        { inputId: "thermal-input", clockSourceId: "clock-a" },
        { inputId: "rgb-input", clockSourceId: "clock-b" },
      ],
    };

    expect(validateTemporalSynchronization(synchronization).isValid).toBe(true);
    expect(synchronization.inputs.map((input) => input.clockSourceId)).toEqual([
      "clock-a",
      "clock-b",
    ]);
  });

  it("does not infer synchronization when timing metadata or status is absent", () => {
    const synchronization: TemporalSynchronization = {
      inputs: [{ inputId: "input-a" }, { inputId: "input-b" }],
    };

    expect(validateTemporalSynchronization(synchronization).isValid).toBe(true);
    expect("synchronizationStatus" in synchronization).toBe(false);
    expect("captureTimestamp" in synchronization.inputs[0]).toBe(false);
    expect(
      "captureTimestampUncertaintyMilliseconds" in synchronization.inputs[0],
    ).toBe(false);
    expect(
      "receiptTimestampUncertaintyMilliseconds" in synchronization.inputs[0],
    ).toBe(false);
  });

  it("accepts explicit synchronization states without synthesizing timing evidence", () => {
    for (const synchronizationStatus of SYNCHRONIZATION_STATUSES) {
      const synchronization: TemporalSynchronization = {
        inputs: [{ inputId: "input-a" }, { inputId: "input-b" }],
        synchronizationStatus,
      };

      expect(validateTemporalSynchronization(synchronization).isValid).toBe(
        true,
      );
      expect(
        synchronization.inputs.every((input) => !input.captureTimestamp),
      ).toBe(true);
      expect(
        synchronization.inputs.every(
          (input) =>
            input.captureTimestampUncertaintyMilliseconds === undefined &&
            input.receiptTimestampUncertaintyMilliseconds === undefined,
        ),
      ).toBe(true);
    }
  });

  it("validates optional timestamps and clock identifiers", () => {
    expect(
      validateSensorInputTiming({
        inputId: "input-invalid",
        captureTimestamp: "not-a-timestamp",
        receiptTimestamp: "also-not-a-timestamp",
        clockSourceId: " ",
      }).errors,
    ).toEqual(
      expect.arrayContaining([
        "captureTimestamp must be a valid ISO 8601 timestamp when present",
        "receiptTimestamp must be a valid ISO 8601 timestamp when present",
        "clockSourceId must be a non-empty string when present",
      ]),
    );
  });

  it("validates capture and receipt timestamp uncertainty independently", () => {
    const captureUncertainty: SensorInputTiming = {
      inputId: "capture-uncertainty",
      captureTimestampUncertaintyMilliseconds: 0,
    };
    const receiptUncertainty: SensorInputTiming = {
      inputId: "receipt-uncertainty",
      receiptTimestampUncertaintyMilliseconds: 2.5,
    };
    const bothUncertainties: SensorInputTiming = {
      inputId: "both-uncertainties",
      captureTimestampUncertaintyMilliseconds: 0.25,
      receiptTimestampUncertaintyMilliseconds: 3,
    };

    expect(validateSensorInputTiming(captureUncertainty).isValid).toBe(true);
    expect(validateSensorInputTiming(receiptUncertainty).isValid).toBe(true);
    expect(validateSensorInputTiming(bothUncertainties).isValid).toBe(true);
    expect(bothUncertainties.captureTimestampUncertaintyMilliseconds).toBe(
      0.25,
    );
    expect(bothUncertainties.receiptTimestampUncertaintyMilliseconds).toBe(3);
    expect(
      "receiptTimestampUncertaintyMilliseconds" in captureUncertainty,
    ).toBe(false);
    expect(
      "captureTimestampUncertaintyMilliseconds" in receiptUncertainty,
    ).toBe(false);

    const invalidValues = [
      -1,
      Number.NaN,
      Number.POSITIVE_INFINITY,
      Number.NEGATIVE_INFINITY,
    ];
    for (const field of [
      "captureTimestampUncertaintyMilliseconds",
      "receiptTimestampUncertaintyMilliseconds",
    ] as const) {
      for (const value of invalidValues) {
        expect(
          validateSensorInputTiming({
            inputId: "invalid-uncertainty",
            [field]: value,
          }).errors,
        ).toContain(
          `${field} must be a finite non-negative number when present`,
        );
      }
    }

    expect(
      validateSensorInputTiming({
        inputId: "positive-capture-uncertainty",
        captureTimestampUncertaintyMilliseconds: 1.25,
      }).isValid,
    ).toBe(true);
    expect(
      validateSensorInputTiming({
        inputId: "zero-receipt-uncertainty",
        receiptTimestampUncertaintyMilliseconds: 0,
      }).isValid,
    ).toBe(true);
  });

  it("validates temporal statuses and requires multiple input references", () => {
    expect(
      validateTemporalSynchronization({
        inputs: [{ inputId: "input-a" }],
        synchronizationStatus: "synchronized",
      }).errors,
    ).toContain("inputs must contain at least two distinct sensor input IDs");
    expect(
      validateTemporalSynchronization({
        inputs: [{ inputId: "input-a" }, { inputId: "input-b" }],
        synchronizationStatus: "aligned",
      }).errors,
    ).toContain("synchronizationStatus is not supported");
  });

  it("requires distinct sensor input references for synchronization", () => {
    expect(
      validateTemporalSynchronization({
        inputs: [{ inputId: "input-a" }, { inputId: "input-b" }],
      }).isValid,
    ).toBe(true);
    expect(
      validateTemporalSynchronization({
        inputs: [{ inputId: "input-a" }, { inputId: "input-a" }],
      }).errors,
    ).toContain("inputs[1].inputId must be unique");
    expect(
      validateTemporalSynchronization({
        inputs: [
          { inputId: "input-a" },
          { inputId: "input-b" },
          { inputId: "input-c" },
        ],
      }).isValid,
    ).toBe(true);
  });

  it("rejects sparse temporal synchronization input arrays", () => {
    const sparseInputs: SensorInputTiming[] = [];
    sparseInputs.length = 2;
    sparseInputs[1] = { inputId: "input-b" };

    expect(
      validateTemporalSynchronization({ inputs: sparseInputs }).errors,
    ).toContain("inputs[0] must contain a sensor input timing record");
  });

  it("accepts valid pivot angles and rejects invalid angles", () => {
    expect(
      validateSensorSpatialAssociation({
        inputId: sensorInput.inputId,
        pivotAngleDegrees: 359.9,
      }).isValid,
    ).toBe(true);
    expect(
      validateSensorSpatialAssociation({
        inputId: sensorInput.inputId,
        pivotAngleDegrees: 360,
      }).errors,
    ).toContain("pivotAngleDegrees must be in the range [0, 360)");
  });

  it("validates sector IDs against the declared 8 or 16 sector resolution", () => {
    const association: SensorSpatialAssociation = {
      inputId: sensorInput.inputId,
      sectorId: "sector-16",
      sectorResolution: 16,
    };

    expect(validateSensorSpatialAssociation(association).isValid).toBe(true);
    expect(
      validateSensorSpatialAssociation({
        ...association,
        sectorResolution: 8,
      }).errors,
    ).toContain("sectorId is not available at the selected resolution");
    expect(
      validateSensorSpatialAssociation({
        inputId: sensorInput.inputId,
        sectorId: "sector-01",
      }).errors,
    ).toContain("sectorResolution is required when sectorId is present");
    expect(
      validateSensorSpatialAssociation({
        ...association,
        sectorResolution: 32,
      }).errors,
    ).toContain("sectorResolution must be 8 or 16 when present");
  });

  it("allows missing spatial metadata without inferring angles, sectors, or geography", () => {
    const association: SensorSpatialAssociation = {
      inputId: sensorInput.inputId,
      associationStatus: "insufficient_spatial_information",
    };
    const angleOnly: SensorSpatialAssociation = {
      inputId: sensorInput.inputId,
      pivotAngleDegrees: 90,
    };
    const sectorOnly: SensorSpatialAssociation = {
      inputId: sensorInput.inputId,
      sectorId: "sector-01",
      sectorResolution: 8,
    };

    expect(validateSensorSpatialAssociation(association).isValid).toBe(true);
    expect("pivotAngleDegrees" in association).toBe(false);
    expect("sectorId" in association).toBe(false);
    expect("latitude" in association).toBe(false);
    expect("longitude" in association).toBe(false);
    expect(validateSensorSpatialAssociation(angleOnly).isValid).toBe(true);
    expect("sectorId" in angleOnly).toBe(false);
    expect(validateSensorSpatialAssociation(sectorOnly).isValid).toBe(true);
    expect("pivotAngleDegrees" in sectorOnly).toBe(false);
  });

  it("requires an explicit valid spatial reference when marked associated", () => {
    expect(
      validateSensorSpatialAssociation({
        inputId: sensorInput.inputId,
        associationStatus: "associated",
        pivotAngleDegrees: 45,
      }).isValid,
    ).toBe(true);
    expect(
      validateSensorSpatialAssociation({
        inputId: sensorInput.inputId,
        associationStatus: "associated",
        sectorId: "sector-08",
        sectorResolution: 8,
      }).isValid,
    ).toBe(true);
    expect(
      validateSensorSpatialAssociation({
        inputId: sensorInput.inputId,
        associationStatus: "associated",
      }).errors,
    ).toContain(
      "associated status requires a valid pivot angle or compatible sector ID",
    );
  });

  it("rejects invalid spatial references for an associated input", () => {
    expect(
      validateSensorSpatialAssociation({
        inputId: sensorInput.inputId,
        associationStatus: "associated",
        pivotAngleDegrees: 360,
      }).isValid,
    ).toBe(false);
    expect(
      validateSensorSpatialAssociation({
        inputId: sensorInput.inputId,
        associationStatus: "associated",
        sectorId: "sector-16",
        sectorResolution: 8,
      }).isValid,
    ).toBe(false);
  });

  it("keeps other spatial statuses valid without spatial references", () => {
    for (const associationStatus of SPATIAL_ASSOCIATION_STATUSES.filter(
      (status) => status !== "associated",
    )) {
      expect(
        validateSensorSpatialAssociation({
          inputId: sensorInput.inputId,
          associationStatus,
        }).isValid,
      ).toBe(true);
    }
  });

  it("keeps timing and spatial states separate from input validity and provenance", () => {
    const synchronization: TemporalSynchronization = {
      inputs: [{ inputId: sensorInput.inputId }, { inputId: "input-other" }],
      synchronizationStatus: "unknown",
    };
    const association: SensorSpatialAssociation = {
      inputId: sensorInput.inputId,
      associationStatus: "unknown",
    };

    expect(sensorInput.validityStatus).toBe("valid");
    expect(sensorInput.provenance).toBe("unknown");
    expect(synchronization.synchronizationStatus).toBe("unknown");
    expect(association.associationStatus).toBe("unknown");
    expect("validityStatus" in synchronization).toBe(false);
    expect("provenance" in association).toBe(false);
  });
});
