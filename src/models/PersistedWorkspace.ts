import type { AcquisitionEvent } from "./AcquisitionEvent";
import type { AcquisitionEventInput } from "./AcquisitionEventInput";
import type { FieldReport } from "./DecisionSupport";
import type { GroundTruthAnnotationSet } from "./GroundTruthAnnotation";
import type { DraftMultimodalDataset } from "./MultimodalDataset";
import type { NodePayload } from "./NodePayload";
import type { DatasetReferenceResolutionReport } from "./ReferenceResolver";
import type { SampleInputSet } from "./SampleInputSet";
import type { SensorInput } from "./SensorInput";

export interface AcquisitionRecords {
  readonly datasets: readonly DraftMultimodalDataset[];
  readonly acquisitionEvents: readonly AcquisitionEvent[];
  readonly acquisitionEventInputs: readonly AcquisitionEventInput[];
  readonly sensorInputs: readonly SensorInput[];
  readonly sampleInputSets: readonly SampleInputSet[];
  readonly annotationSets: readonly GroundTruthAnnotationSet[];
  readonly referenceReports: readonly DatasetReferenceResolutionReport[];
}

export interface ImportedCaptureFrame {
  readonly file: string;
  readonly modality: "rgb" | "thermal";
  readonly fileName: string;
  readonly mediaType: string;
  readonly integrityVerified: boolean;
  readonly blob: Blob;
}

export interface ImportedCapture {
  readonly captureId: string;
  readonly payload: NodePayload;
  readonly importedAt: string;
  readonly frames: readonly ImportedCaptureFrame[];
}

export interface PersistedWorkspace {
  readonly schemaVersion: 1;
  readonly records: AcquisitionRecords;
  readonly importedCaptures: readonly ImportedCapture[];
  readonly fieldReports: readonly FieldReport[];
}
