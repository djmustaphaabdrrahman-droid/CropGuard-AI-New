import { validateDetectionModelMetadata } from "./Detection";
import type { DetectionModelMetadata } from "./Detection";

export const DATASET_SPLITS = ["training", "validation", "test"] as const;
export type DatasetSplit = (typeof DATASET_SPLITS)[number];

export const MODEL_EVALUATION_STATUSES = [
  "not_started",
  "completed",
  "incomplete",
  "unavailable",
  "failed",
] as const;

export type ModelEvaluationStatus = (typeof MODEL_EVALUATION_STATUSES)[number];

export interface EvaluationModelMetadata extends DetectionModelMetadata {
  /** Required here for evaluation traceability; descriptive only. */
  readonly version: string;
}

interface ModelEvaluationRunBase {
  readonly evaluationId: string;
  readonly modelMetadata: EvaluationModelMetadata;
  readonly datasetId: string;
  readonly datasetVersion: string;
  readonly datasetSplit: DatasetSplit;
  readonly limitations?: readonly string[];
}

export interface NotStartedModelEvaluation extends ModelEvaluationRunBase {
  readonly status: "not_started";
  readonly groundTruthReference?: never;
  readonly predictionReference?: never;
  readonly reason?: never;
}

export interface CompletedModelEvaluation extends ModelEvaluationRunBase {
  readonly status: "completed";
  /** Opaque reference; this does not assert that the artifact was verified. */
  readonly groundTruthReference: string;
  /** Separate opaque prediction reference; no metric result is included. */
  readonly predictionReference: string;
  readonly reason?: never;
}

export interface IncompleteModelEvaluation extends ModelEvaluationRunBase {
  readonly status: "incomplete";
  readonly groundTruthReference?: string;
  readonly predictionReference?: string;
  readonly reason?: string;
}

export interface UnavailableModelEvaluation extends ModelEvaluationRunBase {
  readonly status: "unavailable";
  readonly reason: string;
  readonly groundTruthReference?: never;
  readonly predictionReference?: never;
}

export interface FailedModelEvaluation extends ModelEvaluationRunBase {
  readonly status: "failed";
  readonly reason: string;
  readonly groundTruthReference?: never;
  readonly predictionReference?: never;
}

export type ModelEvaluationRun =
  | NotStartedModelEvaluation
  | CompletedModelEvaluation
  | IncompleteModelEvaluation
  | UnavailableModelEvaluation
  | FailedModelEvaluation;

export interface ModelEvaluationValidationResult {
  /** Indicates contract shape validity, not scientific correctness or verification. */
  readonly isValid: boolean;
  readonly errors: readonly string[];
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

function isOneOf<T extends string>(
  value: unknown,
  options: readonly T[],
): value is T {
  return (
    typeof value === "string" && options.some((option) => option === value)
  );
}

function hasOwn(value: Record<string, unknown>, key: string): boolean {
  return Object.prototype.hasOwnProperty.call(value, key);
}

function validationResult(errors: string[]): ModelEvaluationValidationResult {
  return { isValid: errors.length === 0, errors };
}

export function validateModelEvaluationRun(
  value: unknown,
): ModelEvaluationValidationResult {
  if (!isRecord(value)) {
    return {
      isValid: false,
      errors: ["model evaluation run must be an object"],
    };
  }

  const errors: string[] = [];
  for (const field of [
    "evaluationId",
    "datasetId",
    "datasetVersion",
  ] as const) {
    if (!isNonEmptyString(value[field])) {
      errors.push(`${field} is required`);
    }
  }

  const modelMetadataValidation = validateDetectionModelMetadata(
    value.modelMetadata,
  );
  errors.push(
    ...modelMetadataValidation.errors.map((error) => `modelMetadata: ${error}`),
  );
  if (
    isRecord(value.modelMetadata) &&
    !isNonEmptyString(value.modelMetadata.version)
  ) {
    errors.push("modelMetadata.version is required");
  }

  if (!isOneOf(value.datasetSplit, DATASET_SPLITS)) {
    errors.push("datasetSplit is not supported");
  }

  if (value.limitations !== undefined) {
    if (!Array.isArray(value.limitations)) {
      errors.push("limitations must be an array when present");
    } else {
      value.limitations.forEach((limitation, index) => {
        if (!isNonEmptyString(limitation)) {
          errors.push(`limitations[${index}] must be a non-empty string`);
        }
      });
    }
  }

  for (const reference of [
    "groundTruthReference",
    "predictionReference",
  ] as const) {
    if (value[reference] !== undefined && !isNonEmptyString(value[reference])) {
      errors.push(`${reference} must be a non-empty string when present`);
    }
  }

  if (!isOneOf(value.status, MODEL_EVALUATION_STATUSES)) {
    errors.push("status is not supported");
    return validationResult(errors);
  }

  if (value.status === "not_started") {
    if (hasOwn(value, "groundTruthReference")) {
      errors.push("groundTruthReference is not allowed when not_started");
    }
    if (hasOwn(value, "predictionReference")) {
      errors.push("predictionReference is not allowed when not_started");
    }
    if (hasOwn(value, "reason")) {
      errors.push("reason is not allowed when not_started");
    }
  } else if (value.status === "completed") {
    if (!isNonEmptyString(value.groundTruthReference)) {
      errors.push("groundTruthReference is required when completed");
    }
    if (!isNonEmptyString(value.predictionReference)) {
      errors.push("predictionReference is required when completed");
    }
    if (hasOwn(value, "reason")) {
      errors.push("reason is not allowed when completed");
    }
  } else if (value.status === "incomplete") {
    if (hasOwn(value, "reason") && !isNonEmptyString(value.reason)) {
      errors.push("reason must be a non-empty string when present");
    }
    const hasValidLimitation =
      Array.isArray(value.limitations) &&
      value.limitations.some(isNonEmptyString);
    if (!isNonEmptyString(value.reason) && !hasValidLimitation) {
      errors.push("incomplete evaluation requires a reason or limitation");
    }
  } else {
    if (!isNonEmptyString(value.reason)) {
      errors.push(`reason is required when ${value.status}`);
    }
    if (hasOwn(value, "groundTruthReference")) {
      errors.push(`groundTruthReference is not allowed when ${value.status}`);
    }
    if (hasOwn(value, "predictionReference")) {
      errors.push(`predictionReference is not allowed when ${value.status}`);
    }
  }

  return validationResult(errors);
}
