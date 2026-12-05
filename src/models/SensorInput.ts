import {
  isObservationProvenance,
  isValidObservationTimestamp,
  isValidPivotAngleDegrees,
} from "./Observation";
import type { ObservationProvenance } from "./Observation";
import { isSectorIdCompatibleWithResolution } from "./Sector";
import type { SectorId, SectorResolution } from "./Sector";

export const SENSOR_DATA_MODALITIES = [
  "rgb",
  "thermal",
  "uv",
  "position",
  "motion",
  "other",
] as const;

export type SensorDataModality = (typeof SENSOR_DATA_MODALITIES)[number];
export type ImageFrameModality = "rgb" | "thermal" | "uv";
export type SensorSampleModality =
  "thermal" | "uv" | "position" | "motion" | "other";
export type InputAvailabilityStatus = "received" | "unavailable" | "missing";
/** Declared input-integrity state; this does not assert scientific validation. */
export type InputValidityStatus = "valid" | "invalid" | "unassessed";
export type ThermalRepresentation = "radiometric" | "visualized" | "unknown";
/** Declared metadata only; this does not imply independent calibration verification. */
export type ThermalCalibrationStatus =
  "calibrated" | "uncalibrated" | "unknown";

export interface SensorInputMetadata {
  readonly inputId: string;
  readonly provenance: ObservationProvenance;
  readonly sensorId?: string;
  readonly pivotAngleDegrees?: number;
  readonly sectorId?: SectorId;
}

interface ReceivedInputState {
  readonly availabilityStatus: "received";
  readonly validityStatus: InputValidityStatus;
  readonly timestamp: string;
}

interface NonReceivedInputState {
  readonly availabilityStatus: "unavailable" | "missing";
  readonly validityStatus?: never;
  readonly timestamp?: never;
}

interface ImageFrameFields {
  readonly inputKind: "image_frame";
  readonly imageWidth?: number;
  readonly imageHeight?: number;
  readonly declaredEncoding?: string;
  readonly declaredFormat?: string;
  /** Opaque reference only; no storage or payload representation is implied. */
  readonly payloadReference?: string;
}

type ImageFrameUnit =
  | {
      readonly modality: "thermal";
      readonly declaredUnit?: string;
      readonly thermalRepresentation?: ThermalRepresentation;
      readonly calibrationStatus?: ThermalCalibrationStatus;
      readonly emissivity?: number;
    }
  | {
      readonly modality: "rgb" | "uv";
      readonly declaredUnit?: never;
      readonly thermalRepresentation?: never;
      readonly calibrationStatus?: never;
      readonly emissivity?: never;
    };

export type ImageFrameInput = SensorInputMetadata &
  ImageFrameFields &
  ImageFrameUnit &
  (ReceivedInputState | NonReceivedInputState);

interface SensorSampleFields {
  readonly inputKind: "sensor_sample";
  readonly modality: SensorSampleModality;
  readonly declaredUnit?: string;
  /** Opaque reference to sample data; no measurement value is synthesized here. */
  readonly payloadReference?: string;
}

export type SensorSampleInput = SensorInputMetadata &
  SensorSampleFields &
  (ReceivedInputState | NonReceivedInputState);

export type SensorInput = ImageFrameInput | SensorSampleInput;

export interface SensorInputValidationResult {
  /** Indicates contract shape validity, not scientific validation of input data. */
  readonly isValid: boolean;
  readonly errors: readonly string[];
}

const imageFrameModalities: readonly ImageFrameModality[] = [
  "rgb",
  "thermal",
  "uv",
];

const thermalRepresentations: readonly ThermalRepresentation[] = [
  "radiometric",
  "visualized",
  "unknown",
];

const thermalCalibrationStatuses: readonly ThermalCalibrationStatus[] = [
  "calibrated",
  "uncalibrated",
  "unknown",
];

const sensorSampleModalities: readonly SensorSampleModality[] = [
  "thermal",
  "uv",
  "position",
  "motion",
  "other",
];

const availabilityStatuses: readonly InputAvailabilityStatus[] = [
  "received",
  "unavailable",
  "missing",
];

