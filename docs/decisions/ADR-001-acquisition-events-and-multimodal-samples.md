# ADR-001: Acquisition Events and Multimodal Dataset Samples

- **Status:** Proposed — pending supervisor approval for unresolved scientific
  and operational decisions
- **Decision scope:** Acquisition-event identity, sensor-input associations,
  multimodal dataset samples, and leakage-group identity
- **Implementation status:** Documentation only; no contracts or runtime
  behavior are changed by this ADR

## Context and problem statement

CropGuard AI needs a coherent way to represent one acquisition context that
may include several RGB or thermal inputs, while keeping input identities,
capture times, synchronization, spatial context, annotations, and dataset
samples distinct. The current [Dataset contract](../../src/models/Dataset.ts)
represents one opaque `imageInputReference` per sample. It cannot explicitly
represent an experiment-specific selection of multiple inputs for paired
RGB-Thermal work.

The existing contracts already distinguish individual
[SensorInput](../../src/models/SensorInput.ts), temporal and pivot-relative
[SensorAssociation](../../src/models/SensorAssociation.ts), spatially
contextualized [Observation](../../src/models/Observation.ts),
[GroundTruthAnnotation](../../src/models/GroundTruthAnnotation.ts), and
[ModelEvaluation](../../src/models/ModelEvaluation.ts) identities. They do
not currently define acquisition sessions/events, event-to-input membership,
multimodal input sets, image spatial alignment, or experiment-mode metadata
for evaluation.

This ADR records a recommended architecture, not an approved field protocol or
an implemented system. It does not imply sensors are installed, data has been
collected, inputs are synchronized, or a model has been trained or validated.

## Decision

The following is the **recommended architectural direction**, pending
supervisor approval. It is not yet an implemented or operational commitment.

1. An `AcquisitionEvent` represents a collection context within an
   `AcquisitionSession`.
2. Event membership does not imply simultaneous capture, temporal
   synchronization, or spatial alignment.
3. Each `SensorInput` remains an independent identity with its own modality,
   provenance, availability/validity state, capture timestamp when received,
   and opaque payload reference when a payload exists. Missing or unavailable
   inputs do not receive fabricated timestamps or payload references.
4. A `SampleInputSet` represents an experiment-specific selection of one or
   more sensor inputs belonging to one acquisition event.
5. A sample input set supports RGB-only, Thermal-only, and RGB-Thermal
   compositions. A paired composition requires members from both modalities,
   but its membership does not establish synchronization or alignment.
6. A `DatasetSample` references exactly one sample input set and applicable
   annotation references. It does not own or duplicate input payloads.
7. Do not overload the current single `imageInputReference` field to mean a
   multimodal bundle.
8. Preserve the existing `Dataset` contract for existing single-input
   datasets. Propose a separately versioned multimodal dataset/sample
   contract.
9. Keep event membership, temporal synchronization, pivot-relative spatial
   association, and image spatial alignment as distinct concepts.
10. Keep [GroundTruthAnnotation](../../src/models/GroundTruthAnnotation.ts)
    as the owner of annotation structures and review status.
11. Make annotation applicability to a multimodal sample explicit. Do not
    infer it from common event membership.
12. Use a dataset-version-scoped `splitGroupId` as the proposed canonical
    leakage-prevention group.
13. Keep related RGB/Thermal inputs, source frames, sequences, and derivatives
    together in a split group.
14. Future evaluation-contract design must record the exact input composition
    or experiment mode.

## Detailed Multimodal Contract Design — Proposed

The following detail refines the recommended direction above. “Already
established by ADR-001” means the principle is already recorded in this
proposed ADR; it does not mean supervisor approval or implementation. Technical
recommendations and approval-dependent items remain proposals.

