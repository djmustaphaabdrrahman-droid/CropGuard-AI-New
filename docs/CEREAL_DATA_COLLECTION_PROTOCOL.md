# Proposed Cereal Data Collection Protocol

**Status:** Research protocol proposal; supervisor, agronomist, and site-operator
approval is required before field procedures, equipment choices, acceptance
thresholds, or data sharing are put into practice. This document does not
describe an existing sensor deployment.

## 1. Purpose and scope

This protocol proposes a traceable way to collect and describe observations
for research into insect monitoring in cereal fields, using an existing
center-pivot irrigation structure as a potential mobile observation platform.
The three crops in scope are included from the outset: durum wheat, bread
wheat, and barley.

RGB and thermal imaging are both core research modalities. Thermal research
must preserve the distinction between (a) direct observation of insects using
thermal information and (b) observation of plant thermal anomalies that may
be associated with stress. They are separate research questions and require
separate labels, analyses, and validation. A plant thermal anomaly is not
proof of insect presence. Water stress, soil conditions, disease, nutrition,
weather, radiation, and other factors may produce similar effects.

No physical sensor connection or field-data collection is currently claimed.
No thermal camera has been selected, purchased, installed, or tested, and no
AI model has been trained or validated. This is a proposed protocol, not an
operational procedure or a claim of detection capability. It does not specify
pesticide use or machine control.

## 2. Crop coverage

Record the crop identity for every field or observation session using an
agronomist-verified crop label:

| Crop label | Botanical name |
|---|---|
| Durum wheat | *Triticum durum* |
| Bread wheat | *Triticum aestivum* |
| Barley | *Hordeum vulgare* |

Do not infer crop identity from image appearance alone when it is uncertain.
Record cultivar, growth stage, field/plot identifier, and planting or
management context only when supplied by an authorized source; otherwise mark
them unknown. Do not transfer a pest association or expected insect presence
from one crop to another.

**Proposed — supervisor/agronomist approval required:** agree how crop
identity, cultivar, growth stage, and field boundaries will be verified and
recorded.

## 3. RGB image acquisition and metadata

For each RGB image or sequence, retain the original capture where permitted
and link any derived or resized version to it. Do not silently crop, enhance,
or recompress source images. Record processing operations and parameters for
each derivative.

Capture metadata should include, where available:

- unique input and acquisition-session identifiers;
- capture timestamp, time zone/UTC offset, clock source, and known timestamp
  uncertainty;
- camera/device identifier and model, lens or field-of-view information, and
  declared image format, dimensions, and encoding;
- exposure time, aperture, gain/ISO, focus state, white-balance setting, and
  other capture settings exposed by the device;
- camera position, distance, viewing angle, orientation, and whether the
  target is an insect, plant, or broader field context;
- illumination and relevant weather or scene conditions;
- crop, field/plot, growth stage, and pivot-context identifiers when known;
- image-quality assessment and any exclusion or restriction reason.

Record unavailable metadata as unavailable or unknown rather than guessing.
Use a scale reference only when one is deliberately included, its placement is
documented, and it does not obscure the observation. RGB appearance alone
must not be treated as taxonomic confirmation.

**Proposed — supervisor approval required:** define camera settings,
viewpoints, distance/angle ranges, illumination conditions, and whether a
scale or color reference is appropriate for the research questions.

## 4. Thermal image acquisition and metadata

Thermal imaging is a core research modality, not an optional add-on. Preserve
the distinction between direct insect observations and plant-temperature
observations throughout acquisition, annotation, and analysis. If equipment
and deployment permit, acquire thermal observations alongside RGB observations
under a documented protocol; do not imply that paired or synchronized data
already exist.

For every thermal input, record where available:

- unique input and acquisition-session identifiers;
- capture timestamp, time zone/UTC offset, clock source, and known timestamp
  uncertainty;
- device identifier and sensor model, lens/field-of-view information,
  declared format, image dimensions, and the manufacturer-declared
  measurement range;
