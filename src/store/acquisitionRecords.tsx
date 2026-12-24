import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useReducer,
  useRef,
} from "react";
import type { ReactElement, ReactNode } from "react";
import { useTranslation } from "react-i18next";
import type { FieldReport } from "../models/DecisionSupport";
import type {
  AcquisitionRecords,
  ImportedCapture,
  PersistedWorkspace,
} from "../models/PersistedWorkspace";
import {
  createIndexedDbWorkspaceRepository,
  exportWorkspaceBackup,
  importWorkspaceBackup,
} from "../services/workspacePersistence";
import type { WorkspaceRepository } from "../services/workspacePersistence";
import type { AssembledDraftSampleResult } from "../services/multimodalAcquisitionService";

export type { AcquisitionRecords } from "../models/PersistedWorkspace";

const emptyRecords: AcquisitionRecords = {
  datasets: [],
  acquisitionEvents: [],
  acquisitionEventInputs: [],
  sensorInputs: [],
  sampleInputSets: [],
  annotationSets: [],
  referenceReports: [],
};

const emptyWorkspace: PersistedWorkspace = {
  schemaVersion: 1,
  records: emptyRecords,
  importedCaptures: [],
  fieldReports: [],
};

interface ProviderState extends PersistedWorkspace {
  readonly isHydrated: boolean;
  readonly persistenceError: boolean;
  readonly loadAttempt: number;
  readonly saveAttempt: number;
  readonly pendingMutations: readonly WorkspaceMutation[];
}

type WorkspaceMutation =
  | { readonly type: "addSample"; readonly result: AssembledDraftSampleResult }
  | { readonly type: "addCapture"; readonly capture: ImportedCapture }
  | { readonly type: "addReport"; readonly report: FieldReport }
  | { readonly type: "replace"; readonly workspace: PersistedWorkspace };

type ProviderAction =
  | { readonly type: "hydrate"; readonly workspace: PersistedWorkspace | null }
  | WorkspaceMutation
  | { readonly type: "loadFailed" }
  | { readonly type: "saveFailed" }
  | { readonly type: "retryLoad" }
  | { readonly type: "retrySave" };

interface AcquisitionRecordsContextValue {
  readonly records: AcquisitionRecords;
  readonly importedCaptures: readonly ImportedCapture[];
  readonly fieldReports: readonly FieldReport[];
  readonly isHydrated: boolean;
  readonly persistenceError: boolean;
  readonly addAssembledDraftSample: (
    result: AssembledDraftSampleResult,
  ) => void;
  readonly addImportedCapture: (capture: ImportedCapture) => void;
  readonly addFieldReport: (report: FieldReport) => void;
  readonly exportBackup: () => Promise<Blob>;
  readonly importBackup: (file: Blob) => Promise<void>;
  readonly retryPersistence: () => void;
}

function upsert<T>(
  entries: readonly T[],
  value: T,
  key: (entry: T) => string,
): readonly T[] {
  const index = entries.findIndex((entry) => key(entry) === key(value));
  if (index === -1) return [...entries, value];
  return entries.map((entry, entryIndex) =>
    entryIndex === index ? value : entry,
  );
}

function appendAssembledResult(
  records: AcquisitionRecords,
  result: AssembledDraftSampleResult,
): AcquisitionRecords {
  const { artifacts, referenceReport } = result;
  return {
    datasets: upsert(
      records.datasets,
      artifacts.dataset,
      (dataset) => `${dataset.datasetId}:${dataset.datasetVersion}`,
    ),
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
    referenceReports: upsert(
      records.referenceReports,
      referenceReport,
      (report) => `${report.datasetId}:${report.datasetVersion}`,
    ),
  };
}

function applyMutation(
  workspace: PersistedWorkspace,
  mutation: WorkspaceMutation,
): PersistedWorkspace {
  switch (mutation.type) {
    case "addSample":
      return {
        ...workspace,
        records: appendAssembledResult(workspace.records, mutation.result),
      };
    case "addCapture":
      return {
        ...workspace,
        importedCaptures: upsert(
          workspace.importedCaptures,
          mutation.capture,
          (capture) => capture.captureId,
        ),
      };
    case "addReport":
      return {
        ...workspace,
        fieldReports: upsert(
          workspace.fieldReports,
          mutation.report,
          (report) => report.reportId,
        ),
      };
    case "replace":
      return mutation.workspace;
  }
}

function snapshotOf(state: ProviderState): PersistedWorkspace {
  return {
    schemaVersion: 1,
    records: state.records,
    importedCaptures: state.importedCaptures,
    fieldReports: state.fieldReports,
  };
}

function initialState(): ProviderState {
  return {
    ...emptyWorkspace,
    isHydrated: false,
    persistenceError: false,
    loadAttempt: 0,
    saveAttempt: 0,
    pendingMutations: [],
  };
}

