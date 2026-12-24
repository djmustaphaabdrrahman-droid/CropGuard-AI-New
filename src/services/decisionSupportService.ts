import type {
  Candidate,
  FieldReport,
  PesticideProduct,
  Recommendation,
  TargetId,
  ThresholdRule,
  ThresholdTable,
} from "../models/DecisionSupport";
import { CROPS, TARGET_IDS } from "../models/DecisionSupport";

/**
 * Indicative starting values so the screen works on day one. They are NOT
 * taken from a validated source: the agronomist must replace them with the
 * thresholds used by the local extension service.
 */
export const PLACEHOLDER_THRESHOLDS: ThresholdTable = {
  septoria: {
    severityPct: 5,
    incidencePct: 20,
    minStage: 30,
    maxStage: 69,
    source: "placeholder",
  },
  yellow_rust: {
    severityPct: 1,
    incidencePct: 5,
    minStage: 30,
    maxStage: 69,
    source: "placeholder",
  },
  brown_rust: {
    severityPct: 5,
    incidencePct: 20,
    minStage: 30,
    maxStage: 69,
    source: "placeholder",
  },
  powdery_mildew: {
    severityPct: 5,
    incidencePct: 20,
    minStage: 30,
    maxStage: 69,
    source: "placeholder",
  },
  fusarium_head_blight: {
    incidencePct: 5,
    minStage: 59,
    maxStage: 69,
    source: "placeholder",
  },
};

export interface ReportValidation {
  readonly isValid: boolean;
  readonly errors: readonly string[];
}

function inRange(v: unknown, min: number, max: number): boolean {
  return typeof v === "number" && Number.isFinite(v) && v >= min && v <= max;
}

export function validateFieldReport(report: FieldReport): ReportValidation {
  const errors: string[] = [];
  if (!report.reportId.trim()) errors.push("reportId");
  if (!CROPS.includes(report.crop)) errors.push("crop");
  if (!TARGET_IDS.includes(report.targetId)) errors.push("targetId");
  if (!inRange(report.growthStage, 0, 99)) errors.push("growthStage");
  if (!inRange(report.incidencePct, 0, 100)) errors.push("incidencePct");
  if (
    report.severityPct !== undefined &&
    !inRange(report.severityPct, 0, 100)
  ) {
    errors.push("severityPct");
  }
  if (
    report.relativeHumidityPct !== undefined &&
    !inRange(report.relativeHumidityPct, 0, 100)
  ) {
    errors.push("relativeHumidityPct");
  }
  if (
    report.daysSinceLastTreatment !== undefined &&
    !inRange(report.daysSinceLastTreatment, 0, 3650)
  ) {
    errors.push("daysSinceLastTreatment");
  }
  if (
    report.areaHa !== undefined &&
    !(report.areaHa > 0 && Number.isFinite(report.areaHa))
  ) {
    errors.push("areaHa");
  }
  return { isValid: errors.length === 0, errors };
}

function reached(
  value: number | undefined,
  limit: number | undefined,
  ratio: number,
): boolean {
  return value !== undefined && limit !== undefined && value >= limit * ratio;
}

function fracOf(product: PesticideProduct): Set<string> {
  return new Set(
    product.actives.flatMap((a) => (a.fracGroup ? [a.fracGroup] : [])),
  );
}

/**
 * Rule-based decision support. It compares the report with thresholds,
 * lists registry products for that crop and target, and shows label doses
 * only for products a person has verified. It never prescribes.
 */
