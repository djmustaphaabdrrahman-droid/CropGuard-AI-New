import { DATASET_SPLITS } from "./ModelEvaluation";
import type { DatasetSplit } from "./ModelEvaluation";
import type { GroundTruthReviewStatus } from "./GroundTruthAnnotation";

export const DATASET_PROVENANCE_VALUES = [
  "real",
  "synthetic",
  "mixed",
  "unknown",
] as const;

export type DatasetProvenance = (typeof DATASET_PROVENANCE_VALUES)[number];

export const DATASET_STATUSES = ["draft", "finalized"] as const;
export type DatasetStatus = (typeof DATASET_STATUSES)[number];

export const ANNOTATION_ELIGIBILITY_VALUES = [
  "eligible",
  "ineligible",
  "not_assessed",
] as const;

export type AnnotationEligibility =
  (typeof ANNOTATION_ELIGIBILITY_VALUES)[number];

export const GROUND_TRUTH_CONTENT_STATUSES = [
  "objects_present",
  "no_objects",
  "unknown",
] as const;

export type GroundTruthContentStatus =
  (typeof GROUND_TRUTH_CONTENT_STATUSES)[number];

export interface DatasetSampleBase {
  readonly sampleId: string;
  /** Opaque image or input reference; no file or storage format is implied. */
  readonly imageInputReference: string;
  readonly provenance: DatasetProvenance;
  readonly split: DatasetSplit;
  /** Opaque reference shared by samples from a related acquisition group. */
  readonly acquisitionGroupReference?: string;
}

export interface DatasetSampleWithoutGroundTruth extends DatasetSampleBase {
  readonly groundTruthAnnotationReference?: never;
  readonly annotationEligibility?: never;
  readonly groundTruthReviewStatus?: never;
  readonly groundTruthContentStatus?: never;
}

export interface DatasetSampleWithGroundTruth extends DatasetSampleBase {
  /**
   * Opaque reference only. Review/content/eligibility fields below are
   * declarations and cannot establish the referenced set's actual contents
   * or validity because this contract does not resolve external references.
   */
  readonly groundTruthAnnotationReference: string;
  readonly annotationEligibility: AnnotationEligibility;
  /** Reuses the image-level GroundTruthAnnotation review-state vocabulary. */
  readonly groundTruthReviewStatus: GroundTruthReviewStatus;
  /**
   * Declares only whether objects are present. "no_objects" is meaningful
   * only with a reviewed-complete status; it is not inferred from a reference.
   */
  readonly groundTruthContentStatus: GroundTruthContentStatus;
}

export type DatasetSample =
  DatasetSampleWithoutGroundTruth | DatasetSampleWithGroundTruth;

export interface Dataset {
  readonly datasetId: string;
  readonly datasetVersion: string;
  readonly description?: string;
  readonly status: DatasetStatus;
  /** Dataset-level declaration; it is never inferred from sample fields. */
  readonly provenance: DatasetProvenance;
  readonly samples: readonly DatasetSample[];
}

export interface DatasetValidationResult {
  /** Indicates structural consistency, not absence of all possible leakage. */
  readonly isValid: boolean;
  readonly errors: readonly string[];
}

