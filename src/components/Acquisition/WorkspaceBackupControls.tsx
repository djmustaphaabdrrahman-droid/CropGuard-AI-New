/* global File, HTMLInputElement */
import { useState } from "react";
import type { ChangeEvent, ReactElement } from "react";
import { useTranslation } from "react-i18next";
import { Download, Upload } from "lucide-react";
import { useAcquisitionRecords } from "../../store/acquisitionRecords";

type Feedback = "exported" | "imported" | "error" | null;

export function WorkspaceBackupControls(): ReactElement {
  const { t } = useTranslation();
  const { exportBackup, importBackup } = useAcquisitionRecords();
  const [feedback, setFeedback] = useState<Feedback>(null);

  async function handleExport(): Promise<void> {
    setFeedback(null);
    try {
      const backup = await exportBackup();
      const url = URL.createObjectURL(backup);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = "cropguard-ai-backup.json";
      anchor.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      setFeedback("exported");
    } catch (error) {
      console.error("Could not export the CropGuard workspace backup.", error);
      setFeedback("error");
    }
  }

  async function handleImport(
    event: ChangeEvent<HTMLInputElement>,
  ): Promise<void> {
    const file: File | undefined = event.target.files?.[0];
    event.target.value = "";
    if (!file || !window.confirm(t("persistence.replaceConfirm"))) return;

    setFeedback(null);
    try {
      await importBackup(file);
      setFeedback("imported");
    } catch (error) {
      console.error("Could not import the CropGuard workspace backup.", error);
      setFeedback("error");
    }
  }

  return (
    <section
      className="workspace-backup-controls"
      aria-labelledby="workspace-backup-title"
    >
      <div>
        <h2 id="workspace-backup-title">{t("persistence.title")}</h2>
        <p>{t("persistence.description")}</p>
      </div>
      <div className="workspace-backup-actions">
        <button type="button" onClick={(): void => void handleExport()}>
          <Download size={16} aria-hidden="true" />
          {t("persistence.export")}
        </button>
        <label>
          <Upload size={16} aria-hidden="true" />
          <span>{t("persistence.import")}</span>
          <input
            type="file"
            accept=".json,application/json"
            onChange={(event): void => void handleImport(event)}
          />
        </label>
      </div>
      {feedback && (
        <p
          className={feedback === "error" ? "is-error" : "is-success"}
          role={feedback === "error" ? "alert" : "status"}
        >
          {t(`persistence.feedback.${feedback}`)}
        </p>
      )}
    </section>
  );
}
