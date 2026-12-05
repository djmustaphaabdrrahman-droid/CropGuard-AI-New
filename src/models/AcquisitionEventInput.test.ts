import { describe, expect, it } from "vitest";
import type { AcquisitionEventInput } from "./AcquisitionEventInput";
import { validateAcquisitionEventInput } from "./AcquisitionEventInput";

const validAssociation: AcquisitionEventInput = {
  eventInputId: "event-input-001",
  eventId: "event-001",
  inputId: "input-001",
};

describe("acquisition event input association contract", () => {
  it("accepts a valid association", () => {
    expect(validateAcquisitionEventInput(validAssociation)).toEqual({
      isValid: true,
      errors: [],
    });
  });

  it("rejects each missing identifier", () => {
    const missingIdentifiers = [
      { eventId: validAssociation.eventId, inputId: validAssociation.inputId },
      {
        eventInputId: validAssociation.eventInputId,
        inputId: validAssociation.inputId,
      },
      {
        eventInputId: validAssociation.eventInputId,
        eventId: validAssociation.eventId,
      },
    ];

    for (const association of missingIdentifiers) {
      expect(validateAcquisitionEventInput(association).isValid).toBe(false);
    }
  });

  it("rejects empty, whitespace-only, or padded identifiers independently", () => {
    for (const field of ["eventInputId", "eventId", "inputId"] as const) {
      for (const invalidValue of [
        "",
        "   ",
        ` ${validAssociation[field]}`,
        `${validAssociation[field]} `,
      ]) {
        expect(
          validateAcquisitionEventInput({
            ...validAssociation,
            [field]: invalidValue,
          }).errors,
        ).toContain(`${field} must be a non-empty canonical string`);
      }
    }
  });

  it("does not imply synchronization or copy sensor-input metadata", () => {
    expect(Object.keys(validAssociation)).toEqual([
      "eventInputId",
      "eventId",
      "inputId",
    ]);
    expect("synchronizationStatus" in validAssociation).toBe(false);
    expect("payloadReference" in validAssociation).toBe(false);
    expect("modality" in validAssociation).toBe(false);
    expect("timestamp" in validAssociation).toBe(false);
  });

  it("accepts unknown properties as existing model validators do", () => {
    expect(
      validateAcquisitionEventInput({
        ...validAssociation,
        extraProperty: "ignored",
      }).isValid,
    ).toBe(true);
  });

  it("does not claim that referenced events or inputs exist", () => {
    expect(
      validateAcquisitionEventInput({
        ...validAssociation,
        eventId: "unresolved-event",
        inputId: "unresolved-input",
      }).isValid,
    ).toBe(true);
  });
});
