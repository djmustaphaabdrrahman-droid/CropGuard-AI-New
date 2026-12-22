import { validateNormalizedBoundingBox } from "./Detection";
import type { NormalizedBoundingBox } from "./Detection";
import { isValidObservationTimestamp } from "./Observation";

export type GroundTruthReviewStatus =
  | "not_reviewed"
  | "reviewed_complete"
  | "reviewed_incomplete"
  | "unavailable"
  | "invalid";

export type GroundTruthClassReference =
  | {
      readonly status: "identified";
      readonly classId: string;
    }
  | {
      readonly status: "unresolved";
      readonly classId?: never;
    };

export interface GroundTruthObjectAnnotation {
  readonly annotationId: string;
  readonly boundingBox: NormalizedBoundingBox;
  readonly classReference: GroundTruthClassReference;
}

interface GroundTruthAnnotationSetMetadata {
  readonly annotationSetId: string;
  /** Opaque reference to the source image or image input. */
  readonly sourceImageReference: string;
  /** Opaque reference only; storage location and format are not implied. */
  readonly annotationArtifactReference: string;
  readonly annotationGuidelineId?: string;
  readonly annotationGuidelineVersion?: string;
  readonly annotationTimestamp?: string;
}

export interface NotReviewedAnnotationSet extends GroundTruthAnnotationSetMetadata {
  readonly reviewStatus: "not_reviewed";
  readonly annotations?: never;
  readonly reason?: never;
}

export interface ReviewedCompleteAnnotationSet extends GroundTruthAnnotationSetMetadata {
  readonly reviewStatus: "reviewed_complete";
  /** Empty is a reviewed negative image; non-empty contains reviewed objects. */
  readonly annotations: readonly GroundTruthObjectAnnotation[];
  readonly reason?: never;
}

export interface ReviewedIncompleteAnnotationSet extends GroundTruthAnnotationSetMetadata {
  readonly reviewStatus: "reviewed_incomplete";
  /** Empty remains incomplete and must not be interpreted as a negative image. */
  readonly annotations: readonly GroundTruthObjectAnnotation[];
  readonly reason?: string;
}

export interface UnavailableAnnotationSet extends GroundTruthAnnotationSetMetadata {
  readonly reviewStatus: "unavailable";
  readonly annotations?: never;
  readonly reason: string;
}

export interface InvalidAnnotationSet extends GroundTruthAnnotationSetMetadata {
  readonly reviewStatus: "invalid";
  readonly annotations?: readonly GroundTruthObjectAnnotation[];
  readonly reason: string;
}

export type GroundTruthAnnotationSet =
  | NotReviewedAnnotationSet
  | ReviewedCompleteAnnotationSet
  | ReviewedIncompleteAnnotationSet
  | UnavailableAnnotationSet
  | InvalidAnnotationSet;

export interface GroundTruthAnnotationValidationResult {
  /** Indicates contract shape validity, not annotation correctness or review verification. */
  readonly isValid: boolean;
  readonly errors: readonly string[];
}