- whether the source is radiometric, visualized, or unknown;
- the original sensor-native radiometric file/reference and its declared
  encoding or units, if available and permitted;
- distance, viewing angle, target surface, focus state, and any known
  reflections, obstructions, or intervening materials;
- ambient temperature and relevant weather/measurement context;
- calibration status and calibration record/reference, if available;
- emissivity and its source or basis, if known; never substitute an assumed
  value without recording it as an assumption approved for the study;
- acquisition purpose: direct insect observation, plant thermal observation,
  or another explicitly described purpose.

Do not assume a camera model, measurement range, emissivity, accuracy, or
calibration state. A declared calibration status is metadata, not independent
proof that the instrument is correctly calibrated. Do not equate an insect's
body temperature with plant temperature. Do not claim that a thermal pattern
identifies an insect species without experimental evidence.

Plant thermal observations must carry a plant/area context label and must not
be converted into insect-presence labels. Record confounders that are
available, such as recent irrigation or rainfall, soil/plant context,
weather, radiation or shading, and disease/nutrition observations. Missing
context stays unknown and is not evidence that a confounder was absent.

**Proposed — supervisor and instrumentation-expert approval required:**
select an instrument only after the study requirements are defined; approve
measurement range, calibration procedure, emissivity policy, observation
geometry, weather records, and any minimum metadata needed for each analysis.

## 5. Radiometric versus visualized thermal data

Treat radiometric measurements and palette-rendered images as different data
products:

- Preserve the original radiometric source and its associated metadata when
  available. Record the declared units, encoding, conversion method, and
  software/version used to derive temperature values, if any.
- Store or reference a visualized palette image as a derivative, linked to
  its source. Record palette, display range/minimum/maximum, clipping, and
  rendering software/settings when known. When applicable, record whether
  Automatic Gain Control (AGC) and automatic thermal range adjustment were
  enabled, disabled, or unknown; include their mode or settings when known.
- Do not use pixel colors in a palette-rendered image as though they were raw
  radiometric measurements. A palette may be rescaled or clipped and may not
  preserve quantitative values.
- A visualized or AGC-adjusted image does not, by itself, retain the original
  per-pixel temperature measurements. Preserve and use the radiometric source
  for quantitative pixel-temperature analysis.
- If only a visualized image is available, mark radiometric data unavailable;
  do not reconstruct quantitative temperatures from colors unless a
  separately validated conversion method is approved and documented.
- If the representation cannot be established, mark it unknown and restrict
  its use to questions supported by that representation.

An image labeled radiometric does not, by itself, establish calibration,
measurement accuracy, or a valid surface-temperature estimate.

## 6. Thermal calibration and measurement context

Capture the following calibration and context fields where available. Record
the value, units, source, timestamp, and uncertainty or limitations where
known; missing values remain explicitly unknown.

| Field | Recording guidance |
|---|---|
| Calibration status | Declared calibrated, uncalibrated, or unknown; link the applicable record if available. |
| Emissivity | Record value, target material/surface, and basis when known; otherwise unknown. |
| Sensor model and range | Record the actual device model and declared measurement range; do not fill from an assumed device. |
| Distance and viewing angle | Record how measured/estimated, reference points, and units. |
| Ambient conditions | Record ambient temperature and relevant weather, radiation/shading, wind, humidity, and recent precipitation/irrigation where available. |
| Timestamp | Capture time with offset/time zone, clock source, and known uncertainty; distinguish capture time from receipt or upload time. |
| Target context | Distinguish insect, plant, soil/background, and broader scene observations. |

**Proposed — supervisor/instrumentation-expert approval required:** establish
calibration checks, measurement-context documentation, and acceptable
uncertainty for any quantitative thermal analysis. No numerical thresholds are
set by this proposal.

## 7. Synchronization between RGB and thermal observations

