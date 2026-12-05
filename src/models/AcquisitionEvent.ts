import {
  isObservationProvenance,
  isValidObservationTimestamp,
  isValidPivotAngleDegrees,
} from "./Observation";
import type { ObservationProvenance } from "./Observation";
import { isSectorIdCompatibleWithResolution } from "./Sector";
import type { SectorId, SectorResolution } from "./Sector";

export interface AcquisitionEvent {
  /** Acquisition-context identity, not an individual input or membership list. */
  readonly eventId: string;
  readonly acquisitionSessionId: string;
  /**
   * ISO 8601 timestamp for this acquisition context, not for every input in it.
   * Sensor inputs retain their own timestamps; this does not assert synchronization.
   */
  readonly eventTimestamp: string;
  /** Existing provenance vocabulary; this does not imply sensor connectivity. */
  readonly provenance: ObservationProvenance;
  /** Clockwise from north as a relative pivot angle, not a geographic coordinate. */
  readonly pivotAngleDegrees?: number;
  readonly sectorId?: SectorId;
  readonly sectorResolution?: SectorResolution;
}

export interface AcquisitionEventValidationResult {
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

function isSectorResolution(value: unknown): value is SectorResolution {
  return value === 8 || value === 16;
}

function validationResult(errors: string[]): AcquisitionEventValidationResult {
  return { isValid: errors.length === 0, errors };
}

export function validateAcquisitionEvent(
  value: unknown,
): AcquisitionEventValidationResult {
  if (!isRecord(value)) {
    return {
      isValid: false,
      errors: ["acquisition event must be an object"],
    };
  }

  const errors: string[] = [];

  if (!isCanonicalNonEmptyString(value.eventId)) {
    errors.push("eventId must be a non-empty canonical string");
  }
  if (!isCanonicalNonEmptyString(value.acquisitionSessionId)) {
    errors.push("acquisitionSessionId must be a non-empty canonical string");
  }
  if (!isValidObservationTimestamp(value.eventTimestamp)) {
    errors.push("eventTimestamp must be a valid ISO 8601 timestamp");
  }
  if (!isObservationProvenance(value.provenance)) {
    errors.push("provenance is not supported");
  }

  if (
    value.pivotAngleDegrees !== undefined &&
    !isValidPivotAngleDegrees(value.pivotAngleDegrees)
  ) {
    errors.push("pivotAngleDegrees must be in the range [0, 360)");
  }

  if (value.sectorResolution !== undefined) {
    if (!isSectorResolution(value.sectorResolution)) {
      errors.push("sectorResolution must be 8 or 16 when present");
    }
    if (value.sectorId === undefined) {
      errors.push("sectorId is required when sectorResolution is present");
    }
  }

  if (value.sectorId !== undefined) {
    if (!isCanonicalNonEmptyString(value.sectorId)) {
      errors.push("sectorId must be a non-empty canonical string");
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
    }
  }

  return validationResult(errors);
}
