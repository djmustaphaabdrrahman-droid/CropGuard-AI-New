# CropGuard AI Dataset Architecture

**Document status:** Proposed scientific architecture for review before
additional TypeScript contracts are designed. Existing code behavior and
domain types are identified as **Established**; conceptual entities,
relationships, and future capabilities are marked **Proposed**. This document
does not define a database, storage provider, field deployment, or operational
sensor system.

## 1. Purpose and scientific scope

This architecture defines how CropGuard AI should distinguish agricultural
context, collection sessions, acquisition events, sensor inputs, observations,
ground truth, dataset samples, and evaluation experiments. It is intended to
guide future contract design while preserving scientific traceability and
avoiding unsupported sensor, pest, or model claims.

All three initial crops are in scope from the beginning:

| Crop | Botanical name |
|---|---|
| Durum wheat | *Triticum durum* |
| Bread wheat | *Triticum aestivum* |
| Barley | *Hordeum vulgare* |

RGB and thermal are core acquisition modalities. The architecture supports
RGB-only, thermal-only, and paired RGB-thermal research. It keeps direct
thermal observation of insects separate from indirect observation of crop
temperature anomalies. A crop temperature anomaly is not evidence that an
insect is present; water stress, soil conditions, disease, nutrition, weather,
radiation, and other factors may produce similar anomalies.

**Established constraint:** no physical sensors are claimed to be connected,
no field data is claimed to exist, and no AI model is claimed to be trained or
validated. No thermal species-identification capability or field performance
is established.

## 2. Entity and identity hierarchy

**Proposed:** use separate identities for each concept. A reference between
entities must not collapse their identity or assert a scientific conclusion.
The relationship map below is conceptual, not a persistence schema or a
claim that the current contracts implement these links.

<!-- mermaid-checked: every attribute is `<type> <name> [<key>] ["<description>"]` with at most one of PK/FK/UK, no \n in descriptions, no {} in descriptions, every relationship label is double-quoted -->
```mermaid
erDiagram
    FIELD ||--o{ CROP_CONTEXT : "has crop contexts"
    CROP_CONTEXT ||--o{ ACQUISITION_SESSION : "provides context"
    ACQUISITION_SESSION ||--o{ ACQUISITION_EVENT : "contains"
    ACQUISITION_EVENT ||--o{ SENSOR_INPUT : "may collect"
    ACQUISITION_EVENT ||--o{ OBSERVATION : "may contextualize"
    SENSOR_INPUT ||--o{ ANNOTATION_SET : "may be source for"
    SAMPLE_INPUT_SET ||--|{ INPUT_SET_MEMBER : "has members"
    SENSOR_INPUT ||--o{ INPUT_SET_MEMBER : "is referenced by"
    SAMPLE_INPUT_SET ||--o{ DATASET_SAMPLE : "may be used by"
    DATASET ||--o{ DATASET_SAMPLE : "contains"
    ANNOTATION_SET o|--o{ DATASET_SAMPLE : "optional ground truth"
    DATASET ||--o{ EVALUATION_RUN : "is referenced by"
    FIELD {
        string fieldId
    }
    CROP_CONTEXT {
        string cropContextId
    }
    ACQUISITION_SESSION {
        string sessionId
    }
    ACQUISITION_EVENT {
        string eventId
    }
    SENSOR_INPUT {
        string inputId
    }
    OBSERVATION {
        string observationId
    }
    ANNOTATION_SET {
        string annotationSetId
    }
    SAMPLE_INPUT_SET {
        string inputSetId
    }
    INPUT_SET_MEMBER {
        string memberId
        string inputSetId
        string inputId
    }
    DATASET {
        string datasetId
        string datasetVersion
    }
    DATASET_SAMPLE {
        string sampleId
    }
    EVALUATION_RUN {
        string evaluationId
    }
```

In the diagram, one acquisition event may have multiple inputs, including
multiple RGB frames, thermal inputs, or other declared inputs. A sample input
set is a proposed logical composition: one modality for a single-modality
experiment, or multiple input references for a paired/fusion experiment. The
diagram's links are proposed associations; they do not imply database foreign
keys, stored entities, exact timing, or validated data.

