export type SectorResolution = 8 | 16;
export type SectorId = string;

export interface SectorDefinition {
  readonly id: SectorId;
  readonly number: number;
  readonly startAngleDegrees: number;
  readonly endAngleDegrees: number;
}

export function getSectorAngleDegrees(resolution: SectorResolution): number {
  return 360 / resolution;
}

export function createSectorDefinitions(
  resolution: SectorResolution,
): SectorDefinition[] {
  const angleDegrees = getSectorAngleDegrees(resolution);

  return Array.from({ length: resolution }, (_, index) => {
    const number = index + 1;
    return {
      id: `sector-${String(number).padStart(2, "0")}`,
      number,
      startAngleDegrees: index * angleDegrees,
      endAngleDegrees: (index + 1) * angleDegrees,
    };
  });
}

export function isSectorIdCompatibleWithResolution(
  sectorId: SectorId,
  resolution: SectorResolution,
): boolean {
  return createSectorDefinitions(resolution).some(
    (sector) => sector.id === sectorId,
  );
}

export function clampSectorNumber(
  sectorNumber: number,
  resolution: SectorResolution,
): number {
  return Math.min(Math.max(1, sectorNumber), resolution);
}
