import {
  REFERENCE_RESOLUTION_POLICIES_REQUIRING_DECISION,
  resolveReferences,
} from "../models/ReferenceResolver";
import type {
  DatasetReferenceResolutionReport,
  ReferenceResolutionDiagnostic,
  UnresolvedReferenceResolutionPolicy,
} from "../models/ReferenceResolver";
import type { AcquisitionEvent } from "../models/AcquisitionEvent";
import type { AcquisitionEventInput } from "../models/AcquisitionEventInput";
import type { GroundTruthAnnotationSet } from "../models/GroundTruthAnnotation";
import type {
  DraftMultimodalDataset,
  DraftMultimodalDatasetSample,
} from "../models/MultimodalDataset";
import type {
  SampleInputSet,
  SampleInputSetExperimentMode,
} from "../models/SampleInputSet";
import type { SectorResolution } from "../models/Sector";
import type { SensorInput } from "../models/SensorInput";
import type { ReferenceResolverInput } from "../models/ReferenceResolver";

export interface ExistingAcquisitionRecords {
  /** Excludes the event, inputs, associations, and input set assembled here. */
  readonly acquisitionEvents: readonly AcquisitionEvent[];
  readonly acquisitionEventInputs: readonly AcquisitionEventInput[];
  readonly sensorInputs: readonly SensorInput[];
  readonly sampleInputSets: readonly SampleInputSet[];
  readonly annotationSets: readonly GroundTruthAnnotationSet[];
  /** Aligned with sensorInputs; omitted entries remain unknown to validation. */
  readonly sensorInputSectorResolutions?: readonly (
    SectorResolution | undefined
  )[];
}

export interface AssembleDraftSampleInput {
  readonly existingRecords: ExistingAcquisitionRecords;
  readonly acquisitionEvent: AcquisitionEvent;
  readonly sensorInputs: readonly SensorInput[];
  /** One association ID for each sensorInputs entry, in the same order. */
  readonly eventInputIds: readonly string[];
  readonly inputSetId: string;
  readonly experimentMode: SampleInputSetExperimentMode;
  readonly dataset: DraftMultimodalDataset;
  readonly sample: Omit<DraftMultimodalDatasetSample, "sampleInputSetId">;
  /** Aligned with sensorInputs when a record declares sectorId. */
  readonly sensorInputSectorResolutions?: readonly (
    SectorResolution | undefined
  )[];
}

export interface AssemblyDiagnostic {
  readonly stage: "assembly" | "composition_validation";
  readonly code: string;
  readonly severity: "error" | "warning";
  readonly path: string;
  readonly referenceId?: string;
  readonly blocksFinalization: boolean;
  readonly message: string;
}

export type AcquisitionAssemblyDiagnostic =
  AssemblyDiagnostic | ReferenceResolutionDiagnostic;

export interface AssembledDraftSampleArtifacts {
  readonly acquisitionEvent: AcquisitionEvent;
  readonly sensorInputs: readonly SensorInput[];
  readonly acquisitionEventInputs: readonly AcquisitionEventInput[];
  readonly sampleInputSet: SampleInputSet;
  readonly dataset: DraftMultimodalDataset;
}

export interface AssembledDraftSampleResult {
  readonly status: "assembled";
  readonly artifacts: AssembledDraftSampleArtifacts;
  readonly diagnostics: readonly AcquisitionAssemblyDiagnostic[];
  readonly referenceReport: DatasetReferenceResolutionReport;
  readonly finalizationEligibility: "not_assessed";
  readonly unresolvedPolicies: readonly UnresolvedReferenceResolutionPolicy[];
}

export interface FailedDraftSampleResult {
  readonly status: "blocked" | "indeterminate";
  readonly diagnostics: readonly AcquisitionAssemblyDiagnostic[];
  readonly referenceReport?: DatasetReferenceResolutionReport;
}

export type AssemblyResult =
  AssembledDraftSampleResult | FailedDraftSampleResult;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function hasOwn(value: object, key: PropertyKey): boolean {
  return Object.prototype.hasOwnProperty.call(value, key);
}

function addAssemblyDiagnostic(
  diagnostics: AssemblyDiagnostic[],
  code: string,
  path: string,
  message: string,
  options: {
    severity: AssemblyDiagnostic["severity"];
    blocksFinalization: boolean;
    referenceId?: string;
  },
  stage: AssemblyDiagnostic["stage"] = "assembly",
): void {
  diagnostics.push({
    stage,
    code,
    severity: options.severity,
    path,
    message,
    blocksFinalization: options.blocksFinalization,
    ...(options.referenceId === undefined
      ? {}
      : { referenceId: options.referenceId }),
  });
}

