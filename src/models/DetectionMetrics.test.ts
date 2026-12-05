import { describe, expect, it } from "vitest";
import {
  validateDetectionCounts,
  validateDetectionMatchingProtocol,
  validateDetectionMetrics,
  validateMetricState,
} from "./DetectionMetrics";
import type { DetectionMetrics, MetricState } from "./DetectionMetrics";

const validProtocol = {
  matchingPolicyId: "declared-policy",
  matchingPolicyVersion: "policy-version",
  iouThreshold: 0.5,
  matchingMode: "class_aware" as const,
  duplicatePredictionPolicyId: "declared-duplicate-policy",
};

const validMetrics: DetectionMetrics = {
  evaluationId: "evaluation-01",
  counts: {
    truePositives: 0,
    falsePositives: 2,
    falseNegatives: 1,
  },
  precision: { status: "calculated", value: 0 },
  recall: { status: "calculated", value: 1 },
  f1Score: { status: "not_calculated" },
  matchingProtocol: validProtocol,
};

describe("detection metrics contracts", () => {
  it("accepts a valid contract and non-empty evaluation identifier", () => {
    expect(validateDetectionMetrics(validMetrics).isValid).toBe(true);
    expect(
      validateDetectionMetrics({
        ...validMetrics,
        evaluationId: "",
      }).errors,
    ).toContain("evaluationId is required");
    expect(
      validateDetectionMetrics({
        ...validMetrics,
        evaluationId: " ",
      }).errors,
    ).toContain("evaluationId is required");
  });

  it("accepts zero and positive integer detection counts", () => {
    expect(
      validateDetectionCounts({
        truePositives: 0,
        falsePositives: 0,
        falseNegatives: 0,
      }).isValid,
    ).toBe(true);
    expect(
      validateDetectionCounts({
        truePositives: 3,
        falsePositives: 2,
        falseNegatives: 1,
      }).isValid,
    ).toBe(true);
  });

  it("rejects negative, fractional, NaN, and infinite detection counts", () => {
    const invalidCounts = [
      -1,
      0.5,
      Number.NaN,
      Number.POSITIVE_INFINITY,
      Number.NEGATIVE_INFINITY,
    ];

    for (const count of invalidCounts) {
      expect(
        validateDetectionCounts({
          truePositives: count,
          falsePositives: 0,
          falseNegatives: 0,
        }).errors,
      ).toContain("truePositives must be a non-negative integer");
    }
  });

  it("accepts calculated metric values at both boundaries", () => {
    expect(
      validateMetricState({ status: "calculated", value: 0 }).isValid,
    ).toBe(true);
    expect(
      validateMetricState({ status: "calculated", value: 1 }).isValid,
    ).toBe(true);
  });

  it("rejects out-of-range and non-finite calculated metric values", () => {
    for (const value of [
      -0.01,
      1.01,
      Number.NaN,
      Number.POSITIVE_INFINITY,
      Number.NEGATIVE_INFINITY,
    ]) {
      expect(
        validateMetricState({ status: "calculated", value }).errors,
      ).toContain("value must be a finite number in the range [0, 1]");
    }
  });

  it("accepts all four metric states with their required fields", () => {
    const states: MetricState[] = [
      { status: "calculated", value: 0.75 },
      { status: "undefined", reason: "Denominator is zero" },
      { status: "not_calculated" },
      { status: "unavailable", reason: "Evaluation was incomplete" },
    ];

    for (const state of states) {
      expect(validateMetricState(state).isValid).toBe(true);
    }
  });

  it("requires non-empty reasons for undefined and unavailable metrics", () => {
    for (const status of ["undefined", "unavailable"] as const) {
      expect(validateMetricState({ status }).errors).toContain(
        `reason is required and must be non-empty when ${status}`,
      );
      expect(validateMetricState({ status, reason: "" }).errors).toContain(
        `reason is required and must be non-empty when ${status}`,
      );
      expect(validateMetricState({ status, reason: " " }).isValid).toBe(false);
    }
  });

  it("rejects contradictory metric state fields", () => {
    expect(
      validateMetricState({
        status: "calculated",
        value: 0.4,
        reason: "Unexpected",
      }).errors,
    ).toContain("reason is not allowed for a calculated metric");
    expect(
      validateMetricState({
        status: "undefined",
        reason: "Undefined",
        value: 0,
      }).errors,
    ).toContain("value is not allowed when metric status is undefined");
    expect(
      validateMetricState({
        status: "unavailable",
        reason: "Unavailable",
        value: 0,
      }).errors,
    ).toContain("value is not allowed when metric status is unavailable");
    expect(
      validateMetricState({
        status: "not_calculated",
        value: 0,
      }).errors,
    ).toContain("value is not allowed when metric status is not_calculated");
    expect(
      validateMetricState({
        status: "not_calculated",
        reason: "Unexpected",
      }).errors,
    ).toContain("reason is not allowed when metric status is not_calculated");
  });

  it("requires a supported metric state", () => {
    expect(validateMetricState({ status: "pending" }).errors).toContain(
      "metric status is not supported",
    );
  });

  it("validates the explicit matching protocol", () => {
    expect(validateDetectionMatchingProtocol(validProtocol).isValid).toBe(true);
    expect(
      validateDetectionMatchingProtocol({
        ...validProtocol,
        matchingPolicyId: "",
      }).errors,
    ).toContain("matchingPolicyId is required");
    expect(
      validateDetectionMatchingProtocol({
        ...validProtocol,
        matchingPolicyVersion: " ",
      }).errors,
    ).toContain("matchingPolicyVersion is required");
    expect(
      validateDetectionMatchingProtocol({
        ...validProtocol,
        duplicatePredictionPolicyId: "",
      }).errors,
    ).toContain("duplicatePredictionPolicyId is required");
    expect(
      validateDetectionMatchingProtocol({
        ...validProtocol,
        matchingMode: undefined,
      }).errors,
    ).toContain("matchingMode is not supported");
  });

  it("accepts IoU thresholds at 0 and 1, and rejects invalid thresholds", () => {
    expect(
      validateDetectionMatchingProtocol({
        ...validProtocol,
        iouThreshold: 0,
      }).isValid,
    ).toBe(true);
    expect(
      validateDetectionMatchingProtocol({
        ...validProtocol,
        iouThreshold: 1,
      }).isValid,
    ).toBe(true);

    for (const iouThreshold of [
      -0.01,
      1.01,
      Number.NaN,
      Number.POSITIVE_INFINITY,
      Number.NEGATIVE_INFINITY,
    ]) {
      expect(
        validateDetectionMatchingProtocol({
          ...validProtocol,
          iouThreshold,
        }).errors,
      ).toContain("iouThreshold must be a finite number in the range [0, 1]");
    }
  });

  it("keeps the contract independent of taxonomy, metric calculation, and matching", () => {
    expect(validateDetectionMetrics(validMetrics).isValid).toBe(true);
    expect("classes" in validMetrics).toBe(false);
    expect("classLabels" in validMetrics).toBe(false);
    expect("matches" in validMetrics).toBe(false);
  });
});
