import { describe, expect, it } from "vitest";
import type { AcquisitionEvent } from "./AcquisitionEvent";
import { validateAcquisitionEvent } from "./AcquisitionEvent";

const minimumEvent: AcquisitionEvent = {
  eventId: "event-001",
  acquisitionSessionId: "session-001",
  eventTimestamp: "2026-12-05T12:00:00.000Z",
  provenance: "unknown",
};

describe("acquisition event contract", () => {
  it("accepts an event with only its required context fields", () => {
    expect(validateAcquisitionEvent(minimumEvent)).toEqual({
      isValid: true,
      errors: [],
    });
  });

  it("accepts an optional pivot-relative angle", () => {
    expect(
      validateAcquisitionEvent({ ...minimumEvent, pivotAngleDegrees: 42.5 })
        .isValid,
    ).toBe(true);
    expect(
      validateAcquisitionEvent({ ...minimumEvent, pivotAngleDegrees: 0 })
        .isValid,
    ).toBe(true);
    expect(
      validateAcquisitionEvent({ ...minimumEvent, pivotAngleDegrees: 360 })
        .errors,
    ).toContain("pivotAngleDegrees must be in the range [0, 360)");
  });

  it("accepts a sector with a compatible resolution", () => {
    expect(
      validateAcquisitionEvent({
        ...minimumEvent,
        sectorId: "sector-08",
        sectorResolution: 8,
      }).isValid,
    ).toBe(true);
  });

  it("rejects missing, empty, or non-canonical identifiers", () => {
    expect(validateAcquisitionEvent(undefined).isValid).toBe(false);
    for (const [field, invalidValue] of [
      ["eventId", ""],
      ["eventId", " event-001"],
      ["eventId", "event-001 "],
      ["acquisitionSessionId", ""],
      ["acquisitionSessionId", " session-001"],
      ["acquisitionSessionId", "session-001 "],
    ] as const) {
      expect(
        validateAcquisitionEvent({
          ...minimumEvent,
          [field]: invalidValue,
        }).isValid,
      ).toBe(false);
    }

    expect(
      validateAcquisitionEvent({
        eventId: "event-001",
        eventTimestamp: minimumEvent.eventTimestamp,
        provenance: minimumEvent.provenance,
      }).errors,
    ).toContain("acquisitionSessionId must be a non-empty canonical string");
  });

  it("rejects an invalid event timestamp", () => {
    expect(
      validateAcquisitionEvent({
        ...minimumEvent,
        eventTimestamp: "not-a-timestamp",
      }).errors,
    ).toContain("eventTimestamp must be a valid ISO 8601 timestamp");
  });

  it("requires sector ID and resolution to be provided together", () => {
    expect(
      validateAcquisitionEvent({
        ...minimumEvent,
        sectorId: "sector-01",
      }).errors,
    ).toContain("sectorResolution is required when sectorId is present");
    expect(
      validateAcquisitionEvent({
        ...minimumEvent,
        sectorResolution: 8,
      }).errors,
    ).toContain("sectorId is required when sectorResolution is present");
  });

  it("rejects sector IDs incompatible with their declared resolution", () => {
    expect(
      validateAcquisitionEvent({
        ...minimumEvent,
        sectorId: "sector-16",
        sectorResolution: 8,
      }).errors,
    ).toContain("sectorId is not available at the selected resolution");
  });

  it("rejects sector resolutions outside the supported 8 or 16 values", () => {
    expect(
      validateAcquisitionEvent({
        ...minimumEvent,
        sectorId: "sector-01",
        sectorResolution: 32,
      }).errors,
    ).toContain("sectorResolution must be 8 or 16 when present");
  });

  it("rejects non-canonical sector IDs", () => {
    expect(
      validateAcquisitionEvent({
        ...minimumEvent,
        sectorId: " sector-01",
        sectorResolution: 8,
      }).errors,
    ).toContain("sectorId must be a non-empty canonical string");
  });

  it("rejects unsupported provenance", () => {
    expect(
      validateAcquisitionEvent({
        ...minimumEvent,
        provenance: "generated",
      }).errors,
    ).toContain("provenance is not supported");
  });

  it("does not require or imply input membership or synchronization", () => {
    expect(validateAcquisitionEvent(minimumEvent).isValid).toBe(true);
    expect("sensorInputIds" in minimumEvent).toBe(false);
    expect("synchronizationStatus" in minimumEvent).toBe(false);
  });
});