Use a shared event/session identifier to associate observations intended to
represent the same scene or event. For each input, preserve its own capture
timestamp, clock source, and timestamp uncertainty. Record receipt/upload time
separately where relevant.

Declare synchronization as one of: synchronized, not synchronized, unknown,
or insufficient timing information. A declaration records the acquisition
team's status; it is not a calculated guarantee. When synchronized capture is
technically feasible, document the method (for example, common triggering or
clock alignment), measured or declared offset, uncertainty, and method used
to assess it. If these cannot be established, do not claim synchronization.
Keep unpaired observations usable as unpaired data rather than fabricating a
pair.

Pairing does not mean that RGB and thermal images have identical fields of
view, geometry, resolution, or exposure time. Record alignment/registration
status and method separately if spatial pixel correspondence is later
attempted. Do not infer pixel-level correspondence solely from timestamps.

**Proposed — supervisor approval required:** set the maximum time offset and
spatial alignment requirements for each research question after equipment
capabilities and scientific needs are known.

## 8. Pivot position, angle, sector association, and acquisition context

Treat the center pivot as a potential passive observation platform. This
protocol does not authorize or implement pivot operation, control, or
modification. Any mounting or field activity requires site-owner and
authorized-operator approval and applicable safety review.

For each observation, record the available context:

- pivot/platform identifier and acquisition-session identifier;
- pivot angle in degrees using the existing project convention: clockwise
  from north;
- sector identifier and sector resolution, if used, and the mapping version;
- relative radial position/distance from the pivot center, units, and method,
  if measured;
- camera/viewing direction, platform location, and whether the platform was
  stationary or moving at capture, if known;
- field/plot and crop identifiers, acquisition timestamp, and operator/source
  reference where permitted;
- spatial-association status: associated, not associated, unknown, or
  insufficient spatial information.

The project pivot angle is a relative pivot reference, not geographic
northing, a GPS position, or a georeferenced heading. An angle or sector is
not proof of georeferencing. If a future acquisition system uses another
angle convention, document its original convention and the mapping to the
project's clockwise-from-north convention. If geographic coordinates are
collected in a future study, document coordinate reference system, positioning
method, precision, and provenance separately. Do not imply that GPS or other
positioning hardware is present.

**Proposed — supervisor/site-operator approval required:** approve how the
clockwise-from-north reference is operationally established and checked, the
sector map, safe passive observation points, and any spatial precision
required. Do not change pivot behavior to satisfy this protocol.

## 9. Image quality and exclusion criteria

Assess RGB and thermal inputs separately because an image may be suitable for
one question but unsuitable for another. Record a quality status and reason:
accepted for a specified use, restricted, excluded, or unassessed.

Potential reasons for restriction or exclusion include:

- severe blur, focus failure, obstruction, or insufficient target visibility;
- RGB under/overexposure, glare, or lighting that prevents the intended visual
  assessment;
- thermal saturation, clipping, reflections, invalid pixels, unreadable
  radiometric source, unknown rendering, or missing essential measurement
  context for a quantitative thermal question;
- timestamps or spatial metadata inadequate for a study that requires pairing
  or location;
- corrupted, incomplete, or altered files whose provenance cannot be
  reconstructed.

Retain the record of excluded inputs and the reason where policy permits; do
not silently delete them or count them as negative observations. Do not
establish numeric blur, resolution, saturation, or timing thresholds until
they are approved for the relevant analysis.

**Proposed — supervisor approval required:** define per-modality quality
rubrics and numerical thresholds, if any, using pilot evidence rather than
assumed performance.

## 10. Ground-truth annotation and expert review

Keep annotations independent of model predictions. Use an approved annotation
guideline and version, annotator/reviewer identifiers or protected references,
annotation timestamp, source-image reference, and annotation-set reference.
Record whether each set is not reviewed, reviewed complete, reviewed
incomplete, unavailable, or invalid, following the existing
Ground Truth Annotation contract.

