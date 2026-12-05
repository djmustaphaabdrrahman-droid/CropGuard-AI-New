import {
  ANNOTATION_ELIGIBILITY_VALUES,
  DATASET_PROVENANCE_VALUES,
  DATASET_STATUSES,
} from "./Dataset";
import type { AnnotationEligibility, DatasetProvenance } from "./Dataset";
import { DATASET_SPLITS } from "./ModelEvaluation";
import type { DatasetSplit } from "./ModelEvaluation";

export const MULTIMODAL_DATASET_SCHEMA_VERSION = "multimodal-v1" as const;

export const MULTIMODAL_ANNOTATION_TASKS = [
  "detection_localization",
  "counting",
  "species_classification",
] as const;

export type MultimodalAnnotationTask =
  (typeof MULTIMODAL_ANNOTATION_TASKS)[number];

export type MultimodalAnnotationTarget =
  | {
      readonly kind: "event_input";
      readonly eventInputId: string;
    }
  | {
      readonly kind: "sample_input_set";
    };

export interface MultimodalAnnotationReference {
  readonly annotationSetId: string;
  readonly task: MultimodalAnnotationTask;
  readonly target: MultimodalAnnotationTarget;
  /** A declaration only; it does not verify scientific eligibility. */
  readonly declaredEligibility: AnnotationEligibility;
}

interface MultimodalDatasetSampleBase {
  readonly sampleId: string;
  readonly sampleInputSetId: string;
  readonly provenance: DatasetProvenance;
  readonly annotationReferences?: readonly MultimodalAnnotationReference[];
}

export interface DraftMultimodalDatasetSample extends MultimodalDatasetSampleBase {
  readonly split?: DatasetSplit;
  readonly splitGroupId?: string;
}

export interface FinalizedMultimodalDatasetSample extends MultimodalDatasetSampleBase {
  readonly split: DatasetSplit;
  readonly splitGroupId: string;
}

interface MultimodalDatasetBase {
  readonly schemaVersion: typeof MULTIMODAL_DATASET_SCHEMA_VERSION;
  readonly datasetId: string;
  /** Dataset content version, distinct from schemaVersion. */
  readonly datasetVersion: string;
  readonly description?: string;
  readonly provenance: DatasetProvenance;
}

export interface DraftMultimodalDataset extends MultimodalDatasetBase {
  readonly status: "draft";
  readonly samples: readonly DraftMultimodalDatasetSample[];
}

export interface FinalizedMultimodalDataset extends MultimodalDatasetBase {
  readonly status: "finalized";
  readonly samples: readonly FinalizedMultimodalDatasetSample[];
}

export type MultimodalDataset =
  DraftMultimodalDataset | FinalizedMultimodalDataset;

