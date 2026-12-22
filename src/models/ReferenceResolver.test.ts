import { describe, expect, it } from "vitest";
import type { AcquisitionEvent } from "./AcquisitionEvent";
import type { AcquisitionEventInput } from "./AcquisitionEventInput";
import type { GroundTruthAnnotationSet } from "./GroundTruthAnnotation";
import {
  REFERENCE_RESOLUTION_POLICIES_REQUIRING_DECISION,
  resolveReferences,
} from "./ReferenceResolver";
import type { ReferenceResolverInput } from "./ReferenceResolver";
import type {
  DraftMultimodalDataset,
  MultimodalAnnotationReference,
} from "./MultimodalDataset";
import type { SampleInputSet } from "./SampleInputSet";
import type { ImageFrameInput } from "./SensorInput";

const event: AcquisitionEvent = {
  eventId: "event-001",
  acquisitionSessionId: "session-001",
  eventTimestamp: "2026-12-05T12:00:00.000Z",
  provenance: "unknown",
};

const rgbInput: ImageFrameInput = {
  inputKind: "image_frame",
  inputId: "input-rgb-001",
  modality: "rgb",
  availabilityStatus: "received",
  validityStatus: "valid",
  provenance: "unknown",
  timestamp: "2026-12-05T12:00:02.000Z",
};

const eventInput: AcquisitionEventInput = {
  eventInputId: "event-input-001",
  eventId: event.eventId,
  inputId: rgbInput.inputId,
};

const inputSet: SampleInputSet = {
  inputSetId: "input-set-001",
  eventId: event.eventId,
  experimentMode: "rgb_only",
  eventInputIds: [eventInput.eventInputId],
};

const annotationSet: GroundTruthAnnotationSet = {
  annotationSetId: "annotation-set-001",
  sourceImageReference: "opaque:source-image",
  annotationArtifactReference: "opaque:annotation-artifact",
  reviewStatus: "not_reviewed",
};

const draftDataset: DraftMultimodalDataset = {
  schemaVersion: "multimodal-v1",
  datasetId: "dataset-001",
  datasetVersion: "version-001",
  status: "draft",
  provenance: "unknown",
  samples: [
    {
      sampleId: "sample-001",
      sampleInputSetId: inputSet.inputSetId,
      provenance: "unknown",
    },
  ],
};

function resolverInput(
  overrides: Partial<ReferenceResolverInput> = {},
): ReferenceResolverInput {
  return {
    acquisitionEvents: [event],
    acquisitionEventInputs: [eventInput],
    sensorInputs: [rgbInput],
    sampleInputSets: [inputSet],
    annotationSets: [annotationSet],
    datasets: [draftDataset],
    ...overrides,
  };
}

function diagnosticCodes(
  result: ReturnType<typeof resolveReferences>,
): string[] {
  return result.diagnostics.map(({ code }) => code);
}