function failed(
  diagnostics: readonly AcquisitionAssemblyDiagnostic[],
  referenceReport?: DatasetReferenceResolutionReport,
  status: FailedDraftSampleResult["status"] = "blocked",
): FailedDraftSampleResult {
  return {
    status,
    diagnostics,
    ...(referenceReport === undefined ? {} : { referenceReport }),
  };
}

function validateAlignedArray(
  values: readonly unknown[],
  expectedLength: number,
  path: string,
  fieldName: string,
  diagnostics: AssemblyDiagnostic[],
): void {
  if (values.length !== expectedLength) {
    addAssemblyDiagnostic(
      diagnostics,
      "context_length_mismatch",
      path,
      `${fieldName} must contain one entry per corresponding record`,
      { severity: "error", blocksFinalization: true },
    );
    return;
  }

  for (let index = 0; index < values.length; index += 1) {
    if (!hasOwn(values, index)) {
      addAssemblyDiagnostic(
        diagnostics,
        "sparse_context_entry",
        `${path}[${index}]`,
        `${fieldName} entry must be explicitly present`,
        { severity: "error", blocksFinalization: true },
      );
    }
  }
}

function validateComposition(
  experimentMode: SampleInputSetExperimentMode,
  sensorInputs: readonly SensorInput[],
): AssemblyDiagnostic[] {
  const diagnostics: AssemblyDiagnostic[] = [];
  const usableImageModalities = new Set<"rgb" | "thermal">();
  const allowedModalities =
    experimentMode === "rgb_only"
      ? (["rgb"] as const)
      : experimentMode === "thermal_only"
        ? (["thermal"] as const)
        : (["rgb", "thermal"] as const);

  for (let index = 0; index < sensorInputs.length; index += 1) {
    const path = `sensorInputs[${index}]`;
    if (!hasOwn(sensorInputs, index)) {
      addAssemblyDiagnostic(
        diagnostics,
        "sparse_sensor_input",
        path,
        "sensor input entry must be explicitly present",
        { severity: "error", blocksFinalization: true },
        "composition_validation",
      );
      continue;
    }

    const sensorInput: unknown = sensorInputs[index];
    if (!isRecord(sensorInput)) {
      addAssemblyDiagnostic(
        diagnostics,
        "invalid_sensor_input_record",
        path,
        "sensor input must be an object",
        { severity: "error", blocksFinalization: true },
        "composition_validation",
      );
      continue;
    }

    const inputId =
      typeof sensorInput.inputId === "string" ? sensorInput.inputId : undefined;
    const statePath = `${path}.availabilityStatus`;
    if (sensorInput.availabilityStatus === "missing") {
      addAssemblyDiagnostic(
        diagnostics,
        "input_missing",
        statePath,
        "input is declared missing and does not satisfy a required image modality",
        {
          severity: "warning",
          blocksFinalization: false,
          referenceId: inputId,
        },
        "composition_validation",
      );
    } else if (sensorInput.availabilityStatus === "unavailable") {
      addAssemblyDiagnostic(
        diagnostics,
        "input_unavailable",
        statePath,
        "input is declared unavailable and does not satisfy a required image modality",
        {
          severity: "warning",
          blocksFinalization: false,
          referenceId: inputId,
        },
        "composition_validation",
      );
    } else if (
      sensorInput.availabilityStatus === "received" &&
      sensorInput.validityStatus === "invalid"
    ) {
      addAssemblyDiagnostic(
        diagnostics,
        "input_invalid",
        `${path}.validityStatus`,
        "input is declared invalid and does not satisfy a required image modality",
        {
          severity: "warning",
          blocksFinalization: false,
          referenceId: inputId,
        },
        "composition_validation",
      );
    } else if (
      sensorInput.availabilityStatus === "received" &&
      sensorInput.validityStatus === "unassessed"
    ) {
      addAssemblyDiagnostic(
        diagnostics,
        "input_unassessed",
        `${path}.validityStatus`,
        "input validity is unassessed and does not satisfy a required image modality",
        {
          severity: "warning",
          blocksFinalization: false,
          referenceId: inputId,
        },
        "composition_validation",
      );
    }

    if (sensorInput.inputKind !== "image_frame") {
      addAssemblyDiagnostic(
        diagnostics,
        "input_kind_not_image_frame",
        `${path}.inputKind`,
        "experiment composition requires image-frame inputs; sensor samples are not image frames",
        {
          severity: "error",
          blocksFinalization: true,
          referenceId: inputId,
        },
        "composition_validation",
      );
      continue;
    }

    if (sensorInput.modality !== "rgb" && sensorInput.modality !== "thermal") {
      addAssemblyDiagnostic(
        diagnostics,
        "unsupported_image_modality",
        `${path}.modality`,
        `image-frame modality '${String(sensorInput.modality)}' is unsupported for these experiment modes`,
        {
          severity: "error",
          blocksFinalization: true,
          referenceId: inputId,
        },
        "composition_validation",
      );
      continue;
    }

    if (
      !allowedModalities.some((modality) => modality === sensorInput.modality)
    ) {
      addAssemblyDiagnostic(
        diagnostics,
        "incompatible_image_modality",
        `${path}.modality`,
        `${sensorInput.modality} image frames are not allowed in ${experimentMode}`,
        {
          severity: "error",
          blocksFinalization: true,
          referenceId: inputId,
        },
        "composition_validation",
      );
      continue;
    }

    if (
      sensorInput.availabilityStatus === "received" &&
      sensorInput.validityStatus === "valid"
    ) {
      usableImageModalities.add(sensorInput.modality);
    }
  }

  for (const modality of allowedModalities) {
    if (!usableImageModalities.has(modality)) {
      addAssemblyDiagnostic(
        diagnostics,
        "required_valid_image_modality_missing",
        "experimentMode",
        `${experimentMode} requires at least one received, valid ${modality} image frame`,
        { severity: "error", blocksFinalization: true },
        "composition_validation",
      );
    }
  }

  return diagnostics;
}

