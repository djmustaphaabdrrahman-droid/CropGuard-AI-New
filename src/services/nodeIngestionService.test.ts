import { describe, expect, it } from "vitest";
import { validateNodePayload } from "../models/NodePayload";
import { experimentModeFor, ingestNodePayload } from "./nodeIngestionService";

const emptyRecords = {
  acquisitionEvents: [],
  acquisitionEventInputs: [],
  sensorInputs: [],
  sampleInputSets: [],
  annotationSets: [],
};

const options = {
  datasetId: "node-import",
  datasetVersion: "0.1.0",
  existingRecords: emptyRecords,
  verifiedFiles: new Set([
    "frames/rgb_0001.jpg",
    "frames/thermal_0001.png",
    "frames/a.jpg",
  ]),
};

function payload(overrides: Record<string, unknown> = {}) {
  return {
    schemaVersion: "cropguard-node-v1",
    nodeId: "node-a",
    sessionId: "session-1",
    captureId: "cap-0001",
    capturedAt: "2026-12-20T05:30:00Z",
    pivotAngleDegrees: 45,
    sectorResolution: 8,
    sectorId: "sector-02",
    illumination: "night_led",
    frames: {
      rgb: {
        file: "frames/rgb_0001.jpg",
        timestamp: "2026-12-20T05:30:01Z",
        width: 4000,
        height: 3000,
        format: "jpeg",
      },
      thermal: {
        file: "frames/thermal_0001.png",
        timestamp: "2026-12-20T05:30:01Z",
        thermal: { representation: "visualized", calibration: "uncalibrated" },
      },
    },
    telemetry: { airTemperatureC: 14.2, relativeHumidityPct: 71 },
    ...overrides,
  };
}

describe("validateNodePayload", () => {
  it("accepts a complete payload", () => {
    expect(validateNodePayload(payload()).isValid).toBe(true);
  });

  it("rejects a wrong schema version and missing frames", () => {
    const result = validateNodePayload(
      payload({ schemaVersion: "v0", frames: {} }),
    );
    expect(result.isValid).toBe(false);
    expect(result.errors.join(" ")).toContain("schemaVersion");
    expect(result.errors.join(" ")).toContain("at least one");
  });

  it("rejects path traversal in frame files", () => {
    const bad = payload({
      frames: { rgb: { file: "../x.jpg", timestamp: "2026-12-20T05:30:01Z" } },
    });
    expect(validateNodePayload(bad).isValid).toBe(false);
  });

  it("rejects an out-of-range angle and a sector without resolution", () => {
    expect(
      validateNodePayload(payload({ pivotAngleDegrees: 360 })).isValid,
    ).toBe(false);
    expect(
      validateNodePayload(payload({ sectorResolution: undefined })).isValid,
    ).toBe(false);
  });

  it("rejects non-numeric telemetry", () => {
    expect(
      validateNodePayload(payload({ telemetry: { airTemperatureC: "hot" } }))
        .isValid,
    ).toBe(false);
  });

  it("rejects non-objects", () => {
    expect(validateNodePayload(null).isValid).toBe(false);
    expect(validateNodePayload([]).isValid).toBe(false);
  });
});

describe("ingestNodePayload", () => {
  it("rejects invalid payloads without assembling", () => {
    const result = ingestNodePayload({ foo: 1 }, options);
    expect(result.status).toBe("rejected");
  });

  it("assembles an rgb+thermal capture with real_sensor provenance", () => {
    const result = ingestNodePayload(payload(), options);
    expect(result.status).toBe("processed");
    if (result.status !== "processed") return;
    expect(result.assembly.status).toBe("assembled");
    if (result.assembly.status !== "assembled") return;
    const { artifacts } = result.assembly;
    expect(artifacts.acquisitionEvent.provenance).toBe("real_sensor");
    expect(artifacts.sensorInputs).toHaveLength(2);
    expect(
      artifacts.sensorInputs.every((i) => i.provenance === "real_sensor"),
    ).toBe(true);
    expect(artifacts.sampleInputSet.experimentMode).toBe("rgb_thermal");
    expect(artifacts.dataset.provenance).toBe("real");
    expect(artifacts.dataset.samples[0].provenance).toBe("real");
  });

  it("blocks frames whose files were not verified by the importer", () => {
    const result = ingestNodePayload(payload(), {
      ...options,
      verifiedFiles: new Set<string>(),
    });
    expect(result.status).toBe("processed");
    if (result.status !== "processed") return;
    expect(result.assembly.status).toBe("blocked");
    expect(
      result.assembly.diagnostics.some(
        (d) => d.code === "required_valid_image_modality_missing",
      ),
    ).toBe(true);
  });

  it("marks only verified frames as valid", () => {
    const result = ingestNodePayload(payload(), options);
    if (
      result.status !== "processed" ||
      result.assembly.status !== "assembled"
    ) {
      throw new Error("expected assembled");
    }
    for (const input of result.assembly.artifacts.sensorInputs) {
      if (input.inputKind === "image_frame") {
        expect(input.validityStatus).toBe("valid");
      }
    }
  });

  it("supports rgb-only captures", () => {
    const p = payload({
      frames: {
        rgb: { file: "frames/a.jpg", timestamp: "2026-12-20T05:30:01Z" },
      },
    });
    expect(experimentModeFor(p as never)).toBe("rgb_only");
    const result = ingestNodePayload(p, options);
    expect(result.status === "processed" && result.assembly.status).toBe(
      "assembled",
    );
  });

  it("does not add telemetry to the dataset", () => {
    const result = ingestNodePayload(payload(), options);
    expect(JSON.stringify(result)).not.toContain("airTemperatureC");
  });

  it("lists bundle files to read", () => {
    const result = ingestNodePayload(payload(), options);
    if (result.status !== "processed") throw new Error("expected processed");
    expect(Object.keys(result.payloadFiles).sort()).toEqual([
      "frames/rgb_0001.jpg",
      "frames/thermal_0001.png",
    ]);
  });
});
