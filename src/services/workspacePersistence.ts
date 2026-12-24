import { validateNodePayload } from "../models/NodePayload";
import type { NodePayload } from "../models/NodePayload";
import type { FieldReport } from "../models/DecisionSupport";
import type {
  AcquisitionRecords,
  ImportedCapture,
  ImportedCaptureFrame,
  PersistedWorkspace,
} from "../models/PersistedWorkspace";
import { resolveReferences } from "../models/ReferenceResolver";
import { validateFieldReport } from "./decisionSupportService";

export interface WorkspaceRepository {
  load(): Promise<PersistedWorkspace | null>;
  save(workspace: PersistedWorkspace): Promise<void>;
}

const DATABASE_NAME = "cropguard-ai-workspace";
const DATABASE_VERSION = 1;
const OBJECT_STORE_NAME = "workspace";
const WORKSPACE_KEY = "current";
const BACKUP_FORMAT = "cropguard-ai-backup-v1";

interface StoredWorkspaceRow {
  readonly key: typeof WORKSPACE_KEY;
  readonly workspace: PersistedWorkspace;
}

interface EncodedCaptureFrame extends Omit<ImportedCaptureFrame, "blob"> {
  readonly dataBase64: string;
}

interface EncodedCapture extends Omit<ImportedCapture, "frames"> {
  readonly frames: readonly EncodedCaptureFrame[];
}

interface WorkspaceBackup {
  readonly format: typeof BACKUP_FORMAT;
  readonly workspace: Omit<PersistedWorkspace, "importedCaptures"> & {
    readonly importedCaptures: readonly EncodedCapture[];
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function openDatabase(factory: IDBFactory, name: string): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = factory.open(name, DATABASE_VERSION);
    request.onupgradeneeded = (): void => {
      const database = request.result;
      if (!database.objectStoreNames.contains(OBJECT_STORE_NAME)) {
        database.createObjectStore(OBJECT_STORE_NAME, { keyPath: "key" });
      }
    };
    request.onsuccess = (): void => resolve(request.result);
    request.onerror = (): void =>
      reject(request.error ?? new Error("IndexedDB could not be opened."));
    request.onblocked = (): void =>
      reject(new Error("IndexedDB upgrade is blocked by another open tab."));
  });
}

export function createIndexedDbWorkspaceRepository(
  factory?: IDBFactory,
  databaseName = DATABASE_NAME,
): WorkspaceRepository {
  return {
    async load(): Promise<PersistedWorkspace | null> {
      const indexedDb = factory ?? globalThis.indexedDB;
      if (!indexedDb) throw new Error("IndexedDB is not available.");

      const database = await openDatabase(indexedDb, databaseName);
      try {
        return await new Promise((resolve, reject) => {
          const transaction = database.transaction(
            OBJECT_STORE_NAME,
            "readonly",
          );
          const request = transaction
            .objectStore(OBJECT_STORE_NAME)
            .get(WORKSPACE_KEY) as IDBRequest<StoredWorkspaceRow | undefined>;
          let workspace: PersistedWorkspace | null = null;
          request.onsuccess = (): void => {
            try {
              workspace = request.result
                ? validateStoredWorkspace(request.result.workspace)
                : null;
            } catch (error) {
              reject(error);
            }
          };
          request.onerror = (): void =>
            reject(request.error ?? new Error("Workspace could not be read."));
          transaction.oncomplete = (): void => resolve(workspace);
          transaction.onerror = (): void =>
            reject(transaction.error ?? new Error("Workspace read failed."));
          transaction.onabort = (): void =>
            reject(
              transaction.error ?? new Error("Workspace read was aborted."),
            );
        });
      } finally {
        database.close();
      }
    },

    async save(workspace: PersistedWorkspace): Promise<void> {
      const indexedDb = factory ?? globalThis.indexedDB;
      if (!indexedDb) throw new Error("IndexedDB is not available.");

      const database = await openDatabase(indexedDb, databaseName);
      try {
        await new Promise<void>((resolve, reject) => {
          const transaction = database.transaction(
            OBJECT_STORE_NAME,
            "readwrite",
          );
          transaction.objectStore(OBJECT_STORE_NAME).put({
            key: WORKSPACE_KEY,
            workspace,
          } satisfies StoredWorkspaceRow);
          transaction.oncomplete = (): void => resolve();
          transaction.onerror = (): void =>
            reject(
              transaction.error ?? new Error("Workspace could not be saved."),
            );
          transaction.onabort = (): void =>
            reject(
              transaction.error ?? new Error("Workspace save was aborted."),
            );
        });
      } finally {
        database.close();
      }
    },
  };
}

