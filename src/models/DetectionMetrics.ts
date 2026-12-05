export type MetricState =
  | {
      readonly status: "calculated";
      readonly value: number;
      readonly reason?: never;
    }
  | {
      readonly status: "undefined";
      readonly reason: string;
      readonly value?: never;
    }
  | {
      readonly status: "not_calculated";
      readonly value?: never;
      readonly reason?: never;
    }
  | {
      readonly status: "unavailable";
      readonly reason: string;
      readonly value?: never;
    };

export interface DetectionCounts {
  readonly truePositives: number;
  readonly falsePositives: number;
  readonly falseNegatives: number;
}

export type DetectionMatchingMode = "class_aware" | "class_agnostic";

export interface DetectionMatchingProtocol {
  readonly matchingPolicyId: string;
  readonly matchingPolicyVersion: string;
  /** Declared IoU threshold; validation does not calculate IoU or match boxes. */
  readonly iouThreshold: number;
  readonly matchingMode: DetectionMatchingMode;
  readonly duplicatePredictionPolicyId: string;
}

export interface DetectionMetrics {
  /** References a ModelEvaluationRun; existence is not checked here. */
  readonly evaluationId: string;
  readonly counts: DetectionCounts;
  readonly precision: MetricState;
  readonly recall: MetricState;
  readonly f1Score: MetricState;
  readonly matchingProtocol: DetectionMatchingProtocol;
}

export interface DetectionMetricsValidationResult {
  /** Indicates contract shape validity, not correctness or independent verification. */
  readonly isValid: boolean;
  readonly errors: readonly string[];
}

const metricStatuses = [
  "calculated",
  "undefined",
  "not_calculated",
  "unavailable",
] as const;

const matchingModes: readonly DetectionMatchingMode[] = [
  "class_aware",
  "class_agnostic",
];

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

function isOneOf<T extends string>(
  value: unknown,
  options: readonly T[],
): value is T {
  return (
    typeof value === "string" && options.some((option) => option === value)
  );
}

function hasOwn(value: Record<string, unknown>, key: string): boolean {
  return Object.prototype.hasOwnProperty.call(value, key);
}

function validationResult(errors: string[]): DetectionMetricsValidationResult {
  return { isValid: errors.length === 0, errors };
}

export function validateDetectionCounts(
  value: unknown,
): DetectionMetricsValidationResult {
  if (!isRecord(value)) {
    return { isValid: false, errors: ["counts must be an object"] };
  }

  const errors: string[] = [];
  for (const field of [
    "truePositives",
    "falsePositives",
    "falseNegatives",
  ] as const) {
    const count = value[field];
    if (typeof count !== "number" || !Number.isInteger(count) || count < 0) {
      errors.push(`${field} must be a non-negative integer`);
    }
  }

  return validationResult(errors);
}

export function validateMetricState(
  value: unknown,
): DetectionMetricsValidationResult {
  if (!isRecord(value)) {
    return { isValid: false, errors: ["metric state must be an object"] };
  }
  if (!isOneOf(value.status, metricStatuses)) {
    return { isValid: false, errors: ["metric status is not supported"] };
  }

  const errors: string[] = [];
  if (value.status === "calculated") {
    if (
      typeof value.value !== "number" ||
      !Number.isFinite(value.value) ||
      value.value < 0 ||
      value.value > 1
    ) {
      errors.push("value must be a finite number in the range [0, 1]");
    }
    if (hasOwn(value, "reason")) {
      errors.push("reason is not allowed for a calculated metric");
    }
  } else if (value.status === "undefined" || value.status === "unavailable") {
    if (!isNonEmptyString(value.reason)) {
      errors.push(
        `reason is required and must be non-empty when ${value.status}`,
      );
    }
    if (hasOwn(value, "value")) {
      errors.push(`value is not allowed when metric status is ${value.status}`);
    }
  } else {
    if (hasOwn(value, "value")) {
      errors.push("value is not allowed when metric status is not_calculated");
    }
    if (hasOwn(value, "reason")) {
      errors.push("reason is not allowed when metric status is not_calculated");
    }
  }

  return validationResult(errors);
}

export function validateDetectionMatchingProtocol(
  value: unknown,
): DetectionMetricsValidationResult {
  if (!isRecord(value)) {
    return {
      isValid: false,
      errors: ["matchingProtocol must be an object"],
    };
  }

  const errors: string[] = [];
  for (const field of [
    "matchingPolicyId",
    "matchingPolicyVersion",
    "duplicatePredictionPolicyId",
  ] as const) {
    if (!isNonEmptyString(value[field])) {
      errors.push(`${field} is required`);
    }
  }
  if (
    typeof value.iouThreshold !== "number" ||
    !Number.isFinite(value.iouThreshold) ||
    value.iouThreshold < 0 ||
    value.iouThreshold > 1
  ) {
    errors.push("iouThreshold must be a finite number in the range [0, 1]");
  }
  if (!isOneOf(value.matchingMode, matchingModes)) {
    errors.push("matchingMode is not supported");
  }

  return validationResult(errors);
}

export function validateDetectionMetrics(
  value: unknown,
): DetectionMetricsValidationResult {
  if (!isRecord(value)) {
    return {
      isValid: false,
      errors: ["detection metrics must be an object"],
    };
  }

  const errors: string[] = [];
  if (!isNonEmptyString(value.evaluationId)) {
    errors.push("evaluationId is required");
  }

  const countsValidation = validateDetectionCounts(value.counts);
  errors.push(...countsValidation.errors.map((error) => `counts: ${error}`));

  for (const field of ["precision", "recall", "f1Score"] as const) {
    const metricValidation = validateMetricState(value[field]);
    errors.push(
      ...metricValidation.errors.map((error) => `${field}: ${error}`),
    );
  }

  const protocolValidation = validateDetectionMatchingProtocol(
    value.matchingProtocol,
  );
  errors.push(
    ...protocolValidation.errors.map((error) => `matchingProtocol: ${error}`),
  );

  return validationResult(errors);
}
