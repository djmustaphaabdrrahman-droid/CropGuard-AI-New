import { describe, expect, it } from "vitest";
import {
  MULTIMODAL_ANNOTATION_TASKS,
  MULTIMODAL_DATASET_SCHEMA_VERSION,
  validateMultimodalDataset,
} from "./MultimodalDataset";
import type {
  DraftMultimodalDataset,
  FinalizedMultimodalDataset,
  MultimodalAnnotationReference,
} from "./MultimodalDataset";
import { DATASET_SPLITS } from "./ModelEvaluation";

const draftDataset: DraftMultimodalDataset = {
  schemaVersion: "multimodal-v1",
  datasetId: "dataset-001",
  datasetVersion: "content-001",
  status: "draft",
  provenance: "unknown",
  samples: [],
};

const draftSample = {
  sampleId: "sample-001",
  sampleInputSetId: "input-set-001",
  provenance: "unknown" as const,
};

function finalizedDataset(
  samples: FinalizedMultimodalDataset["samples"],
  provenance: FinalizedMultimodalDataset["provenance"] = "real",
): FinalizedMultimodalDataset {
  return {
    schemaVersion: MULTIMODAL_DATASET_SCHEMA_VERSION,
    datasetId: "dataset-001",
    datasetVersion: "content-001",
    status: "finalized",
    provenance,
    samples,
  };
}

function finalizedSample(
  overrides: Partial<FinalizedMultimodalDataset["samples"][number]> = {},
): FinalizedMultimodalDataset["samples"][number] {
  return {
    sampleId: "sample-001",
    sampleInputSetId: "input-set-001",
    provenance: "real",
    split: "training",
    splitGroupId: "group-001",
    ...overrides,
  };
}