function validateFieldReports(value: unknown): readonly FieldReport[] {
  if (!Array.isArray(value)) {
    throw new Error("Backup field reports must be an array.");
  }
  return value.map((report) => {
    if (!isRecord(report) || typeof report.reportId !== "string") {
      throw new Error("Backup contains invalid field reports.");
    }
    const validation = validateFieldReport(report as unknown as FieldReport);
    if (!validation.isValid) {
      throw new Error("Backup contains invalid field reports.");
    }
    return report as unknown as FieldReport;
  });
}

function validateRecords(value: unknown): AcquisitionRecords {
  if (!isRecord(value)) throw new Error("Backup records are missing.");
  const collectionNames = [
    "datasets",
    "acquisitionEvents",
    "acquisitionEventInputs",
    "sensorInputs",
    "sampleInputSets",
    "annotationSets",
    "referenceReports",
  ] as const;
  if (!collectionNames.every((name) => Array.isArray(value[name]))) {
    throw new Error("Backup record collections must be arrays.");
  }

  const records = value as unknown as AcquisitionRecords;
  if (
    collectionNames.some(
      (name) => !records[name].every((record) => isRecord(record)),
    )
  ) {
    throw new Error("Backup record collections contain invalid entries.");
  }
  const sensorInputSectorResolutions = records.sensorInputs.map((input) => {
    const link = records.acquisitionEventInputs.find(
      (association) => association.inputId === input.inputId,
    );
    return records.acquisitionEvents.find(
      (event) => event.eventId === link?.eventId,
    )?.sectorResolution;
  });
  const report = resolveReferences({
    datasets: records.datasets,
    acquisitionEvents: records.acquisitionEvents,
    acquisitionEventInputs: records.acquisitionEventInputs,
    sensorInputs: records.sensorInputs,
    sampleInputSets: records.sampleInputSets,
    annotationSets: records.annotationSets,
    sensorInputSectorResolutions,
  });
  const invalidRecords = report.diagnostics.filter(
    (diagnostic) =>
      diagnostic.stage === "structural_validation" &&
      diagnostic.severity === "error",
  );
  if (invalidRecords.length > 0) {
    throw new Error(
      "Backup contains structurally invalid acquisition records.",
    );
  }
  if (!Array.isArray(records.referenceReports)) {
    throw new Error("Backup reference reports must be an array.");
  }
  return records;
}

function validateStoredWorkspace(value: unknown): PersistedWorkspace {
  if (
    !isRecord(value) ||
    value.schemaVersion !== 1 ||
    !Array.isArray(value.importedCaptures)
  ) {
    throw new Error("Saved workspace format or version is not supported.");
  }
  const records = validateRecords(value.records);
  const fieldReports = validateFieldReports(value.fieldReports);
  const importedCaptures = value.importedCaptures.map((capture) => {
    if (
      !isRecord(capture) ||
      typeof capture.captureId !== "string" ||
      typeof capture.importedAt !== "string" ||
      !Array.isArray(capture.frames)
    ) {
      throw new Error("Saved workspace contains invalid capture metadata.");
    }
    const payloadValidation = validateNodePayload(capture.payload);
    if (
      !payloadValidation.isValid ||
      !isRecord(capture.payload) ||
      capture.captureId !== capture.payload.captureId
    ) {
      throw new Error("Saved workspace contains an invalid node payload.");
    }
    const frames = capture.frames.map((frame) => {
      if (
        !isRecord(frame) ||
        typeof frame.file !== "string" ||
        typeof frame.fileName !== "string" ||
        typeof frame.mediaType !== "string" ||
        typeof frame.integrityVerified !== "boolean" ||
        (frame.modality !== "rgb" && frame.modality !== "thermal") ||
        !isRecord(frame.blob) ||
        typeof frame.blob.arrayBuffer !== "function"
      ) {
        throw new Error("Saved workspace contains invalid image data.");
      }
      return frame as unknown as ImportedCaptureFrame;
    });
    return {
      captureId: capture.captureId,
      payload: capture.payload as unknown as ImportedCapture["payload"],
      importedAt: capture.importedAt,
      frames,
    };
  });
  return {
    schemaVersion: 1,
    records,
    importedCaptures,
    fieldReports,
  };
}

function bytesToBase64(bytes: Uint8Array): string {
  let binary = "";
  const chunkSize = 0x8000;
  for (let index = 0; index < bytes.length; index += chunkSize) {
    binary += String.fromCharCode(
      ...bytes.subarray(index, Math.min(index + chunkSize, bytes.length)),
    );
  }
  return btoa(binary);
}

function base64ToBytes(value: unknown): Uint8Array {
  if (
    typeof value !== "string" ||
    value.length % 4 !== 0 ||
    !/^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(
      value,
    )
  ) {
    throw new Error("Backup contains an invalid encoded image.");
  }
  const binary = atob(value);
  return Uint8Array.from(binary, (character) => character.charCodeAt(0));
}