| Identity | Identifies | Must remain distinct from |
|---|---|---|
| `cropId` / crop context ID | A crop taxon or crop-in-field context | Field, session, image, sample, or pest label |
| `fieldId` | A managed field or plot context | Geographic coordinates unless independently recorded |
| `sessionId` | A collection visit or session | Individual event, input, or observation |
| `eventId` | A particular acquisition context or scene/event | Each camera frame and synchronization status |
| `inputId` | One sensor input, such as an image frame or sensor sample | The event, observation, annotation, or dataset sample |
| `observationId` | One recorded observation/contextual record | A ground-truth object annotation or model prediction |
| `annotationSetId` and `annotationId` | An annotation artifact/set and its object entries | Source image and model output |
| `datasetId` + `datasetVersion` and `sampleId` | A dataset release/version and one included sample | Source input, acquisition event, or evaluation |
| `evaluationId` | One evaluation run against a dataset version/split | Model identity, prediction artifact, or metric result |

These are conceptual identity roles; not all are represented in current
TypeScript contracts.

## 3. Crop and field context

**Proposed:** represent stable field/plot identity separately from a
time-bounded crop context. A field may have multiple crop contexts over time;
each crop context identifies one of the three named crops and may reference
verified cultivar, season, growth stage, or management metadata when
available. Crop records are not inferred from image appearance where identity
is uncertain.

The existing contracts do not define crop, cultivar, crop-cycle, field, or
plot entities. Crop context must therefore be designed without extending a
sensor or pest taxonomy implicitly. A field ID alone does not establish
geographic coordinates, a surveyed boundary, or georeferencing.

## 4. Acquisition session and event model

**Proposed:** an `AcquisitionSession` groups a visit or collection period under
a field/crop context. An `AcquisitionEvent` identifies a particular
observation opportunity or scene within that session. An event can be linked
to zero, one, or many sensor inputs as the experiment permits; multiple frames
from one modality and inputs from different modalities must not be forced into
one image record.

An event ID is a grouping reference, not a claim that different inputs share
an exact capture instant. Each input retains its own timestamp, clock source,
and timing uncertainty where available. Synchronization is a separate
declaration, not an automatic consequence of sharing an event ID.

**Current gap:** no `AcquisitionSession` or `AcquisitionEvent` contract
exists, and `SensorInput` has no event/session reference. The event-to-input
association and event identity rules require design before implementation.

## 5. RGB input organization

**Established:** `SensorInput` supports RGB image-frame modality with a unique
input ID, declared input kind, availability/validity state, timestamp when
received, and optional dimensions, encoding, format, sensor ID, and opaque
payload reference.

**Proposed:** preserve each original RGB input as its own input identity. Link
cropped, resized, annotated, or otherwise processed derivatives to their
source and record the transformation, rather than replacing or conflating the
source input. Associate multiple RGB frames with their acquisition event.
An RGB-only experiment selects RGB inputs without requiring thermal inputs.

An RGB image may support detection/localization, counting, or taxonomic
classification only when its annotations and review meet the requirements of
that task. RGB appearance alone is not expert confirmation of species
identity.

## 6. Thermal input organization

Thermal remains a core research modality and is independently usable in a
thermal-only experiment. A thermal input must identify its representation as
radiometric, visualized, or unknown where that information is available.

**Established:** `SensorInput` has thermal-only metadata fields for declared
unit, thermal representation, calibration status, and emissivity, all with
limits on what those declarations prove. It does not establish instrument
calibration or resolve an opaque input reference.

**Proposed:** preserve original sensor-native radiometric data and its
metadata when available. Keep palette-rendered or AGC/auto-range-processed
images as separately identified visualized derivatives, linked to the
radiometric source when known. Record whether AGC and automatic thermal range
adjustment were enabled, disabled, or unknown, plus mode/settings when
available. A visualization does not by itself preserve the original
per-pixel temperature measurements; do not treat display colors as
radiometric values.

Keep the two thermal research questions separate:

1. **Direct insect thermal observation:** investigate whether insect bodies
   or insect-associated thermal features can be observed under a defined
   experiment. No species identification or detection performance is assumed.
2. **Indirect crop-temperature anomaly observation:** record plant/area
   thermal patterns that may be associated with stress. Such patterns do not
   establish insect presence and require separate context and ground truth.

Do not equate insect body temperature with plant temperature. Sensor model,
measurement range, calibration procedure, emissivity basis, measurement
geometry, and environmental conditions remain unknown until selected and
approved.

## 7. RGB-Thermal pairing and synchronization declarations

