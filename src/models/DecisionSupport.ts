export const CROPS = ["durum_wheat", "bread_wheat", "barley"] as const;
export type Crop = (typeof CROPS)[number];

export const TARGET_IDS = [
  "septoria",
  "yellow_rust",
  "brown_rust",
  "powdery_mildew",
  "fusarium_head_blight",
] as const;
export type TargetId = (typeof TARGET_IDS)[number];

/** One field observation entered by the agronomist (or later taken from a node import). */
export interface FieldReport {
  readonly reportId: string;
  readonly crop: Crop;
  /** Zadoks decimal growth stage, 0 to 99. */
  readonly growthStage: number;
  readonly targetId: TargetId;
  /** Share of inspected plants or leaves affected, 0 to 100. */
  readonly incidencePct: number;
  /** Share of leaf area affected on the inspected leaf layer, 0 to 100. */
  readonly severityPct?: number;
  readonly relativeHumidityPct?: number;
  readonly daysSinceLastTreatment?: number;
  /** FRAC codes of the last fungicide applied, for example ["3"]. */
  readonly lastFracGroups?: readonly string[];
  readonly areaHa?: number;
}

export interface ActiveIngredient {
  readonly name: string;
  readonly concentration: number;
  readonly unit: "g/l" | "g/kg";
  readonly fracGroup?: string;
}

export interface ProductLabel {
  readonly doseValue: number;
  readonly doseUnit: "l/ha" | "kg/ha";
  readonly maxApplications?: number;
  readonly preHarvestIntervalDays?: number;
  /** Latest growth stage at which the label allows application. */
  readonly latestGrowthStage?: number;
}

export interface PesticideProduct {
  readonly productId: string;
  readonly commercialName: string;
  readonly homologationNumber?: string;
  readonly formulation: string;
  readonly actives: readonly ActiveIngredient[];
  readonly crops: readonly Crop[];
  readonly targets: readonly TargetId[];
  /** Label data. Shown only when `verified` is true. */
  readonly label?: ProductLabel;
  /** True only after a person checked every field against the Algerian label or INPV index. */
  readonly verified: boolean;
  readonly verifiedBy?: string;
  readonly verifiedAgainst?: string;
  readonly notes?: string;
}

export interface ThresholdRule {
  /** Treatment is considered when severity or incidence reaches these values. */
  readonly severityPct?: number;
  readonly incidencePct?: number;
  readonly minStage: number;
  readonly maxStage: number;
  /** Where the number comes from. "placeholder" means: set by the agronomist. */
  readonly source: string;
}

export type ThresholdTable = Readonly<Record<TargetId, ThresholdRule>>;

export type RecommendationLevel =
  "insufficient_data" | "no_action" | "monitor" | "consider_treatment";

export interface Candidate {
  readonly product: PesticideProduct;
  /** Present only for verified products with label data. */
  readonly dose?: ProductLabel;
  readonly totalProduct?: {
    readonly amount: number;
    readonly unit: "l" | "kg";
  };
}

export interface Recommendation {
  readonly reportId: string;
  readonly level: RecommendationLevel;
  /** Codes translated by the UI; params fill the placeholders. */
  readonly reasons: readonly {
    code: string;
    params?: Record<string, string | number>;
  }[];
  readonly warnings: readonly {
    code: string;
    params?: Record<string, string | number>;
  }[];
  readonly candidates: readonly Candidate[];
  readonly thresholdUsed?: ThresholdRule;
  /** Always true: the engine never decides, the agronomist does. */
  readonly requiresAgronomistConfirmation: true;
}
