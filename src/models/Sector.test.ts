import { describe, expect, it } from "vitest";
import {
  clampSectorNumber,
  createSectorDefinitions,
  getSectorAngleDegrees,
} from "./Sector";

describe("sector model", () => {
  it("creates eight sectors with 45-degree clockwise ranges from north", () => {
    const sectors = createSectorDefinitions(8);

    expect(sectors).toHaveLength(8);
    expect(getSectorAngleDegrees(8)).toBe(45);
    expect(sectors[0]).toEqual({
      id: "sector-01",
      number: 1,
      startAngleDegrees: 0,
      endAngleDegrees: 45,
    });
    expect(sectors[7]).toEqual({
      id: "sector-08",
      number: 8,
      startAngleDegrees: 315,
      endAngleDegrees: 360,
    });
  });

  it("creates sixteen sectors with 22.5-degree clockwise ranges from north", () => {
    const sectors = createSectorDefinitions(16);

    expect(sectors).toHaveLength(16);
    expect(getSectorAngleDegrees(16)).toBe(22.5);
    expect(sectors[1]).toEqual({
      id: "sector-02",
      number: 2,
      startAngleDegrees: 22.5,
      endAngleDegrees: 45,
    });
    expect(sectors[15]).toEqual({
      id: "sector-16",
      number: 16,
      startAngleDegrees: 337.5,
      endAngleDegrees: 360,
    });
  });

  it("keeps a valid selected sector when resolution changes", () => {
    expect(clampSectorNumber(5, 16)).toBe(5);
    expect(clampSectorNumber(16, 8)).toBe(8);
    expect(clampSectorNumber(0, 8)).toBe(1);
  });
});
