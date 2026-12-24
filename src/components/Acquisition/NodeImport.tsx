/* global File, HTMLInputElement, createImageBitmap */
import { useState } from "react";
import type { ChangeEvent, ReactElement } from "react";
import { useTranslation } from "react-i18next";
import { AlertTriangle, Check, Upload } from "lucide-react";
import { validateNodePayload } from "../../models/NodePayload";
import type { NodePayload } from "../../models/NodePayload";
import { ingestNodePayload } from "../../services/nodeIngestionService";
import { useAcquisitionRecords } from "../../store/acquisitionRecords";

const DATASET_ID = "node-import";
const DATASET_VERSION = "0.1.0";

type ImportState =
  | { readonly kind: "idle" }
  | { readonly kind: "rejected"; readonly errors: readonly string[] }
  | {
      readonly kind: "done";
      readonly assembled: boolean;
      readonly captureId: string;
      readonly messages: readonly string[];
      readonly telemetry: Readonly<Record<string, number>>;
    };

function baseName(path: string): string {
  return path.split("/").pop() ?? path;
}

/** True when the browser can decode the file as an image of non-zero size. */
async function isDecodableImage(file: File): Promise<boolean> {
  if (file.size === 0) return false;
  try {
    const bitmap = await createImageBitmap(file);
    const ok = bitmap.width > 0 && bitmap.height > 0;
    bitmap.close();
    return ok;
  } catch {
    return false;
  }
}