describe("multimodal dataset contract", () => {
  it("accepts draft datasets, including empty drafts and unknown provenance", () => {
    expect(validateMultimodalDataset(draftDataset).isValid).toBe(true);
    expect(
      validateMultimodalDataset({
        ...draftDataset,
        samples: [draftSample],
      }).isValid,
    ).toBe(true);
  });

  it("accepts a finalized dataset with required sample split and group", () => {
    expect(
      validateMultimodalDataset(finalizedDataset([finalizedSample()])).isValid,
    ).toBe(true);
  });

  it("requires the exact multimodal schema version", () => {
    expect(
      validateMultimodalDataset({
        ...draftDataset,
        schemaVersion: "1",
      }).errors,
    ).toContain("schemaVersion must be multimodal-v1");
    expect(draftDataset.datasetVersion).not.toBe(draftDataset.schemaVersion);
  });

  it("rejects malformed dataset identifiers", () => {
    for (const [field, invalidValue] of [
      ["datasetId", ""],
      ["datasetId", " "],
      ["datasetId", " dataset-001"],
      ["datasetId", "dataset-001 "],
      ["datasetVersion", ""],
      ["datasetVersion", " "],
      ["datasetVersion", " content-001"],
      ["datasetVersion", "content-001 "],
    ] as const) {
      expect(
        validateMultimodalDataset({
          ...draftDataset,
          [field]: invalidValue,
        }).isValid,
      ).toBe(false);
    }
  });

  it("rejects unsupported status and provenance values", () => {
    expect(
      validateMultimodalDataset({
        ...draftDataset,
        status: "published",
      }).errors,
    ).toContain("dataset status is not supported");
    expect(
      validateMultimodalDataset({
        ...draftDataset,
        provenance: "simulated",
      }).errors,
    ).toContain("dataset provenance is not supported");
  });

  it("rejects empty finalized datasets and unknown finalized provenance", () => {
    expect(validateMultimodalDataset(finalizedDataset([])).errors).toContain(
      "finalized datasets must contain at least one sample",
    );
    expect(
      validateMultimodalDataset(
        finalizedDataset([finalizedSample()], "unknown"),
      ).errors,
    ).toContain("dataset provenance cannot be unknown when finalized");
  });

  it("requires finalized samples to have known provenance", () => {
    expect(
      validateMultimodalDataset(
        finalizedDataset([finalizedSample({ provenance: "unknown" })]),
      ).errors,
    ).toContain(
      "samples[0].provenance cannot be unknown in a finalized dataset",
    );
  });

  it("supports mixed provenance within one sample without resolving its inputs", () => {
    const dataset = finalizedDataset(
      [finalizedSample({ provenance: "mixed" })],
      "mixed",
    );

    expect(validateMultimodalDataset(dataset).isValid).toBe(true);
  });

  it("accepts a mixed dataset declared by separate real and synthetic samples", () => {
    expect(
      validateMultimodalDataset(
        finalizedDataset(
          [
            finalizedSample(),
            finalizedSample({
              sampleId: "sample-002",
              sampleInputSetId: "input-set-002",
              provenance: "synthetic",
              split: "validation",
              splitGroupId: "group-002",
            }),
          ],
          "mixed",
        ),
      ).isValid,
    ).toBe(true);
  });

  it("keeps unknown provenance distinct from input availability", () => {
    expect(
      validateMultimodalDataset({
        ...draftDataset,
        samples: [draftSample],
      }).isValid,
    ).toBe(true);
    expect("availabilityStatus" in draftSample).toBe(false);
    expect("validityStatus" in draftSample).toBe(false);
  });

  it("rejects dataset-level real or synthetic provenance conflicts", () => {
    expect(
      validateMultimodalDataset(
        finalizedDataset([finalizedSample({ provenance: "mixed" })], "real"),
      ).errors,
    ).toContain("samples[0].provenance conflicts with the dataset provenance");
    expect(
      validateMultimodalDataset(
        finalizedDataset(
          [finalizedSample({ provenance: "real" })],
          "synthetic",
        ),
      ).errors,
    ).toContain("samples[0].provenance conflicts with the dataset provenance");
  });

  it("accepts each existing dataset split", () => {
    expect(DATASET_SPLITS).toEqual(["training", "validation", "test"]);
    for (const split of DATASET_SPLITS) {
      expect(
        validateMultimodalDataset(
          finalizedDataset([finalizedSample({ split })]),
        ).isValid,
      ).toBe(true);
    }
  });

  it("rejects finalized datasets with an unsupported split value", () => {
    const result = validateMultimodalDataset({
      ...finalizedDataset([finalizedSample()]),
      samples: [{ ...finalizedSample(), split: "development" }],
    });

    expect(result.errors).toContain("samples[0].split is not supported");
  });

  it("accepts samples sharing a split group when they share the same split", () => {
    expect(
      validateMultimodalDataset(
        finalizedDataset([
          finalizedSample(),
          finalizedSample({
            sampleId: "sample-002",
            sampleInputSetId: "input-set-002",
            split: "training",
          }),
        ]),
      ).isValid,
    ).toBe(true);
  });

  it("rejects split-group crossings for every pair of dataset splits", () => {
    const splitPairs = [
      ["training", "validation"],
      ["training", "test"],
      ["validation", "test"],
    ] as const;

    for (const [firstSplit, secondSplit] of splitPairs) {
      expect(
        validateMultimodalDataset(
          finalizedDataset([
            finalizedSample({ split: firstSplit }),
            finalizedSample({
              sampleId: "sample-002",
              sampleInputSetId: "input-set-002",
              split: secondSplit,
            }),
          ]),
        ).errors,
      ).toContain(
        "samples[1] conflicts with the split assigned to splitGroupId",
      );
    }
  });

  it("requires a group before assigning a draft split and requires both when finalized", () => {
    expect(
      validateMultimodalDataset({
        ...draftDataset,
        samples: [{ ...draftSample, split: "training" }],
      }).errors,
    ).toContain("samples[0].splitGroupId is required when a split is assigned");

    expect(
      validateMultimodalDataset(
        finalizedDataset([finalizedSample({ splitGroupId: undefined })]),
      ).errors,
    ).toContain("samples[0].splitGroupId is required when a split is assigned");
  });

  it("rejects duplicate sample IDs and sample input-set IDs", () => {
    const duplicate = finalizedSample({
      sampleId: "sample-001",
      sampleInputSetId: "input-set-001",
    });
    const second = finalizedSample({
      sampleId: "sample-001",
      sampleInputSetId: "input-set-001",
    });
    const errors = validateMultimodalDataset(
      finalizedDataset([duplicate, second]),
    ).errors;

    expect(errors).toContain(
      "samples[1].sampleId must be unique within dataset",
    );
    expect(errors).toContain(
      "samples[1].sampleInputSetId must be unique within dataset",
    );
  });

  it("rejects sparse sample arrays", () => {
    const sparseSamples: DraftMultimodalDataset["samples"][number][] = [];
    sparseSamples.length = 2;
    sparseSamples[1] = draftSample;

    expect(
      validateMultimodalDataset({
        ...draftDataset,
        samples: sparseSamples,
      }).errors,
    ).toContain("samples[0] must contain a sample");
  });

  it("rejects sparse annotation reference arrays", () => {
    const sparseAnnotationReferences: MultimodalAnnotationReference[] = [];
    sparseAnnotationReferences.length = 2;
    sparseAnnotationReferences[1] = {
      annotationSetId: "annotation-set-001",
      task: "counting",
      target: { kind: "sample_input_set" },
      declaredEligibility: "eligible",
    };

    expect(
      validateMultimodalDataset({
        ...draftDataset,
        samples: [
          {
            ...draftSample,
            annotationReferences: sparseAnnotationReferences,
          },
        ],
      }).errors,
    ).toContain(
      "samples[0].annotationReferences[0] must contain an annotation reference",
    );
  });

  it("accepts each annotation task and both explicit target forms", () => {
    expect(MULTIMODAL_ANNOTATION_TASKS).toEqual([
      "detection_localization",
      "counting",
      "species_classification",
    ]);

    for (const task of MULTIMODAL_ANNOTATION_TASKS) {
      const eventInputReference: MultimodalAnnotationReference = {
        annotationSetId: "annotation-set-001",
        task,
        target: {
          kind: "event_input",
          eventInputId: "event-input-001",
        },
        declaredEligibility: "not_assessed",
      };
      const sampleInputSetReference: MultimodalAnnotationReference = {
        annotationSetId: "annotation-set-002",
        task,
        target: { kind: "sample_input_set" },
        declaredEligibility: "ineligible",
      };

      expect(
        validateMultimodalDataset({
          ...draftDataset,
          samples: [
            {
              ...draftSample,
              annotationReferences: [
                eventInputReference,
                sampleInputSetReference,
              ],
            },
          ],
        }).isValid,
      ).toBe(true);
    }
  });

  it("does not require annotations on every sample", () => {
    expect(
      validateMultimodalDataset({
        ...draftDataset,
        samples: [
          draftSample,
          {
            ...draftSample,
            sampleId: "sample-002",
            sampleInputSetId: "input-set-002",
          },
        ],
      }).isValid,
    ).toBe(true);
  });

  it("rejects malformed annotation references", () => {
    const invalidReferences = [
      {
        annotationSetId: "",
        task: "counting",
        target: { kind: "sample_input_set" },
        declaredEligibility: "eligible",
      },
      {
        annotationSetId: "annotation-set",
        task: "pest_detection",
        target: { kind: "sample_input_set" },
        declaredEligibility: "eligible",
      },
      {
        annotationSetId: "annotation-set",
        task: "counting",
        target: { kind: "sample_input_set" },
        declaredEligibility: "verified",
      },
      {
        annotationSetId: "annotation-set",
        task: "counting",
        target: { kind: "event_input", eventInputId: " " },
        declaredEligibility: "eligible",
      },
      {
        annotationSetId: "annotation-set",
        task: "counting",
        target: { kind: "unknown" },
        declaredEligibility: "eligible",
      },
      {
        annotationSetId: "annotation-set",
        task: "counting",
        target: { kind: "sample_input_set", eventInputId: "event-input-001" },
        declaredEligibility: "eligible",
      },
    ];

    for (const annotationReference of invalidReferences) {
      expect(
        validateMultimodalDataset({
          ...draftDataset,
          samples: [
            {
              ...draftSample,
              annotationReferences: [annotationReference],
            },
          ],
        }).isValid,
      ).toBe(false);
    }
  });

  it("does not reject duplicate annotation declarations without an approved uniqueness key", () => {
    const annotationReference: MultimodalAnnotationReference = {
      annotationSetId: "annotation-set-001",
      task: "counting",
      target: { kind: "sample_input_set" },
      declaredEligibility: "not_assessed",
    };

    expect(
      validateMultimodalDataset({
        ...draftDataset,
        samples: [
          {
            ...draftSample,
            annotationReferences: [annotationReference, annotationReference],
          },
        ],
      }).isValid,
    ).toBe(true);
  });

  it("accepts unresolved opaque references without claiming resolution", () => {
    expect(
      validateMultimodalDataset({
        ...draftDataset,
        samples: [
          {
            ...draftSample,
            sampleInputSetId: "unresolved-input-set",
            annotationReferences: [
              {
                annotationSetId: "unresolved-annotation-set",
                task: "counting",
                target: {
                  kind: "event_input",
                  eventInputId: "unresolved-event-input",
                },
                declaredEligibility: "eligible",
              },
            ],
          },
        ],
      }).isValid,
    ).toBe(true);
  });
});
