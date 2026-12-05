import { describe, expect, it } from "vitest";
import {
  validateCandidateDetection,
  validateConfidenceScore,
  validateDetectionInput,
  validateDetectionPipelineRun,
  validateDetectionResult,
  validateNormalizedBoundingBox,
} from "./Detection";
import type { CandidateDetection, DetectionInputReference } from "./Detection";

const input: DetectionInputReference = {
  referenceId: "test-input-reference",
  dataType: "image",
  provenance: "synthetic",
  sensorSource: "rgb",
};

const candidate: CandidateDetection = {
  candidateId: "candidate-01",
  boundingBox: { x: 0.2, y: 0.15, width: 0.3, height: 0.4 },
};

describe("detection contracts", () => {
  it("accepts valid normalized bounding boxes including image edges", () => {
    expect(
      validateNormalizedBoundingBox({
        x: 0,
        y: 0,
        width: 1,
        height: 1,
      }).isValid,
    ).toBe(true);
    expect(
      validateNormalizedBoundingBox({
        x: 0.8,
        y: 0.75,
        width: 0.2,
        height: 0.25,
      }).isValid,
    ).toBe(true);
  });

  it("rejects bounding boxes outside the normalized coordinate system", () => {
    const invalid = validateNormalizedBoundingBox({
      x: -0.1,
      y: 0.8,
      width: 0.4,
      height: 0.4,
    });

    expect(invalid.isValid).toBe(false);
    expect(invalid.errors).toContain(
      "x must be a finite value in the range [0, 1]",
    );
    expect(invalid.errors).toContain("y + height must not exceed 1");
    expect(
      validateNormalizedBoundingBox({
        x: 0,
        y: 0,
        width: 0,
        height: Number.NaN,
      }).isValid,
    ).toBe(false);
  });

  it("accepts confidence score boundaries and rejects out-of-range values", () => {
    expect(validateConfidenceScore(0)).toBe(true);
    expect(validateConfidenceScore(1)).toBe(true);
    expect(validateConfidenceScore(0.5)).toBe(true);
    expect(validateConfidenceScore(-0.01)).toBe(false);
    expect(validateConfidenceScore(1.01)).toBe(false);
    expect(validateConfidenceScore(Number.NaN)).toBe(false);
  });

  it("accepts a candidate detection without any classification result", () => {
    expect(validateCandidateDetection(candidate).isValid).toBe(true);
    expect(
      validateDetectionResult({
        executionStatus: "completed",
        candidates: [candidate],
      }).isValid,
    ).toBe(true);
    expect("classificationResult" in candidate).toBe(false);
  });

  it("keeps classification separate and links it to an existing candidate", () => {
    expect(
      validateDetectionResult({
        executionStatus: "completed",
        candidates: [candidate],
        classifications: [
          {
            candidateId: candidate.candidateId,
            label: "unclassified",
            confidenceScore: 0,
          },
        ],
      }).isValid,
    ).toBe(true);

    const orphanedClassification = validateDetectionResult({
      executionStatus: "completed",
      candidates: [],
      classifications: [{ candidateId: "missing", label: "candidate" }],
    });
    expect(orphanedClassification.isValid).toBe(false);
    expect(orphanedClassification.errors).toContain(
      "classifications[0]: candidateId does not reference a detection candidate",
    );
  });

  it("distinguishes completed analysis with no candidates from unavailable or failed analysis", () => {
    expect(
      validateDetectionResult({
        executionStatus: "completed",
        candidates: [],
      }).isValid,
    ).toBe(true);
    expect(
      validateDetectionResult({
        executionStatus: "unavailable",
        reason: "Input data is unavailable",
      }).isValid,
    ).toBe(true);
    expect(
      validateDetectionResult({
        executionStatus: "failed",
        reason: "Processing failed",
      }).isValid,
    ).toBe(true);
    expect(
      validateDetectionResult({
        executionStatus: "unavailable",
        reason: "Input data is unavailable",
        candidates: [],
      }).isValid,
    ).toBe(false);
  });

  it("preserves and validates shared observation provenance values", () => {
    for (const provenance of [
      "synthetic",
      "real_sensor",
      "manual",
      "unknown",
    ] as const) {
      expect(validateDetectionInput({ ...input, provenance }).isValid).toBe(
        true,
      );
    }

    expect(
      validateDetectionInput({ ...input, provenance: "unverified" }).errors,
    ).toContain("provenance is not supported");
  });

  it("rejects missing and invalid input, and prevents completed analysis for invalid input", () => {
    expect(validateDetectionInput(undefined).isValid).toBe(false);
    expect(
      validateDetectionInput({ ...input, referenceId: "" }).errors,
    ).toContain("referenceId is required");

    const invalidInputRun = validateDetectionPipelineRun({
      input: { ...input, referenceId: "" },
      preprocessingStatus: "completed",
      detectionResult: { executionStatus: "completed", candidates: [] },
    });
    expect(invalidInputRun.isValid).toBe(false);
    expect(invalidInputRun.errors).toContain(
      "completed detection is not allowed for invalid input",
    );
  });

  it("validates the abstract pipeline run and optional model metadata", () => {
    expect(
      validateDetectionPipelineRun({
        input,
        preprocessingStatus: "completed",
        modelMetadata: { modelId: "future-model", version: "unavailable" },
        detectionResult: { executionStatus: "completed", candidates: [] },
      }).isValid,
    ).toBe(true);
    expect(
      validateDetectionPipelineRun({
        input,
        preprocessingStatus: "failed",
        detectionResult: {
          executionStatus: "unavailable",
          reason: "Preprocessing could not run",
        },
      }).isValid,
    ).toBe(true);
  });
});