function bytesToArrayBuffer(bytes: Uint8Array): ArrayBuffer {
  const buffer = new ArrayBuffer(bytes.byteLength);
  new Uint8Array(buffer).set(bytes);
  return buffer;
}

function validateCaptureFrame(value: unknown): EncodedCaptureFrame {
  if (
    !isRecord(value) ||
    typeof value.file !== "string" ||
    typeof value.fileName !== "string" ||
    typeof value.mediaType !== "string" ||
    typeof value.integrityVerified !== "boolean" ||
    (value.modality !== "rgb" && value.modality !== "thermal")
  ) {
    throw new Error("Backup contains invalid capture-file metadata.");
  }
  if (typeof value.dataBase64 !== "string") {
    throw new Error("Backup image data is missing.");
  }
  return {
    file: value.file,
    modality: value.modality,
    fileName: value.fileName,
    mediaType: value.mediaType,
    integrityVerified: value.integrityVerified,
    dataBase64: value.dataBase64,
  };
}

function validateCapture(value: unknown): EncodedCapture {
  if (
    !isRecord(value) ||
    typeof value.captureId !== "string" ||
    typeof value.importedAt !== "string" ||
    !Array.isArray(value.frames)
  ) {
    throw new Error("Backup contains invalid capture metadata.");
  }
  const payloadValidation = validateNodePayload(value.payload);
  if (!payloadValidation.isValid) {
    throw new Error("Backup contains an invalid node payload.");
  }
  const payload = value.payload as NodePayload;
  const frames = value.frames.map(validateCaptureFrame);
  const declaredFiles = new Map(
    (["rgb", "thermal"] as const).flatMap((modality) => {
      const frame = payload.frames[modality];
      return frame ? [[frame.file, modality] as const] : [];
    }),
  );
  if (
    value.captureId !== payload.captureId ||
    frames.some((frame) => declaredFiles.get(frame.file) !== frame.modality) ||
    new Set(frames.map((frame) => frame.file)).size !== frames.length
  ) {
    throw new Error("Backup image does not match a declared capture frame.");
  }
  return {
    captureId: value.captureId,
    payload,
    importedAt: value.importedAt,
    frames,
  } as EncodedCapture;
}

export async function exportWorkspaceBackup(
  workspace: PersistedWorkspace,
): Promise<Blob> {
  const importedCaptures = await Promise.all(
    workspace.importedCaptures.map(async (capture) => ({
      captureId: capture.captureId,
      payload: capture.payload,
      importedAt: capture.importedAt,
      frames: await Promise.all(
        capture.frames.map(async (frame) => ({
          file: frame.file,
          modality: frame.modality,
          fileName: frame.fileName,
          mediaType: frame.mediaType,
          integrityVerified: frame.integrityVerified,
          dataBase64: bytesToBase64(
            new Uint8Array(await frame.blob.arrayBuffer()),
          ),
        })),
      ),
    })),
  );
  const backup: WorkspaceBackup = {
    format: BACKUP_FORMAT,
    workspace: { ...workspace, importedCaptures },
  };
  return new Blob([JSON.stringify(backup)], {
    type: "application/json",
  });
}

export async function importWorkspaceBackup(
  file: Blob,
): Promise<PersistedWorkspace> {
  let parsed: unknown;
  try {
    parsed = JSON.parse(await file.text()) as unknown;
  } catch {
    throw new Error("Backup file is not valid JSON.");
  }
  if (
    !isRecord(parsed) ||
    parsed.format !== BACKUP_FORMAT ||
    !isRecord(parsed.workspace) ||
    parsed.workspace.schemaVersion !== 1 ||
    !Array.isArray(parsed.workspace.importedCaptures) ||
    !Array.isArray(parsed.workspace.fieldReports)
  ) {
    throw new Error("Backup format or version is not supported.");
  }

  const records = validateRecords(parsed.workspace.records);
  const fieldReports = validateFieldReports(parsed.workspace.fieldReports);
  const captures = parsed.workspace.importedCaptures.map(validateCapture);
  const captureIds = new Set<string>();
  for (const capture of captures) {
    if (captureIds.has(capture.captureId)) {
      throw new Error("Backup contains duplicate capture identifiers.");
    }
    captureIds.add(capture.captureId);
  }

  const importedCaptures: ImportedCapture[] = captures.map((capture) => ({
    captureId: capture.captureId,
    payload: capture.payload,
    importedAt: capture.importedAt,
    frames: capture.frames.map((frame) => ({
      file: frame.file,
      modality: frame.modality,
      fileName: frame.fileName,
      mediaType: frame.mediaType,
      integrityVerified: frame.integrityVerified,
      blob: new Blob([bytesToArrayBuffer(base64ToBytes(frame.dataBase64))], {
        type: frame.mediaType,
      }),
    })),
  }));

  return {
    schemaVersion: 1,
    records,
    importedCaptures,
    fieldReports,
  };
}
