/**
 * Declares that one SensorInput belongs to one AcquisitionEvent.
 * It does not resolve either reference or imply synchronization or alignment.
 */
export interface AcquisitionEventInput {
  readonly eventInputId: string;
  readonly eventId: string;
  readonly inputId: string;
}

export interface AcquisitionEventInputValidationResult {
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

function validationResult(
  errors: string[],
): AcquisitionEventInputValidationResult {
  return { isValid: errors.length === 0, errors };
}

/**
 * Validates declared fields only; consistent with existing model validators,
 * unknown properties are not rejected. Event and input references are opaque.
 */
export function validateAcquisitionEventInput(
  value: unknown,
): AcquisitionEventInputValidationResult {
  if (!isRecord(value)) {
    return {
      isValid: false,
      errors: ["acquisition event input must be an object"],
    };
  }

  const errors: string[] = [];

  for (const field of ["eventInputId", "eventId", "inputId"] as const) {
    if (!isCanonicalNonEmptyString(value[field])) {
      errors.push(`${field} must be a non-empty canonical string`);
    }
  }

  return validationResult(errors);
}
