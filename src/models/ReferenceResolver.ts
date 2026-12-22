import {
  validateAcquisitionEvent,
  type AcquisitionEvent,
} from "./AcquisitionEvent";
import {
  validateAcquisitionEventInput,
  type AcquisitionEventInput,
} from "./AcquisitionEventInput";
import { validateGroundTruthAnnotationSet } from "./GroundTruthAnnotation";
import type { GroundTruthAnnotationSet } from "./GroundTruthAnnotation";
import { validateMultimodalDataset } from "./MultimodalDataset";
import type { MultimodalDataset } from "./MultimodalDataset";
import { validateSampleInputSet } from "./SampleInputSet";
import type { SampleInputSet } from "./SampleInputSet";
import { validateSensorInput } from "./SensorInput";
import type { SensorInput } from "./SensorInput";
import { isSectorIdCompatibleWithResolution } from "./Sector";
import type { SectorResolution } from "./Sector";

export const REFERENCE_RESOLUTION_READINESS = [
  "ready",
  "blocked",
  "indeterminate",
] as const;

export type ReferenceResolutionReadiness =
  (typeof REFERENCE_RESOLUTION_READINESS)[number];

export const REFERENCE_RESOLUTION_POLICIES_REQUIRING_DECISION = [
  "acquisition_session_existence",
  "input_state_finalization_policy",
  "annotation_eligibility",
  "annotation_source_image_identity",
  "input_to_dataset_provenance_mapping",
  "cross_event_input_membership_uniqueness",
  "temporal_spatial_association_finalization_policy",
] as const;

export type UnresolvedReferenceResolutionPolicy =
  (typeof REFERENCE_RESOLUTION_POLICIES_REQUIRING_DECISION)[number];

export type ReferenceNamespace =
  | "acquisition_event"
  | "acquisition_event_input"
  | "sensor_input"
  | "sample_input_set"
  | "ground_truth_annotation_set";

export type ReferenceDiagnosticStage =
  | "structural_validation"
  | "identity_indexing"
  | "reference_resolution"
  | "relationship_consistency";

export interface ReferenceResolutionDiagnostic {
  readonly stage: ReferenceDiagnosticStage;
  readonly code: string;
  readonly severity: "error" | "indeterminate";
  readonly path: string;
  readonly referenceId?: string;
  readonly referenceNamespace?: ReferenceNamespace;
  readonly blocksFinalization: boolean;
  readonly message: string;
}

export interface ReferenceResolverInput {
  readonly acquisitionEvents: readonly AcquisitionEvent[];
  readonly acquisitionEventInputs: readonly AcquisitionEventInput[];
  readonly sensorInputs: readonly SensorInput[];
  readonly sampleInputSets: readonly SampleInputSet[];
  readonly annotationSets: readonly GroundTruthAnnotationSet[];
  readonly datasets: readonly MultimodalDataset[];
  /**
   * Optional per-record context used by the existing SensorInput validator.
   * It is indexed like sensorInputs and must be supplied rather than inferred
   * when an input declares a sectorId.
   */
  readonly sensorInputSectorResolutions?: readonly (
    SectorResolution | undefined
  )[];
}

export type ReferenceIdentityIndex<T> = ReadonlyMap<string, readonly T[]>;

export interface ReferenceIndexes {
  readonly acquisitionEvents: ReferenceIdentityIndex<AcquisitionEvent>;
  readonly acquisitionEventInputs: ReferenceIdentityIndex<AcquisitionEventInput>;
  readonly sensorInputs: ReferenceIdentityIndex<SensorInput>;
  readonly sampleInputSets: ReferenceIdentityIndex<SampleInputSet>;
  readonly annotationSets: ReferenceIdentityIndex<GroundTruthAnnotationSet>;
}