**Proposed:** associate RGB and thermal inputs through a shared event or
sample-input-set reference when they are intended to represent the same
observation context. This supports a paired experiment without asserting that
the inputs were captured simultaneously, share a field of view, or are
pixel-aligned.

Use the existing `TemporalSynchronization` vocabulary—synchronized, not
synchronized, unknown, or insufficient timing information—as a declared
status. Preserve per-input capture timestamps, clock sources, offsets, and
uncertainties when available. The current validator checks structure; it does
not calculate synchronization. No timing tolerance is selected here.

Keep two facts separate:

- **Pair membership:** inputs are grouped for a particular paired experiment.
- **Synchronization status:** the declared temporal relation between inputs.

Unpaired RGB or thermal inputs remain available for the respective
single-modality experiment. A missing modality is not a negative observation
and does not become an all-zero or synthetic counterpart.

## 8. Pivot and sector context

**Established:** `Sector.ts` defines 8- and 16-sector resolutions and
sector identifiers. `Observation.ts` defines pivot angle as clockwise from
north and radial distance as relative to the pivot center, not a geospatial
coordinate. `SensorInput` can carry pivot angle and sector ID;
`SensorAssociation` can declare spatial association and sector resolution.

**Proposed:** attach pivot angle, sector ID/resolution, relative radial
position, and their source/uncertainty to the input or observation association
when available. Keep the project's clockwise-from-north convention explicit.
If an acquisition system uses another convention, record the original
convention and its mapping to the project convention. Sector ID is a spatial
bin, not a GPS fix or georeferenced field map. Do not imply that GPS,
geographic coordinates, or positioning hardware exists. No 32-sector
resolution is currently defined by `Sector.ts`.

## 9. Observation and ground-truth relationships

**Established:** `AgriculturalObservation` is a distinct record with
observation ID, sector, pivot-relative angle and distance, timestamp, source,
provenance, validity, and optional classification fields. It is not a
`SensorInput`, a ground-truth annotation, or a detection-pipeline result.
`GroundTruthAnnotationSet` has a separate annotation-set identity, source
image reference, opaque annotation-artifact reference, review status, and
object annotations. Object annotations carry normalized boxes and identified
or unresolved class references.

**Proposed:** explicitly link each observation and annotation set to the
relevant acquisition event and source input(s) while preserving their own
IDs. Do not treat `classificationResult` or `confidenceScore` on an
observation as verified ground truth. Do not use model prediction output as
an annotation or as evidence that an annotation is correct.

An empty annotation array means a reviewed negative only when the annotation
set is declared reviewed-complete for the specified image scope. It means no
target objects were observed within that reviewed scope; it does not prove
absence beyond the image or observation method. Empty incomplete, unreviewed,
unavailable, or invalid annotation states must not be converted to negative
labels.

## 10. Task-specific annotation eligibility

Eligibility is specific to the task and target granularity, not a universal
property of an annotation set:

| Task | Minimum conceptual evidence needed | Unresolved identity |
|---|---|---|
| Detection/localization | Reviewed annotation with locations for the defined target objects and scope | May be usable if object presence/location is adequately reviewed and species identity is not part of the task |
| Counting | Reviewed, complete coverage of the defined image/area scope and a countable object definition | May be usable for a broader count if the annotation is complete and the target category is clear without species identification |
| Species classification | Reviewed object annotation with a resolved identity at the requested taxonomic level and approved independent evidence | Not eligible at a taxonomic level that remains unresolved |

These are proposed scientific criteria, not thresholds established by the
existing validators. The `Dataset` contract currently has one declared
`annotationEligibility` field and review/content declarations; it has no
task-scoped eligibility field. Its validator checks declared structural
consistency and opaque references, but does not inspect the referenced
annotation contents, validate that an expert review occurred, or independently
establish eligibility for detection/localization, counting, or species
classification. Future contract design must resolve this gap without
redefining the existing Ground Truth review-state model.

## 11. Dataset sample structure and provenance

**Established:** `Dataset` contains dataset identity/version, status,
dataset-level provenance, and samples. Each `DatasetSample` has a unique
sample ID, one opaque image/input reference, per-sample provenance, one split,
optional acquisition-group reference, and optional opaque annotation
reference with declared eligibility/review/content states.

Dataset provenance (`real`, `synthetic`, `mixed`, `unknown`) is distinct from
input availability, validity, sensor provenance, and annotation review state.
For mixed datasets, sample-level provenance is needed. A provenance label
does not prove sensor connectivity or scientific validity.

