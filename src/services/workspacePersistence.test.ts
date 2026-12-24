import { describe, expect, it } from "vitest";
import { IDBFactory } from "fake-indexeddb";
import { Blob as NodeBlob } from "node:buffer";
import type {
  AcquisitionRecords,
  ImportedCapture,
  PersistedWorkspace,
} from "../models/PersistedWorkspace";
import {
  createIndexedDbWorkspaceRepository,
  exportWorkspaceBackup,
  importWorkspaceBackup,
} from "./workspacePersistence";

const records: AcquisitionRecords = {
  datasets: [],
  acquisitionEvents: [
    {
      eventId: "real-event",
      acquisitionSessionId: "node-session",
      eventTimestamp: "2026-10-10T10:00:00.000Z",
      provenance: "real_sensor",
    },
    {
      eventId: "synthetic-event",
      acquisitionSessionId: "demo-session",
      eventTimestamp: "2026-10-10T10:01:00.000Z",
      provenance: "synthetic",
    },
  ],
  acquisitionEventInputs: [],
  sensorInputs: [],
  sampleInputSets: [],
  annotationSets: [],
  referenceReports: [],
};

const capture: ImportedCapture = {
  captureId: "capture-1",
  importedAt: "2026-10-10T10:02:00.000Z",
  payload: {
    schemaVersion: "cropguard-node-v1",
    nodeId: "node-1",
    sessionId: "node-session",
    captureId: "capture-1",
    capturedAt: "2026-10-10T10:00:00.000Z",
    frames: {
      rgb: {
        file: "frames/rgb.jpg",
        timestamp: "2026-10-10T10:00:00.000Z",
        format: "jpeg",
      },
    },
    telemetry: { relativeHumidityPct: 47 },
  },
  frames: [
    {
      file: "frames/rgb.jpg",
      modality: "rgb",
      fileName: "rgb.jpg",
      mediaType: "image/jpeg",
      integrityVerified: true,
      blob: new NodeBlob([new Uint8Array([0, 1, 2, 255])], {
        type: "image/jpeg",
      }) as unknown as Blob,
    },
  ],
};

const fieldReport = {
  reportId: "report-1",
  crop: "durum_wheat",
  targetId: "septoria",
  growthStage: 39,
  incidencePct: 12,
  relativeHumidityPct: 47,
} as const;

function workspace(): PersistedWorkspace {
  return {
    schemaVersion: 1,
    records,
    importedCaptures: [capture],
    fieldReports: [fieldReport],
  };
}

describe("workspace persistence", () => {
  it("persists acquisition records, field reports, and image blobs in IndexedDB", async () => {
    const factory = new IDBFactory();
    const firstRepository = createIndexedDbWorkspaceRepository(
      factory,
      "workspace-reload",
    );
    await firstRepository.save(workspace());

    const restored = await createIndexedDbWorkspaceRepository(
      factory,
      "workspace-reload",
    ).load();

    expect(
      restored?.records.acquisitionEvents.map((event) => event.provenance),
    ).toEqual(["real_sensor", "synthetic"]);
    expect(restored?.fieldReports).toEqual([fieldReport]);
    expect(restored?.importedCaptures[0]?.frames[0]?.blob).toBeInstanceOf(
      NodeBlob,
    );
    expect([
      ...new Uint8Array(
        await restored!.importedCaptures[0]!.frames[0]!.blob.arrayBuffer(),
      ),
    ]).toEqual([0, 1, 2, 255]);
  });

  it("exports and restores a single JSON backup including image bytes", async () => {
    const backup = await exportWorkspaceBackup(workspace());
    expect(backup.type).toBe("application/json");

    const restored = await importWorkspaceBackup(backup);

    expect(
      restored.records.acquisitionEvents.map((event) => event.provenance),
    ).toEqual(["real_sensor", "synthetic"]);
    expect(restored.fieldReports).toEqual([fieldReport]);
    expect(
      restored.importedCaptures[0]?.payload.telemetry?.relativeHumidityPct,
    ).toBe(47);
    expect([
      ...new Uint8Array(
        await restored.importedCaptures[0]!.frames[0]!.blob.arrayBuffer(),
      ),
    ]).toEqual([0, 1, 2, 255]);
  });

  it("rejects unsupported, malformed, and structurally invalid backups", async () => {
    await expect(
      importWorkspaceBackup(new Blob(["{broken json"])),
    ).rejects.toThrow("Backup file is not valid JSON.");
    await expect(
      importWorkspaceBackup(new Blob([JSON.stringify({ format: "other" })])),
    ).rejects.toThrow("Backup format or version is not supported.");

    const invalid = {
      format: "cropguard-ai-backup-v1",
      workspace: {
        ...workspace(),
        records: { ...records, acquisitionEvents: [{ eventId: "" }] },
      },
    };
    await expect(
      importWorkspaceBackup(new Blob([JSON.stringify(invalid)])),
    ).rejects.toThrow(
      "Backup contains structurally invalid acquisition records.",
    );
  });

  it("rejects invalid field reports and corrupt image data", async () => {
    const exported = JSON.parse(
      await (await exportWorkspaceBackup(workspace())).text(),
    ) as {
      format: string;
      workspace: {
        fieldReports: unknown[];
        importedCaptures: { frames: { dataBase64: string }[] }[];
      };
    };
    exported.workspace.fieldReports = [{ ...fieldReport, growthStage: 120 }];
    await expect(
      importWorkspaceBackup(new Blob([JSON.stringify(exported)])),
    ).rejects.toThrow("Backup contains invalid field reports.");

    exported.workspace.fieldReports = [fieldReport];
    exported.workspace.importedCaptures[0]!.frames[0]!.dataBase64 =
      "not-base64";
    await expect(
      importWorkspaceBackup(new Blob([JSON.stringify(exported)])),
    ).rejects.toThrow("Backup contains an invalid encoded image.");
  });
});
