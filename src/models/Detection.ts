import { SENSOR_SOURCE_TYPES, isObservationProvenance } from "./Observation";
import type { ObservationProvenance, SensorSourceType } from "./Observation";

export type PreprocessingStatus =
  "not_started" | "completed" | "unavailable" | "failed";

export type DetectionExecutionStatus = "completed" | "unavailable" | "failed";

export interface NormalizedBoundingBox {
  /** Normalized top-left x coordinate in the closed interval [0, 1]. */
  readonly x: number;
  /** Normalized top-left y coordinate in the closed interval [0, 1]. */
  readonly y: number;
  /** Normalized width; x + width must not exceed 1. */
  readonly width: number;
  /** Normalized height; y + height must not exceed 1. */
  readonly height: number;
}

export interface CandidateDetection {
  readonly candidateId: string;
  readonly boundingBox: NormalizedBoundingBox;
  /** Confidence in candidate localization, independent of any classification. */
  readonly confidenceScore?: number;
}

export interface ClassificationResult {
  readonly candidateId: string;
  readonly label: string;
  readonly confidenceScore?: number;
}

export interface DetectionInputReference {
  /** Opaque reference to input data; this does not imply a hardware connection. */
  readonly referenceId: string;
  readonly dataType: string;
  /** Reuses observation provenance so synthetic, sensor, manual, and unknown stay distinct. */
  readonly provenance: ObservationProvenance;
  readonly sensorSource?: SensorSourceType;
  readonly metadata?: Readonly<Record<string, string | number | boolean>>;
}

export interface DetectionModelMetadata {
  /** Descriptive metadata only; this does not assert training or operational availability. */
  readonly modelId: string;
  readonly version?: string;
}

export interface DetectionPipelineRun {
  readonly input: DetectionInputReference;
  readonly preprocessingStatus: PreprocessingStatus;
  readonly modelMetadata?: DetectionModelMetadata;
  readonly detectionResult?: DetectionResult;
}

interface DetectionResultBase {
  readonly executionStatus: DetectionExecutionStatus;
}

export interface CompletedDetectionResult extends DetectionResultBase {
  readonly executionStatus: "completed";
  /** An empty list means analysis completed and produced no candidate detections. */
  readonly candidates: readonly CandidateDetection[];
  /** Classification is a separate, optional result for candidate detections. */
  readonly classifications?: readonly ClassificationResult[];
}

export interface UnavailableDetectionResult extends DetectionResultBase {
  readonly executionStatus: "unavailable";
  readonly reason: string;
  readonly candidates?: never;
  readonly classifications?: never;
}

export interface FailedDetectionResult extends DetectionResultBase {
  readonly executionStatus: "failed";
  readonly reason: string;
  readonly candidates?: never;
  readonly classifications?: never;
}

export type DetectionResult =
  CompletedDetectionResult | UnavailableDetectionResult | FailedDetectionResult;

export interface DetectionValidationResult {
  readonly isValid: boolean;
  readonly errors: readonly string[];
}

const preprocessingStatuses: readonly PreprocessingStatus[] = [
  "not_started",
  "completed",
  "unavailable",
  "failed",
];