**Proposed:** define a logical `SampleInputSet` (or equivalent association)
for each dataset example. It may contain one RGB input, one thermal input, or
multiple inputs for a paired experiment. Preserve modality, source input IDs,
representation, pair membership, synchronization declaration, and event
reference in that composition. This prevents a multimodal example from being
silently collapsed into one image reference.

**Current gap:** `DatasetSample.imageInputReference` is singular and opaque;
the current contract does not describe a bundle of multiple sensor inputs or
task-specific annotation eligibility. How a future sample references a
`SampleInputSet` must be decided before extending the type. The sample
structure must not duplicate the bounding-box or review-state definitions in
`GroundTruthAnnotation`.

## 12. Leakage prevention and grouping strategy

**Proposed:** establish acquisition groups before assigning dataset splits.
Keep together:

- RGB and thermal inputs from the same event, including pairs with unknown or
  insufficient synchronization;
- multiple frames, bursts, views, and derivatives of one input or scene;
- annotation variants of the same source input;
- repeated captures from one plant, plot, or session when they could provide
  near-duplicate scene information across splits.

Use the most conservative grouping boundary appropriate to the intended
generalization question (for example, event, sequence, session, plot, field,
or site). Record the selected grouping rule and rationale. Exact group
references and duplicate IDs/references support structural checks but do not
detect visually similar images, unlinked derivatives, or all possible
leakage. The current `Dataset` validator does not inspect images or perform
similarity detection.

## 13. Training, validation, and test split principles

**Established:** dataset split values are exactly `training`, `validation`,
and `test`; each current dataset sample declares one split. The `Dataset`
validator checks duplicate sample IDs and image references, and shared
acquisition-group split consistency.

**Proposed:** assign groups, not individual near-duplicate frames, to a split.
Keep all modality inputs and derivatives of an event on the same side of the
split. Determine the split unit and proportions only after the sampling plan
and intended generalization are approved; this document specifies no
proportions or sample counts. Preserve split assignment in each dataset
version. Do not leak validation/test observations into training through
duplicate captures, derivative files, or paired inputs.

The contract's structural checks cannot prove independence across sites,
plots, time periods, or visually similar scenes unless those relations are
explicitly grouped.

## 14. Evaluation experiment design

**Proposed:** define modality as an explicit property of each evaluation
experiment or sample-input-set rather than infer it from a filename or model
name.

| Experiment | Included inputs | Interpretation safeguards |
|---|---|---|
| RGB-only | RGB inputs and task-suitable annotations | Thermal availability is not required; do not infer thermal evidence. |
| Thermal-only | Thermal inputs, representation explicitly declared | Radiometric and visualized inputs remain distinguished; thermal patterns do not establish insect identity without independent evidence. |
| RGB-Thermal paired/fusion | A sample-input-set with both RGB and thermal inputs | Preserve input references, event/pair membership, synchronization and alignment states; pairing alone does not establish synchronization or pixel correspondence. |

Use the same event/group split rules across modalities for any comparative
experiment. Record missing modalities as unavailable/not present for that
sample, not as zero-valued data. Evaluation runs must reference the exact
dataset ID, version, and split used, and distinguish ground-truth and
prediction references.

**Established:** `ModelEvaluation` carries evaluation ID, model metadata,
dataset ID/version, split, status, and opaque ground-truth/prediction
references. `Detection` represents possible pipeline results separately;
`DetectionMetrics` records metric states and a declared matching protocol.
These contracts do not select an experiment modality, execute a model,
compute matching, or establish result correctness.

**Current gap:** no evaluation-mode field links a run to RGB-only,
thermal-only, or paired/fusion input composition. Future design must provide
that traceability without asserting that a trained or validated model exists.

## 15. Data quality, traceability, and licensing

Keep original inputs and derivatives traceable through opaque references and
explicit transformation metadata. Record modality, representation,
availability/validity, timestamps and uncertainty where available, calibration
declarations, weather/measurement context, pivot/sector association, quality
decision, annotation guideline/review state, provenance, and the source of
each declaration. Unknown or unavailable values remain explicit.

Record source ownership, collection permission, license/restrictions,
processing lineage, and applicable privacy or location sensitivity. Do not
assume a storage provider, file format, database, or licensing permission.
Limit sharing and use when rights are unknown, pending authorized review.

The existing contracts provide only part of this metadata. In particular,
calibration evidence, AGC settings, environmental context, quality reasons,
source licensing, and processing lineage are not fully represented in the
current types.