const validityStatuses: readonly InputValidityStatus[] = [
  "valid",
  "invalid",
  "unassessed",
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

function validationResult(errors: string[]): SensorInputValidationResult {
  return { isValid: errors.length === 0, errors };
}

function validateCommonMetadata(
  input: Record<string, unknown>,
  sectorResolution: SectorResolution,
): string[] {
  const errors: string[] = [];

  if (!isNonEmptyString(input.inputId)) {
    errors.push("inputId is required");
  }
  if (!isObservationProvenance(input.provenance)) {
    errors.push("provenance is not supported");
  }
  if (input.sensorId !== undefined && !isNonEmptyString(input.sensorId)) {
    errors.push("sensorId must be a non-empty string when present");
  }
  if (
    input.pivotAngleDegrees !== undefined &&
    !isValidPivotAngleDegrees(input.pivotAngleDegrees)
  ) {
    errors.push("pivotAngleDegrees must be in the range [0, 360)");
  }
  if (input.sectorId !== undefined) {
    if (!isNonEmptyString(input.sectorId)) {
      errors.push("sectorId must be a non-empty string when present");
    } else if (
      !isSectorIdCompatibleWithResolution(input.sectorId, sectorResolution)
    ) {
      errors.push("sectorId is not available at the selected resolution");
    }
  }

  return errors;
}

function validateInputState(input: Record<string, unknown>): string[] {
  const errors: string[] = [];
  if (!isOneOf(input.availabilityStatus, availabilityStatuses)) {
    return ["availabilityStatus is not supported"];
  }

  if (input.availabilityStatus === "received") {
    if (!isOneOf(input.validityStatus, validityStatuses)) {
      errors.push(
        "validityStatus is required and must be supported when received",
      );
    }
    if (!isValidObservationTimestamp(input.timestamp)) {
      errors.push("timestamp must be a valid ISO 8601 timestamp when received");
    }
  } else {
    if (input.validityStatus !== undefined) {
      errors.push("validityStatus only applies to received input");
    }
    if (input.timestamp !== undefined) {
      errors.push("timestamp must not be set for unavailable or missing input");
    }
  }

  return errors;
}

function validateOptionalReference(
  value: unknown,
  fieldName: string,
): string[] {
  return value !== undefined && !isNonEmptyString(value)
    ? [`${fieldName} must be a non-empty string when present`]
    : [];
}

function validateImageDimensions(input: Record<string, unknown>): string[] {
  const errors: string[] = [];
  for (const dimension of ["imageWidth", "imageHeight"] as const) {
    const value = input[dimension];
    if (
      value !== undefined &&
      (typeof value !== "number" || !Number.isInteger(value) || value <= 0)
    ) {
      errors.push(`${dimension} must be a positive integer when present`);
    }
  }
  return errors;
}

export function validateImageFrameInput(
  value: unknown,
  sectorResolution: SectorResolution,
): SensorInputValidationResult {
  if (!isRecord(value)) {
    return { isValid: false, errors: ["image frame input must be an object"] };
  }

  const errors = validateCommonMetadata(value, sectorResolution);
  if (value.inputKind !== "image_frame") {
    errors.push("inputKind must be image_frame");
  }
  if (!isOneOf(value.modality, imageFrameModalities)) {
    errors.push("modality is not supported for image frame input");
  }

  errors.push(...validateInputState(value));
  errors.push(...validateImageDimensions(value));
  errors.push(
    ...validateOptionalReference(value.declaredEncoding, "declaredEncoding"),
  );
  errors.push(
    ...validateOptionalReference(value.declaredFormat, "declaredFormat"),
  );
  errors.push(
    ...validateOptionalReference(value.payloadReference, "payloadReference"),
  );
  if (value.modality === "thermal") {
    errors.push(
      ...validateOptionalReference(value.declaredUnit, "declaredUnit"),
    );
    if (
      value.thermalRepresentation !== undefined &&
      !isOneOf(value.thermalRepresentation, thermalRepresentations)
    ) {
      errors.push("thermalRepresentation is not supported");
    }
    if (
      value.calibrationStatus !== undefined &&
      !isOneOf(value.calibrationStatus, thermalCalibrationStatuses)
    ) {
      errors.push("calibrationStatus is not supported");
    }
    if (
      value.emissivity !== undefined &&
      (typeof value.emissivity !== "number" ||
        !Number.isFinite(value.emissivity) ||
        value.emissivity <= 0 ||
        value.emissivity > 1)
    ) {
      errors.push("emissivity must be a finite number in the range (0, 1]");
    }
  } else {
    if (value.declaredUnit !== undefined) {
      errors.push("declaredUnit is only supported for thermal image frames");
    }
    if (value.thermalRepresentation !== undefined) {
      errors.push(
        "thermalRepresentation is only supported for thermal image frames",
      );
    }
    if (value.calibrationStatus !== undefined) {
      errors.push(
        "calibrationStatus is only supported for thermal image frames",
      );
    }
    if (value.emissivity !== undefined) {
      errors.push("emissivity is only supported for thermal image frames");
    }
  }

  return validationResult(errors);
}

export function validateSensorSampleInput(
  value: unknown,
  sectorResolution: SectorResolution,
): SensorInputValidationResult {
  if (!isRecord(value)) {
    return {
      isValid: false,
      errors: ["sensor sample input must be an object"],
    };
  }

  const errors = validateCommonMetadata(value, sectorResolution);
  if (value.inputKind !== "sensor_sample") {
    errors.push("inputKind must be sensor_sample");
  }
  if (!isOneOf(value.modality, sensorSampleModalities)) {
    errors.push("modality is not supported for sensor sample input");
  }
  errors.push(...validateInputState(value));
  errors.push(
    ...validateOptionalReference(value.payloadReference, "payloadReference"),
  );
  errors.push(...validateOptionalReference(value.declaredUnit, "declaredUnit"));

  return validationResult(errors);
}

export function validateSensorInput(
  value: unknown,
  sectorResolution: SectorResolution,
): SensorInputValidationResult {
  if (!isRecord(value)) {
    return { isValid: false, errors: ["sensor input must be an object"] };
  }

  if (value.inputKind === "image_frame") {
    return validateImageFrameInput(value, sectorResolution);
  }
  if (value.inputKind === "sensor_sample") {
    return validateSensorSampleInput(value, sectorResolution);
  }
  return { isValid: false, errors: ["inputKind is not supported"] };
}
