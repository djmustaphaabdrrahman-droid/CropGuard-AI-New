import { isSectorIdCompatibleWithResolution } from "./Sector";
import type { SectorId, SectorResolution } from "./Sector";

export const SENSOR_SOURCE_TYPES = [
  "thermal",
  "rgb",
  "uv",
  "gps",
  "imu",
  "other",
] as const;

export type SensorSourceType = (typeof SENSOR_SOURCE_TYPES)[number];
export type ObservationProvenance =
  "synthetic" | "real_sensor" | "manual" | "unknown";
export type ObservationValidityStatus = "valid" | "invalid" | "unavailable";

export interface AgriculturalObservation {
  readonly observationId: string;
  readonly sectorId: SectorId;
  /** Clockwise angle from north; this is a relative pivot angle, not a GPS coordinate. */
  readonly pivotAngleDegrees: number;
  /** Relative distance from pivot center in source-defined units, not a geospatial coordinate. */
  readonly radialDistance: number;
  readonly timestamp: string;
  /** Declares a supported source category; it does not imply hardware is connected. */
  readonly sensorSource: SensorSourceType;
  readonly dataType: string;
  /** Keeps synthetic and real-sensor provenance distinct; neither value asserts connectivity. */
  readonly provenance: ObservationProvenance;
  readonly validityStatus: ObservationValidityStatus;
  readonly classificationResult?: string;
  readonly confidenceScore?: number;
}

export interface ObservationValidationResult {
  readonly isValid: boolean;
  readonly errors: readonly string[];
}

export const OBSERVATION_PROVENANCE_VALUES: readonly ObservationProvenance[] = [
  "synthetic",
  "real_sensor",
  "manual",
  "unknown",
];

const validityStatusValues: readonly ObservationValidityStatus[] = [
  "valid",
  "invalid",
  "unavailable",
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

export function isObservationProvenance(
  value: unknown,
): value is ObservationProvenance {
  return isOneOf(value, OBSERVATION_PROVENANCE_VALUES);
}

export function isValidObservationTimestamp(value: unknown): value is string {
  return (
    typeof value === "string" &&
    /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})$/.test(
      value,
    ) &&
    !Number.isNaN(Date.parse(value))
  );
}

export function isValidPivotAngleDegrees(value: unknown): value is number {
  return (
    typeof value === "number" &&
    Number.isFinite(value) &&
    value >= 0 &&
    value < 360
  );
}

export function validateObservation(
  value: unknown,
  sectorResolution: SectorResolution,
): ObservationValidationResult {
  const errors: string[] = [];

  if (!isRecord(value)) {
    return { isValid: false, errors: ["observation must be an object"] };
  }

  if (!isNonEmptyString(value.observationId)) {
    errors.push("observationId is required");
  }
  if (!isNonEmptyString(value.sectorId)) {
    errors.push("sectorId is required");
  } else if (
    !isSectorIdCompatibleWithResolution(value.sectorId, sectorResolution)
  ) {
    errors.push("sectorId is not available at the selected resolution");
  }

  if (!isValidPivotAngleDegrees(value.pivotAngleDegrees)) {
    errors.push("pivotAngleDegrees must be in the range [0, 360)");
  }
  if (
    typeof value.radialDistance !== "number" ||
    !Number.isFinite(value.radialDistance) ||
    value.radialDistance < 0
  ) {
    errors.push("radialDistance must be a finite non-negative number");
  }
  if (!isValidObservationTimestamp(value.timestamp)) {
    errors.push("timestamp must be a valid ISO 8601 timestamp");
  }
  if (!isOneOf(value.sensorSource, SENSOR_SOURCE_TYPES)) {
    errors.push("sensorSource is not supported");
  }
  if (!isNonEmptyString(value.dataType)) {
    errors.push("dataType is required");
  }
  if (!isObservationProvenance(value.provenance)) {
    errors.push("provenance is not supported");
  }
  if (!isOneOf(value.validityStatus, validityStatusValues)) {
    errors.push("validityStatus is not supported");
  }
  if (
    value.classificationResult !== undefined &&
    !isNonEmptyString(value.classificationResult)
  ) {
    errors.push("classificationResult must be a non-empty string when present");
  }
  if (
    value.confidenceScore !== undefined &&
    (typeof value.confidenceScore !== "number" ||
      !Number.isFinite(value.confidenceScore) ||
      value.confidenceScore < 0 ||
      value.confidenceScore > 1)
  ) {
    errors.push("confidenceScore must be in the range [0, 1] when present");
  }

  return { isValid: errors.length === 0, errors };
}
