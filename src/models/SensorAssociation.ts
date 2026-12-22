import {
  isValidObservationTimestamp,
  isValidPivotAngleDegrees,
} from "./Observation";
import { isSectorIdCompatibleWithResolution } from "./Sector";
import type { SectorId, SectorResolution } from "./Sector";

export const SYNCHRONIZATION_STATUSES = [
  "synchronized",
  "not_synchronized",
  "unknown",
  "insufficient_timing_information",
] as const;

export type SynchronizationStatus = (typeof SYNCHRONIZATION_STATUSES)[number];

export const SPATIAL_ASSOCIATION_STATUSES = [
  "associated",
  "not_associated",
  "unknown",
  "insufficient_spatial_information",
] as const;

export type SpatialAssociationStatus =
  (typeof SPATIAL_ASSOCIATION_STATUSES)[number];

export interface SensorInputTiming {
  readonly inputId: string;
  readonly captureTimestamp?: string;
  readonly receiptTimestamp?: string;
  readonly clockSourceId?: string;
  /** Declared capture-time uncertainty in milliseconds. */
  readonly captureTimestampUncertaintyMilliseconds?: number;
  /** Declared receipt-time uncertainty in milliseconds. */
  readonly receiptTimestampUncertaintyMilliseconds?: number;
}

export interface TemporalSynchronization {
  readonly inputs: readonly SensorInputTiming[];
  /** A declared state only; this contract does not calculate synchronization. */
  readonly synchronizationStatus?: SynchronizationStatus;
}

export interface SensorSpatialAssociation {
  readonly inputId: string;
  readonly pivotAngleDegrees?: number;
  readonly sectorId?: SectorId;
  readonly sectorResolution?: SectorResolution;
  /** Association state is independent of input validity and provenance. */
  readonly associationStatus?: SpatialAssociationStatus;
}

export interface SensorAssociationValidationResult {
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

function hasOwn(value: object, key: PropertyKey): boolean {
  return Object.prototype.hasOwnProperty.call(value, key);
}

function isSectorResolution(value: unknown): value is SectorResolution {
  return value === 8 || value === 16;
}

function validationResult(errors: string[]): SensorAssociationValidationResult {
  return { isValid: errors.length === 0, errors };
}

export function validateSensorInputTiming(
  value: unknown,
): SensorAssociationValidationResult {
  if (!isRecord(value)) {
    return {
      isValid: false,
      errors: ["sensor input timing must be an object"],
    };
  }

  const errors: string[] = [];
  if (!isNonEmptyString(value.inputId)) {
    errors.push("inputId is required");
  }
  if (
    value.captureTimestamp !== undefined &&
    !isValidObservationTimestamp(value.captureTimestamp)
  ) {
    errors.push(
      "captureTimestamp must be a valid ISO 8601 timestamp when present",
    );
  }
  if (
    value.receiptTimestamp !== undefined &&
    !isValidObservationTimestamp(value.receiptTimestamp)
  ) {
    errors.push(
      "receiptTimestamp must be a valid ISO 8601 timestamp when present",
    );
  }
  if (
    value.clockSourceId !== undefined &&
    !isNonEmptyString(value.clockSourceId)
  ) {
    errors.push("clockSourceId must be a non-empty string when present");
  }
  for (const field of [
    "captureTimestampUncertaintyMilliseconds",
    "receiptTimestampUncertaintyMilliseconds",
  ] as const) {
    const uncertainty = value[field];
    if (
      uncertainty !== undefined &&
      (typeof uncertainty !== "number" ||
        !Number.isFinite(uncertainty) ||
        uncertainty < 0)
    ) {
      errors.push(`${field} must be a finite non-negative number when present`);
    }
  }

  return validationResult(errors);
}

export function validateTemporalSynchronization(
  value: unknown,
): SensorAssociationValidationResult {
  if (!isRecord(value)) {
    return {
      isValid: false,
      errors: ["temporal synchronization must be an object"],
    };
  }

  const errors: string[] = [];
  if (!Array.isArray(value.inputs) || value.inputs.length < 2) {
    errors.push("inputs must contain at least two distinct sensor input IDs");
  } else {
    const inputIds = new Set<string>();
    for (let index = 0; index < value.inputs.length; index += 1) {
      if (!hasOwn(value.inputs, index)) {
        errors.push(
          `inputs[${index}] must contain a sensor input timing record`,
        );
        continue;
      }

      const input = value.inputs[index];
      const result = validateSensorInputTiming(input);
      errors.push(...result.errors.map((error) => `inputs[${index}].${error}`));

      if (isRecord(input) && isNonEmptyString(input.inputId)) {
        if (inputIds.has(input.inputId)) {
          errors.push(`inputs[${index}].inputId must be unique`);
        } else {
          inputIds.add(input.inputId);
        }
      }
    }
  }

  if (
    value.synchronizationStatus !== undefined &&
    !isOneOf(value.synchronizationStatus, SYNCHRONIZATION_STATUSES)
  ) {
    errors.push("synchronizationStatus is not supported");
  }

  return validationResult(errors);
}

export function validateSensorSpatialAssociation(
  value: unknown,
): SensorAssociationValidationResult {
  if (!isRecord(value)) {
    return {
      isValid: false,
      errors: ["sensor spatial association must be an object"],
    };
  }

  const errors: string[] = [];
  if (!isNonEmptyString(value.inputId)) {
    errors.push("inputId is required");
  }
  const hasValidPivotAngle =
    value.pivotAngleDegrees !== undefined &&
    isValidPivotAngleDegrees(value.pivotAngleDegrees);
  if (value.pivotAngleDegrees !== undefined && !hasValidPivotAngle) {
    errors.push("pivotAngleDegrees must be in the range [0, 360)");
  }

  const hasValidResolution =
    value.sectorResolution === undefined ||
    isSectorResolution(value.sectorResolution);
  if (!hasValidResolution) {
    errors.push("sectorResolution must be 8 or 16 when present");
  }

  let hasCompatibleSectorId = false;
  if (value.sectorId !== undefined) {
    if (!isNonEmptyString(value.sectorId)) {
      errors.push("sectorId must be a non-empty string when present");
    } else if (value.sectorResolution === undefined) {
      errors.push("sectorResolution is required when sectorId is present");
    } else if (
      isSectorResolution(value.sectorResolution) &&
      !isSectorIdCompatibleWithResolution(
        value.sectorId,
        value.sectorResolution,
      )
    ) {
      errors.push("sectorId is not available at the selected resolution");
    } else if (isSectorResolution(value.sectorResolution)) {
      hasCompatibleSectorId = true;
    }
  }

  if (
    value.associationStatus !== undefined &&
    !isOneOf(value.associationStatus, SPATIAL_ASSOCIATION_STATUSES)
  ) {
    errors.push("associationStatus is not supported");
  } else if (
    value.associationStatus === "associated" &&
    !hasValidPivotAngle &&
    !hasCompatibleSectorId
  ) {
    errors.push(
      "associated status requires a valid pivot angle or compatible sector ID",
    );
  }

  return validationResult(errors);
}
