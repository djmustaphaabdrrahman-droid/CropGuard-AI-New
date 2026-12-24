import {
  isValidObservationTimestamp,
  isValidPivotAngleDegrees,
} from "./Observation";
import { isSectorIdCompatibleWithResolution } from "./Sector";
import type { SectorResolution } from "./Sector";

export const NODE_PAYLOAD_SCHEMA_VERSION = "cropguard-node-v1" as const;

export type NodeFrameModality = "rgb" | "thermal";

/** Image reference written by a sensor node; the payload itself stays in the file bundle. */
export interface NodeFrame {
  /** Path inside the node bundle, for example "frames/rgb_0001.jpg". */
  readonly file: string;
  /** ISO 8601 capture time on the node clock. */
  readonly timestamp: string;
  readonly width?: number;
  readonly height?: number;
  readonly format?: string;
  /** Thermal only. Declared by the node; the platform does not verify it. */
  readonly thermal?: {
    readonly unit?: string;
    readonly representation?: "radiometric" | "visualized" | "unknown";
    readonly calibration?: "calibrated" | "uncalibrated" | "unknown";
    readonly emissivity?: number;
  };
}

/**
 * Side-channel telemetry. The platform model has no value fields yet, so these
 * values are shown in the import preview but are not part of the dataset sample.
 */
export interface NodeTelemetry {
  readonly airTemperatureC?: number;
  readonly relativeHumidityPct?: number;
  readonly ambientLux?: number;
  readonly batteryVolts?: number;
  readonly enclosureTemperatureC?: number;
}

export interface NodePayload {
  readonly schemaVersion: typeof NODE_PAYLOAD_SCHEMA_VERSION;
  readonly nodeId: string;
  readonly sessionId: string;
  readonly captureId: string;
  readonly capturedAt: string;
  /** Clockwise from north, relative to the pivot, not a geographic coordinate. */
  readonly pivotAngleDegrees?: number;
  readonly sectorResolution?: SectorResolution;
  readonly sectorId?: string;
  /** Light state during capture, for example "night_led" or "daylight". */
  readonly illumination?: "daylight" | "night_led" | "night_ir" | "unknown";
  readonly frames: {
    readonly rgb?: NodeFrame;
    readonly thermal?: NodeFrame;
  };
  readonly telemetry?: NodeTelemetry;
}

