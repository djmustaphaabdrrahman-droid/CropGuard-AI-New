import { describe, expect, it } from "vitest";
import {
  DATASET_SPLITS,
  MODEL_EVALUATION_STATUSES,
  validateModelEvaluationRun,
} from "./ModelEvaluation";
import type { ModelEvaluationRun } from "./ModelEvaluation";

const baseEvaluation = {
  evaluationId: "evaluation-test-01",
  modelMetadata: {
    modelId: "model-test-01",
    version: "model-version-01",
  },
  datasetId: "dataset-test-01",
  datasetVersion: "dataset-version-01",
  datasetSplit: "test" as const,
};

describe("model evaluation run contract", () => {
  it("accepts valid evaluation identifiers and required model and dataset versions", () => {
    const evaluation: ModelEvaluationRun = {
      ...baseEvaluation,
      status: "not_started",
    };

    expect(validateModelEvaluationRun(evaluation).isValid).toBe(true);
    expect(
      validateModelEvaluationRun({
        ...evaluation,
        evaluationId: "",
      }).errors,
    ).toContain("evaluationId is required");
    expect(
      validateModelEvaluationRun({
        ...evaluation,
        evaluationId: " ",
      }).errors,
    ).toContain("evaluationId is required");
  });

  it("requires non-empty model and dataset identifiers and versions", () => {
    const evaluation = {
      ...baseEvaluation,
      status: "not_started",
    };

    expect(
      validateModelEvaluationRun({
        ...evaluation,
        modelMetadata: { modelId: "", version: "v1" },
      }).errors,
    ).toContain("modelMetadata: modelId is required");
    expect(
      validateModelEvaluationRun({
        ...evaluation,
        modelMetadata: { modelId: "model-01", version: "" },
      }).errors,
    ).toContain(
      "modelMetadata: version must be a non-empty string when present",
    );
    expect(
      validateModelEvaluationRun({
        ...evaluation,
        modelMetadata: { modelId: "model-01" },
      }).errors,
    ).toContain("modelMetadata.version is required");
    expect(
      validateModelEvaluationRun({
        ...evaluation,
        datasetId: "",
      }).errors,
    ).toContain("datasetId is required");
    expect(
      validateModelEvaluationRun({
        ...evaluation,
        datasetVersion: " ",
      }).errors,
    ).toContain("datasetVersion is required");
  });

  it("accepts exactly one supported dataset split per run", () => {
    for (const datasetSplit of DATASET_SPLITS) {
      expect(
        validateModelEvaluationRun({
          ...baseEvaluation,
          datasetSplit,
          status: "not_started",
        }).isValid,
      ).toBe(true);
    }

    expect(
      validateModelEvaluationRun({
        ...baseEvaluation,
        datasetSplit: "holdout",
        status: "not_started",
      }).errors,
    ).toContain("datasetSplit is not supported");
    expect(
      validateModelEvaluationRun({
        ...baseEvaluation,
        datasetSplit: ["validation", "test"],
        status: "not_started",
      }).errors,
    ).toContain("datasetSplit is not supported");
  });

  it("accepts all supported statuses when their required fields are present", () => {
    const evaluations: ModelEvaluationRun[] = [
      { ...baseEvaluation, status: "not_started" },
      {
        ...baseEvaluation,
        status: "completed",
        groundTruthReference: "opaque:ground-truth",
        predictionReference: "opaque:predictions",
      },
      {
        ...baseEvaluation,
        status: "incomplete",
        reason: "Some records could not be evaluated",
      },
      {
        ...baseEvaluation,
        status: "unavailable",
        reason: "Evaluation inputs are unavailable",
      },
      {
        ...baseEvaluation,
        status: "failed",
        reason: "Evaluation execution failed",
      },
    ];

    expect(MODEL_EVALUATION_STATUSES).toEqual([
      "not_started",
      "completed",
      "incomplete",
      "unavailable",
      "failed",
    ]);
    for (const evaluation of evaluations) {
      expect(validateModelEvaluationRun(evaluation).isValid).toBe(true);
    }
  });

  it("requires separate non-empty ground-truth and prediction references when completed", () => {
    expect(
      validateModelEvaluationRun({
        ...baseEvaluation,
        status: "completed",
        predictionReference: "opaque:predictions",
      }).errors,
    ).toContain("groundTruthReference is required when completed");
    expect(
      validateModelEvaluationRun({
        ...baseEvaluation,
        status: "completed",
        groundTruthReference: "opaque:ground-truth",
      }).errors,
    ).toContain("predictionReference is required when completed");
    expect(
      validateModelEvaluationRun({
        ...baseEvaluation,
        status: "completed",
        groundTruthReference: "",
        predictionReference: "opaque:predictions",
      }).errors,
    ).toContain("groundTruthReference must be a non-empty string when present");
    expect(
      validateModelEvaluationRun({
        ...baseEvaluation,
        status: "completed",
        groundTruthReference: "opaque:ground-truth",
        predictionReference: " ",
      }).errors,
    ).toContain("predictionReference must be a non-empty string when present");
  });

  it("requires an explicit reason or limitation for incomplete evaluations", () => {
    expect(
      validateModelEvaluationRun({
        ...baseEvaluation,
        status: "incomplete",
      }).errors,
    ).toContain("incomplete evaluation requires a reason or limitation");
    expect(
      validateModelEvaluationRun({
        ...baseEvaluation,
        status: "incomplete",
        limitations: [" "],
      }).errors,
    ).toContain("incomplete evaluation requires a reason or limitation");
    expect(
      validateModelEvaluationRun({
        ...baseEvaluation,
        status: "incomplete",
        limitations: ["Some annotations were unavailable"],
      }).isValid,
    ).toBe(true);
    expect(
      validateModelEvaluationRun({
        ...baseEvaluation,
        status: "incomplete",
        reason: "",
        limitations: ["Some annotations were unavailable"],
      }).errors,
    ).toContain("reason must be a non-empty string when present");
  });

  it("requires a non-empty reason for unavailable and failed evaluations", () => {
    for (const status of ["unavailable", "failed"] as const) {
      expect(
        validateModelEvaluationRun({
          ...baseEvaluation,
          status,
        }).errors,
      ).toContain(`reason is required when ${status}`);
      expect(
        validateModelEvaluationRun({
          ...baseEvaluation,
          status,
          reason: " ",
        }).errors,
      ).toContain(`reason is required when ${status}`);
    }
  });

  it("rejects contradictory references and reasons for non-result statuses", () => {
    expect(
      validateModelEvaluationRun({
        ...baseEvaluation,
        status: "not_started",
        predictionReference: "opaque:predictions",
      }).errors,
    ).toContain("predictionReference is not allowed when not_started");
    expect(
      validateModelEvaluationRun({
        ...baseEvaluation,
        status: "not_started",
        reason: "Unexpected reason",
      }).errors,
    ).toContain("reason is not allowed when not_started");
    expect(
      validateModelEvaluationRun({
        ...baseEvaluation,
        status: "completed",
        groundTruthReference: "opaque:ground-truth",
        predictionReference: "opaque:predictions",
        reason: "Unexpected reason",
      }).errors,
    ).toContain("reason is not allowed when completed");
    for (const status of ["unavailable", "failed"] as const) {
      expect(
        validateModelEvaluationRun({
          ...baseEvaluation,
          status,
          reason: "Evaluation did not produce results",
          groundTruthReference: "opaque:ground-truth",
        }).errors,
      ).toContain(`groundTruthReference is not allowed when ${status}`);
      expect(
        validateModelEvaluationRun({
          ...baseEvaluation,
          status,
          reason: "Evaluation did not produce results",
          predictionReference: "opaque:predictions",
        }).errors,
      ).toContain(`predictionReference is not allowed when ${status}`);
    }
  });

  it("rejects empty limitation entries and invalid limitation containers", () => {
    expect(
      validateModelEvaluationRun({
        ...baseEvaluation,
        status: "not_started",
        limitations: [""],
      }).errors,
    ).toContain("limitations[0] must be a non-empty string");
    expect(
      validateModelEvaluationRun({
        ...baseEvaluation,
        status: "not_started",
        limitations: "missing labels",
      }).errors,
    ).toContain("limitations must be an array when present");
  });

  it("keeps status and model metadata separate from provenance and scientific verification", () => {
    const evaluation: ModelEvaluationRun = {
      ...baseEvaluation,
      status: "completed",
      groundTruthReference: "opaque:ground-truth",
      predictionReference: "opaque:predictions",
    };

    expect(validateModelEvaluationRun(evaluation).isValid).toBe(true);
    expect("provenance" in evaluation).toBe(false);
    expect("trained" in evaluation.modelMetadata).toBe(false);
    expect("operational" in evaluation.modelMetadata).toBe(false);
    expect("scientificallyVerified" in evaluation).toBe(false);
    expect("metrics" in evaluation).toBe(false);
  });

  it("rejects unsupported evaluation statuses", () => {
    expect(
      validateModelEvaluationRun({
        ...baseEvaluation,
        status: "verified",
      }).errors,
    ).toContain("status is not supported");
  });
});
