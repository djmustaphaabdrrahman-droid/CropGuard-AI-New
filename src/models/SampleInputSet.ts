export const SAMPLE_INPUT_SET_EXPERIMENT_MODES = [
  "rgb_only",
  "thermal_only",
  "rgb_thermal",
] as const;

export type SampleInputSetExperimentMode =
  (typeof SAMPLE_INPUT_SET_EXPERIMENT_MODES)[number];

export interface SampleInputSet {
  readonly inputSetId: string;
  readonly eventId: string;
  /** Declared experiment intent; it does not assert synchronization or alignment. */
  readonly experimentMode: SampleInputSetExperimentMode;
  /** IDs of AcquisitionEventInput associations, not SensorInput IDs. */
  readonly eventInputIds: readonly string[];
}

export interface SampleInputSetValidationResult {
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

function isExperimentMode(
  value: unknown,
): value is SampleInputSetExperimentMode {
  return (
    typeof value === "string" &&
    SAMPLE_INPUT_SET_EXPERIMENT_MODES.some((mode) => mode === value)
  );
}

function hasOwn(value: object, key: PropertyKey): boolean {
  return Object.prototype.hasOwnProperty.call(value, key);
}

function validationResult(errors: string[]): SampleInputSetValidationResult {
  return { isValid: errors.length === 0, errors };
}

/**
 * Validates only the input-set structure. It does not resolve event-input
 * references or infer modality, availability, validity, synchronization,
 * alignment, annotation applicability, or scientific eligibility.
 * Unknown properties are not rejected, consistent with existing validators.
 */
export function validateSampleInputSet(
  value: unknown,
): SampleInputSetValidationResult {
  if (!isRecord(value)) {
    return {
      isValid: false,
      errors: ["sample input set must be an object"],
    };
  }

  const errors: string[] = [];

  if (!isCanonicalNonEmptyString(value.inputSetId)) {
    errors.push("inputSetId must be a non-empty canonical string");
  }
  if (!isCanonicalNonEmptyString(value.eventId)) {
    errors.push("eventId must be a non-empty canonical string");
  }
  if (!isExperimentMode(value.experimentMode)) {
    errors.push("experimentMode is not supported");
  }

  if (!Array.isArray(value.eventInputIds) || value.eventInputIds.length === 0) {
    errors.push("eventInputIds must be a non-empty array");
  } else {
    const eventInputIds = value.eventInputIds;
    const seenEventInputIds = new Set<string>();

    for (let index = 0; index < eventInputIds.length; index += 1) {
      if (!hasOwn(eventInputIds, index)) {
        errors.push(`eventInputIds[${index}] must contain an event input ID`);
        continue;
      }

      const eventInputId: unknown = eventInputIds[index];
      if (!isCanonicalNonEmptyString(eventInputId)) {
        errors.push(
          `eventInputIds[${index}] must be a non-empty canonical string`,
        );
        continue;
      }

      if (seenEventInputIds.has(eventInputId)) {
        errors.push(`eventInputIds[${index}] must be unique`);
      } else {
        seenEventInputIds.add(eventInputId);
      }
    }
  }

  return validationResult(errors);
}