Annotation eligibility is task-specific, not a universal property of an
annotation set. Record the task and target granularity being assessed:
localization/detection, counting, or species classification. The current
Dataset contract has a single declared eligibility field and does not identify
an eligibility task; do not interpret that field as universal across tasks.

An empty annotation list may represent a negative image only after a reviewer
has completed the defined review of the entire relevant image scope and
declared it complete. It means no target objects were observed within that
reviewed scope; it does not prove that insects are absent from the field,
outside the frame, hidden, or below the method's detectability. Empty,
incomplete, unreviewed, unavailable, and invalid annotation sets must never
be silently treated as negative.

Keep insect-object annotations separate from plant-stress/thermal-anomaly
annotations. An expert's identification or annotation of an insect in an RGB
image does not establish that the thermal image independently detects it.
Where a research question requires insect identity, document the independent
evidence and expert basis used; do not use thermal appearance alone to assign
species. Preserve unresolved class references rather than forcing a species
label. Annotation review status is a declared state and is not independent
verification of annotation correctness. The current Dataset validator checks
declared structural statuses and opaque references; it does not inspect the
referenced annotation contents or independently establish task-specific
eligibility.

**Proposed — supervisor/agronomist/entomologist approval required:** define
the target scope, taxonomic reference, image review method, annotator training,
independent review/adjudication process, and evidence needed for species-level
labels.

## 11. Uncertain or unidentifiable insect observations

Allow observations to remain at the most specific defensible taxonomic level.
Use an unresolved or unknown class state when the image does not support a
reliable identification. Keep the annotator's uncertainty, reason, and
reviewer disposition where the approved guideline permits.

Do not infer that an unidentifiable object is a pest, that an unobserved object
is absent, or that a plant thermal anomaly is an insect observation. Do not
invent a taxonomy, pest record, count, or species-specific detection.
An unresolved insect identity may still be usable for localization/detection
or counting when the relevant annotation is reviewed, complete for that task,
and otherwise suitable. It is not eligible for species classification at a
taxonomic level that remains unresolved. Incomplete, unreviewed, and
unavailable annotations must not be treated as negative observations.

## 12. Dataset grouping and leakage prevention

Assign each sample exactly one split—training, validation, or test—only when a
dataset split is created. Keep related observations together. At minimum,
group:

- RGB and thermal inputs from the same observation event;
- frames from the same sequence or repeated burst;
- crops, resized copies, palette renderings, and other derivatives of one
  source input;
- multiple views or annotations of the same acquisition event;
- repeated observations of the same plant/plot or acquisition session when
  they could expose near-duplicate scene information across splits.

Use acquisition-group references and assign each group wholly to one split.
Where feasible, make the grouping boundary more conservative (for example,
field/plot, site, or acquisition period) when the scientific design requires
generalization beyond near-duplicate captures. Record the grouping rule and
its rationale before splitting. Do not choose a split based on outcomes or
model performance.

Structural checks for duplicate IDs/references and shared-group split
consistency do not detect visually similar images, unlinked derivatives, or
all possible leakage. No image hashing, similarity assessment, or file
inspection is performed by the existing Dataset contract.

**Proposed — supervisor/statistician approval required:** decide grouping
levels and split strategy based on the intended generalization question and
sampling design.

## 13. Dataset provenance, licensing, and traceability

Record dataset-level and sample-level provenance explicitly as real,
synthetic, mixed, or unknown, using the existing Dataset contract. For a mixed
dataset, state provenance per sample. Do not infer provenance from filenames,
references, or apparent image content. A declared provenance category is not
proof that a sensor was connected or that a measurement is valid.

For each source or derivative, retain traceable references to the source
provider/owner, collection context, acquisition session, permissions/license,
restrictions, processing history, annotation set, and parent input where
applicable. Document who may access or share data and any privacy,
confidentiality, location-sensitivity, or consent constraints. If rights or
provenance cannot be established, mark them unknown and restrict use pending
review. Do not assume a storage provider, file format, database, or transfer
mechanism.

