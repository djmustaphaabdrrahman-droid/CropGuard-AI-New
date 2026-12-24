import { describe, expect, it } from "vitest";
import type { FieldReport, PesticideProduct } from "../models/DecisionSupport";
import { STARTER_REGISTRY } from "../data/pesticideRegistry";
import {
  PLACEHOLDER_THRESHOLDS,
  evaluateFieldReport,
  validateFieldReport,
} from "./decisionSupportService";

function report(o: Partial<FieldReport> = {}): FieldReport {
  return {
    reportId: "r1",
    crop: "durum_wheat",
    growthStage: 39,
    targetId: "septoria",
    incidencePct: 40,
    severityPct: 8,
    ...o,
  };
}

const verified: PesticideProduct = {
  productId: "x",
  commercialName: "TESTPRODUCT",
  formulation: "EC",
  actives: [{ name: "a", concentration: 100, unit: "g/l", fracGroup: "7" }],
  crops: ["durum_wheat"],
  targets: ["septoria"],
  label: { doseValue: 0.5, doseUnit: "l/ha", latestGrowthStage: 61 },
  verified: true,
  verifiedBy: "tester",
  verifiedAgainst: "label",
};

describe("evaluateFieldReport", () => {
  it("always requires the agronomist's confirmation", () => {
    expect(
      evaluateFieldReport(report(), STARTER_REGISTRY)
        .requiresAgronomistConfirmation,
    ).toBe(true);
  });

  it("returns insufficient_data for invalid input", () => {
    const r = evaluateFieldReport(
      report({ incidencePct: 140 }),
      STARTER_REGISTRY,
    );
    expect(r.level).toBe("insufficient_data");
    expect(r.candidates).toHaveLength(0);
  });

  it("recommends no action below the threshold", () => {
    const r = evaluateFieldReport(
      report({ incidencePct: 2, severityPct: 0.5 }),
      STARTER_REGISTRY,
    );
    expect(r.level).toBe("no_action");
    expect(r.candidates).toHaveLength(0);
  });

  it("says monitor near the threshold", () => {
    const r = evaluateFieldReport(
      report({ incidencePct: 11, severityPct: 1 }),
      STARTER_REGISTRY,
    );
    expect(r.level).toBe("monitor");
  });

  it("does nothing outside the stage window", () => {
    const r = evaluateFieldReport(
      report({ growthStage: 80 }),
      STARTER_REGISTRY,
    );
    expect(r.level).toBe("no_action");
    expect(r.reasons[0].code).toBe("outside_stage_window");
  });

  it("lists starter products but hides doses while unverified", () => {
    const r = evaluateFieldReport(report(), STARTER_REGISTRY);
    expect(r.level).toBe("consider_treatment");
    expect(r.candidates.map((c) => c.product.commercialName)).toContain("OPUS");
    expect(r.candidates.every((c) => c.dose === undefined)).toBe(true);
    expect(r.warnings.map((w) => w.code)).toContain("dose_not_verified");
    expect(r.warnings.map((w) => w.code)).toContain(
      "only_single_mode_of_action",
    );
  });

  it("shows dose and total only for a verified product", () => {
    const r = evaluateFieldReport(report({ areaHa: 12 }), [verified]);
    expect(r.candidates[0].dose?.doseValue).toBe(0.5);
    expect(r.candidates[0].totalProduct).toEqual({ amount: 6, unit: "l" });
  });

  it("withholds the dose beyond the label's latest growth stage", () => {
    const r = evaluateFieldReport(report({ growthStage: 65 }), [verified]);
    expect(r.candidates[0].dose).toBeUndefined();
    expect(r.warnings.map((w) => w.code)).toContain("stage_beyond_label");
  });

  it("warns when the same mode of action was used last", () => {
    const r = evaluateFieldReport(report({ lastFracGroups: ["7"] }), [
      verified,
    ]);
    expect(r.warnings.map((w) => w.code)).toContain("same_mode_of_action");
  });

  it("warns that no registered product exists for the target", () => {
    const r = evaluateFieldReport(
      report({
        targetId: "fusarium_head_blight",
        growthStage: 62,
        incidencePct: 9,
      }),
      [verified],
    );
    expect(r.candidates).toHaveLength(0);
    expect(r.warnings.map((w) => w.code)).toContain("no_registered_product");
  });

  it("flags placeholder thresholds", () => {
    const r = evaluateFieldReport(
      report(),
      STARTER_REGISTRY,
      PLACEHOLDER_THRESHOLDS,
    );
    expect(r.warnings.map((w) => w.code)).toContain("placeholder_threshold");
  });
});

describe("validateFieldReport", () => {
  it("rejects bad stage and area", () => {
    expect(validateFieldReport(report({ growthStage: 120 })).errors).toContain(
      "growthStage",
    );
    expect(validateFieldReport(report({ areaHa: 0 })).errors).toContain(
      "areaHa",
    );
  });
});

import { parseRegistry } from "./decisionSupportService";

describe("parseRegistry", () => {
  it("accepts the starter registry", () => {
    expect(
      parseRegistry(JSON.parse(JSON.stringify(STARTER_REGISTRY))).errors,
    ).toEqual([]);
  });
  it("rejects a verified product without label data or checker", () => {
    const bad = [{ ...STARTER_REGISTRY[0], verified: true }];
    const r = parseRegistry(bad);
    expect(r.errors.length).toBeGreaterThan(0);
    expect(r.products).toHaveLength(0);
  });
  it("rejects non-arrays", () => {
    expect(parseRegistry({}).errors).toHaveLength(1);
  });
});