describe("in-memory reference resolver", () => {
  it("builds separate indexes and resolves an independent valid graph", () => {
    const result = resolveReferences(resolverInput());

    expect(result.indexes.acquisitionEvents.get(event.eventId)).toEqual([
      event,
    ]);
    expect(
      result.indexes.acquisitionEventInputs.get(eventInput.eventInputId),
    ).toEqual([eventInput]);
    expect(result.indexes.sensorInputs.get(rgbInput.inputId)).toEqual([
      rgbInput,
    ]);
    expect(result.indexes.sampleInputSets.get(inputSet.inputSetId)).toEqual([
      inputSet,
    ]);
    expect(
      result.indexes.annotationSets.get(annotationSet.annotationSetId),
    ).toEqual([annotationSet]);
    expect(result.datasetReports).toEqual([
      {
        datasetId: draftDataset.datasetId,
        datasetVersion: draftDataset.datasetVersion,
        readiness: "ready",
        finalizationEligibility: "not_assessed",
        diagnostics: [],
      },
    ]);
    expect(result.unresolvedPolicies).toEqual(
      REFERENCE_RESOLUTION_POLICIES_REQUIRING_DECISION,
    );
  });

  it("reports missing references without selecting or fabricating a target", () => {
    const dataset: DraftMultimodalDataset = {
      ...draftDataset,
      samples: [
        {
          ...draftDataset.samples[0],
          sampleInputSetId: "absent-input-set",
          annotationReferences: [
            {
              annotationSetId: "absent-annotation-set",
              task: "counting",
              target: {
                kind: "event_input",
                eventInputId: "absent-event-input",
              },
              declaredEligibility: "not_assessed",
            },
          ],
        },
      ],
    };
    const result = resolveReferences(
      resolverInput({
        acquisitionEventInputs: [
          { ...eventInput, eventId: "absent-event" },
          {
            ...eventInput,
            eventInputId: "event-input-missing-sensor",
            inputId: "absent-sensor",
          },
        ],
        sampleInputSets: [
          {
            ...inputSet,
            inputSetId: "set-missing-event",
            eventId: "absent-set-event",
          },
          {
            ...inputSet,
            inputSetId: "set-missing-association",
            eventInputIds: ["absent-set-event-input"],
          },
        ],
        datasets: [dataset],
      }),
    );

    expect(diagnosticCodes(result)).toEqual(
      expect.arrayContaining(["missing_reference"]),
    );
    expect(result.datasetReports[0].readiness).toBe("blocked");
    expect(result.diagnostics.every((item) => item.blocksFinalization)).toBe(
      true,
    );
    expect(
      result.datasetReports[0].diagnostics.map(
        ({ referenceId }) => referenceId,
      ),
    ).toEqual(
      expect.arrayContaining([
        "absent-input-set",
        "absent-annotation-set",
        "absent-event-input",
      ]),
    );
  });

  it("reports wrong-namespace references distinctly from missing references", () => {
    const wrongNamespaceInputSet: SampleInputSet = {
      ...inputSet,
      eventInputIds: [rgbInput.inputId],
    };
    const result = resolveReferences(
      resolverInput({ sampleInputSets: [wrongNamespaceInputSet] }),
    );

    expect(
      result.diagnostics.some(
        (item) =>
          item.code === "wrong_namespace_reference" &&
          item.referenceId === rgbInput.inputId &&
          item.referenceNamespace === "acquisition_event_input",
      ),
    ).toBe(true);
    expect(result.datasetReports[0].readiness).toBe("blocked");
  });

  it("detects duplicate IDs in every typed namespace and treats matches as ambiguous", () => {
    const duplicateEvent = {
      ...event,
      eventTimestamp: "2026-12-05T12:01:00.000Z",
    };
    const duplicateEventInput = { ...eventInput };
    const duplicateSensorInput = { ...rgbInput };
    const duplicateInputSet = { ...inputSet };
    const duplicateAnnotationSet = { ...annotationSet };
    const result = resolveReferences(
      resolverInput({
        acquisitionEvents: [event, duplicateEvent],
        acquisitionEventInputs: [eventInput, duplicateEventInput],
        sensorInputs: [rgbInput, duplicateSensorInput],
        sampleInputSets: [inputSet, duplicateInputSet],
        annotationSets: [annotationSet, duplicateAnnotationSet],
      }),
    );

    const duplicateNamespaces = result.diagnostics
      .filter(({ code }) => code === "duplicate_identity")
      .map(({ referenceNamespace }) => referenceNamespace);
    expect(duplicateNamespaces).toEqual(
      expect.arrayContaining([
        "acquisition_event",
        "acquisition_event_input",
        "sensor_input",
        "sample_input_set",
        "ground_truth_annotation_set",
      ]),
    );
    expect(diagnosticCodes(result)).toContain("ambiguous_reference");
    expect(result.datasetReports[0].readiness).toBe("blocked");
  });

  it("checks input-set event membership and repeated underlying input identities", () => {
    const otherEvent = { ...event, eventId: "event-002" };
    const otherEventInput: AcquisitionEventInput = {
      eventInputId: "event-input-002",
      eventId: otherEvent.eventId,
      inputId: rgbInput.inputId,
    };
    const mismatchedSet: SampleInputSet = {
      ...inputSet,
      eventInputIds: [eventInput.eventInputId, otherEventInput.eventInputId],
    };
    const result = resolveReferences(
      resolverInput({
        acquisitionEvents: [event, otherEvent],
        acquisitionEventInputs: [eventInput, otherEventInput],
        sampleInputSets: [mismatchedSet],
      }),
    );

    expect(diagnosticCodes(result)).toEqual(
      expect.arrayContaining([
        "relationship_mismatch",
        "duplicate_underlying_input",
      ]),
    );
    expect(result.datasetReports[0].readiness).toBe("blocked");
  });

  it("reports duplicate input-set identities as ambiguous dataset references", () => {
    const result = resolveReferences(
      resolverInput({ sampleInputSets: [inputSet, { ...inputSet }] }),
    );

    expect(
      result.diagnostics.some(
        ({ code, referenceId, referenceNamespace }) =>
          code === "ambiguous_reference" &&
          referenceId === inputSet.inputSetId &&
          referenceNamespace === "sample_input_set",
      ),
    ).toBe(true);
    expect(result.datasetReports[0].readiness).toBe("blocked");
  });

  it("resolves multiple independent events, inputs, sets, and dataset versions", () => {
    const eventTwo: AcquisitionEvent = {
      ...event,
      eventId: "event-002",
      acquisitionSessionId: "session-002",
    };
    const inputTwo: ImageFrameInput = {
      ...rgbInput,
      inputId: "input-rgb-002",
      timestamp: "2026-12-06T12:00:00.000Z",
    };
    const eventInputTwo: AcquisitionEventInput = {
      eventInputId: "event-input-002",
      eventId: eventTwo.eventId,
      inputId: inputTwo.inputId,
    };
    const inputSetTwo: SampleInputSet = {
      ...inputSet,
      inputSetId: "input-set-002",
      eventId: eventTwo.eventId,
      eventInputIds: [eventInputTwo.eventInputId],
    };
    const datasetTwo: DraftMultimodalDataset = {
      ...draftDataset,
      datasetId: "dataset-002",
      samples: [
        {
          sampleId: "sample-002",
          sampleInputSetId: inputSetTwo.inputSetId,
          provenance: "unknown",
        },
      ],
    };
    const result = resolveReferences(
      resolverInput({
        acquisitionEvents: [event, eventTwo],
        acquisitionEventInputs: [eventInput, eventInputTwo],
        sensorInputs: [rgbInput, inputTwo],
        sampleInputSets: [inputSet, inputSetTwo],
        datasets: [draftDataset, datasetTwo],
      }),
    );

    expect(result.datasetReports.map(({ readiness }) => readiness)).toEqual([
      "ready",
      "ready",
    ]);
    expect(result.datasetReports).toHaveLength(2);
    expect(result.diagnostics).toEqual([]);
  });

  it("does not infer modality, synchronization, or spatial alignment", () => {
    const thermalInput: ImageFrameInput = {
      ...rgbInput,
      inputId: "input-thermal-001",
      modality: "thermal",
      timestamp: "2026-12-05T12:00:07.000Z",
      sectorId: undefined,
    };
    const pairedDeclaration: SampleInputSet = {
      ...inputSet,
      experimentMode: "rgb_thermal",
    };
    const positionedEvent: AcquisitionEvent = {
      ...event,
      pivotAngleDegrees: 42,
      sectorId: "sector-01",
      sectorResolution: 8,
    };
    const result = resolveReferences(
      resolverInput({
        acquisitionEvents: [positionedEvent],
        sensorInputs: [rgbInput, thermalInput],
        sampleInputSets: [pairedDeclaration],
      }),
    );

    expect(result.datasetReports[0].readiness).toBe("ready");
    expect(
      result.diagnostics.some(({ code }) =>
        [
          "synchronization_inferred",
          "spatial_alignment_inferred",
          "modality_mismatch",
        ].includes(code),
      ),
    ).toBe(false);
    expect(result.diagnostics).toEqual([]);
  });

  it("preserves unknown provenance separately from missing and unavailable inputs", () => {
    const missingInput: ImageFrameInput = {
      inputKind: "image_frame",
      inputId: "input-missing",
      modality: "rgb",
      availabilityStatus: "missing",
      provenance: "unknown",
    };
    const unavailableInput: ImageFrameInput = {
      inputKind: "image_frame",
      inputId: "input-unavailable",
      modality: "thermal",
      availabilityStatus: "unavailable",
      provenance: "manual",
    };
    const result = resolveReferences(
      resolverInput({
        sensorInputs: [rgbInput, missingInput, unavailableInput],
      }),
    );

    const indexedMissing = result.indexes.sensorInputs.get(
      missingInput.inputId,
    )?.[0];
    const indexedUnavailable = result.indexes.sensorInputs.get(
      unavailableInput.inputId,
    )?.[0];
    expect(indexedMissing?.provenance).toBe("unknown");
    expect(indexedMissing?.availabilityStatus).toBe("missing");
    expect(indexedUnavailable?.provenance).toBe("manual");
    expect(indexedUnavailable?.availabilityStatus).toBe("unavailable");
    expect(result.diagnostics).toEqual([]);
  });

  it("resolves annotation-set and event-input targets without resolving source-image identity", () => {
    const references: readonly MultimodalAnnotationReference[] = [
      {
        annotationSetId: annotationSet.annotationSetId,
        task: "detection_localization",
        target: {
          kind: "event_input",
          eventInputId: eventInput.eventInputId,
        },
        declaredEligibility: "eligible",
      },
      {
        annotationSetId: annotationSet.annotationSetId,
        task: "species_classification",
        target: { kind: "sample_input_set" },
        declaredEligibility: "not_assessed",
      },
    ];
    const dataset: DraftMultimodalDataset = {
      ...draftDataset,
      samples: [
        {
          ...draftDataset.samples[0],
          annotationReferences: references,
        },
      ],
    };
    const result = resolveReferences(resolverInput({ datasets: [dataset] }));

    expect(result.datasetReports[0].readiness).toBe("ready");
    expect(result.datasetReports[0].diagnostics).toEqual([]);
    expect(result.unresolvedPolicies).toContain(
      "annotation_source_image_identity",
    );
    expect(result.unresolvedPolicies).toContain("annotation_eligibility");
  });

  it("marks the graph indeterminate when sensor sector context is required but absent", () => {
    const sectorInput: ImageFrameInput = {
      ...rgbInput,
      inputId: "input-sector-16",
      sectorId: "sector-16",
    };
    const sectorAssociation: AcquisitionEventInput = {
      ...eventInput,
      inputId: sectorInput.inputId,
    };
    const sectorSet: SampleInputSet = {
      ...inputSet,
      eventInputIds: [sectorAssociation.eventInputId],
    };
    const resultWithoutContext = resolveReferences(
      resolverInput({
        sensorInputs: [sectorInput],
        acquisitionEventInputs: [sectorAssociation],
        sampleInputSets: [sectorSet],
      }),
    );
    const resultWithContext = resolveReferences({
      ...resolverInput({
        sensorInputs: [sectorInput],
        acquisitionEventInputs: [sectorAssociation],
        sampleInputSets: [sectorSet],
      }),
      sensorInputSectorResolutions: [16],
    });

    expect(resultWithoutContext.datasetReports[0].readiness).toBe(
      "indeterminate",
    );
    expect(diagnosticCodes(resultWithoutContext)).toContain(
      "sector_resolution_context_unavailable",
    );
    expect(resultWithContext.datasetReports[0].readiness).toBe("ready");
  });

  it("validates malformed records and sparse collection entries", () => {
    const sparseEvents: AcquisitionEvent[] = [];
    sparseEvents.length = 1;
    const malformedEventInput = {
      ...eventInput,
      inputId: " ",
    } as AcquisitionEventInput;
    const result = resolveReferences(
      resolverInput({
        acquisitionEvents: sparseEvents,
        acquisitionEventInputs: [malformedEventInput],
      }),
    );

    expect(diagnosticCodes(result)).toEqual(
      expect.arrayContaining([
        "sparse_collection_entry",
        "invalid_record_shape",
      ]),
    );
  });

  it("reports own null entries in the acquisition-event-input collection", () => {
    const result = resolveReferences(
      resolverInput({
        acquisitionEventInputs: [
          null,
          eventInput,
        ] as unknown as AcquisitionEventInput[],
      }),
    );

    expect(diagnosticCodes(result)).toContain("invalid_record_shape");
    expect(
      result.diagnostics.some(
        ({ path, code }) =>
          path === "acquisitionEventInputs[0]" &&
          code === "invalid_record_shape",
      ),
    ).toBe(true);
    expect(
      result.diagnostics.some(({ code }) => code === "missing_reference"),
    ).toBe(false);
  });

  it("reports own null entries in the sample-input-set collection", () => {
    const result = resolveReferences(
      resolverInput({
        sampleInputSets: [null, inputSet] as unknown as SampleInputSet[],
      }),
    );

    expect(
      result.diagnostics.some(
        ({ path, code }) =>
          path === "sampleInputSets[0]" && code === "invalid_record_shape",
      ),
    ).toBe(true);
    expect(
      result.diagnostics.some(({ code }) => code === "missing_reference"),
    ).toBe(false);
  });

  it("reports null dataset samples and continues resolving valid sibling samples", () => {
    const datasetWithNullSample = {
      ...draftDataset,
      samples: [...draftDataset.samples, null],
    } as unknown as DraftMultimodalDataset;
    const result = resolveReferences(
      resolverInput({ datasets: [datasetWithNullSample] }),
    );

    expect(
      result.diagnostics.some(
        ({ code, message }) =>
          code === "invalid_record_shape" &&
          message.includes("samples[1] must be an object"),
      ),
    ).toBe(true);
    expect(
      result.diagnostics.some(({ code }) => code === "missing_reference"),
    ).toBe(false);
    expect(result.datasetReports[0].readiness).toBe("blocked");
  });

  it("reports and skips a null dataset collection entry", () => {
    const result = resolveReferences(
      resolverInput({
        datasets: [null, draftDataset] as unknown as DraftMultimodalDataset[],
      }),
    );

    expect(
      result.diagnostics.some(
        ({ path, code }) =>
          path === "datasets[0]" && code === "invalid_record_shape",
      ),
    ).toBe(true);
    expect(result.datasetReports).toHaveLength(1);
    expect(result.datasetReports[0].datasetId).toBe(draftDataset.datasetId);
  });

  it("reports finalized graph readiness separately from finalization eligibility", () => {
    const finalizedDataset = {
      ...draftDataset,
      status: "finalized" as const,
      provenance: "real" as const,
      samples: [
        {
          sampleId: "sample-final",
          sampleInputSetId: inputSet.inputSetId,
          provenance: "real" as const,
          split: "training" as const,
          splitGroupId: "group-final",
        },
      ],
    };
    const result = resolveReferences(
      resolverInput({ datasets: [finalizedDataset] }),
    );

    expect(result.datasetReports[0].readiness).toBe("ready");
    expect(result.datasetReports[0].finalizationEligibility).toBe(
      "not_assessed",
    );
    expect(result.unresolvedPolicies.length).toBeGreaterThan(0);
    expect(result.datasetReports[0]).not.toHaveProperty(
      "scientificEligibility",
    );
    expect(result.datasetReports[0]).not.toHaveProperty("trainingReadiness");
    expect(result).not.toHaveProperty("scientificEligibility");
    expect(result).not.toHaveProperty("trainingReadiness");
  });
});
