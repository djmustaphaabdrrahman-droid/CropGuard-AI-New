import { describe, expect, it } from "vitest";
import {
  ANNOTATION_ELIGIBILITY_VALUES,
  DATASET_PROVENANCE_VALUES,
  DATASET_STATUSES,
  GROUND_TRUTH_CONTENT_STATUSES,
  validateDataset,
  validateDatasetSample,
} from "./Dataset";
import type { Dataset } from "./Dataset";
import { DATASET_SPLITS } from "./ModelEvaluation";

const sample = {
  sampleId: "sample-01",
  imageInputReference: "opaque:image-01",
  provenance: "real" as const,
  split: "training" as const,
};

const baseDataset = {
  datasetId: "dataset-01",
  datasetVersion: "version-01",
  status: "draft" as const,
  provenance: "real" as const,
};

const completeNegativeSample = {
  ...sample,
  groundTruthAnnotationReference: "opaque:annotation-set-01",
  annotationEligibility: "eligible" as const,
  groundTruthReviewStatus: "reviewed_complete" as const,
  groundTruthContentStatus: "no_objects" as const,
};

describe("dataset contract", () => {
  it("accepts a valid draft dataset without requiring annotations", () => {
    expect(DATASET_STATUSES).toEqual(["draft", "finalized"]);
    const dataset: Dataset = {
      ...baseDataset,
      samples: [sample],
    };

    expect(validateDataset(dataset).isValid).toBe(true);
  });

  it("accepts a valid finalized dataset with explicitly eligible complete annotations", () => {
    const dataset: Dataset = {
      ...baseDataset,
      status: "finalized",
      samples: [completeNegativeSample],
    };

    expect(validateDataset(dataset).isValid).toBe(true);
  });

  it("accepts all declared provenance values and keeps mixed sample provenance explicit", () => {
    expect(DATASET_PROVENANCE_VALUES).toEqual([
      "real",
      "synthetic",
      "mixed",
      "unknown",
    ]);

    expect(
      validateDataset({
        ...baseDataset,
        provenance: "mixed",
        samples: [
          sample,
          {
            ...sample,
            sampleId: "sample-02",
            imageInputReference: "opaque:image-02",
            provenance: "synthetic",
            split: "validation",
          },
        ],
      }).isValid,
    ).toBe(true);

    expect(
      validateDataset({
        ...baseDataset,
        provenance: "synthetic",
        samples: [
          {
            ...sample,
            provenance: "synthetic",
          },
        ],
      }).isValid,
    ).toBe(true);

    expect(
      validateDataset({
        ...baseDataset,
        provenance: "unknown",
        samples: [sample],
      }).isValid,
    ).toBe(true);
  });

  it("accepts each sample provenance when the dataset provenance is unknown", () => {
    for (const provenance of DATASET_PROVENANCE_VALUES) {
      expect(
        validateDatasetSample({
          ...sample,
          provenance,
        }).isValid,
      ).toBe(true);
    }
  });

  it("accepts draft unknown provenance and rejects finalized unknown dataset provenance", () => {
    expect(
      validateDataset({
        ...baseDataset,
        provenance: "unknown",
        samples: [sample],
      }).isValid,
    ).toBe(true);

    expect(
      validateDataset({
        ...baseDataset,
        status: "finalized",
        provenance: "unknown",
        samples: [sample],
      }).errors,
    ).toContain("dataset provenance cannot be unknown when finalized");
  });

  it("rejects mixed datasets without both real and synthetic sample categories", () => {
    const validateMixedDataset = (
      provenances: readonly ("real" | "synthetic" | "mixed" | "unknown")[],
    ): ReturnType<typeof validateDataset> =>
      validateDataset({
        ...baseDataset,
        provenance: "mixed",
        samples: provenances.map((provenance, index) => ({
          ...sample,
          sampleId: `sample-${index + 1}`,
          imageInputReference: `opaque:image-${index + 1}`,
          provenance,
          split: index === 0 ? "training" : "validation",
        })),
      });

    const insufficientEvidenceError =
      "mixed dataset provenance requires samples from at least two known categories: real and synthetic";

    expect(validateMixedDataset(["real"]).errors).toContain(
      insufficientEvidenceError,
    );
    expect(validateMixedDataset(["synthetic"]).errors).toContain(
      insufficientEvidenceError,
    );
    expect(validateMixedDataset(["real", "unknown"]).errors).toContain(
      insufficientEvidenceError,
    );
    expect(validateMixedDataset(["real", "mixed"]).errors).toContain(
      insufficientEvidenceError,
    );
    expect(validateMixedDataset(["real", "synthetic"]).isValid).toBe(true);
  });

  it("accepts samples in each of the three supported splits", () => {
    expect(DATASET_SPLITS).toEqual(["training", "validation", "test"]);
    for (const split of DATASET_SPLITS) {
      expect(validateDatasetSample({ ...sample, split }).isValid).toBe(true);
    }
  });

  it("rejects duplicate sample IDs and conflicting splits for the same ID", () => {
    const validation = validateDataset({
      ...baseDataset,
      samples: [
        sample,
        {
          ...sample,
          imageInputReference: "opaque:image-02",
          split: "test",
        },
      ],
    });

    expect(validation.errors).toContain(
      "samples[1].sampleId must be unique within dataset",
    );
    expect(validation.errors).toContain(
      "samples[1].sampleId is assigned to conflicting splits",
    );
  });

  it("rejects duplicate image references even when sample IDs differ", () => {
    expect(
      validateDataset({
        ...baseDataset,
        samples: [sample, { ...sample, sampleId: "sample-02", split: "test" }],
      }).errors,
    ).toContain("samples[1].imageInputReference must be unique within dataset");
  });

  it("rejects different splits within the same acquisition group", () => {
    expect(
      validateDataset({
        ...baseDataset,
        samples: [
          { ...sample, acquisitionGroupReference: "opaque:session-01" },
          {
            ...sample,
            sampleId: "sample-02",
            imageInputReference: "opaque:image-02",
            split: "validation",
            acquisitionGroupReference: "opaque:session-01",
          },
        ],
      }).errors,
    ).toContain(
      "samples[1] conflicts with the split assigned to acquisitionGroupReference",
    );
  });

  it("accepts distinct acquisition groups and consistent splits within each group", () => {
    expect(
      validateDataset({
        ...baseDataset,
        samples: [
          { ...sample, acquisitionGroupReference: "opaque:session-01" },
          {
            ...sample,
            sampleId: "sample-02",
            imageInputReference: "opaque:image-02",
            acquisitionGroupReference: "opaque:session-01",
          },
          {
            ...sample,
            sampleId: "sample-03",
            imageInputReference: "opaque:image-03",
            split: "test",
            acquisitionGroupReference: "opaque:session-02",
          },
        ],
      }).isValid,
    ).toBe(true);
  });

  it("rejects missing and malformed sample references and identifiers", () => {
    const missing = validateDatasetSample({
      ...sample,
      sampleId: "",
      imageInputReference: " ",
    });
    expect(missing.errors).toContain(
      "sampleId must be a non-empty, trimmed string",
    );
    expect(missing.errors).toContain(
      "imageInputReference must be a non-empty, trimmed string",
    );

    expect(
      validateDatasetSample({
        ...sample,
        acquisitionGroupReference: "",
      }).errors,
    ).toContain(
      "acquisitionGroupReference must be a non-empty, trimmed string when present",
    );
    expect(
      validateDatasetSample({
        ...sample,
        groundTruthAnnotationReference: "",
        annotationEligibility: "eligible",
        groundTruthReviewStatus: "reviewed_complete",
        groundTruthContentStatus: "objects_present",
      }).errors,
    ).toContain(
      "groundTruthAnnotationReference must be a non-empty, trimmed string when present",
    );
  });

  it("rejects leading or trailing whitespace in dataset and sample identities/references", () => {
    const invalidDatasets = [
      { ...baseDataset, datasetId: " dataset-01" },
      { ...baseDataset, datasetId: "dataset-01 " },
      { ...baseDataset, datasetVersion: " version-01" },
      { ...baseDataset, datasetVersion: "version-01 " },
    ];
    for (const dataset of invalidDatasets) {
      expect(validateDataset({ ...dataset, samples: [sample] }).isValid).toBe(
        false,
      );
    }

    const invalidSamples = [
      { ...sample, sampleId: " sample-01" },
      { ...sample, sampleId: "sample-01 " },
      { ...sample, imageInputReference: " opaque:image-01" },
      { ...sample, imageInputReference: "opaque:image-01 " },
      { ...sample, acquisitionGroupReference: " session-01" },
      { ...sample, acquisitionGroupReference: "session-01 " },
      {
        ...sample,
        groundTruthAnnotationReference: " annotation-set-01",
        annotationEligibility: "eligible",
        groundTruthReviewStatus: "reviewed_complete",
        groundTruthContentStatus: "objects_present",
      },
      {
        ...sample,
        groundTruthAnnotationReference: "annotation-set-01 ",
        annotationEligibility: "eligible",
        groundTruthReviewStatus: "reviewed_complete",
        groundTruthContentStatus: "objects_present",
      },
    ];
    for (const invalidSample of invalidSamples) {
      expect(validateDatasetSample(invalidSample).isValid).toBe(false);
    }
  });

  it("requires a declared and supported eligibility state for annotations", () => {
    expect(ANNOTATION_ELIGIBILITY_VALUES).toEqual([
      "eligible",
      "ineligible",
      "not_assessed",
    ]);

    expect(
      validateDatasetSample({
        ...sample,
        groundTruthAnnotationReference: "opaque:annotation-set",
        groundTruthReviewStatus: "reviewed_complete",
        groundTruthContentStatus: "objects_present",
      }).errors,
    ).toContain("annotationEligibility is required and must be supported");

    expect(
      validateDatasetSample({
        ...sample,
        annotationEligibility: "eligible",
      }).errors,
    ).toContain(
      "ground-truth eligibility and status fields require an annotation reference",
    );
  });

  it("accepts each annotation eligibility declaration in a draft dataset", () => {
    for (const annotationEligibility of ANNOTATION_ELIGIBILITY_VALUES) {
      expect(
        validateDatasetSample({
          ...sample,
          groundTruthAnnotationReference: "opaque:annotation-set",
          annotationEligibility,
          groundTruthReviewStatus: "reviewed_complete",
          groundTruthContentStatus: "objects_present",
        }).isValid,
      ).toBe(true);
    }
  });

  it("distinguishes complete positive and negative annotation declarations", () => {
    expect(GROUND_TRUTH_CONTENT_STATUSES).toEqual([
      "objects_present",
      "no_objects",
      "unknown",
    ]);
    for (const groundTruthContentStatus of [
      "objects_present",
      "no_objects",
    ] as const) {
      expect(
        validateDatasetSample({
          ...sample,
          groundTruthAnnotationReference: "opaque:annotation-set",
          annotationEligibility: "eligible",
          groundTruthReviewStatus: "reviewed_complete",
          groundTruthContentStatus,
        }).isValid,
      ).toBe(true);
    }
  });

  it("rejects incomplete or invalid ground truth marked eligible", () => {
    for (const groundTruthReviewStatus of [
      "reviewed_incomplete",
      "invalid",
    ] as const) {
      expect(
        validateDatasetSample({
          ...sample,
          groundTruthAnnotationReference: "opaque:annotation-set",
          annotationEligibility: "eligible",
          groundTruthReviewStatus,
          groundTruthContentStatus:
            groundTruthReviewStatus === "reviewed_incomplete"
              ? "objects_present"
              : "unknown",
        }).errors,
      ).toContain("only reviewed-complete ground truth can be marked eligible");
    }
  });

  it("does not interpret an incomplete empty review as a negative image", () => {
    expect(
      validateDatasetSample({
        ...sample,
        groundTruthAnnotationReference: "opaque:annotation-set",
        annotationEligibility: "ineligible",
        groundTruthReviewStatus: "reviewed_incomplete",
        groundTruthContentStatus: "unknown",
      }).isValid,
    ).toBe(true);
    expect(
      validateDatasetSample({
        ...sample,
        groundTruthAnnotationReference: "opaque:annotation-set",
        annotationEligibility: "ineligible",
        groundTruthReviewStatus: "reviewed_incomplete",
        groundTruthContentStatus: "no_objects",
      }).errors,
    ).toContain(
      "incomplete ground truth cannot declare no_objects for the full image",
    );
  });

  it("preserves the unavailable, invalid, and unreviewed ground-truth states", () => {
    for (const groundTruthReviewStatus of [
      "not_reviewed",
      "unavailable",
      "invalid",
    ] as const) {
      expect(
        validateDatasetSample({
          ...sample,
          groundTruthAnnotationReference: "opaque:annotation-set",
          annotationEligibility: "ineligible",
          groundTruthReviewStatus,
          groundTruthContentStatus: "unknown",
        }).isValid,
      ).toBe(true);
    }
  });

  it("rejects finalized datasets with unknown sample provenance", () => {
    expect(
      validateDataset({
        ...baseDataset,
        status: "finalized",
        samples: [{ ...sample, provenance: "unknown" }],
      }).errors,
    ).toContain(
      "samples[0].provenance cannot be unknown in a finalized dataset",
    );
  });

  it("rejects finalized datasets with unassessed referenced annotations", () => {
    expect(
      validateDataset({
        ...baseDataset,
        status: "finalized",
        samples: [
          {
            ...sample,
            groundTruthAnnotationReference: "opaque:annotation-set",
            annotationEligibility: "not_assessed",
            groundTruthReviewStatus: "reviewed_complete",
            groundTruthContentStatus: "objects_present",
          },
        ],
      }).errors,
    ).toContain(
      "samples[0].annotationEligibility cannot be not_assessed in a finalized dataset",
    );
  });

  it("allows empty drafts, rejects empty finalized datasets, and structurally accepts finalized datasets without annotations", () => {
    expect(validateDataset({ ...baseDataset, samples: [] }).isValid).toBe(true);
    expect(
      validateDataset({
        ...baseDataset,
        status: "finalized",
        samples: [],
      }).errors,
    ).toContain("finalized datasets must contain at least one sample");

    const unannotatedFinalizedDataset = {
      ...baseDataset,
      status: "finalized" as const,
      samples: [sample],
    };
    // Structural acceptance does not certify training or evaluation readiness.
    expect(validateDataset(unannotatedFinalizedDataset).isValid).toBe(true);
    expect("groundTruthAnnotationReference" in sample).toBe(false);
  });

  it("rejects sparse sample arrays in drafts and finalized datasets", () => {
    const sparseSamples = new Array(1);

    for (const status of ["draft", "finalized"] as const) {
      expect(
        validateDataset({
          ...baseDataset,
          status,
          samples: sparseSamples,
        }).errors,
      ).toContain("samples[0] must contain a sample");
    }
  });

  it("rejects inherited numeric properties as sparse sample-array entries", () => {
    const sparseSamples = new Array(1);
    const originalPrototype = Object.getPrototypeOf(sparseSamples);
    const inheritedPrototype = Object.create(originalPrototype);
    Object.defineProperty(inheritedPrototype, "0", {
      configurable: true,
      value: sample,
    });

    try {
      Object.setPrototypeOf(sparseSamples, inheritedPrototype);
      expect(
        validateDataset({
          ...baseDataset,
          status: "finalized",
          samples: sparseSamples,
        }).errors,
      ).toContain("samples[0] must contain a sample");
    } finally {
      Object.setPrototypeOf(sparseSamples, originalPrototype);
    }
  });

  it("rejects malformed dataset fields and contradictory provenance", () => {
    expect(
      validateDataset({
        ...baseDataset,
        datasetId: " ",
        datasetVersion: "",
        description: "",
        status: "published",
        provenance: "derived",
        samples: [sample],
      }).errors,
    ).toEqual(
      expect.arrayContaining([
        "datasetId must be a non-empty, trimmed string",
        "datasetVersion must be a non-empty, trimmed string",
        "description must be a non-empty string when present",
        "dataset status is not supported",
        "dataset provenance is not supported",
      ]),
    );

    expect(
      validateDataset({
        ...baseDataset,
        provenance: "synthetic",
        samples: [sample],
      }).errors,
    ).toContain("samples[0].provenance conflicts with the dataset provenance");
  });

  it("rejects non-array samples, unsupported splits, and invalid annotation states", () => {
    expect(validateDataset({ ...baseDataset, samples: null }).errors).toContain(
      "samples must be an array",
    );
    expect(
      validateDatasetSample({ ...sample, split: "holdout" }).errors,
    ).toContain("split is not supported");
    expect(
      validateDatasetSample({
        ...sample,
        groundTruthAnnotationReference: "opaque:annotation-set",
        annotationEligibility: "eligible",
        groundTruthReviewStatus: "reviewed_complete",
        groundTruthContentStatus: "unknown",
      }).errors,
    ).toContain(
      "reviewed-complete ground truth must declare objects_present or no_objects",
    );
  });
});