export function NodeImport(): ReactElement {
  const { t } = useTranslation();
  const {
    records,
    importedCaptures,
    addAssembledDraftSample,
    addImportedCapture,
  } = useAcquisitionRecords();
  const [state, setState] = useState<ImportState>({ kind: "idle" });

  async function handleFiles(
    event: ChangeEvent<HTMLInputElement>,
  ): Promise<void> {
    const files = Array.from(event.target.files ?? []);
    event.target.value = "";
    if (files.length === 0) return;

    const jsonFile = files.find((f) => baseName(f.name).endsWith(".json"));
    if (!jsonFile) {
      setState({ kind: "rejected", errors: [t("nodeImport.errors.noJson")] });
      return;
    }

    let raw: unknown;
    try {
      raw = JSON.parse(await jsonFile.text());
    } catch {
      setState({ kind: "rejected", errors: [t("nodeImport.errors.badJson")] });
      return;
    }

    const validation = validateNodePayload(raw);
    if (!validation.isValid) {
      setState({ kind: "rejected", errors: validation.errors });
      return;
    }
    const payload = raw as NodePayload;
    if (
      importedCaptures.some(
        (capture) => capture.captureId === payload.captureId,
      )
    ) {
      setState({
        kind: "rejected",
        errors: [t("nodeImport.errors.duplicateCapture")],
      });
      return;
    }

    // Match each declared frame to a selected file by base name, then check integrity.
    const byName = new Map(files.map((f) => [baseName(f.name), f]));
    const verified = new Set<string>();
    const messages: string[] = [];
    for (const frame of [payload.frames.rgb, payload.frames.thermal]) {
      if (!frame) continue;
      const file = byName.get(baseName(frame.file));
      if (!file) {
        messages.push(`${t("nodeImport.errors.missingFile")}: ${frame.file}`);
      } else if (await isDecodableImage(file)) {
        verified.add(frame.file);
      } else {
        messages.push(`${t("nodeImport.errors.notImage")}: ${frame.file}`);
      }
    }

    const currentDataset = records.datasets.find(
      (d) => d.datasetId === DATASET_ID && d.datasetVersion === DATASET_VERSION,
    );
    const result = ingestNodePayload(payload, {
      datasetId: DATASET_ID,
      datasetVersion: DATASET_VERSION,
      currentDataset,
      verifiedFiles: verified,
      existingRecords: {
        acquisitionEvents: records.acquisitionEvents,
        acquisitionEventInputs: records.acquisitionEventInputs,
        sensorInputs: records.sensorInputs,
        sampleInputSets: records.sampleInputSets,
        annotationSets: records.annotationSets,
      },
    });
    if (result.status === "rejected") {
      setState({ kind: "rejected", errors: result.errors });
      return;
    }

    const captureFrames = (["rgb", "thermal"] as const).flatMap((modality) => {
      const frame = payload.frames[modality];
      if (!frame) return [];
      const file = byName.get(baseName(frame.file));
      if (!file) return [];
      return [
        {
          file: frame.file,
          modality,
          fileName: file.name,
          mediaType: file.type,
          integrityVerified: verified.has(frame.file),
          blob: file,
        },
      ];
    });
    addImportedCapture({
      captureId: payload.captureId,
      payload,
      importedAt: new Date().toISOString(),
      frames: captureFrames,
    });

    const assembled = result.assembly.status === "assembled";
    if (result.assembly.status === "assembled") {
      addAssembledDraftSample(result.assembly);
    }
    for (const d of result.assembly.diagnostics) {
      messages.push(`${d.severity}: ${d.message}`);
    }
    setState({
      kind: "done",
      assembled,
      captureId: payload.captureId,
      messages,
      telemetry: { ...(payload.telemetry ?? {}) },
    });
  }

  return (
    <section
      className="acquisition-workspace"
      aria-labelledby="node-import-title"
    >
      <header className="acquisition-section-heading">
        <div>
          <h3 id="node-import-title">{t("nodeImport.title")}</h3>
          <p>{t("nodeImport.description")}</p>
        </div>
      </header>
      <div className="acquisition-boundary-note">
        <AlertTriangle size={16} aria-hidden="true" />
        <p>{t("nodeImport.boundary")}</p>
      </div>
      <label className="acquisition-submit" style={{ cursor: "pointer" }}>
        <Upload size={16} aria-hidden="true" />
        <span>{t("nodeImport.choose")}</span>
        <input
          type="file"
          multiple
          accept=".json,image/*"
          onChange={(e) => void handleFiles(e)}
          style={{ display: "none" }}
          data-testid="node-import-input"
        />
      </label>

      {state.kind === "rejected" && (
        <div className="acquisition-result is-blocked" aria-live="polite">
          <header className="acquisition-result-heading">
            <AlertTriangle size={18} aria-hidden="true" />
            <h3>{t("nodeImport.rejected")}</h3>
          </header>
          <ul>
            {state.errors.map((e) => (
              <li key={e} dir="ltr">
                {e}
              </li>
            ))}
          </ul>
        </div>
      )}

      {state.kind === "done" && (
        <div
          className={`acquisition-result${state.assembled ? " is-success" : " is-blocked"}`}
          aria-live="polite"
        >
          <header className="acquisition-result-heading">
            {state.assembled ? (
              <Check size={18} aria-hidden="true" />
            ) : (
              <AlertTriangle size={18} aria-hidden="true" />
            )}
            <h3>
              {state.assembled
                ? t("nodeImport.assembled")
                : t("nodeImport.blocked")}
              {" · "}
              <span dir="ltr">{state.captureId}</span>
            </h3>
          </header>
          {state.messages.length > 0 && (
            <ul>
              {state.messages.map((m, i) => (
                <li key={`${m}-${i}`} dir="ltr">
                  {m}
                </li>
              ))}
            </ul>
          )}
          {Object.keys(state.telemetry).length > 0 && (
            <>
              <h4>{t("nodeImport.telemetryTitle")}</h4>
              <p>{t("nodeImport.telemetryNote")}</p>
              <dl className="acquisition-result-records">
                {Object.entries(state.telemetry).map(([k, v]) => (
                  <div key={k}>
                    <dt dir="ltr">{k}</dt>
                    <dd dir="ltr">{v}</dd>
                  </div>
                ))}
              </dl>
            </>
          )}
        </div>
      )}
    </section>
  );
}