| # | Design statement | Status |
|---|---|---|
| 1 | `AcquisitionEventInput` is a separate association between an `AcquisitionEvent` and a `SensorInput`. The distinct event-input membership concept is already recorded above; this contract name and shape are a refinement. | Recommended technical decision |
| 2 | `SampleInputSet` references `AcquisitionEventInput` IDs rather than raw `SensorInput` IDs, so membership can be resolved explicitly. | Recommended technical decision |
| 3 | `SampleInputSet` has its own ID, one event ID, an experiment mode, and a non-empty list of event-input association IDs. | Recommended technical decision |
| 4 | The initial experiment modes are exactly `rgb_only`, `thermal_only`, and `rgb_thermal`. | Recommended technical decision |
| 5 | These initial modes select `ImageFrameInput` records only. RGB and thermal `SensorSampleInput` records are outside these image experiment modes. | Still requiring scientific/supervisor approval |
| 6 | Resolve modality from the referenced `SensorInput`; do not duplicate modality in `SampleInputSet`. | Recommended technical decision |
| 7 | Duplicate association IDs and duplicate underlying `SensorInput` IDs within one `SampleInputSet` are invalid. | Recommended technical decision |
| 8 | Multiple distinct frames of a required modality are allowed. | Already established by ADR-001 |
| 9 | Event membership does not establish synchronization, spatial alignment, or geographic location. | Already established by ADR-001 |
| 10 | Keep missing, unavailable, invalid, and unassessed input states distinct. No eligibility policy for unassessed inputs is established here. | Already established by ADR-001 |
| 11 | A future multimodal dataset contract references `SampleInputSet` without changing the existing single-input `Dataset` contract. | Already established by ADR-001 |
| 12 | Future evaluation records identify the experiment mode and the exact immutable sample/input-set selection. | Recommended technical decision |
| 13 | Annotation applicability remains explicit and task-specific for detection/localization, counting, and species classification. | Already established by ADR-001 |
| 14 | Leakage grouping preserves relationships among paired modalities, repeated frames, and derivatives. | Already established by ADR-001 |

These recommendations do not imply that event membership establishes
synchronization, image alignment, or georeferencing. A `SampleInputSet` records
the selected composition; it does not establish the scientific suitability of
its inputs or annotations.

## Entity relationships

The relationships below are conceptual references, not database foreign
keys, storage decisions, cardinality guarantees for unapproved workflows, or
claims that corresponding contracts already exist.

| Entity or association | Owns/identifies | References and constraints |
|---|---|---|
| `AcquisitionSession` | A collection session identity | Belongs to an approved field/crop context; its exact temporal and operational boundary remains undecided. |
| `AcquisitionEvent` | One collection context within a session | References its session and may have multiple sensor inputs through event-input membership. |
| `AcquisitionEventInput` | Membership of one input in one event | References one event and one `inputId`; membership does not assert capture simultaneity or synchronization. |
| `SensorInput` | One individual image frame or sensor input | Retains its own modality and provenance; received inputs have their own timestamp and validity state, and payload references remain input-specific when present. It is not the event or the dataset sample. |
| `TemporalSynchronization` | A declared temporal relation among selected inputs | Reuses the existing [SensorAssociation contract](../../src/models/SensorAssociation.ts); no tolerance or synchronization calculation is introduced. |
| Pivot-relative association | An input's declared pivot angle/sector context | Reuses `SensorSpatialAssociation`; it is not image registration or georeferencing. |
| Image spatial alignment | A separately declared relation between image inputs | Future concept distinct from timing and pivot context; method and evidence are unresolved. |
| `SampleInputSet` | One experiment-specific composition of input references | Contains one event ID, one explicit experiment mode, and one or more `AcquisitionEventInput` IDs from that event. It references inputs rather than copying payloads or modality metadata. |
| `DatasetSample` | One sample within a particular dataset/version | References one `SampleInputSet`, provenance/split/group metadata, and annotation references where applicable. |
| Annotation set | Annotation artifact and review state for a source image/input | Reuses the existing Ground Truth contract. The source and task applicability must be explicit; common event membership does not transfer labels. |
| Evaluation run | One evaluation against a dataset version and split | Reuses [ModelEvaluation](../../src/models/ModelEvaluation.ts); future design adds exact input composition/experiment mode. |