function reducer(state: ProviderState, action: ProviderAction): ProviderState {
  if (action.type === "hydrate") {
    const workspace = action.workspace ?? emptyWorkspace;
    const restored = state.pendingMutations.reduce(applyMutation, workspace);
    return {
      ...state,
      ...restored,
      isHydrated: true,
      persistenceError: false,
      pendingMutations: [],
    };
  }
  if (action.type === "loadFailed") {
    return { ...state, persistenceError: true };
  }
  if (action.type === "saveFailed") {
    return { ...state, persistenceError: true };
  }
  if (action.type === "retryLoad") {
    return {
      ...state,
      persistenceError: false,
      loadAttempt: state.loadAttempt + 1,
    };
  }
  if (action.type === "retrySave") {
    return {
      ...state,
      persistenceError: false,
      saveAttempt: state.saveAttempt + 1,
    };
  }

  const workspace = applyMutation(snapshotOf(state), action);
  return {
    ...state,
    ...workspace,
    pendingMutations: state.isHydrated
      ? state.pendingMutations
      : [...state.pendingMutations, action],
  };
}

const AcquisitionRecordsContext =
  createContext<AcquisitionRecordsContextValue | null>(null);

export function AcquisitionRecordsProvider({
  children,
  repository,
}: {
  readonly children: ReactNode;
  readonly repository?: WorkspaceRepository;
}): ReactElement {
  const { t } = useTranslation();
  const [state, dispatch] = useReducer(reducer, undefined, initialState);
  const activeRepository = useMemo(
    () => repository ?? createIndexedDbWorkspaceRepository(),
    [repository],
  );
  const saveQueue = useRef<Promise<void>>(Promise.resolve());

  useEffect(() => {
    let cancelled = false;
    void activeRepository
      .load()
      .then((workspace) => {
        if (!cancelled) dispatch({ type: "hydrate", workspace });
      })
      .catch((error: unknown) => {
        console.error("Failed to load the saved CropGuard workspace.", error);
        if (!cancelled) dispatch({ type: "loadFailed" });
      });
    return (): void => {
      cancelled = true;
    };
  }, [activeRepository, state.loadAttempt]);

  const enqueueSave = useCallback(
    (workspace: PersistedWorkspace): Promise<void> => {
      const save = saveQueue.current
        .catch(() => undefined)
        .then(() => activeRepository.save(workspace));
      saveQueue.current = save.catch((error: unknown) => {
        console.error("Failed to persist the CropGuard workspace.", error);
        dispatch({ type: "saveFailed" });
      });
      return save;
    },
    [activeRepository],
  );

  const persistedWorkspace = useMemo<PersistedWorkspace>(
    () => ({
      schemaVersion: 1,
      records: state.records,
      importedCaptures: state.importedCaptures,
      fieldReports: state.fieldReports,
    }),
    [state.fieldReports, state.importedCaptures, state.records],
  );

  useEffect(() => {
    if (!state.isHydrated) return;
    void enqueueSave(persistedWorkspace).catch(() => undefined);
  }, [enqueueSave, state.isHydrated, persistedWorkspace, state.saveAttempt]);

  const importBackup = useCallback(
    async (file: Blob): Promise<void> => {
      const workspace = await importWorkspaceBackup(file);
      await enqueueSave(workspace);
      dispatch({ type: "replace", workspace });
    },
    [enqueueSave],
  );

  const retryPersistence = useCallback((): void => {
    dispatch({ type: state.isHydrated ? "retrySave" : "retryLoad" });
  }, [state.isHydrated]);

  const value = useMemo<AcquisitionRecordsContextValue>(
    () => ({
      records: state.records,
      importedCaptures: state.importedCaptures,
      fieldReports: state.fieldReports,
      isHydrated: state.isHydrated,
      persistenceError: state.persistenceError,
      addAssembledDraftSample: (result): void =>
        dispatch({ type: "addSample", result }),
      addImportedCapture: (capture): void =>
        dispatch({ type: "addCapture", capture }),
      addFieldReport: (report): void => dispatch({ type: "addReport", report }),
      exportBackup: (): Promise<Blob> =>
        exportWorkspaceBackup(snapshotOf(state)),
      importBackup,
      retryPersistence,
    }),
    [importBackup, retryPersistence, state],
  );

  return (
    <AcquisitionRecordsContext.Provider value={value}>
      {!state.isHydrated && (
        <p role="status" className="persistence-status">
          {t("persistence.loading")}
        </p>
      )}
      {state.persistenceError && (
        <div role="alert" className="persistence-status is-error">
          <span>{t("persistence.error")}</span>
          <button type="button" onClick={retryPersistence}>
            {t("persistence.retry")}
          </button>
        </div>
      )}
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