const detectionExecutionStatuses: readonly DetectionExecutionStatus[] = [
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

function isConfidenceScore(value: unknown): value is number {
  return (
    typeof value === "number" &&
    Number.isFinite(value) &&
    value >= 0 &&
    value <= 1
  );
}

function validationResult(errors: string[]): DetectionValidationResult {
  return { isValid: errors.length === 0, errors };
}

export function validateConfidenceScore(value: unknown): value is number {
  return isConfidenceScore(value);
}

export function validateNormalizedBoundingBox(
  value: unknown,
): DetectionValidationResult {
  if (!isRecord(value)) {
    return { isValid: false, errors: ["boundingBox must be an object"] };
  }

  const errors: string[] = [];
  const coordinates = ["x", "y", "width", "height"] as const;
  for (const coordinate of coordinates) {
    const coordinateValue = value[coordinate];
    if (
      typeof coordinateValue !== "number" ||
      !Number.isFinite(coordinateValue) ||
      coordinateValue < 0 ||
      coordinateValue > 1
    ) {
      errors.push(`${coordinate} must be a finite value in the range [0, 1]`);
    }
  }

  if (typeof value.width === "number" && value.width <= 0) {
    errors.push("width must be greater than 0");
  }
  if (typeof value.height === "number" && value.height <= 0) {
    errors.push("height must be greater than 0");
  }
  if (
    typeof value.x === "number" &&
    typeof value.width === "number" &&
    Number.isFinite(value.x) &&
    Number.isFinite(value.width) &&
    value.x + value.width > 1
  ) {
    errors.push("x + width must not exceed 1");
  }
  if (
    typeof value.y === "number" &&
    typeof value.height === "number" &&
    Number.isFinite(value.y) &&
    Number.isFinite(value.height) &&
    value.y + value.height > 1
  ) {
    errors.push("y + height must not exceed 1");
  }

  return validationResult(errors);
}

export function validateCandidateDetection(
  value: unknown,
): DetectionValidationResult {
  if (!isRecord(value)) {
    return {
      isValid: false,
      errors: ["candidate detection must be an object"],
    };
  }

  const errors: string[] = [];
  if (!isNonEmptyString(value.candidateId)) {
    errors.push("candidateId is required");
  }

  const boundingBox = validateNormalizedBoundingBox(value.boundingBox);
  errors.push(...boundingBox.errors);

  if (
    value.confidenceScore !== undefined &&
    !isConfidenceScore(value.confidenceScore)
  ) {
    errors.push("confidenceScore must be in the range [0, 1] when present");
  }

  return validationResult(errors);
}

export function validateClassificationResult(
  value: unknown,
): DetectionValidationResult {
  if (!isRecord(value)) {
    return {
      isValid: false,
      errors: ["classification result must be an object"],
    };
  }

  const errors: string[] = [];
  if (!isNonEmptyString(value.candidateId)) {
    errors.push("candidateId is required");
  }
  if (!isNonEmptyString(value.label)) {
    errors.push("classification label is required");
  }
  if (
    value.confidenceScore !== undefined &&
    !isConfidenceScore(value.confidenceScore)
  ) {
    errors.push("confidenceScore must be in the range [0, 1] when present");
  }

  return validationResult(errors);
}

export function validateDetectionInput(
  value: unknown,
): DetectionValidationResult {
  if (!isRecord(value)) {
    return { isValid: false, errors: ["detection input must be an object"] };
  }

  const errors: string[] = [];
  if (!isNonEmptyString(value.referenceId)) {
    errors.push("referenceId is required");
  }
  if (!isNonEmptyString(value.dataType)) {
    errors.push("dataType is required");
  }
  if (!isObservationProvenance(value.provenance)) {
    errors.push("provenance is not supported");
  }
  if (
    value.sensorSource !== undefined &&
    !isOneOf(value.sensorSource, SENSOR_SOURCE_TYPES)
  ) {
    errors.push("sensorSource is not supported");
  }
  if (value.metadata !== undefined) {
    if (!isRecord(value.metadata)) {
      errors.push("metadata must be an object");
    } else if (
      Object.values(value.metadata).some(
        (item) =>
          typeof item !== "string" &&
          typeof item !== "boolean" &&
          !(typeof item === "number" && Number.isFinite(item)),
      )
    ) {
      errors.push(
        "metadata values must be strings, finite numbers, or booleans",
      );
    }
  }

  return validationResult(errors);
}

export function validateDetectionModelMetadata(
  value: unknown,
): DetectionValidationResult {
  if (!isRecord(value)) {
    return { isValid: false, errors: ["model metadata must be an object"] };
  }

  const errors: string[] = [];
  if (!isNonEmptyString(value.modelId)) {
    errors.push("modelId is required");
  }
  if (value.version !== undefined && !isNonEmptyString(value.version)) {
    errors.push("version must be a non-empty string when present");
  }
  return validationResult(errors);
}

export function validateDetectionResult(
  value: unknown,
): DetectionValidationResult {
  if (!isRecord(value)) {
    return { isValid: false, errors: ["detection result must be an object"] };
  }

  if (!isOneOf(value.executionStatus, detectionExecutionStatuses)) {
    return {
      isValid: false,
      errors: ["executionStatus is not supported"],
    };
  }

  const errors: string[] = [];
  if (value.executionStatus !== "completed") {
    if (!isNonEmptyString(value.reason)) {
      errors.push("reason is required when analysis did not complete");
    }
    if ("candidates" in value) {
      errors.push("candidates are only allowed for completed analysis");
    }
    if ("classifications" in value) {
      errors.push("classifications are only allowed for completed analysis");
    }
    return validationResult(errors);
  }

  if (!Array.isArray(value.candidates)) {
    errors.push("candidates must be an array when analysis completes");
  } else {
    value.candidates.forEach((candidate, index) => {
      const candidateValidation = validateCandidateDetection(candidate);
      errors.push(
        ...candidateValidation.errors.map(
          (error) => `candidates[${index}]: ${error}`,
        ),
      );
    });
  }

  if (value.classifications !== undefined) {
    if (!Array.isArray(value.classifications)) {
      errors.push("classifications must be an array when present");
    } else {
      const candidateIds = new Set(
        Array.isArray(value.candidates)
          ? value.candidates
              .filter(
                (candidate): candidate is Record<string, unknown> =>
                  isRecord(candidate) &&
                  isNonEmptyString(candidate.candidateId),
              )
              .map((candidate) => candidate.candidateId)
          : [],
      );
      value.classifications.forEach((classification, index) => {
        const classificationValidation =
          validateClassificationResult(classification);
        errors.push(
          ...classificationValidation.errors.map(
            (error) => `classifications[${index}]: ${error}`,
          ),
        );
        if (
          isRecord(classification) &&
          isNonEmptyString(classification.candidateId) &&
          !candidateIds.has(classification.candidateId)
        ) {
          errors.push(
            `classifications[${index}]: candidateId does not reference a detection candidate`,
          );
        }
      });
    }
  }

  return validationResult(errors);
}

export function validateDetectionPipelineRun(
  value: unknown,
): DetectionValidationResult {
  if (!isRecord(value)) {
    return { isValid: false, errors: ["pipeline run must be an object"] };
  }

  const errors: string[] = [];
  const inputValidation = validateDetectionInput(value.input);
  errors.push(...inputValidation.errors.map((error) => `input: ${error}`));

  if (!isOneOf(value.preprocessingStatus, preprocessingStatuses)) {
    errors.push("preprocessingStatus is not supported");
  }

  if (value.modelMetadata !== undefined) {
    const metadataValidation = validateDetectionModelMetadata(
      value.modelMetadata,
    );
    errors.push(
      ...metadataValidation.errors.map((error) => `modelMetadata: ${error}`),
    );
  }

  if (value.detectionResult !== undefined) {
    const resultValidation = validateDetectionResult(value.detectionResult);
    errors.push(
      ...resultValidation.errors.map((error) => `detectionResult: ${error}`),
    );
    if (
      !inputValidation.isValid &&
      isRecord(value.detectionResult) &&
      value.detectionResult.executionStatus === "completed"
    ) {
      errors.push("completed detection is not allowed for invalid input");
    }
    if (
      value.preprocessingStatus !== "completed" &&
      isRecord(value.detectionResult) &&
      value.detectionResult.executionStatus === "completed"
    ) {
      errors.push("completed detection requires completed preprocessing");
    }
  }

  return validationResult(errors);
}