export interface MultimodalDatasetValidationResult {
  /** Structural consistency only; no referenced record is resolved. */
  readonly isValid: boolean;
  readonly errors: readonly string[];
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isCanonicalNonEmptyString(value: unknown): value is string {
  return (
    typeof value === "string" && value.length > 0 && value.trim() === value
  );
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

function validationResult(errors: string[]): MultimodalDatasetValidationResult {
  return { isValid: errors.length === 0, errors };
}

function validateAnnotationReference(
  value: unknown,
  sampleIndex: number,
  annotationIndex: number,
): string[] {
  const prefix = `samples[${sampleIndex}].annotationReferences[${annotationIndex}]`;
  if (!isRecord(value)) {
    return [`${prefix} must be an object`];
  }

  const errors: string[] = [];
  if (!isCanonicalNonEmptyString(value.annotationSetId)) {
    errors.push(
      `${prefix}.annotationSetId must be a non-empty canonical string`,
    );
  }
  if (!isOneOf(value.task, MULTIMODAL_ANNOTATION_TASKS)) {
    errors.push(`${prefix}.task is not supported`);
  }
  if (!isOneOf(value.declaredEligibility, ANNOTATION_ELIGIBILITY_VALUES)) {
    errors.push(`${prefix}.declaredEligibility is not supported`);
  }

  if (!isRecord(value.target)) {
    errors.push(`${prefix}.target must be an object`);
  } else if (value.target.kind === "event_input") {
    if (!isCanonicalNonEmptyString(value.target.eventInputId)) {
      errors.push(
        `${prefix}.target.eventInputId must be a non-empty canonical string`,
      );
    }
  } else if (value.target.kind === "sample_input_set") {
    if (hasOwn(value.target, "eventInputId")) {
      errors.push(
        `${prefix}.target.eventInputId is not allowed for sample_input_set`,
      );
    }
  } else {
    errors.push(`${prefix}.target.kind is not supported`);
  }

  return errors;
}

/**
 * Validates schema shape and declared values only. It does not resolve
 * SampleInputSet, annotation, or sensor-input references, infer input
 * provenance, or verify annotation eligibility. Duplicate annotation
 * declarations are not compared because no canonical uniqueness key has
 * been approved.
 */
export function validateMultimodalDataset(
  value: unknown,
): MultimodalDatasetValidationResult {
  if (!isRecord(value)) {
    return {
      isValid: false,
      errors: ["multimodal dataset must be an object"],
    };
  }

  const errors: string[] = [];

  if (value.schemaVersion !== MULTIMODAL_DATASET_SCHEMA_VERSION) {
    errors.push(`schemaVersion must be ${MULTIMODAL_DATASET_SCHEMA_VERSION}`);
  }
  if (!isCanonicalNonEmptyString(value.datasetId)) {
    errors.push("datasetId must be a non-empty canonical string");
  }
  if (!isCanonicalNonEmptyString(value.datasetVersion)) {
    errors.push("datasetVersion must be a non-empty canonical string");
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

  const isFinalized = value.status === "finalized";
  if (isFinalized && value.samples.length === 0) {
    errors.push("finalized datasets must contain at least one sample");
  }
  if (isFinalized && value.provenance === "unknown") {
    errors.push("dataset provenance cannot be unknown when finalized");
  }

  const sampleIds = new Set<string>();
  const sampleInputSetIds = new Set<string>();
  const splitGroupSplits = new Map<string, DatasetSplit>();
  const declaredSampleProvenance = new Set<DatasetProvenance>();

  for (let index = 0; index < value.samples.length; index += 1) {
    if (!hasOwn(value.samples, index)) {
      errors.push(`samples[${index}] must contain a sample`);
      continue;
    }

    const sample = value.samples[index];
    if (!isRecord(sample)) {
      errors.push(`samples[${index}] must be an object`);
      continue;
    }

    if (!isCanonicalNonEmptyString(sample.sampleId)) {
      errors.push(
        `samples[${index}].sampleId must be a non-empty canonical string`,
      );
    } else if (sampleIds.has(sample.sampleId)) {
      errors.push(`samples[${index}].sampleId must be unique within dataset`);
    } else {
      sampleIds.add(sample.sampleId);
    }

    if (!isCanonicalNonEmptyString(sample.sampleInputSetId)) {
      errors.push(
        `samples[${index}].sampleInputSetId must be a non-empty canonical string`,
      );
    } else if (sampleInputSetIds.has(sample.sampleInputSetId)) {
      errors.push(
        `samples[${index}].sampleInputSetId must be unique within dataset`,
      );
    } else {
      sampleInputSetIds.add(sample.sampleInputSetId);
    }

    if (!isOneOf(sample.provenance, DATASET_PROVENANCE_VALUES)) {
      errors.push(`samples[${index}].provenance is not supported`);
    } else {
      declaredSampleProvenance.add(sample.provenance);
      if (isFinalized && sample.provenance === "unknown") {
        errors.push(
          `samples[${index}].provenance cannot be unknown in a finalized dataset`,
        );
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

    if (sample.split === undefined) {
      if (isFinalized) {
        errors.push(`samples[${index}].split is required when finalized`);
      }
    } else if (!isOneOf(sample.split, DATASET_SPLITS)) {
      errors.push(`samples[${index}].split is not supported`);
    }

    if (sample.splitGroupId === undefined) {
      if (isFinalized || sample.split !== undefined) {
        errors.push(
          `samples[${index}].splitGroupId is required when a split is assigned`,
        );
      }
    } else if (!isCanonicalNonEmptyString(sample.splitGroupId)) {
      errors.push(
        `samples[${index}].splitGroupId must be a non-empty canonical string`,
      );
    } else if (isOneOf(sample.split, DATASET_SPLITS)) {
      const previousSplit = splitGroupSplits.get(sample.splitGroupId);
      if (previousSplit !== undefined && previousSplit !== sample.split) {
        errors.push(
          `samples[${index}] conflicts with the split assigned to splitGroupId`,
        );
      } else {
        splitGroupSplits.set(sample.splitGroupId, sample.split);
      }
    }

    if (sample.annotationReferences !== undefined) {
      if (!Array.isArray(sample.annotationReferences)) {
        errors.push(
          `samples[${index}].annotationReferences must be an array when present`,
        );
      } else {
        for (
          let annotationIndex = 0;
          annotationIndex < sample.annotationReferences.length;
          annotationIndex += 1
        ) {
          if (!hasOwn(sample.annotationReferences, annotationIndex)) {
            errors.push(
              `samples[${index}].annotationReferences[${annotationIndex}] must contain an annotation reference`,
            );
            continue;
          }
          errors.push(
            ...validateAnnotationReference(
              sample.annotationReferences[annotationIndex],
              index,
              annotationIndex,
            ),
          );
        }
      }
    }
  }

  if (
    isFinalized &&
    value.provenance === "mixed" &&
    !declaredSampleProvenance.has("mixed") &&
    !(
      declaredSampleProvenance.has("real") &&
      declaredSampleProvenance.has("synthetic")
    )
  ) {
    errors.push(
      "finalized mixed datasets require a mixed sample or both real and synthetic sample declarations",
    );
  }

  return validationResult(errors);
}
