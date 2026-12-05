import { describe, expect, it } from "vitest";
import type { AgriculturalObservation } from "./Observation";
import { SENSOR_SOURCE_TYPES, validateObservation } from "./Observation";

const syntheticObservation: AgriculturalObservation = {
  observationId: "test-observation-01",
  sectorId: "sector-01",
  pivotAngleDegrees: 12.5,
  radialDistance: 24,
  timestamp: "2026-12-03T12:00:00.000Z",
  sensorSource: "thermal",
  dataType: "image",
  provenance: "synthetic",
  validityStatus: "valid",
};

describe("agricultural observation model", () => {
  it("accepts valid synthetic data without requiring a classification result", () => {
    expect(validateObservation(syntheticObservation, 8)).toEqual({
      isValid: true,
      errors: [],
    });
    expect("pestDensity" in syntheticObservation).toBe(false);
  });

  it("accepts the configured sensor source categories", () => {
    expect(SENSOR_SOURCE_TYPES).toEqual([
      "thermal",
      "rgb",
      "uv",
      "gps",
      "imu",
      "other",
    ]);

    for (const sensorSource of SENSOR_SOURCE_TYPES) {
      expect(
        validateObservation({ ...syntheticObservation, sensorSource }, 8)
          .isValid,
      ).toBe(true);
    }
  });

  it("distinguishes invalid and unavailable observations", () => {
    expect(
      validateObservation(
        { ...syntheticObservation, validityStatus: "invalid" },
        8,
      ).isValid,
    ).toBe(true);
    expect(
      validateObservation(
        { ...syntheticObservation, validityStatus: "unavailable" },
        8,
      ).isValid,
    ).toBe(true);
  });

  it("rejects missing required fields and malformed observation objects", () => {
    const missingFields = validateObservation(
      { ...syntheticObservation, observationId: "", dataType: "" },
      8,
    );
    const missingObservation = validateObservation(undefined, 8);

    expect(missingFields.isValid).toBe(false);
    expect(missingFields.errors).toContain("observationId is required");
    expect(missingFields.errors).toContain("dataType is required");
    expect(missingObservation.errors).toContain(
      "observation must be an object",
    );
  });

  it("rejects angles, distances, timestamps, and confidence outside valid ranges", () => {
    const invalid = validateObservation(
      {
        ...syntheticObservation,
        pivotAngleDegrees: 360,
        radialDistance: -1,
        timestamp: "not-a-timestamp",
        confidenceScore: 1.01,
      },
      8,
    );

    expect(invalid.isValid).toBe(false);
    expect(invalid.errors).toContain(
      "pivotAngleDegrees must be in the range [0, 360)",
    );
    expect(invalid.errors).toContain(
      "radialDistance must be a finite non-negative number",
    );
    expect(invalid.errors).toContain(
      "timestamp must be a valid ISO 8601 timestamp",
    );
    expect(invalid.errors).toContain(
      "confidenceScore must be in the range [0, 1] when present",
    );
  });

  it("rejects sector IDs that do not exist at the selected resolution", () => {
    const validation = validateObservation(
      { ...syntheticObservation, sectorId: "sector-16" },
      8,
    );

    expect(validation.isValid).toBe(false);
    expect(validation.errors).toContain(
      "sectorId is not available at the selected resolution",
    );
    expect(
      validateObservation(
        { ...syntheticObservation, sectorId: "sector-16" },
        16,
      ).isValid,
    ).toBe(true);
  });

  it("validates optional classification and confidence fields when provided", () => {
    const withClassification = validateObservation(
      {
        ...syntheticObservation,
        classificationResult: "unclassified",
        confidenceScore: 0,
      },
      8,
    );

    expect(withClassification.isValid).toBe(true);
    expect(
      validateObservation(
        { ...syntheticObservation, confidenceScore: -0.01 },
        8,
      ).errors,
    ).toContain("confidenceScore must be in the range [0, 1] when present");
  });

  it("accepts a real-sensor provenance value without implying a device is connected", () => {
    expect(
      validateObservation(
        { ...syntheticObservation, provenance: "real_sensor" },
        8,
      ).isValid,
    ).toBe(true);
  });
});
