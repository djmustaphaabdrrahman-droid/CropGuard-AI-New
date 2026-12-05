import { describe, expect, it } from "vitest";
import {
  SAMPLE_INPUT_SET_EXPERIMENT_MODES,
  validateSampleInputSet,
} from "./SampleInputSet";

const validInputSet = {
  inputSetId: "input-set-001",
  eventId: "event-001",
  experimentMode: "rgb_only",
  eventInputIds: ["event-input-001"],
} as const;

describe("sample input set contract", () => {
  it("accepts each supported experiment mode", () => {
    expect(SAMPLE_INPUT_SET_EXPERIMENT_MODES).toEqual([
      "rgb_only",
      "thermal_only",
      "rgb_thermal",
    ]);

    for (const experimentMode of SAMPLE_INPUT_SET_EXPERIMENT_MODES) {
      expect(
        validateSampleInputSet({ ...validInputSet, experimentMode }).isValid,
      ).toBe(true);
    }
  });

  it("rejects unsupported experiment modes", () => {
    for (const experimentMode of ["rgb", "thermal", "RGB_only", ""]) {
      expect(
        validateSampleInputSet({ ...validInputSet, experimentMode }).errors,
      ).toContain("experimentMode is not supported");
    }
  });

  it("rejects missing, empty, whitespace-only, or padded identifiers", () => {
    for (const field of ["inputSetId", "eventId"] as const) {
      for (const invalidValue of [
        undefined,
        "",
        "   ",
        ` ${validInputSet[field]}`,
        `${validInputSet[field]} `,
      ]) {
        expect(
          validateSampleInputSet({
            ...validInputSet,
            [field]: invalidValue,
          }).errors,
        ).toContain(`${field} must be a non-empty canonical string`);
      }
    }

    for (const eventInputId of [
      "",
      "   ",
      " event-input-001",
      "event-input-001 ",
    ]) {
      expect(
        validateSampleInputSet({
          ...validInputSet,
          eventInputIds: [eventInputId],
        }).errors,
      ).toContain("eventInputIds[0] must be a non-empty canonical string");
    }
  });

  it("requires a non-empty event-input reference array", () => {
    expect(
      validateSampleInputSet({ ...validInputSet, eventInputIds: [] }).errors,
    ).toContain("eventInputIds must be a non-empty array");
  });

  it("rejects duplicate event-input references", () => {
    expect(
      validateSampleInputSet({
        ...validInputSet,
        eventInputIds: ["event-input-001", "event-input-001"],
      }).errors,
    ).toContain("eventInputIds[1] must be unique");
  });

  it("rejects sparse event-input reference arrays", () => {
    const sparseEventInputIds: string[] = [];
    sparseEventInputIds.length = 2;
    sparseEventInputIds[1] = "event-input-002";

    expect(
      validateSampleInputSet({
        ...validInputSet,
        eventInputIds: sparseEventInputIds,
      }).errors,
    ).toContain("eventInputIds[0] must contain an event input ID");
  });

  it("does not infer synchronization or alignment from rgb_thermal mode", () => {
    const inputSet = {
      ...validInputSet,
      experimentMode: "rgb_thermal",
    };

    expect(validateSampleInputSet(inputSet).isValid).toBe(true);
    expect("synchronizationStatus" in inputSet).toBe(false);
    expect("alignmentStatus" in inputSet).toBe(false);
  });

  it("does not resolve event-input references", () => {
    expect(
      validateSampleInputSet({
        ...validInputSet,
        eventInputIds: ["unresolved-event-input"],
      }).isValid,
    ).toBe(true);
  });
});
