import type { PreprocessingStatus } from "./Detection";
import type { ImageFrameInput } from "./SensorInput";

export type PreprocessingInputId = ImageFrameInput["inputId"];

interface PreprocessingExecutionBase {
  /** References an ImageFrameInput; modality and provenance remain on that input. */
  readonly inputId: PreprocessingInputId;
}

export interface NotStartedPreprocessingExecution extends PreprocessingExecutionBase {
  readonly status: "not_started";
  readonly outputReference?: never;
  readonly reason?: never;
}

export interface CompletedPreprocessingExecution extends PreprocessingExecutionBase {
  readonly status: "completed";
  /** Opaque output reference; no storage or image representation is implied. */
  readonly outputReference: string;
  readonly reason?: never;
}

export interface UnavailablePreprocessingExecution extends PreprocessingExecutionBase {
  readonly status: "unavailable";
  readonly reason: string;
  readonly outputReference?: never;
}

export interface FailedPreprocessingExecution extends PreprocessingExecutionBase {
  readonly status: "failed";
  readonly reason: string;
  readonly outputReference?: never;
}

export type PreprocessingExecution =
  | NotStartedPreprocessingExecution
  | CompletedPreprocessingExecution
  | UnavailablePreprocessingExecution
  | FailedPreprocessingExecution;

export interface PreprocessingValidationResult {
  /** Indicates contract shape validity, not verification that processing occurred. */
  readonly isValid: boolean;
  readonly errors: readonly string[];
}

const preprocessingStatuses: readonly PreprocessingStatus[] = [
  "not_started",
  "completed",
  "unavailable",
  "failed",
];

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

function validationResult(errors: string[]): PreprocessingValidationResult {
  return { isValid: errors.length === 0, errors };
}

export function validatePreprocessingExecution(
  value: unknown,
): PreprocessingValidationResult {
  if (!isRecord(value)) {
    return {
      isValid: false,
      errors: ["preprocessing execution must be an object"],
    };
  }

  const errors: string[] = [];
  if (!isNonEmptyString(value.inputId)) {
    errors.push("inputId is required");
  }
  if (!isOneOf(value.status, preprocessingStatuses)) {
    errors.push("status is not supported");
    return validationResult(errors);
  }

  if (value.status === "completed") {
    if (!isNonEmptyString(value.outputReference)) {
      errors.push(
        "outputReference is required and must be non-empty when completed",
      );
    }
    if (hasOwn(value, "reason")) {
      errors.push("reason is not allowed when status is completed");
    }
  } else if (value.status === "unavailable" || value.status === "failed") {
    if (!isNonEmptyString(value.reason)) {
      errors.push("reason is required and must be non-empty for this status");
    }
    if (hasOwn(value, "outputReference")) {
      errors.push("outputReference is only allowed when status is completed");
    }
  } else {
    if (hasOwn(value, "outputReference")) {
      errors.push("outputReference is only allowed when status is completed");
    }
    if (hasOwn(value, "reason")) {
      errors.push("reason is only allowed for unavailable or failed status");
    }
  }

  return validationResult(errors);
}