export interface NodePayloadValidationResult {
  readonly isValid: boolean;
  readonly errors: readonly string[];
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isCanonical(value: unknown): value is string {
  return (
    typeof value === "string" && value.length > 0 && value.trim() === value
  );
}

function isPositiveInt(value: unknown): boolean {
  return typeof value === "number" && Number.isInteger(value) && value > 0;
}

function validateFrame(
  frame: unknown,
  modality: NodeFrameModality,
  errors: string[],
): void {
  const path = `frames.${modality}`;
  if (!isRecord(frame)) {
    errors.push(`${path} must be an object`);
    return;
  }
  if (!isCanonical(frame.file)) {
    errors.push(`${path}.file must be a non-empty canonical string`);
  } else if (frame.file.startsWith("/") || frame.file.includes("..")) {
    errors.push(`${path}.file must be a relative path inside the bundle`);
  }
  if (!isValidObservationTimestamp(frame.timestamp)) {
    errors.push(`${path}.timestamp must be a valid ISO 8601 timestamp`);
  }
  for (const key of ["width", "height"] as const) {
    if (frame[key] !== undefined && !isPositiveInt(frame[key])) {
      errors.push(`${path}.${key} must be a positive integer when present`);
    }
  }
  if (frame.format !== undefined && !isCanonical(frame.format)) {
    errors.push(`${path}.format must be a non-empty canonical string`);
  }
  if (frame.thermal !== undefined) {
    if (modality !== "thermal") {
      errors.push(`${path}.thermal is only supported on the thermal frame`);
    } else if (!isRecord(frame.thermal)) {
      errors.push(`${path}.thermal must be an object`);
    } else {
      const t = frame.thermal;
      if (
        t.emissivity !== undefined &&
        (typeof t.emissivity !== "number" ||
          !Number.isFinite(t.emissivity) ||
          t.emissivity <= 0 ||
          t.emissivity > 1)
      ) {
        errors.push(`${path}.thermal.emissivity must be in the range (0, 1]`);
      }
      if (
        t.representation !== undefined &&
        !["radiometric", "visualized", "unknown"].includes(
          String(t.representation),
        )
      ) {
        errors.push(`${path}.thermal.representation is not supported`);
      }
      if (
        t.calibration !== undefined &&
        !["calibrated", "uncalibrated", "unknown"].includes(
          String(t.calibration),
        )
      ) {
        errors.push(`${path}.thermal.calibration is not supported`);
      }
    }
  }
}

/** Structural validation only; it does not assess scientific quality. */
export function validateNodePayload(
  value: unknown,
): NodePayloadValidationResult {
  if (!isRecord(value)) {
    return { isValid: false, errors: ["payload must be an object"] };
  }
  const errors: string[] = [];

  if (value.schemaVersion !== NODE_PAYLOAD_SCHEMA_VERSION) {
    errors.push(`schemaVersion must be ${NODE_PAYLOAD_SCHEMA_VERSION}`);
  }
  for (const key of ["nodeId", "sessionId", "captureId"] as const) {
    if (!isCanonical(value[key])) {
      errors.push(`${key} must be a non-empty canonical string`);
    }
  }
  if (!isValidObservationTimestamp(value.capturedAt)) {
    errors.push("capturedAt must be a valid ISO 8601 timestamp");
  }
  if (
    value.pivotAngleDegrees !== undefined &&
    !isValidPivotAngleDegrees(value.pivotAngleDegrees)
  ) {
    errors.push("pivotAngleDegrees must be in the range [0, 360)");
  }
  if (value.sectorResolution !== undefined) {
    if (value.sectorResolution !== 8 && value.sectorResolution !== 16) {
      errors.push("sectorResolution must be 8 or 16 when present");
    }
    if (value.sectorId === undefined) {
      errors.push("sectorId is required when sectorResolution is present");
    }
  }
  if (value.sectorId !== undefined) {
    if (!isCanonical(value.sectorId)) {
      errors.push("sectorId must be a non-empty canonical string");
    } else if (value.sectorResolution === undefined) {
      errors.push("sectorResolution is required when sectorId is present");
    } else if (
      (value.sectorResolution === 8 || value.sectorResolution === 16) &&
      !isSectorIdCompatibleWithResolution(
        value.sectorId,
        value.sectorResolution,
      )
    ) {
      errors.push("sectorId is not available at the selected resolution");
    }
  }
  if (
    value.illumination !== undefined &&
    !["daylight", "night_led", "night_ir", "unknown"].includes(
      String(value.illumination),
    )
  ) {
    errors.push("illumination is not supported");
  }

  if (!isRecord(value.frames)) {
    errors.push("frames must be an object");
  } else {
    const { rgb, thermal } = value.frames;
    if (rgb === undefined && thermal === undefined) {
      errors.push("frames must contain at least one of rgb or thermal");
    }
    if (rgb !== undefined) validateFrame(rgb, "rgb", errors);
    if (thermal !== undefined) validateFrame(thermal, "thermal", errors);
  }

  if (value.telemetry !== undefined) {
    if (!isRecord(value.telemetry)) {
      errors.push("telemetry must be an object");
    } else {
      for (const [key, val] of Object.entries(value.telemetry)) {
        if (typeof val !== "number" || !Number.isFinite(val)) {
          errors.push(`telemetry.${key} must be a finite number`);
        }
      }
    }
  }

  return { isValid: errors.length === 0, errors };
}