No real sensor data is currently claimed to exist in CropGuard AI. Synthetic
records are not to be generated as part of this protocol. If synthetic data
is considered in a future, separately approved activity, keep it explicitly
labeled and separate from real observations.

## 14. Data-quality acceptance criteria

Acceptance is specific to a research use and is not evidence of sensor
accuracy, pest presence, species identification, or model performance.

**Proposed minimum structural acceptance checks — supervisor approval
required before field use:**

1. Every sample has a unique, non-empty identifier, input reference,
   provenance, and exactly one supported split where a split is applicable.
2. Modality, capture time, declared representation, and available device
   metadata are recorded; unavailable values are explicitly unknown rather
   than fabricated.
3. Thermal analysis inputs are distinguished as radiometric, visualized, or
   unknown. Quantitative thermal questions require a traceable radiometric
   source and sufficient approved calibration/context metadata.
4. RGB/thermal pairing and pivot/sector association have explicit declared
   states; no association or synchronization is implied by missing metadata.
5. Quality status and reason are recorded for each modality and intended use.
6. Annotation state, guideline version, and review state are traceable.
   Eligibility is declared for a specific task and target granularity:
   localization/detection, counting, or species classification. A reviewed
   unresolved identity may be suitable for localization/detection or counting
   but not for species classification at the unresolved level. Incomplete,
   unreviewed, unavailable, or invalid annotations are not treated as
   negative observations or eligible for a task requiring a complete reviewed
   annotation.
7. Provenance, licensing, and collection permissions are documented or
   explicitly marked unresolved; unresolved rights block use requiring
   permission.
8. Related observations and derivatives remain in the same leakage-prevention
   group and split.

Images that fail one criterion may be retained as restricted or excluded
records rather than discarded, provided their limitation is explicit. Define
numeric thresholds, minimum sample counts, calibration acceptance, and
analysis-specific inclusion rules only through supervisor-approved study
design; this protocol invents none.

The current Dataset validator checks declared structural status and opaque
references; it does not inspect referenced annotation contents or
independently establish task-specific eligibility. Future dataset design must
classify the metadata requirements in Sections 3–8 as mandatory, optional, or
unavailable for the relevant use. This documentation refinement does not
change existing TypeScript contracts.

## 15. Unresolved scientific questions requiring supervisor review

1. What are the primary research questions for direct insect thermal
   observation versus plant thermal-anomaly observation, and how will they be
   analyzed separately?
2. Which thermal instrument characteristics and radiometric data access are
   essential, and what calibration and verification procedure is feasible?
3. What emissivity policy, viewing geometry, distance, weather, radiation, and
   irrigation context are required for interpretable measurements?
4. What experimental evidence would be sufficient to claim that insects can
   be observed thermally, and what independent method would establish their
   identity? Species identification must not be assumed from thermal data.
5. Which RGB/thermal synchronization offset and spatial alignment are
   acceptable for each planned question?
6. How should the pivot angle reference, sector definition, radial position,
   and any future georeferencing be established and checked?
7. Which insects and taxonomic levels are in scope for annotation, and which
   agronomist/entomologist will approve identification guidelines?
8. What constitutes a complete reviewed image for a negative annotation, and
   what independent review or adjudication is required?
9. Which grouping boundary and train/validation/test strategy match the
   intended generalization, while avoiding related observations across splits?
10. What permissions, data ownership, licensing, privacy, and location
    protections apply to field imagery and metadata?
11. What per-modality quality thresholds and acceptance rules are justified
    by pilot data and approved before collection?

Until these questions are resolved, the procedures and thresholds above
remain proposed, and the catalog of Algerian cereal insect records in
[CEREAL_PEST_CATALOG.md](./CEREAL_PEST_CATALOG.md) remains preliminary. No
species is selected as a final target by this protocol.