One event can contain multiple inputs, including multiple images from one
modality. An input may be referenced by more than one sample input set across
experiment versions, but those sets do not create copies of its payload.
Proposed future contracts should identify an input's event membership and
source/derivative lineage without mutating its identity.

## Proposed lifecycle

1. Establish an acquisition session under a verified field/crop context.
2. Create an event identity for a collection context within that session.
3. Record each input independently with its own modality and provenance;
   record its timestamp and validity when received and its opaque payload
   reference when a payload exists. Associate inputs with the event without
   assuming a common capture instant.
4. Record temporal synchronization only as a separate declared association
   when assessed. Record pivot-relative context separately. If image
   spatial alignment is assessed in the future, record it as a third,
   independent association.
5. Build a sample input set by selecting one or more event inputs for a
   particular experiment: RGB-only, Thermal-only, or RGB-Thermal.
6. Create a dataset sample referencing that input set. Attach applicable
   annotation references without copying annotation artifacts or assuming
   labels apply to every input in the set.
7. Assign the sample to a dataset-version-scoped split group before assigning
   its training, validation, or test split.
8. Record evaluation runs against the exact dataset ID, version, split, and
   experiment input composition.

An event may be incomplete while collection is in progress. A sample input
set intended for a dataset must contain at least one validly referenced input.
An unavailable modality is not represented as a zero-valued input or a
synthetic counterpart.

## Compatibility with existing contracts

| Existing contract | Compatibility direction |
|---|---|
| [Dataset.ts](../../src/models/Dataset.ts) | Keep its current single opaque `imageInputReference` semantics and validator for existing single-input datasets. Do not repurpose that field. Add a separately versioned multimodal sample/dataset contract that references a `SampleInputSet`. |
| [SensorInput.ts](../../src/models/SensorInput.ts) | Reuse it for each input and retain its independent identity and modality metadata. Add event membership and any required derivative lineage through explicit future associations, not copied payload data. |
| [SensorAssociation.ts](../../src/models/SensorAssociation.ts) | Reuse `TemporalSynchronization` as a declared timing relation and `SensorSpatialAssociation` for pivot-relative context. Neither represents event membership or image spatial alignment. |
| [Observation.ts](../../src/models/Observation.ts) | Keep observation identity distinct. A future explicit association may connect an observation to an event/input; do not treat optional classification fields as ground truth. |
| [GroundTruthAnnotation.ts](../../src/models/GroundTruthAnnotation.ts) | Continue to own annotation object structures and review states. Reference annotation artifacts; do not duplicate them in sample input sets. |
| [ModelEvaluation.ts](../../src/models/ModelEvaluation.ts) | Preserve dataset ID/version/split references and status. Future evaluation-contract design must add exact experiment mode/input composition. |

The current `DatasetSample` has only one `imageInputReference`; it has no
input-set relationship. The current `SensorInput` has no event/session
reference. `SensorAssociation` provides no image-plane alignment association.
These are explicit compatibility gaps, not functionality this ADR claims is
already available.

## Leakage-prevention rationale

Use a dataset-version-scoped `splitGroupId` to identify samples that must not
cross training, validation, and test splits. Group together related
RGB/Thermal inputs from an event, source frames, repeated sequence frames,
and all derivatives of a source input. When two or more samples are connected
through these relationships, they must remain in the same split group.

The group boundary may need to extend beyond an event to a sequence, session,
plot, field, or site to support the intended generalization question. That
boundary is not selected by this ADR. The grouping rule must be approved and
documented before split assignment.

The current optional `acquisitionGroupReference` is not sufficient by itself:
it does not require every related sample to have a group reference, discover
missing lineage, or detect visually similar images. A future validator can
check that declared `splitGroupId` members share one split, but cannot prove
the completeness of grouping or detect all leakage without additional
evidence.

