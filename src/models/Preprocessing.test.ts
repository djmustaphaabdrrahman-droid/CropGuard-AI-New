import { describe, expect, it } from "vitest";
import type { ImageFrameInput } from "./SensorInput";
import { validatePreprocessingExecution } from "./Preprocessing";
import type { PreprocessingExecution } from "./Preprocessing";

const rgbInput: ImageFrameInput = {
  inputKind: "image_frame",
  inputId: "input-rgb-01",
  modality: "rgb",
  availabilityStatus: "received",
  validityStatus: "valid",
  provenance: "unknown",
  timestamp: "2026-12-03T12:00:00.000Z",
};

const thermalInput: ImageFrameInput = {
  ...rgbInput,
  inputId: "input-thermal-01",
  modality: "thermal",
  thermalRepresentation: "radiometric",
  calibrationStatus: "unknown",
  declaredUnit: "source-declared-unit",
  emissivity: 0.9,
};

const uvInput: ImageFrameInput = {
  ...rgbInput,
  inputId: "input-uv-01",
  modality: "uv",
};

describe("preprocessing execution contract", () => {
  it("accepts each supported execution status", () => {
    const executions: PreprocessingExecution[] = [
      { inputId: rgbInput.inputId, status: "not_started" },
      {
        inputId: rgbInput.inputId,
        status: "completed",
        outputReference: "opaque:processed-output",
      },
      {
        inputId: rgbInput.inputId,
        status: "unavailable",
        reason: "Input is unavailable",
      },
      {
        inputId: rgbInput.inputId,
        status: "failed",
        reason: "Processing did not complete",
      },
    ];

    for (const execution of executions) {
      expect(validatePreprocessingExecution(execution).isValid).toBe(true);
    }
  });

  it("requires a non-empty inputId", () => {
    expect(
      validatePreprocessingExecution({
        status: "not_started",
      }).errors,
    ).toContain("inputId is required");
    expect(
      validatePreprocessingExecution({
        inputId: "",
        status: "not_started",
      }).errors,
    ).toContain("inputId is required");
    expect(
      validatePreprocessingExecution({
        inputId: " ",
        status: "not_started",
      }).errors,
    ).toContain("inputId is required");
  });

  it("requires a non-empty output reference only for completed execution", () => {
    expect(
      validatePreprocessingExecution({
        inputId: rgbInput.inputId,
        status: "completed",
      }).errors,
    ).toContain(
      "outputReference is required and must be non-empty when completed",
    );
    expect(
      validatePreprocessingExecution({
        inputId: rgbInput.inputId,
        status: "completed",
        outputReference: "",
      }).errors,
    ).toContain(
      "outputReference is required and must be non-empty when completed",
    );
    expect(
      validatePreprocessingExecution({
        inputId: rgbInput.inputId,
        status: "completed",
        outputReference: " ",
      }).isValid,
    ).toBe(false);
  });

  it("requires non-empty reasons for unavailable and failed execution", () => {
    for (const status of ["unavailable", "failed"] as const) {
      expect(
        validatePreprocessingExecution({
          inputId: rgbInput.inputId,
          status,
        }).errors,
      ).toContain("reason is required and must be non-empty for this status");
      expect(
        validatePreprocessingExecution({
          inputId: rgbInput.inputId,
          status,
          reason: "",
        }).errors,
      ).toContain("reason is required and must be non-empty for this status");
      expect(
        validatePreprocessingExecution({
          inputId: rgbInput.inputId,
          status,
          reason: " ",
        }).isValid,
      ).toBe(false);
    }
  });

  it("rejects status-specific fields when they contradict the execution status", () => {
    expect(
      validatePreprocessingExecution({
        inputId: rgbInput.inputId,
        status: "not_started",
        outputReference: "opaque:unexpected",
      }).isValid,
    ).toBe(false);
    expect(
      validatePreprocessingExecution({
        inputId: rgbInput.inputId,
        status: "not_started",
        reason: "Unexpected reason",
      }).isValid,
    ).toBe(false);
    expect(
      validatePreprocessingExecution({
        inputId: rgbInput.inputId,
        status: "completed",
        outputReference: "opaque:processed-output",
        reason: "Unexpected reason",
      }).isValid,
    ).toBe(false);
    for (const status of ["unavailable", "failed"] as const) {
      expect(
        validatePreprocessingExecution({
          inputId: rgbInput.inputId,
          status,
          reason: "Not completed",
          outputReference: "opaque:unexpected",
        }).isValid,
      ).toBe(false);
    }
  });

  it("accepts RGB, thermal, and UV image-frame input references without copying modality metadata", () => {
    for (const imageInput of [rgbInput, thermalInput, uvInput]) {
      const execution: PreprocessingExecution = {
        inputId: imageInput.inputId,
        status: "not_started",
      };

      expect(validatePreprocessingExecution(execution).isValid).toBe(true);
      expect("modality" in execution).toBe(false);
      expect("thermalRepresentation" in execution).toBe(false);
      expect("calibrationStatus" in execution).toBe(false);
      expect("emissivity" in execution).toBe(false);
    }
  });

  it("keeps raw input and processed output references separate", () => {
    const execution: PreprocessingExecution = {
      inputId: rgbInput.inputId,
      status: "completed",
      outputReference: "opaque:processed-output",
    };

    expect(execution.inputId).toBe("input-rgb-01");
    expect(execution.outputReference).toBe("opaque:processed-output");
    expect(execution.outputReference).not.toBe(execution.inputId);
  });

  it("does not imply calibration or independently verified processing", () => {
    const execution: PreprocessingExecution = {
      inputId: thermalInput.inputId,
      status: "completed",
      outputReference: "opaque:thermal-output",
    };
    const validation = validatePreprocessingExecution(execution);

    expect(validation.isValid).toBe(true);
    expect("calibrationStatus" in execution).toBe(false);
    expect("emissivity" in execution).toBe(false);
    expect("verified" in execution).toBe(false);
    expect("temperatureUnit" in execution).toBe(false);
  });

  it("rejects unsupported status values", () => {
    expect(
      validatePreprocessingExecution({
        inputId: rgbInput.inputId,
        status: "queued",
      }).errors,
    ).toContain("status is not supported");
  });
});