## 16. Unresolved decisions requiring supervisor or domain-expert approval

1. How crop identity, field/plot boundaries, crop season, cultivar, and growth
   stage will be verified and referenced.
2. What constitutes an acquisition session versus an acquisition event, and
   how manual observations and inputs without reliable timestamps are linked.
3. Whether a future sample composition is modeled as a `SampleInputSet`,
   another explicit association, or a separately versioned manifest.
4. Which sensor metadata are mandatory, optional, or unavailable for each
   research task, including radiometric source access, calibration evidence,
   emissivity basis, AGC/range settings, and weather context.
5. How task-specific annotation eligibility is declared and reviewed without
   treating opaque references as verified contents.
6. Which annotation and independent expert evidence are necessary for
   localization/detection, counting, and species classification.
7. How pivot angle and sector IDs are operationally mapped and verified while
   remaining distinct from georeferencing.
8. What synchronization and image-alignment methods can be supported by
   eventual hardware, and what evidence is required before declaring them.
9. Which grouping boundary and split design are appropriate for the intended
   scientific generalization.
10. Which quality, calibration, and data-completeness criteria are justified.
    No numeric thresholds are selected here.
11. What licensing, privacy, ownership, retention, and access rules apply to
    collected imagery and location-related metadata.
12. Which insect taxa, if any, are selected for study after agronomist and
    entomologist review. This architecture does not select a target species.

The preliminary [cereal pest catalog](./CEREAL_PEST_CATALOG.md) and
[data collection protocol](./CEREAL_DATA_COLLECTION_PROTOCOL.md) retain
unresolved crop associations and proposed acquisition practices; neither
establishes field validation or insect detectability.

## 17. Proposed mapping to existing TypeScript contracts

| Existing contract | Reuse in this architecture | Limitation or future design need |
|---|---|---|
| `Sector.ts` | Sector IDs/resolutions and angular sector definitions | Supports 8 and 16 sectors only; no field georeferencing |
| `Observation.ts` | Observation ID, provenance, validity, timestamp, pivot-relative angle/distance, sector | No acquisition event or sensor-input reference; optional classification fields are not ground truth |
| `SensorInput.ts` | Individual RGB/thermal image frames, metadata declarations, availability/validity, opaque references | No event/session ID, multi-input sample composition, AGC fields, or full measurement context |
| `SensorAssociation.ts` | Per-input timing and spatial association; declared synchronization/spatial statuses | Does not calculate synchronization or establish geospatial accuracy |
| `GroundTruthAnnotation.ts` | Annotation-set identity, image/artifact references, review states, object boxes, identified/unresolved class references | Does not independently verify identity/review; no task-specific eligibility |
| `Dataset.ts` | Dataset/version/status/provenance, sample/split/group, annotation reference and declared statuses | One opaque input reference per sample; eligibility is not task-scoped and referenced content is not resolved |
| `ModelEvaluation.ts` | Evaluation identity, dataset/version/split, model metadata, status, opaque result references | No experiment modality or input-composition field |
| `Detection.ts` | Separate representation of candidate localization and optional classification outputs | Describes potential outputs; does not execute inference or validate scientific accuracy |
| `DetectionMetrics.ts` | Metric states/counts and declared matching protocol | Does not calculate metrics, match boxes, or validate evaluation truth |

The mapping reuses existing definitions rather than duplicating their types.
New acquisition-context, sample-input-composition, task-eligibility,
metadata, or experiment-mode types are only design candidates; none is
implemented by this document.

## 18. Explicit non-goals and implementation boundaries

This document does not:

- create or modify TypeScript contracts, tests, UI, or sample records;
- define a database schema, persistence operation, storage provider, or file
  format;
- claim that RGB, thermal, GPS, or other sensors are installed or connected;
- claim that real field data, synchronized observations, or radiometric files
  currently exist;
- select a sensor, camera, insect species, crop priority, or hardware setup;
- invent thermal accuracy, detection performance, thresholds, or field
  results;
- claim that thermal imagery identifies insect species or that plant thermal
  anomalies prove insect presence;
- initiate model training, inference, evaluation execution, or metric
  calculation;
- specify pesticide selection, dosage, spraying, or physical machine control.

Any later implementation requires explicit approval of the unresolved
decisions and must preserve provenance, modality separation, task-specific
eligibility, and the distinction between declared metadata and verified
scientific evidence.