## Rejected alternatives

- **Use the acquisition event itself as the dataset sample:** rejected
  because an event can contain inputs not selected for a particular
  experiment, while sample inclusion and modality composition are
  experiment-specific.
- **Store a bare list of input IDs directly on each dataset sample:** rejected
  as the primary model because it has no separate identity for the selected
  composition and makes reuse and traceability of that composition harder.
  The selected inputs belong in a referenced `SampleInputSet`.
- **Overload `imageInputReference` with a bundle reference:** rejected because
  it changes the meaning of an existing field and obscures whether it points
  to one image or a multimodal selection.
- **Treat event membership as proof of synchronization or image alignment:**
  rejected because membership only states collection context. Temporal
  synchronization and spatial alignment require independent declarations.
- **Use `acquisitionGroupReference` alone as guaranteed leakage protection:**
  rejected because it is optional and its validation checks consistency only
  for declared references; it does not ensure complete grouping.
- **Copy sensor payloads or annotation artifacts into sample records:**
  rejected because it duplicates data and weakens source traceability.

## Unresolved decisions requiring supervisor approval

### Scientific and operational decisions

1. What constitutes a session and an event in the approved collection
   workflow, including how incomplete or unavailable captures are represented.
2. Whether a paired/fusion experiment may include inputs declared
   not-synchronized or with insufficient timing information. No time tolerance
   is set here.
3. What evidence is needed to declare temporal synchronization, and what
   separate evidence/method is needed for image spatial alignment.
4. What annotation scope and task-specific applicability are required when
   annotations reference one source image but a sample includes multiple
   modalities.
5. What grouping boundary—event, sequence, session, plot, field, or site—is
   appropriate for each scientific generalization question.

### Implementation decisions

1. How acquisition-event membership and source/derivative lineage are
   represented and validated in future contracts.
2. The schema/versioning and migration strategy for a multimodal dataset
   contract while preserving existing single-input datasets.
3. Whether the proposed explicit `experimentMode` and the image-frame-only
   restriction for initial modes are approved, and how resolved member
   modalities must conform to that mode.
4. How dataset-version-scoped `splitGroupId` is represented, required, and
   checked for completeness.
5. The schema and immutability details for future evaluation records to
   identify experiment mode and the exact sample/input-set selection.

The following additional decisions remain unresolved:

- Whether one `SensorInput` may have membership associations to different
  events, and the uniqueness scope for `AcquisitionEventInput`.
- Whether unassessed inputs may appear in draft sample input sets. No
  eligibility policy for unassessed inputs is selected here.
- Exact task-specific annotation eligibility and evidence rules for
  detection/localization, counting, and species classification.
- How source/derivative lineage will be represented and resolved.
- Which leakage-group boundary is appropriate for each scientific
  generalization question.
- Whether a paired/fusion experiment may use inputs with unknown or
  insufficient synchronization or alignment evidence. No admissibility
  criteria are selected here.

No synchronization tolerance, spatial-alignment method, split boundary,
sensor specification, or scientific performance threshold is selected here.

## Consequences and implementation boundaries

### Expected consequences

- Acquisition context, input payload identity, experiment input composition,
  annotations, dataset samples, and evaluations have distinct identities.
- RGB-only and Thermal-only samples do not depend on the presence of the other
  modality; paired samples reference both explicitly.
- Event membership is compatible with multiple inputs and asynchronous
  capture.
- Annotation applicability and leakage grouping become explicit design
  concerns rather than assumptions inferred from shared references.
- Existing single-input datasets can continue using the current contract
  without silently changing field semantics.

### Boundaries

This ADR does not implement TypeScript contracts, persistence, file access,
sensor integration, synchronization calculations, image registration,
similarity detection, training, inference, or evaluation. It does not create
sample records or select a sensor, insect species, field protocol, or
hardware configuration. Sensor connection, field data, model training, and
detection performance are not claimed.