export function evaluateFieldReport(
  report: FieldReport,
  registry: readonly PesticideProduct[],
  thresholds: ThresholdTable = PLACEHOLDER_THRESHOLDS,
): Recommendation {
  const base = {
    reportId: report.reportId,
    requiresAgronomistConfirmation: true as const,
  };
  const validation = validateFieldReport(report);
  if (!validation.isValid) {
    return {
      ...base,
      level: "insufficient_data",
      reasons: validation.errors.map((field) => ({
        code: "invalid_field",
        params: { field },
      })),
      warnings: [],
      candidates: [],
    };
  }

  const rule: ThresholdRule = thresholds[report.targetId as TargetId];
  const reasons: { code: string; params?: Record<string, string | number> }[] =
    [];
  const warnings: { code: string; params?: Record<string, string | number> }[] =
    [];
  if (rule.source === "placeholder")
    warnings.push({ code: "placeholder_threshold" });

  if (
    report.growthStage < rule.minStage ||
    report.growthStage > rule.maxStage
  ) {
    return {
      ...base,
      level: "no_action",
      reasons: [
        {
          code: "outside_stage_window",
          params: {
            stage: report.growthStage,
            min: rule.minStage,
            max: rule.maxStage,
          },
        },
      ],
      warnings,
      candidates: [],
      thresholdUsed: rule,
    };
  }

  const hit =
    reached(report.severityPct, rule.severityPct, 1) ||
    reached(report.incidencePct, rule.incidencePct, 1);
  const near =
    reached(report.severityPct, rule.severityPct, 0.5) ||
    reached(report.incidencePct, rule.incidencePct, 0.5);

  if (
    rule.severityPct !== undefined &&
    report.severityPct === undefined &&
    rule.incidencePct === undefined
  ) {
    return {
      ...base,
      level: "insufficient_data",
      reasons: [{ code: "severity_required" }],
      warnings,
      candidates: [],
      thresholdUsed: rule,
    };
  }

  if (
    report.relativeHumidityPct !== undefined &&
    report.relativeHumidityPct >= 80
  ) {
    reasons.push({
      code: "humid_conditions",
      params: { rh: report.relativeHumidityPct },
    });
  }

  if (!hit) {
    reasons.unshift({
      code: near ? "near_threshold" : "below_threshold",
      params: {
        incidence: report.incidencePct,
        severity: report.severityPct ?? -1,
      },
    });
    return {
      ...base,
      level: near ? "monitor" : "no_action",
      reasons,
      warnings,
      candidates: [],
      thresholdUsed: rule,
    };
  }

  reasons.unshift({
    code: "threshold_reached",
    params: {
      incidence: report.incidencePct,
      severity: report.severityPct ?? -1,
    },
  });

  const matching = registry.filter(
    (p) => p.crops.includes(report.crop) && p.targets.includes(report.targetId),
  );
  const candidates: Candidate[] = matching.map((product) => {
    const usable =
      product.verified &&
      product.label !== undefined &&
      (product.label.latestGrowthStage === undefined ||
        report.growthStage <= product.label.latestGrowthStage);
    if (!usable || !product.label) return { product };
    const totalProduct =
      report.areaHa !== undefined
        ? {
            amount:
              Math.round(product.label.doseValue * report.areaHa * 100) / 100,
            unit:
              product.label.doseUnit === "l/ha"
                ? ("l" as const)
                : ("kg" as const),
          }
        : undefined;
    return {
      product,
      dose: product.label,
      ...(totalProduct ? { totalProduct } : {}),
    };
  });

  if (candidates.length === 0) {
    warnings.push({ code: "no_registered_product" });
  }
  if (candidates.some((c) => !c.dose))
    warnings.push({ code: "dose_not_verified" });
  if (
    candidates.some(
      (c) =>
        c.product.verified &&
        c.product.label?.latestGrowthStage !== undefined &&
        report.growthStage > c.product.label.latestGrowthStage,
    )
  ) {
    warnings.push({ code: "stage_beyond_label" });
  }

  const last = new Set(report.lastFracGroups ?? []);
  if (
    last.size > 0 &&
    candidates.length > 0 &&
    candidates.every((c) => [...fracOf(c.product)].some((g) => last.has(g)))
  ) {
    warnings.push({ code: "same_mode_of_action" });
  } else if (
    candidates.length > 0 &&
    candidates.every(
      (c) =>
        fracOf(c.product).size > 0 &&
        [...fracOf(c.product)].every((g) => g === "3"),
    )
  ) {
    warnings.push({ code: "only_single_mode_of_action" });
  }
  if (
    report.daysSinceLastTreatment !== undefined &&
    report.daysSinceLastTreatment < 14
  ) {
    warnings.push({
      code: "recent_treatment",
      params: { days: report.daysSinceLastTreatment },
    });
  }
  warnings.push({ code: "check_label_and_inpv" });

  return {
    ...base,
    level: "consider_treatment",
    reasons,
    warnings,
    candidates,
    thresholdUsed: rule,
  };
}

export interface RegistryParseResult {
  readonly products: readonly PesticideProduct[];
  readonly errors: readonly string[];
}

/** Structural check of a registry file the agronomist loads. It cannot check the values against the label. */
export function parseRegistry(value: unknown): RegistryParseResult {
  if (!Array.isArray(value)) {
    return { products: [], errors: ["registry must be an array"] };
  }
  const errors: string[] = [];
  const products: PesticideProduct[] = [];
  value.forEach((raw, i) => {
    const p = raw as Partial<PesticideProduct> | null;
    const at = `[${i}]`;
    if (!p || typeof p !== "object") {
      errors.push(`${at} must be an object`);
      return;
    }
    if (!p.productId || !p.commercialName)
      errors.push(`${at} productId and commercialName are required`);
    if (!Array.isArray(p.actives) || p.actives.length === 0) {
      errors.push(`${at} actives must be a non-empty array`);
    } else if (
      p.actives.some(
        (a) =>
          !a.name ||
          !(typeof a.concentration === "number" && a.concentration > 0),
      )
    ) {
      errors.push(
        `${at} each active needs a name and a positive concentration`,
      );
    }
    if (!Array.isArray(p.crops) || p.crops.some((c) => !CROPS.includes(c)))
      errors.push(`${at} crops invalid`);
    if (
      !Array.isArray(p.targets) ||
      p.targets.some((t) => !TARGET_IDS.includes(t))
    ) {
      errors.push(`${at} targets invalid`);
    }
    if (p.verified === true) {
      if (!p.label || !(p.label.doseValue > 0))
        errors.push(`${at} verified product needs label.doseValue`);
      if (!p.verifiedBy || !p.verifiedAgainst)
        errors.push(
          `${at} verified product needs verifiedBy and verifiedAgainst`,
        );
    }
    if (errors.length === 0 || !errors.some((e) => e.startsWith(at))) {
      products.push(p as PesticideProduct);
    }
  });
  return { products: errors.length === 0 ? products : [], errors };
}
