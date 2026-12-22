import { describe, expect, it } from "vitest";
import {
  validateGroundTruthAnnotationSet,
  validateGroundTruthClassReference,
  validateGroundTruthObjectAnnotation,
} from "./GroundTruthAnnotation";
import type {
  GroundTruthAnnotationSet,
  GroundTruthObjectAnnotation,
} from "./GroundTruthAnnotation";

const baseSet = {
  annotationSetId: "annotation-set-01",
  sourceImageReference: "opaque:image-reference",
  annotationArtifactReference: "opaque:annotation-artifact",
  annotationGuidelineId: "guideline-01",
  annotationGuidelineVersion: "version-01",
  annotationTimestamp: "2026-12-05T12:00:00.000Z",
};

const identifiedAnnotation: GroundTruthObjectAnnotation = {
  annotationId: "annotation-01",
  boundingBox: { x: 0.1, y: 0.2, width: 0.25, height: 0.3 },
  classReference: { status: "identified", classId: "opaque-class-id" },
};

describe("ground-truth annotation contract", () => {
  it("accepts reviewed-complete positive images with object annotations", () => {
    const annotationSet: GroundTruthAnnotationSet = {
      ...baseSet,
      reviewStatus: "reviewed_complete",
      annotations: [identifiedAnnotation],
    };

    expect(validateGroundTruthAnnotationSet(annotationSet).isValid).toBe(true);
  });

  it("accepts a reviewed-complete negative image with an explicit empty annotation list", () => {
    const negativeImage: GroundTruthAnnotationSet = {
      ...baseSet,
      reviewStatus: "reviewed_complete",
      annotations: [],
    };

    expect(validateGroundTruthAnnotationSet(negativeImage).isValid).toBe(true);
  });

  it("rejects sparse annotations in a reviewed-complete set", () => {
    const sparseAnnotations: GroundTruthObjectAnnotation[] = [];
    sparseAnnotations.length = 2;
    sparseAnnotations[1] = identifiedAnnotation;

    expect(
      validateGroundTruthAnnotationSet({
        ...baseSet,
        reviewStatus: "reviewed_complete",
        annotations: sparseAnnotations,
      }).errors,
    ).toContain("annotations[0] must contain an object annotation");
  });

  it("accepts an unreviewed image without annotations", () => {
    const unreviewed: GroundTruthAnnotationSet = {
      ...baseSet,
      reviewStatus: "not_reviewed",
    };

    expect(validateGroundTruthAnnotationSet(unreviewed).isValid).toBe(true);
    expect("annotations" in unreviewed).toBe(false);
  });

  it("keeps an empty incomplete review distinct from a reviewed negative image", () => {
    const incomplete: GroundTruthAnnotationSet = {
      ...baseSet,
      reviewStatus: "reviewed_incomplete",
      annotations: [],
      reason: "Review did not cover the full image",
    };

    expect(validateGroundTruthAnnotationSet(incomplete).isValid).toBe(true);
    expect(incomplete.reviewStatus).toBe("reviewed_incomplete");
    expect(incomplete.annotations).toHaveLength(0);
    expect(incomplete.reviewStatus).not.toBe("reviewed_complete");
  });

  it("accepts an explicit unresolved class without inventing a class ID", () => {
    const unresolved = {
      ...identifiedAnnotation,
      classReference: { status: "unresolved" },
    };

    expect(validateGroundTruthObjectAnnotation(unresolved).isValid).toBe(true);
    expect(
      validateGroundTruthClassReference({ status: "unresolved" }).isValid,
    ).toBe(true);
    expect(
      validateGroundTruthClassReference({
        status: "unresolved",
        classId: "species-name",
      }).isValid,
    ).toBe(false);
  });

  it("validates normalized bounding boxes within the image bounds", () => {
    expect(
      validateGroundTruthObjectAnnotation(identifiedAnnotation).isValid,
    ).toBe(true);
    for (const boundingBox of [
      { x: -0.1, y: 0, width: 0.2, height: 0.2 },
      { x: 0, y: 0, width: 0, height: 0.2 },
      { x: 0.9, y: 0, width: 0.2, height: 0.2 },
      { x: 0, y: 0.9, width: 0.2, height: 0.2 },
      { x: 0, y: 0, width: Number.NaN, height: 0.2 },
    ]) {
      expect(
        validateGroundTruthObjectAnnotation({
          ...identifiedAnnotation,
          boundingBox,
        }).isValid,
      ).toBe(false);
    }
  });

  it("requires non-empty source and annotation artifact references", () => {
    expect(
      validateGroundTruthAnnotationSet({
        ...baseSet,
        reviewStatus: "not_reviewed",
        sourceImageReference: "",
      }).errors,
    ).toContain("sourceImageReference is required");
    expect(
      validateGroundTruthAnnotationSet({
        ...baseSet,
        reviewStatus: "not_reviewed",
        annotationArtifactReference: " ",
      }).errors,
    ).toContain("annotationArtifactReference is required");
    expect(
      validateGroundTruthAnnotationSet({
        ...baseSet,
        reviewStatus: "not_reviewed",
        sourceImageReference: undefined,
      }).errors,
    ).toContain("sourceImageReference is required");
  });

  it("rejects malformed annotation timestamps and guideline metadata", () => {
    expect(
      validateGroundTruthAnnotationSet({
        ...baseSet,
        reviewStatus: "not_reviewed",
        annotationTimestamp: "not-a-timestamp",
      }).errors,
    ).toContain("annotationTimestamp must be a valid ISO 8601 timestamp");
    expect(
      validateGroundTruthAnnotationSet({
        ...baseSet,
        reviewStatus: "not_reviewed",
        annotationGuidelineId: "",
      }).errors,
    ).toContain(
      "annotationGuidelineId must be a non-empty string when present",
    );
    expect(
      validateGroundTruthAnnotationSet({
        ...baseSet,
        reviewStatus: "not_reviewed",
        annotationGuidelineVersion: undefined,
      }).errors,
    ).toContain(
      "annotationGuidelineId and annotationGuidelineVersion must be provided together",
    );
  });

  it("rejects contradictory review-state and annotation-content combinations", () => {
    expect(
      validateGroundTruthAnnotationSet({
        ...baseSet,
        reviewStatus: "reviewed_complete",
      }).errors,
    ).toContain("annotations must be an array for this review status");
    expect(
      validateGroundTruthAnnotationSet({
        ...baseSet,
        reviewStatus: "not_reviewed",
        annotations: [],
      }).errors,
    ).toContain("annotations are not allowed when not_reviewed");
    expect(
      validateGroundTruthAnnotationSet({
        ...baseSet,
        reviewStatus: "unavailable",
        reason: "Image unavailable",
        annotations: [],
      }).errors,
    ).toContain("annotations are not allowed when unavailable");
    expect(
      validateGroundTruthAnnotationSet({
        ...baseSet,
        reviewStatus: "invalid",
        reason: "",
      }).errors,
    ).toContain("reason is required and must be non-empty when invalid");
  });

  it("requires a reason for unavailable annotations", () => {
    expect(
      validateGroundTruthAnnotationSet({
        ...baseSet,
        reviewStatus: "unavailable",
      }).errors,
    ).toContain("reason is required and must be non-empty when unavailable");
  });

  it("rejects malformed object annotation entries", () => {
    const validation = validateGroundTruthAnnotationSet({
      ...baseSet,
      reviewStatus: "reviewed_complete",
      annotations: [
        {
          annotationId: "",
          boundingBox: { x: 0, y: 0, width: 0, height: 0.2 },
          classReference: { status: "identified", classId: "" },
        },
        null,
      ],
    });

    expect(validation.isValid).toBe(false);
    expect(validation.errors).toContain(
      "annotations[0]: annotationId is required",
    );
    expect(validation.errors).toContain(
      "annotations[0]: classReference: classId is required for an identified class",
    );
    expect(validation.errors).toContain(
      "annotations[1]: object annotation must be an object",
    );
  });

  it("requires non-empty identifiers for annotations and class references", () => {
    expect(
      validateGroundTruthClassReference({
        status: "identified",
        classId: " ",
      }).errors,
    ).toContain("classId is required for an identified class");
    expect(
      validateGroundTruthObjectAnnotation({
        ...identifiedAnnotation,
        annotationId: "",
      }).errors,
    ).toContain("annotationId is required");
  });

  it("rejects unsupported review and class-reference states", () => {
    expect(
      validateGroundTruthAnnotationSet({
        ...baseSet,
        reviewStatus: "approved",
      }).errors,
    ).toContain("reviewStatus is not supported");
    expect(
      validateGroundTruthClassReference({
        status: "species",
        classId: "unknown",
      }).errors,
    ).toContain("classReference status is not supported");
  });
});