export interface DatasetReferenceResolutionReport {
  readonly datasetId: string;
  readonly datasetVersion: string;
  /** Readiness of the in-scope reference graph, not finalization eligibility. */
  readonly readiness: ReferenceResolutionReadiness;
  /** This phase does not establish finalization eligibility. */
  readonly finalizationEligibility: "not_assessed";
  readonly diagnostics: readonly ReferenceResolutionDiagnostic[];
}

export interface ReferenceResolutionResult {
  readonly indexes: ReferenceIndexes;
  readonly diagnostics: readonly ReferenceResolutionDiagnostic[];
  readonly datasetReports: readonly DatasetReferenceResolutionReport[];
  readonly unresolvedPolicies: readonly UnresolvedReferenceResolutionPolicy[];
}

interface IndexedRecord<T> {
  readonly value: T;
  readonly path: string;
  readonly structurallyValid: boolean;
  readonly structurallyIndeterminate: boolean;
}

type InternalIdentityIndex<T> = Map<string, IndexedRecord<T>[]>;

interface ValidationOutcome {
  readonly isValid: boolean;
  readonly isIndeterminate?: boolean;
}

interface NamespaceIndex {
  readonly namespace: ReferenceNamespace;
  readonly ids: ReadonlySet<string>;
}

const namespaceLabels: Readonly<Record<ReferenceNamespace, string>> = {
  acquisition_event: "AcquisitionEvent",
  acquisition_event_input: "AcquisitionEventInput",
  sensor_input: "SensorInput",
  sample_input_set: "SampleInputSet",
  ground_truth_annotation_set: "GroundTruthAnnotationSet",
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

function hasOwn(value: object, key: PropertyKey): boolean {
  return Object.prototype.hasOwnProperty.call(value, key);
}

function diagnostic(
  stage: ReferenceDiagnosticStage,
  code: string,
  severity: ReferenceResolutionDiagnostic["severity"],
  path: string,
  message: string,
  options: {
    referenceId?: string;
    referenceNamespace?: ReferenceNamespace;
    blocksFinalization: boolean;
  },
): ReferenceResolutionDiagnostic {
  return {
    stage,
    code,
    severity,
    path,
    message,
    blocksFinalization: options.blocksFinalization,
    ...(options.referenceId === undefined
      ? {}
      : { referenceId: options.referenceId }),
    ...(options.referenceNamespace === undefined
      ? {}
      : { referenceNamespace: options.referenceNamespace }),
  };
}

function addValidationDiagnostics(
  result: { readonly isValid: boolean; readonly errors: readonly string[] },
  path: string,
  namespace: ReferenceNamespace | undefined,
  referenceId: unknown,
  diagnostics: ReferenceResolutionDiagnostic[],
): boolean {
  if (result.isValid) {
    return true;
  }

  diagnostics.push(
    diagnostic(
      "structural_validation",
      "invalid_record_shape",
      "error",
      path,
      result.errors.join("; "),
      {
        referenceId: isNonEmptyString(referenceId) ? referenceId : undefined,
        referenceNamespace: namespace,
        blocksFinalization: true,
      },
    ),
  );
  return false;
}

function buildIndex<T extends object>(
  records: readonly T[],
  collectionPath: string,
  namespace: ReferenceNamespace,
  identityField: string,
  getIdentity: (record: T) => unknown,
  validate: (record: T, index: number) => ValidationOutcome,
  diagnostics: ReferenceResolutionDiagnostic[],
): InternalIdentityIndex<T> {
  const index = new Map<string, IndexedRecord<T>[]>();

  for (let recordIndex = 0; recordIndex < records.length; recordIndex += 1) {
    const path = `${collectionPath}[${recordIndex}]`;
    if (!hasOwn(records, recordIndex)) {
      diagnostics.push(
        diagnostic(
          "structural_validation",
          "sparse_collection_entry",
          "error",
          path,
          "collection entry is missing",
          { referenceNamespace: namespace, blocksFinalization: true },
        ),
      );
      continue;
    }

    const rawRecord: unknown = records[recordIndex];
    if (!isRecord(rawRecord)) {
      diagnostics.push(
        diagnostic(
          "structural_validation",
          "invalid_record_shape",
          "error",
          path,
          "record must be an object",
          { referenceNamespace: namespace, blocksFinalization: true },
        ),
      );
      continue;
    }

    const record = rawRecord as T;
    const outcome = validate(record, recordIndex);
    const identity = getIdentity(record);
    if (!isNonEmptyString(identity)) {
      diagnostics.push(
        diagnostic(
          "identity_indexing",
          "invalid_identity",
          "error",
          `${path}.${identityField}`,
          `${identityField} must be a non-empty string to be indexed`,
          { referenceNamespace: namespace, blocksFinalization: true },
        ),
      );
      continue;
    }

    const entries = index.get(identity) ?? [];
    entries.push({
      value: record,
      path,
      structurallyValid: outcome.isValid,
      structurallyIndeterminate: outcome.isIndeterminate === true,
    });
    index.set(identity, entries);
  }

  for (const [identity, entries] of index) {
    if (entries.length > 1) {
      diagnostics.push(
        diagnostic(
          "identity_indexing",
          "duplicate_identity",
          "error",
          entries[1].path,
          `${identityField} '${identity}' occurs more than once in the ${namespaceLabels[namespace]} namespace`,
          {
            referenceId: identity,
            referenceNamespace: namespace,
            blocksFinalization: true,
          },
        ),
      );
    }
  }

  return index;
}

function publicIndex<T>(
  index: InternalIdentityIndex<T>,
): ReferenceIdentityIndex<T> {
  return new Map(
    [...index.entries()].map(([identity, entries]) => [
      identity,
      entries.map((entry) => entry.value),
    ]),
  );
}

function namespaceIndex<T>(
  namespace: ReferenceNamespace,
  index: InternalIdentityIndex<T>,
): NamespaceIndex {
  return { namespace, ids: new Set(index.keys()) };
}

function namespaceKey(namespace: ReferenceNamespace, identity: string): string {
  return `${namespace}\u0000${identity}`;
}

function resolveReference<T>(
  identity: string,
  targetNamespace: ReferenceNamespace,
  targetIndex: InternalIdentityIndex<T>,
  allIndexes: readonly NamespaceIndex[],
  path: string,
  diagnostics: ReferenceResolutionDiagnostic[],
): IndexedRecord<T> | undefined {
  const entries = targetIndex.get(identity);
  if (entries === undefined) {
    const foundInOtherNamespaces = allIndexes
      .filter(
        ({ namespace, ids }) =>
          namespace !== targetNamespace && ids.has(identity),
      )
      .map(({ namespace }) => namespaceLabels[namespace]);
    const isWrongNamespace = foundInOtherNamespaces.length > 0;
    diagnostics.push(
      diagnostic(
        "reference_resolution",
        isWrongNamespace ? "wrong_namespace_reference" : "missing_reference",
        "error",
        path,
        isWrongNamespace
          ? `reference '${identity}' is not a ${namespaceLabels[targetNamespace]} identity; it exists in ${foundInOtherNamespaces.join(", ")}`
          : `referenced ${namespaceLabels[targetNamespace]} '${identity}' does not exist`,
        {
          referenceId: identity,
          referenceNamespace: targetNamespace,
          blocksFinalization: true,
        },
      ),
    );
    return undefined;
  }

  if (entries.length > 1) {
    diagnostics.push(
      diagnostic(
        "reference_resolution",
        "ambiguous_reference",
        "error",
        path,
        `reference '${identity}' matches multiple ${namespaceLabels[targetNamespace]} records`,
        {
          referenceId: identity,
          referenceNamespace: targetNamespace,
          blocksFinalization: true,
        },
      ),
    );
    return undefined;
  }

  const entry = entries[0];
  if (!entry.structurallyValid) {
    diagnostics.push(
      diagnostic(
        "reference_resolution",
        "invalid_reference_target",
        "error",
        path,
        `referenced ${namespaceLabels[targetNamespace]} '${identity}' has an invalid structure`,
        {
          referenceId: identity,
          referenceNamespace: targetNamespace,
          blocksFinalization: true,
        },
      ),
    );
    return undefined;
  }

  return entry;
}

function addRelationshipMismatch(
  path: string,
  referenceId: string,
  referenceNamespace: ReferenceNamespace,
  message: string,
  diagnostics: ReferenceResolutionDiagnostic[],
): void {
  diagnostics.push(
    diagnostic(
      "relationship_consistency",
      "relationship_mismatch",
      "error",
      path,
      message,
      {
        referenceId,
        referenceNamespace,
        blocksFinalization: true,
      },
    ),
  );
}

function getIndexRecord<T>(
  index: InternalIdentityIndex<T>,
  identity: unknown,
): IndexedRecord<T> | undefined {
  if (!isNonEmptyString(identity)) {
    return undefined;
  }
  const entries = index.get(identity);
  return entries?.length === 1 ? entries[0] : undefined;
}

function addReferencedIdentity(
  identities: Set<string>,
  namespace: ReferenceNamespace,
  identity: unknown,
): void {
  if (isNonEmptyString(identity)) {
    identities.add(namespaceKey(namespace, identity));
  }
}

function validateSensorInputRecord(
  record: SensorInput,
  recordIndex: number,
  sectorResolutions: ReferenceResolverInput["sensorInputSectorResolutions"],
  diagnostics: ReferenceResolutionDiagnostic[],
): ValidationOutcome {
  const identity = record.inputId;
  const hasDeclaredSector =
    typeof record.sectorId === "string" && record.sectorId.trim().length > 0;
  const hasResolutionArray =
    sectorResolutions !== undefined &&
    hasOwn(sectorResolutions, recordIndex) &&
    sectorResolutions[recordIndex] !== undefined;
  const suppliedResolution = hasResolutionArray
    ? sectorResolutions?.[recordIndex]
    : undefined;

  const validation = validateSensorInput(record, suppliedResolution ?? 8);
  const unresolvedSectorError =
    hasDeclaredSector && suppliedResolution === undefined
      ? "sectorId is not available at the selected resolution"
      : undefined;
  const structuralErrors =
    unresolvedSectorError === undefined
      ? [...validation.errors]
      : validation.errors.filter((error) => error !== unresolvedSectorError);

  if (
    unresolvedSectorError !== undefined &&
    typeof record.sectorId === "string" &&
    !isSectorIdCompatibleWithResolution(record.sectorId, 8) &&
    !isSectorIdCompatibleWithResolution(record.sectorId, 16)
  ) {
    structuralErrors.push(
      "sectorId is not available at a supported resolution",
    );
  }

  if (structuralErrors.length > 0) {
    addValidationDiagnostics(
      { isValid: false, errors: structuralErrors },
      `sensorInputs[${recordIndex}]`,
      "sensor_input",
      identity,
      diagnostics,
    );
    return { isValid: false };
  }

  if (unresolvedSectorError !== undefined) {
    diagnostics.push(
      diagnostic(
        "structural_validation",
        "sector_resolution_context_unavailable",
        "indeterminate",
        `sensorInputs[${recordIndex}].sectorId`,
        "the declared sector cannot be structurally checked without caller-supplied sector resolution context",
        {
          referenceId: isNonEmptyString(identity) ? identity : undefined,
          referenceNamespace: "sensor_input",
          blocksFinalization: false,
        },
      ),
    );
    return { isValid: true, isIndeterminate: true };
  }

  return { isValid: validation.isValid };
}

/**
 * Resolves the in-memory identity graph only. It does not resolve storage,
 * sessions, source-image identity, modality conformity, provenance mappings,
 * synchronization, spatial alignment, or scientific eligibility.
 */
export function resolveReferences(
  input: ReferenceResolverInput,
): ReferenceResolutionResult {
  const diagnostics: ReferenceResolutionDiagnostic[] = [];

  const acquisitionEvents = buildIndex(
    input.acquisitionEvents,
    "acquisitionEvents",
    "acquisition_event",
    "eventId",
    (record) => record.eventId,
    (record, recordIndex) => ({
      isValid: addValidationDiagnostics(
        validateAcquisitionEvent(record),
        `acquisitionEvents[${recordIndex}]`,
        "acquisition_event",
        record.eventId,
        diagnostics,
      ),
    }),
    diagnostics,
  );

  const sensorInputs = buildIndex(
    input.sensorInputs,
    "sensorInputs",
    "sensor_input",
    "inputId",
    (record) => record.inputId,
    (record, recordIndex) =>
      validateSensorInputRecord(
        record,
        recordIndex,
        input.sensorInputSectorResolutions,
        diagnostics,
      ),
    diagnostics,
  );

  const acquisitionEventInputs = buildIndex(
    input.acquisitionEventInputs,
    "acquisitionEventInputs",
    "acquisition_event_input",
    "eventInputId",
    (record) => record.eventInputId,
    (record, recordIndex) => ({
      isValid: addValidationDiagnostics(
        validateAcquisitionEventInput(record),
        `acquisitionEventInputs[${recordIndex}]`,
        "acquisition_event_input",
        record.eventInputId,
        diagnostics,
      ),
    }),
    diagnostics,
  );

  const sampleInputSets = buildIndex(
    input.sampleInputSets,
    "sampleInputSets",
    "sample_input_set",
    "inputSetId",
    (record) => record.inputSetId,
    (record, recordIndex) => ({
      isValid: addValidationDiagnostics(
        validateSampleInputSet(record),
        `sampleInputSets[${recordIndex}]`,
        "sample_input_set",
        record.inputSetId,
        diagnostics,
      ),
    }),
    diagnostics,
  );

  const annotationSets = buildIndex(
    input.annotationSets,
    "annotationSets",
    "ground_truth_annotation_set",
    "annotationSetId",
    (record) => record.annotationSetId,
    (record, recordIndex) => ({
      isValid: addValidationDiagnostics(
        validateGroundTruthAnnotationSet(record),
        `annotationSets[${recordIndex}]`,
        "ground_truth_annotation_set",
        record.annotationSetId,
        diagnostics,
      ),
    }),
    diagnostics,
  );

  const allIndexes = [
    namespaceIndex("acquisition_event", acquisitionEvents),
    namespaceIndex("acquisition_event_input", acquisitionEventInputs),
    namespaceIndex("sensor_input", sensorInputs),
    namespaceIndex("sample_input_set", sampleInputSets),
    namespaceIndex("ground_truth_annotation_set", annotationSets),
  ];

  for (const [
    recordIndex,
    eventInput,
  ] of input.acquisitionEventInputs.entries()) {
    if (!hasOwn(input.acquisitionEventInputs, recordIndex)) {
      continue;
    }
    if (!isRecord(eventInput)) {
      continue;
    }
    const entry = getIndexRecord(
      acquisitionEventInputs,
      eventInput.eventInputId,
    );
    if (entry === undefined || !entry.structurallyValid) {
      continue;
    }

    resolveReference(
      eventInput.eventId,
      "acquisition_event",
      acquisitionEvents,
      allIndexes,
      `${entry.path}.eventId`,
      diagnostics,
    );
    resolveReference(
      eventInput.inputId,
      "sensor_input",
      sensorInputs,
      allIndexes,
      `${entry.path}.inputId`,
      diagnostics,
    );
  }

  for (const [recordIndex, inputSet] of input.sampleInputSets.entries()) {
    if (!hasOwn(input.sampleInputSets, recordIndex)) {
      continue;
    }
    if (!isRecord(inputSet)) {
      continue;
    }
    const setEntry = getIndexRecord(sampleInputSets, inputSet.inputSetId);
    if (setEntry === undefined || !setEntry.structurallyValid) {
      continue;
    }

    resolveReference(
      inputSet.eventId,
      "acquisition_event",
      acquisitionEvents,
      allIndexes,
      `${setEntry.path}.eventId`,
      diagnostics,
    );

    const underlyingInputIds = new Set<string>();
    for (
      let associationIndex = 0;
      associationIndex < inputSet.eventInputIds.length;
      associationIndex += 1
    ) {
      if (!hasOwn(inputSet.eventInputIds, associationIndex)) {
        continue;
      }

      const eventInputId = inputSet.eventInputIds[associationIndex];
      const eventInputEntry = resolveReference(
        eventInputId,
        "acquisition_event_input",
        acquisitionEventInputs,
        allIndexes,
        `${setEntry.path}.eventInputIds[${associationIndex}]`,
        diagnostics,
      );
      if (eventInputEntry === undefined) {
        continue;
      }

      const eventInput = eventInputEntry.value;
      if (eventInput.eventId !== inputSet.eventId) {
        addRelationshipMismatch(
          `${setEntry.path}.eventInputIds[${associationIndex}]`,
          inputSet.inputSetId,
          "sample_input_set",
          `event input '${eventInputId}' belongs to event '${eventInput.eventId}', not the input set's declared event '${inputSet.eventId}'`,
          diagnostics,
        );
      }

      if (underlyingInputIds.has(eventInput.inputId)) {
        diagnostics.push(
          diagnostic(
            "relationship_consistency",
            "duplicate_underlying_input",
            "error",
            `${setEntry.path}.eventInputIds[${associationIndex}]`,
            `underlying sensor input '${eventInput.inputId}' is included more than once in this input set`,
            {
              referenceId: eventInput.inputId,
              referenceNamespace: "sensor_input",
              blocksFinalization: true,
            },
          ),
        );
      } else {
        underlyingInputIds.add(eventInput.inputId);
      }
    }
  }

  const datasetReports: DatasetReferenceResolutionReport[] = [];
  for (const [datasetIndex, dataset] of input.datasets.entries()) {
    if (!hasOwn(input.datasets, datasetIndex)) {
      continue;
    }

    const datasetPath = `datasets[${datasetIndex}]`;
    const datasetValidation = validateMultimodalDataset(dataset);
    if (!isRecord(dataset)) {
      addValidationDiagnostics(
        datasetValidation,
        datasetPath,
        undefined,
        undefined,
        diagnostics,
      );
      continue;
    }
    addValidationDiagnostics(
      datasetValidation,
      datasetPath,
      undefined,
      dataset.datasetId,
      diagnostics,
    );

    const relatedIdentities = new Set<string>();
    const datasetRecord = dataset as unknown as Record<string, unknown>;
    addReferencedIdentity(
      relatedIdentities,
      "sample_input_set",
      datasetRecord.datasetId,
    );

    if (Array.isArray(datasetRecord.samples)) {
      for (
        let sampleIndex = 0;
        sampleIndex < datasetRecord.samples.length;
        sampleIndex += 1
      ) {
        if (!hasOwn(datasetRecord.samples, sampleIndex)) {
          continue;
        }

        const sample = datasetRecord.samples[sampleIndex];
        if (!isRecord(sample)) {
          continue;
        }

        addReferencedIdentity(
          relatedIdentities,
          "sample_input_set",
          sample.sampleInputSetId,
        );
        const sampleInputSetId = sample.sampleInputSetId;
        if (isNonEmptyString(sampleInputSetId)) {
          resolveReference(
            sampleInputSetId,
            "sample_input_set",
            sampleInputSets,
            allIndexes,
            `${datasetPath}.samples[${sampleIndex}].sampleInputSetId`,
            diagnostics,
          );
          const setEntry = getIndexRecord(sampleInputSets, sampleInputSetId);
          if (setEntry?.structurallyValid) {
            const inputSet = setEntry.value;
            addReferencedIdentity(
              relatedIdentities,
              "acquisition_event",
              inputSet.eventId,
            );
            for (const eventInputId of inputSet.eventInputIds) {
              addReferencedIdentity(
                relatedIdentities,
                "acquisition_event_input",
                eventInputId,
              );
              const eventInputEntry = getIndexRecord(
                acquisitionEventInputs,
                eventInputId,
              );
              if (eventInputEntry !== undefined) {
                addReferencedIdentity(
                  relatedIdentities,
                  "sensor_input",
                  eventInputEntry.value.inputId,
                );
              }
            }
          }
        }

        if (Array.isArray(sample.annotationReferences)) {
          for (
            let annotationIndex = 0;
            annotationIndex < sample.annotationReferences.length;
            annotationIndex += 1
          ) {
            if (!hasOwn(sample.annotationReferences, annotationIndex)) {
              continue;
            }
            const annotationReference: unknown =
              sample.annotationReferences[annotationIndex];
            if (!isRecord(annotationReference)) {
              continue;
            }

            addReferencedIdentity(
              relatedIdentities,
              "ground_truth_annotation_set",
              annotationReference.annotationSetId,
            );
            if (isNonEmptyString(annotationReference.annotationSetId)) {
              resolveReference(
                annotationReference.annotationSetId,
                "ground_truth_annotation_set",
                annotationSets,
                allIndexes,
                `${datasetPath}.samples[${sampleIndex}].annotationReferences[${annotationIndex}].annotationSetId`,
                diagnostics,
              );
            }

            const target = annotationReference.target;
            if (
              isRecord(target) &&
              target.kind === "event_input" &&
              isNonEmptyString(target.eventInputId)
            ) {
              addReferencedIdentity(
                relatedIdentities,
                "acquisition_event_input",
                target.eventInputId,
              );
              resolveReference(
                target.eventInputId,
                "acquisition_event_input",
                acquisitionEventInputs,
                allIndexes,
                `${datasetPath}.samples[${sampleIndex}].annotationReferences[${annotationIndex}].target.eventInputId`,
                diagnostics,
              );
            }
          }
        }
      }
    }

    const datasetDiagnostics = diagnostics.filter(
      (item) =>
        item.path === datasetPath ||
        item.path.startsWith(`${datasetPath}.`) ||
        (item.referenceId !== undefined &&
          item.referenceNamespace !== undefined &&
          relatedIdentities.has(
            namespaceKey(item.referenceNamespace, item.referenceId),
          )),
    );
    const hasBlockingDiagnostic = datasetDiagnostics.some(
      (item) => item.blocksFinalization,
    );
    const hasIndeterminateDiagnostic = datasetDiagnostics.some(
      (item) => item.severity === "indeterminate",
    );
    const readiness: ReferenceResolutionReadiness = hasBlockingDiagnostic
      ? "blocked"
      : hasIndeterminateDiagnostic
        ? "indeterminate"
        : "ready";

    datasetReports.push({
      datasetId: dataset.datasetId,
      datasetVersion: dataset.datasetVersion,
      readiness,
      finalizationEligibility: "not_assessed",
      diagnostics: datasetDiagnostics,
    });
  }

  return {
    indexes: {
      acquisitionEvents: publicIndex(acquisitionEvents),
      acquisitionEventInputs: publicIndex(acquisitionEventInputs),
      sensorInputs: publicIndex(sensorInputs),
      sampleInputSets: publicIndex(sampleInputSets),
      annotationSets: publicIndex(annotationSets),
    },
    diagnostics,
    datasetReports,
    unresolvedPolicies: REFERENCE_RESOLUTION_POLICIES_REQUIRING_DECISION,
  };
}
