import { describe, expect, it } from "vitest";
import { OBSERVATION_PROVENANCE_VALUES } from "./Observation";
import {
  validateImageFrameInput,
  validateSensorInput,
  validateSensorSampleInput,
} from "./SensorInput";
import type { ImageFrameInput } from "./SensorInput";

const rgbFrame: ImageFrameInput = {
  inputKind: "image_frame",
  inputId: "input-rgb-01",
  modality: "rgb",
  availabilityStatus: "received",
  validityStatus: "valid",
  provenance: "unknown",
  timestamp: "2026-12-03T12:00:00.000Z",
};

describe("sensor input contracts", () => {
  it("accepts RGB image metadata with optional frame fields omitted", () => {
    expect(validateImageFrameInput(rgbFrame, 8).isValid).toBe(true);
    expect("imageWidth" in rgbFrame).toBe(false);
    expect("payloadReference" in rgbFrame).toBe(false);
    expect("pivotAngleDegrees" in rgbFrame).toBe(false);
    expect("sectorId" in rgbFrame).toBe(false);
  });

  it("accepts UV metadata as an optional image modality", () => {
    expect(
      validateImageFrameInput(
        { ...rgbFrame, inputId: "input-uv-01", modality: "uv" },
        8,
      ).isValid,
    ).toBe(true);
  });

  it("preserves thermal units, declared format, and opaque payload references", () => {
    const declaredUnit = "vendor-radiometric-unit";
    const payloadReference = "opaque:provider/reference";
    const thermalFrame: ImageFrameInput = {
      ...rgbFrame,
      inputId: "input-thermal-01",
      modality: "thermal",
      declaredUnit,
      declaredEncoding: "vendor-encoding-v2",
      declaredFormat: "vendor-frame",
      imageWidth: 640,
      imageHeight: 480,
      payloadReference,
    };

    expect(validateImageFrameInput(thermalFrame, 8).isValid).toBe(true);
    expect(thermalFrame.declaredUnit).toBe(declaredUnit);
    expect(thermalFrame.payloadReference).toBe(payloadReference);
  });

  it("accepts radiometric and visualized thermal representations", () => {
    const thermalFrame = {
      ...rgbFrame,
      inputId: "input-thermal-representation",
      modality: "thermal",
    };

    expect(
      validateImageFrameInput(
        { ...thermalFrame, thermalRepresentation: "radiometric" },
        8,
      ).isValid,
    ).toBe(true);
    expect(
      validateImageFrameInput(
        { ...thermalFrame, thermalRepresentation: "visualized" },
        8,
      ).isValid,
    ).toBe(true);
  });

  it("allows unknown or absent thermal representation metadata", () => {
    const thermalFrame = {
      ...rgbFrame,
      inputId: "input-thermal-unknown",
      modality: "thermal",
    };

    expect(validateImageFrameInput(thermalFrame, 8).isValid).toBe(true);
    expect(
      validateImageFrameInput(
        { ...thermalFrame, thermalRepresentation: "unknown" },
        8,
      ).isValid,
    ).toBe(true);
  });

  it("accepts each declared thermal calibration status without verification claims", () => {
    const thermalFrame = {
      ...rgbFrame,
      inputId: "input-thermal-calibration",
      modality: "thermal",
    };

    for (const calibrationStatus of ["calibrated", "uncalibrated", "unknown"]) {
      expect(
        validateImageFrameInput({ ...thermalFrame, calibrationStatus }, 8)
          .isValid,
      ).toBe(true);
    }
  });

  it("accepts declared emissivity boundaries without supplying a default", () => {
    const thermalFrame = {
      ...rgbFrame,
      inputId: "input-thermal-emissivity",
      modality: "thermal",
    };

    expect(validateImageFrameInput(thermalFrame, 8).isValid).toBe(true);
    expect(
      validateImageFrameInput(
        { ...thermalFrame, emissivity: Number.MIN_VALUE },
        8,
      ).isValid,
    ).toBe(true);
    expect(
      validateImageFrameInput({ ...thermalFrame, emissivity: 1 }, 8).isValid,
    ).toBe(true);
  });

  it("rejects non-finite or out-of-range emissivity values", () => {
    const thermalFrame = {
      ...rgbFrame,
      inputId: "input-thermal-invalid-emissivity",
      modality: "thermal",
    };

    for (const emissivity of [
      0,
      -0.1,
      1.01,
      Number.NaN,
      Number.POSITIVE_INFINITY,
    ]) {
      expect(
        validateImageFrameInput({ ...thermalFrame, emissivity }, 8).errors,
      ).toContain("emissivity must be a finite number in the range (0, 1]");
    }
  });

  it("keeps thermal-specific metadata out of RGB inputs", () => {
    expect(validateImageFrameInput(rgbFrame, 8).isValid).toBe(true);
    expect(
      validateImageFrameInput(
        { ...rgbFrame, thermalRepresentation: "radiometric" },
        8,
      ).errors,
    ).toContain(
      "thermalRepresentation is only supported for thermal image frames",
    );
  });

  it("accepts a separate scalar or time-series sensor sample contract", () => {
    expect(
      validateSensorSampleInput(
        {
          inputKind: "sensor_sample",
          inputId: "sample-input-01",
          modality: "position",
          availabilityStatus: "received",
          validityStatus: "unassessed",
          provenance: "manual",
          timestamp: "2026-12-03T12:00:00.000Z",
          payloadReference: "opaque:sample-reference",
        },
        16,
      ).isValid,
    ).toBe(true);
  });

  it("distinguishes received validity from unavailable and missing input", () => {
    expect(
      validateImageFrameInput({ ...rgbFrame, validityStatus: "invalid" }, 8)
        .isValid,
    ).toBe(true);
    expect(
      validateImageFrameInput(
        {
          inputKind: "image_frame",
          inputId: "input-unavailable",
          modality: "thermal",
          availabilityStatus: "unavailable",
          provenance: "unknown",
        },
        8,
      ).isValid,
    ).toBe(true);
    expect(
      validateImageFrameInput(
        {
          inputKind: "image_frame",
          inputId: "input-missing",
          modality: "rgb",
          availabilityStatus: "missing",
          provenance: "unknown",
        },
        8,
      ).isValid,
    ).toBe(true);
    expect(
      validateImageFrameInput(
        {
          inputKind: "image_frame",
          inputId: "input-missing-with-validity",
          modality: "rgb",
          availabilityStatus: "missing",
          validityStatus: "valid",
          provenance: "unknown",
        },
        8,
      ).errors,
    ).toContain("validityStatus only applies to received input");
  });

  it("rejects malformed timestamps and invalid image dimensions", () => {
    expect(
      validateImageFrameInput({ ...rgbFrame, timestamp: "not-a-timestamp" }, 8)
        .errors,
    ).toContain("timestamp must be a valid ISO 8601 timestamp when received");

    const invalidDimensions = validateImageFrameInput(
      {
        ...rgbFrame,
        imageWidth: 0,
        imageHeight: 240.5,
      },
      8,
    );
    expect(invalidDimensions.isValid).toBe(false);
    expect(invalidDimensions.errors).toContain(
      "imageWidth must be a positive integer when present",
    );
    expect(invalidDimensions.errors).toContain(
      "imageHeight must be a positive integer when present",
    );
  });

  it("rejects unsupported modalities and empty declared values", () => {
    expect(
      validateSensorInput({ ...rgbFrame, modality: "visible-light" }, 8).errors,
    ).toContain("modality is not supported for image frame input");
    expect(
      validateImageFrameInput({ ...rgbFrame, declaredEncoding: "" }, 8).errors,
    ).toContain("declaredEncoding must be a non-empty string when present");
  });

  it("reuses observation provenance values and rejects unknown provenance", () => {
    for (const provenance of OBSERVATION_PROVENANCE_VALUES) {
      expect(
        validateImageFrameInput({ ...rgbFrame, provenance }, 8).isValid,
      ).toBe(true);
    }

    expect(
      validateImageFrameInput({ ...rgbFrame, provenance: "unverified" }, 8)
        .errors,
    ).toContain("provenance is not supported");
  });

  it("validates optional spatial metadata without inferring sector association", () => {
    expect(validateImageFrameInput(rgbFrame, 8).isValid).toBe(true);
    expect(
      validateImageFrameInput({ ...rgbFrame, pivotAngleDegrees: 45 }, 8)
        .isValid,
    ).toBe(true);
    expect(
      validateImageFrameInput({ ...rgbFrame, sectorId: "sector-08" }, 8)
        .isValid,
    ).toBe(true);
    expect(
      validateImageFrameInput({ ...rgbFrame, sectorId: "sector-16" }, 8).errors,
    ).toContain("sectorId is not available at the selected resolution");
    expect(
      validateImageFrameInput({ ...rgbFrame, sectorId: "sector-16" }, 16)
        .isValid,
    ).toBe(true);
    expect(
      validateImageFrameInput({ ...rgbFrame, pivotAngleDegrees: 360 }, 8)
        .errors,
    ).toContain("pivotAngleDegrees must be in the range [0, 360)");
  });
});