const reviewStatuses: readonly GroundTruthReviewStatus[] = [
  "not_reviewed",
  "reviewed_complete",
  "reviewed_incomplete",
  "unavailable",
  "invalid",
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

function hasOwn(value: object, key: PropertyKey): boolean {
  return Object.prototype.hasOwnProperty.call(value, key);
}

function validationResult(
  errors: string[],
): GroundTruthAnnotationValidationResult {
  return { isValid: errors.length === 0, errors };
}

export function validateGroundTruthClassReference(
  value: unknown,
): GroundTruthAnnotationValidationResult {
  if (!isRecord(value)) {
    return {
      isValid: false,
      errors: ["classReference must be an object"],
    };
  }

  if (value.status === "identified") {
    const errors = isNonEmptyString(value.classId)
      ? []
      : ["classId is required for an identified class"];
    if (hasOwn(value, "unresolvedReason")) {
      errors.push("unresolvedReason is not supported");
    }
    return validationResult(errors);
  }

  if (value.status === "unresolved") {
    const errors: string[] = [];
    if (hasOwn(value, "classId")) {
      errors.push("classId is not allowed for an unresolved class");
    }
    return validationResult(errors);
  }

  return {
    isValid: false,
    errors: ["classReference status is not supported"],
  };
}

export function validateGroundTruthObjectAnnotation(
  value: unknown,
): GroundTruthAnnotationValidationResult {
  if (!isRecord(value)) {
    return {
      isValid: false,
      errors: ["object annotation must be an object"],
    };
  }

  const errors: string[] = [];
  if (!isNonEmptyString(value.annotationId)) {
    errors.push("annotationId is required");
  }

  const boundingBoxValidation = validateNormalizedBoundingBox(
    value.boundingBox,
  );
  errors.push(
    ...boundingBoxValidation.errors.map((error) => `boundingBox: ${error}`),
  );

  const classReferenceValidation = validateGroundTruthClassReference(
    value.classReference,
  );
  errors.push(
    ...classReferenceValidation.errors.map(
      (error) => `classReference: ${error}`,
    ),
  );

  return validationResult(errors);
}

export function validateGroundTruthAnnotationSet(
  value: unknown,
): GroundTruthAnnotationValidationResult {
  if (!isRecord(value)) {
    return {
      isValid: false,
      errors: ["ground-truth annotation set must be an object"],
    };
  }

  const errors: string[] = [];
  for (const field of [
    "annotationSetId",
    "sourceImageReference",
    "annotationArtifactReference",
  ] as const) {
    if (!isNonEmptyString(value[field])) {
      errors.push(`${field} is required`);
    }
  }

  if (
    value.annotationTimestamp !== undefined &&
    !isValidObservationTimestamp(value.annotationTimestamp)
  ) {
    errors.push("annotationTimestamp must be a valid ISO 8601 timestamp");
  }

  const hasGuidelineId = value.annotationGuidelineId !== undefined;
  const hasGuidelineVersion = value.annotationGuidelineVersion !== undefined;
  if (hasGuidelineId !== hasGuidelineVersion) {
    errors.push(
      "annotationGuidelineId and annotationGuidelineVersion must be provided together",
    );
  }
  if (hasGuidelineId && !isNonEmptyString(value.annotationGuidelineId)) {
    errors.push(
      "annotationGuidelineId must be a non-empty string when present",
    );
  }
  if (
    hasGuidelineVersion &&
    !isNonEmptyString(value.annotationGuidelineVersion)
  ) {
    errors.push(
      "annotationGuidelineVersion must be a non-empty string when present",
    );
  }

  if (!isOneOf(value.reviewStatus, reviewStatuses)) {
    errors.push("reviewStatus is not supported");
    return validationResult(errors);
  }

  if (
    value.reviewStatus === "reviewed_complete" ||
    value.reviewStatus === "reviewed_incomplete" ||
    value.reviewStatus === "invalid"
  ) {
    if (value.annotations !== undefined && !Array.isArray(value.annotations)) {
      errors.push("annotations must be an array when present");
    }
    if (
      (value.reviewStatus === "reviewed_complete" ||
        value.reviewStatus === "reviewed_incomplete") &&
      !Array.isArray(value.annotations)
    ) {
      errors.push("annotations must be an array for this review status");
    }

    if (Array.isArray(value.annotations)) {
      const annotationIds = new Set<string>();
      for (let index = 0; index < value.annotations.length; index += 1) {
        if (!hasOwn(value.annotations, index)) {
          errors.push(
            `annotations[${index}] must contain an object annotation`,
          );
          continue;
        }

        const annotation = value.annotations[index];
        const annotationValidation =
          validateGroundTruthObjectAnnotation(annotation);
        errors.push(
          ...annotationValidation.errors.map(
            (error) => `annotations[${index}]: ${error}`,
          ),
        );
        if (isRecord(annotation) && isNonEmptyString(annotation.annotationId)) {
          if (annotationIds.has(annotation.annotationId)) {
            errors.push(
              `annotations[${index}].annotationId must be unique within the set`,
            );
          } else {
            annotationIds.add(annotation.annotationId);
          }
        }
      }
    }
  }

  if (value.reviewStatus === "not_reviewed") {
    if (hasOwn(value, "annotations")) {
      errors.push("annotations are not allowed when not_reviewed");
    }
    if (hasOwn(value, "reason")) {
      errors.push("reason is not allowed when not_reviewed");
    }
  } else if (value.reviewStatus === "unavailable") {
    if (!isNonEmptyString(value.reason)) {
      errors.push("reason is required and must be non-empty when unavailable");
    }
    if (hasOwn(value, "annotations")) {
      errors.push("annotations are not allowed when unavailable");
    }
  } else if (value.reviewStatus === "invalid") {
    if (!isNonEmptyString(value.reason)) {
      errors.push("reason is required and must be non-empty when invalid");
    }
  } else if (
    value.reviewStatus === "reviewed_complete" &&
    hasOwn(value, "reason")
  ) {
    errors.push("reason is not allowed when reviewed_complete");
  } else if (
    value.reviewStatus === "reviewed_incomplete" &&
    hasOwn(value, "reason") &&
    !isNonEmptyString(value.reason)
  ) {
    errors.push("reason must be a non-empty string when present");
  }

  return validationResult(errors);
}