function combineSectorResolutionContexts(
  existingRecords: ExistingAcquisitionRecords,
  newInputContext: AssembleDraftSampleInput["sensorInputSectorResolutions"],
  newInputCount: number,
): readonly (SectorResolution | undefined)[] {
  const existingContext = existingRecords.sensorInputSectorResolutions;
  const previous = existingRecords.sensorInputs.map((_, index) =>
    existingContext === undefined ? undefined : existingContext[index],
  );
  const added =
    newInputContext === undefined
      ? new Array<SectorResolution | undefined>(newInputCount).fill(undefined)
      : newInputContext;

  return [...previous, ...added];
}

/**
 * Assembles a draft-only in-memory acquisition sample. Input provenance,
 * modality, thermal metadata, and availability/validity declarations are
 * preserved as supplied; successful assembly does not establish eligibility.
 */
export function assembleDraftSample(
  input: AssembleDraftSampleInput,
): AssemblyResult {
  const assemblyDiagnostics: AssemblyDiagnostic[] = [];

  if (!isRecord(input.acquisitionEvent)) {
    addAssemblyDiagnostic(
      assemblyDiagnostics,
      "invalid_acquisition_event",
      "acquisitionEvent",
      "acquisition event must be an object",
      { severity: "error", blocksFinalization: true },
    );
    return failed(assemblyDiagnostics);
  }

  if (
    !isRecord(input.dataset) ||
    input.dataset.status !== "draft" ||
    !Array.isArray(input.dataset.samples)
  ) {
    addAssemblyDiagnostic(
      assemblyDiagnostics,
      "invalid_draft_dataset",
      "dataset",
      "a draft dataset with a samples array is required",
      { severity: "error", blocksFinalization: true },
    );
    return failed(assemblyDiagnostics);
  }

  if (input.eventInputIds.length !== input.sensorInputs.length) {
    addAssemblyDiagnostic(
      assemblyDiagnostics,
      "event_input_id_count_mismatch",
      "eventInputIds",
      "eventInputIds must contain exactly one ID for each sensor input",
      { severity: "error", blocksFinalization: true },
    );
    return failed(assemblyDiagnostics);
  }

  for (let index = 0; index < input.sensorInputs.length; index += 1) {
    if (!hasOwn(input.sensorInputs, index)) {
      addAssemblyDiagnostic(
        assemblyDiagnostics,
        "sparse_sensor_input",
        `sensorInputs[${index}]`,
        "sensor input entry must be explicitly present",
        { severity: "error", blocksFinalization: true },
      );
    } else if (!isRecord(input.sensorInputs[index])) {
      addAssemblyDiagnostic(
        assemblyDiagnostics,
        "invalid_sensor_input_record",
        `sensorInputs[${index}]`,
        "sensor input must be an object",
        { severity: "error", blocksFinalization: true },
      );
    }

    if (!hasOwn(input.eventInputIds, index)) {
      addAssemblyDiagnostic(
        assemblyDiagnostics,
        "sparse_event_input_id",
        `eventInputIds[${index}]`,
        "event input ID must be explicitly present",
        { severity: "error", blocksFinalization: true },
      );
    }
  }

  validateAlignedArray(
    input.existingRecords.sensorInputSectorResolutions ?? [],
    input.existingRecords.sensorInputSectorResolutions === undefined
      ? 0
      : input.existingRecords.sensorInputs.length,
    "existingRecords.sensorInputSectorResolutions",
    "existing sensor sector-resolution context",
    assemblyDiagnostics,
  );
  if (input.sensorInputSectorResolutions !== undefined) {
    validateAlignedArray(
      input.sensorInputSectorResolutions,
      input.sensorInputs.length,
      "sensorInputSectorResolutions",
      "sensor sector-resolution context",
      assemblyDiagnostics,
    );
  }

  if (assemblyDiagnostics.some(({ severity }) => severity === "error")) {
    return failed(assemblyDiagnostics);
  }

  const compositionDiagnostics = validateComposition(
    input.experimentMode,
    input.sensorInputs,
  );
  assemblyDiagnostics.push(...compositionDiagnostics);

  const acquisitionEventInputs: AcquisitionEventInput[] =
    input.sensorInputs.map((sensorInput, index) => ({
      eventInputId: input.eventInputIds[index],
      eventId: input.acquisitionEvent.eventId,
      inputId: sensorInput.inputId,
    }));

  const sampleInputSet: SampleInputSet = {
    inputSetId: input.inputSetId,
    eventId: input.acquisitionEvent.eventId,
    experimentMode: input.experimentMode,
    eventInputIds: [...input.eventInputIds],
  };

  const sample: DraftMultimodalDatasetSample = {
    ...input.sample,
    sampleInputSetId: sampleInputSet.inputSetId,
  };
  const dataset: DraftMultimodalDataset = {
    ...input.dataset,
    samples: input.dataset.samples.concat(sample),
  };

  const existing = input.existingRecords;
  const sectorResolutionContext = combineSectorResolutionContexts(
    existing,
    input.sensorInputSectorResolutions,
    input.sensorInputs.length,
  );
  const referenceInput: ReferenceResolverInput = {
    acquisitionEvents: [...existing.acquisitionEvents, input.acquisitionEvent],
    acquisitionEventInputs: [
      ...existing.acquisitionEventInputs,
      ...acquisitionEventInputs,
    ],
    sensorInputs: [...existing.sensorInputs, ...input.sensorInputs],
    sampleInputSets: [...existing.sampleInputSets, sampleInputSet],
    annotationSets: [...existing.annotationSets],
    datasets: [dataset],
    sensorInputSectorResolutions: sectorResolutionContext,
  };
  const resolution = resolveReferences(referenceInput);
  const referenceReport = resolution.datasetReports[0];
  const diagnostics: AcquisitionAssemblyDiagnostic[] = [
    ...assemblyDiagnostics,
    ...resolution.diagnostics,
  ];

  if (
    diagnostics.some(
      (item) =>
        item.severity === "error" ||
        ("blocksFinalization" in item && item.blocksFinalization),
    ) ||
    referenceReport.readiness === "blocked"
  ) {
    return failed(diagnostics, referenceReport);
  }

  if (referenceReport.readiness === "indeterminate") {
    return failed(diagnostics, referenceReport, "indeterminate");
  }

  return {
    status: "assembled",
    artifacts: {
      acquisitionEvent: input.acquisitionEvent,
      sensorInputs: [...input.sensorInputs],
      acquisitionEventInputs,
      sampleInputSet,
      dataset,
    },
    diagnostics,
    referenceReport,
    finalizationEligibility: "not_assessed",
    unresolvedPolicies: REFERENCE_RESOLUTION_POLICIES_REQUIRING_DECISION,
  };
}
