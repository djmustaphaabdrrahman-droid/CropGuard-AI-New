import { createContext, useContext, useMemo, useReducer } from "react";
import type { ReactElement, ReactNode } from "react";
import type { AcquisitionEvent } from "../models/AcquisitionEvent";
import type { AcquisitionEventInput } from "../models/AcquisitionEventInput";
import type { GroundTruthAnnotationSet } from "../models/GroundTruthAnnotation";
import type { DraftMultimodalDataset } from "../models/MultimodalDataset";
import type { DatasetReferenceResolutionReport } from "../models/ReferenceResolver";
import type { SampleInputSet } from "../models/SampleInputSet";
import type { SensorInput } from "../models/SensorInput";
import type { AssembledDraftSampleResult } from "../services/multimodalAcquisitionService";

export interface AcquisitionRecords {
  readonly datasets: readonly DraftMultimodalDataset[];
  readonly acquisitionEvents: readonly AcquisitionEvent[];
  readonly acquisitionEventInputs: readonly AcquisitionEventInput[];
  readonly sensorInputs: readonly SensorInput[];
  readonly sampleInputSets: readonly SampleInputSet[];
  readonly annotationSets: readonly GroundTruthAnnotationSet[];
  readonly referenceReports: readonly DatasetReferenceResolutionReport[];
}

interface AcquisitionRecordsContextValue {
  readonly records: AcquisitionRecords;
  readonly addAssembledDraftSample: (
    result: AssembledDraftSampleResult,
  ) => void;
}

const emptyRecords: AcquisitionRecords = {
  datasets: [],
  acquisitionEvents: [],
  acquisitionEventInputs: [],
  sensorInputs: [],
  sampleInputSets: [],
  annotationSets: [],
  referenceReports: [],
};

const AcquisitionRecordsContext =
  createContext<AcquisitionRecordsContextValue | null>(null);

function appendAssembledResult(
  records: AcquisitionRecords,
  result: AssembledDraftSampleResult,
): AcquisitionRecords {
  const { artifacts, referenceReport } = result;
  const matchingDatasetIndex = records.datasets.findIndex(
    (dataset) =>
      dataset.datasetId === artifacts.dataset.datasetId &&
      dataset.datasetVersion === artifacts.dataset.datasetVersion,
  );
  const datasets = [...records.datasets];

  if (matchingDatasetIndex === -1) {
    datasets.push(artifacts.dataset);
  } else {
    datasets[matchingDatasetIndex] = artifacts.dataset;
  }

  const referenceReports = records.referenceReports.filter(
    (report) =>
      report.datasetId !== referenceReport.datasetId ||
      report.datasetVersion !== referenceReport.datasetVersion,
  );
  referenceReports.push(referenceReport);

  return {
    datasets,
    acquisitionEvents: [
      ...records.acquisitionEvents,
      artifacts.acquisitionEvent,
    ],
    acquisitionEventInputs: [
      ...records.acquisitionEventInputs,
      ...artifacts.acquisitionEventInputs,
    ],
    sensorInputs: [...records.sensorInputs, ...artifacts.sensorInputs],
    sampleInputSets: [...records.sampleInputSets, artifacts.sampleInputSet],
    annotationSets: records.annotationSets,
    referenceReports,
  };
}

function recordsReducer(
  records: AcquisitionRecords,
  result: AssembledDraftSampleResult,
): AcquisitionRecords {
  return appendAssembledResult(records, result);
}

export function AcquisitionRecordsProvider({
  children,
}: {
  readonly children: ReactNode;
}): ReactElement {
  const [records, dispatch] = useReducer(recordsReducer, emptyRecords);
  const value = useMemo(
    () => ({
      records,
      addAssembledDraftSample: (result: AssembledDraftSampleResult): void =>
        dispatch(result),
    }),
    [records],
  );

  return (
    <AcquisitionRecordsContext.Provider value={value}>
      {children}
    </AcquisitionRecordsContext.Provider>
  );
}

export function useAcquisitionRecords(): AcquisitionRecordsContextValue {
  const context = useContext(AcquisitionRecordsContext);
  if (!context) {
    throw new Error(
      "useAcquisitionRecords must be used within an AcquisitionRecordsProvider",
    );
  }
  return context;
}