const groundTruthReviewStatuses: readonly GroundTruthReviewStatus[] = [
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

function isCanonicalNonEmptyString(value: unknown): value is string {
  return (
    typeof value === "string" && value.length > 0 && value.trim() === value
  );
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

function validationResult(errors: string[]): DatasetValidationResult {
  return { isValid: errors.length === 0, errors };
}

export function validateDatasetSample(value: unknown): DatasetValidationResult {
  if (!isRecord(value)) {
    return { isValid: false, errors: ["dataset sample must be an object"] };
  }

  const errors: string[] = [];
  if (!isCanonicalNonEmptyString(value.sampleId)) {
    errors.push("sampleId must be a non-empty, trimmed string");
  }
  if (!isCanonicalNonEmptyString(value.imageInputReference)) {
    errors.push("imageInputReference must be a non-empty, trimmed string");
  }
  if (!isOneOf(value.provenance, DATASET_PROVENANCE_VALUES)) {
    errors.push("sample provenance is not supported");
  }
  if (!isOneOf(value.split, DATASET_SPLITS)) {
    errors.push("split is not supported");
  }
  if (
    value.acquisitionGroupReference !== undefined &&
    !isCanonicalNonEmptyString(value.acquisitionGroupReference)
  ) {
    errors.push(
      "acquisitionGroupReference must be a non-empty, trimmed string when present",
    );
  }

  const hasAnnotationReference = hasOwn(
    value,
    "groundTruthAnnotationReference",
  );
  const annotationFields = [
    "annotationEligibility",
    "groundTruthReviewStatus",
    "groundTruthContentStatus",
  ] as const;
  const hasAnnotationDetails = annotationFields.some((field) =>
    hasOwn(value, field),
  );

  if (!hasAnnotationReference && hasAnnotationDetails) {
    errors.push(
      "ground-truth eligibility and status fields require an annotation reference",
    );
  } else if (hasAnnotationReference) {
    if (!isCanonicalNonEmptyString(value.groundTruthAnnotationReference)) {
      errors.push(
        "groundTruthAnnotationReference must be a non-empty, trimmed string when present",
      );
    }
    if (!isOneOf(value.annotationEligibility, ANNOTATION_ELIGIBILITY_VALUES)) {
      errors.push("annotationEligibility is required and must be supported");
    }
    if (!isOneOf(value.groundTruthReviewStatus, groundTruthReviewStatuses)) {
      errors.push("groundTruthReviewStatus is required and must be supported");
    }
    if (
      !isOneOf(value.groundTruthContentStatus, GROUND_TRUTH_CONTENT_STATUSES)
    ) {
      errors.push("groundTruthContentStatus is required and must be supported");
    }

    if (
      value.groundTruthReviewStatus === "reviewed_complete" &&
      value.groundTruthContentStatus !== "objects_present" &&
      value.groundTruthContentStatus !== "no_objects"
    ) {
      errors.push(
        "reviewed-complete ground truth must declare objects_present or no_objects",
      );
    }
    if (
      value.groundTruthReviewStatus === "reviewed_incomplete" &&
      value.groundTruthContentStatus === "no_objects"
    ) {
      errors.push(
        "incomplete ground truth cannot declare no_objects for the full image",
      );
    }
    if (
      value.groundTruthReviewStatus !== "reviewed_complete" &&
      value.groundTruthReviewStatus !== "reviewed_incomplete" &&
      value.groundTruthContentStatus !== "unknown"
    ) {
      errors.push(
        "ground-truth content must be unknown unless review was complete or incomplete",
      );
    }
    if (
      value.annotationEligibility === "eligible" &&
      value.groundTruthReviewStatus !== "reviewed_complete"
    ) {
      errors.push("only reviewed-complete ground truth can be marked eligible");
    }
  }

  return validationResult(errors);
}

export function validateDataset(value: unknown): DatasetValidationResult {
  if (!isRecord(value)) {
    return { isValid: false, errors: ["dataset must be an object"] };
  }

  const errors: string[] = [];
  if (!isCanonicalNonEmptyString(value.datasetId)) {
    errors.push("datasetId must be a non-empty, trimmed string");
  }
  if (!isCanonicalNonEmptyString(value.datasetVersion)) {
    errors.push("datasetVersion must be a non-empty, trimmed string");
  }
  if (value.description !== undefined && !isNonEmptyString(value.description)) {
    errors.push("description must be a non-empty string when present");
  }
  if (!isOneOf(value.status, DATASET_STATUSES)) {
    errors.push("dataset status is not supported");
  }
  if (!isOneOf(value.provenance, DATASET_PROVENANCE_VALUES)) {
    errors.push("dataset provenance is not supported");
  }
  if (!Array.isArray(value.samples)) {
    errors.push("samples must be an array");
    return validationResult(errors);
  }

  if (value.status === "finalized" && value.samples.length === 0) {
    errors.push("finalized datasets must contain at least one sample");
  }
  if (value.status === "finalized" && value.provenance === "unknown") {
    errors.push("dataset provenance cannot be unknown when finalized");
  }

  const sampleIds = new Map<string, unknown>();
  const imageReferences = new Set<string>();
  const acquisitionGroupSplits = new Map<string, unknown>();
  const knownSampleProvenance = new Set<"real" | "synthetic">();

  for (let index = 0; index < value.samples.length; index += 1) {
    if (!Object.prototype.hasOwnProperty.call(value.samples, index)) {
      errors.push(`samples[${index}] must contain a sample`);
      continue;
    }

    const sample = value.samples[index];
    const sampleValidation = validateDatasetSample(sample);
    errors.push(
      ...sampleValidation.errors.map((error) => `samples[${index}]: ${error}`),
    );

    if (!isRecord(sample)) {
      continue;
    }

    if (isCanonicalNonEmptyString(sample.sampleId)) {
      const previousSplit = sampleIds.get(sample.sampleId);
      if (sampleIds.has(sample.sampleId)) {
        errors.push(`samples[${index}].sampleId must be unique within dataset`);
        if (previousSplit !== sample.split) {
          errors.push(
            `samples[${index}].sampleId is assigned to conflicting splits`,
          );
        }
      } else {
        sampleIds.set(sample.sampleId, sample.split);
      }
    }

    if (isCanonicalNonEmptyString(sample.imageInputReference)) {
      if (imageReferences.has(sample.imageInputReference)) {
        errors.push(
          `samples[${index}].imageInputReference must be unique within dataset`,
        );
      } else {
        imageReferences.add(sample.imageInputReference);
      }
    }

    if (isCanonicalNonEmptyString(sample.acquisitionGroupReference)) {
      const previousSplit = acquisitionGroupSplits.get(
        sample.acquisitionGroupReference,
      );
      if (
        acquisitionGroupSplits.has(sample.acquisitionGroupReference) &&
        previousSplit !== sample.split
      ) {
        errors.push(
          `samples[${index}] conflicts with the split assigned to acquisitionGroupReference`,
        );
      } else {
        acquisitionGroupSplits.set(
          sample.acquisitionGroupReference,
          sample.split,
        );
      }
    }

    if (sample.provenance === "real" || sample.provenance === "synthetic") {
      knownSampleProvenance.add(sample.provenance);
    }

    if (value.status === "finalized") {
      if (sample.provenance === "unknown") {
        errors.push(
          `samples[${index}].provenance cannot be unknown in a finalized dataset`,
        );
      }
      if (
        hasOwn(sample, "groundTruthAnnotationReference") &&
        sample.annotationEligibility === "not_assessed"
      ) {
        errors.push(
          `samples[${index}].annotationEligibility cannot be not_assessed in a finalized dataset`,
        );
      }
    }

    if (
      (value.provenance === "real" && sample.provenance !== "real") ||
      (value.provenance === "synthetic" && sample.provenance !== "synthetic")
    ) {
      errors.push(
        `samples[${index}].provenance conflicts with the dataset provenance`,
      );
    }
  }

  if (
    value.provenance === "mixed" &&
    value.samples.length > 0 &&
    knownSampleProvenance.size < 2
  ) {
    errors.push(
      "mixed dataset provenance requires samples from at least two known categories: real and synthetic",
    );
  }

  return validationResult(errors);
}
