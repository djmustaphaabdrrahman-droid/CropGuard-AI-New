import { useState } from "react";
import type { ReactElement } from "react";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { I18nextProvider } from "react-i18next";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { AcquisitionWorkspace } from "./AcquisitionWorkspace";
import { MultimodalDataAnalysisLab } from "../DataAnalysis/MultimodalDataAnalysisLab";
import { LanguageProvider } from "../../store";
import {
  AcquisitionRecordsProvider,
  useAcquisitionRecords,
} from "../../store/acquisitionRecords";
import i18n from "../../i18n/config";

type ExperimentMode = "rgb_only" | "thermal_only" | "rgb_thermal";
type Locale = "en" | "ar";

function WorkspaceHarness(): ReactElement {
  const { records } = useAcquisitionRecords();
  const [activeWorkspace, setActiveWorkspace] = useState<"acquisition" | "lab">(
    "acquisition",
  );

  return (
    <>
      <nav aria-label="Test navigation">
        <button
          type="button"
          onClick={(): void => setActiveWorkspace("acquisition")}
        >
          Return to acquisition
        </button>
        <button type="button" onClick={(): void => setActiveWorkspace("lab")}>
          Open analysis lab
        </button>
      </nav>
      {activeWorkspace === "acquisition" ? (
        <AcquisitionWorkspace />
      ) : (
        <MultimodalDataAnalysisLab
          datasets={records.datasets}
          sampleInputSets={records.sampleInputSets}
          acquisitionEvents={records.acquisitionEvents}
          acquisitionEventInputs={records.acquisitionEventInputs}
          sensorInputs={records.sensorInputs}
          annotationSets={records.annotationSets}
          referenceReports={records.referenceReports}
        />
      )}
    </>
  );
}

async function renderWorkspace(locale: Locale = "en"): Promise<void> {
  await i18n.changeLanguage(locale);
  render(
    <I18nextProvider i18n={i18n}>
      <LanguageProvider>
        <AcquisitionRecordsProvider>
          <WorkspaceHarness />
        </AcquisitionRecordsProvider>
      </LanguageProvider>
    </I18nextProvider>,
  );
  await waitFor(() => {
    expect(document.documentElement.lang).toBe(locale);
    expect(document.documentElement.dir).toBe(locale === "ar" ? "rtl" : "ltr");
  });
}

function fillText(label: string, value: string, container: HTMLElement): void {
  fireEvent.change(within(container).getByLabelText(label, { exact: false }), {
    target: { value },
  });
}

function fillAcquisitionForm(
  mode: ExperimentMode,
  suffix: string,
  omitTimestamp = false,
): void {
  fireEvent.change(screen.getByLabelText("Experiment mode"), {
    target: { value: mode },
  });
  fillText("Sample identifier", `sample-${suffix}`, document.body);
  fillText("Acquisition event identifier", `event-${suffix}`, document.body);
  fillText(
    "Acquisition session identifier",
    `session-${suffix}`,
    document.body,
  );
  fillText("Sample input-set identifier", `input-set-${suffix}`, document.body);
  fillText(
    "Declared event timestamp",
    "2026-10-10T10:00:00.000Z",
    document.body,
  );

  const modalities =
    mode === "rgb_only"
      ? ["rgb"]
      : mode === "thermal_only"
        ? ["thermal"]
        : ["rgb", "thermal"];

  for (const modality of modalities) {
    const modalityName =
      modality === "rgb" ? /rgb image frame/i : /thermal image frame/i;
    const frame = screen.getByRole("group", {
      name: modalityName,
    });
    fillText("Sensor input identifier", `${modality}-input-${suffix}`, frame);
    fillText(
      "Event-input relationship identifier",
      `${modality}-event-input-${suffix}`,
      frame,
    );
    fillText(
      "Opaque image payload reference",
      `opaque-demo-reference:${modality}-${suffix}`,
      frame,
    );
    if (!omitTimestamp) {
      fillText(
        "Declared input timestamp",
        modality === "rgb"
          ? "2026-10-10T10:00:01.000Z"
          : "2026-10-10T10:00:02.000Z",
        frame,
      );
    }
  }
}

function submitDraft(): void {
  fireEvent.click(
    screen.getByRole("button", { name: "Validate and assemble draft" }),
  );
}

function openLab(): void {
  fireEvent.click(screen.getByRole("button", { name: "Open analysis lab" }));
}

describe("AcquisitionWorkspace", () => {
  beforeEach(async () => {
    await i18n.changeLanguage("en");
  });

  afterEach(() => {
    cleanup();
    document.documentElement.lang = "";
    document.documentElement.dir = "";
  });

  it.each([
    ["rgb_only", ["rgb"]],
    ["thermal_only", ["thermal"]],
    ["rgb_thermal", ["rgb", "thermal"]],
  ] as const)(
    "assembles a simulated %s draft and passes its linked records into the lab",
    async (mode, modalities) => {
      await renderWorkspace();
      fillAcquisitionForm(mode, mode);
      submitDraft();

      expect(await screen.findByText("Draft sample assembled")).toBeTruthy();
      expect(
        screen.getByText("Finalization eligibility remains not assessed."),
      ).toBeTruthy();
      openLab();
      fireEvent.click(screen.getByRole("tab", { name: "Sample explorer" }));

      expect(
        screen.getByRole("button", {
          name: new RegExp(`sample-${mode}`),
        }),
      ).toBeTruthy();
      expect(screen.getAllByText(`event-${mode}`).length).toBeGreaterThan(0);
      expect(screen.getAllByText(`input-set-${mode}`).length).toBeGreaterThan(
        0,
      );
      expect(screen.getByText("Reference-resolution report")).toBeTruthy();
      expect(screen.getByText("Reference graph ready")).toBeTruthy();
      for (const modality of modalities) {
        expect(
          screen.getByText(`${modality}-event-input-${mode}`),
        ).toBeTruthy();
      }

      expect(screen.queryByText("No detection runs supplied")).toBeNull();
      for (const modality of modalities) {
        fireEvent.click(screen.getByRole("tab", { name: "Input inspection" }));
        if (modality === "thermal") {
          fireEvent.click(
            screen.getByRole("button", {
              name: /Thermal imaging and samples/,
            }),
          );
        }
        expect(
          screen.getByText(`opaque-demo-reference:${modality}-${mode}`),
        ).toBeTruthy();
      }
      fireEvent.click(
        screen.getByRole("tab", { name: "Detections and annotations" }),
      );
      expect(screen.getByText("No detection runs supplied")).toBeTruthy();
      fireEvent.click(screen.getByRole("tab", { name: "Model evaluation" }));
      expect(screen.getByText("No evaluation runs supplied")).toBeTruthy();
    },
  );

  it.each([
    ["missing", "Missing"],
    ["invalid", "Declared invalid"],
  ] as const)(
    "keeps state unchanged when a required RGB frame is %s",
    async (inputState, diagnostic) => {
      await renderWorkspace();
      fillAcquisitionForm("rgb_only", `blocked-${inputState}`);
      const rgbFrame = screen.getByRole("group", {
        name: /rgb image frame/i,
      });
      if (inputState === "missing") {
        fireEvent.change(within(rgbFrame).getByLabelText("Data availability"), {
          target: { value: "missing" },
        });
      } else {
        fireEvent.change(within(rgbFrame).getByLabelText("Declared validity"), {
          target: { value: "invalid" },
        });
      }
      submitDraft();

      expect(await screen.findByText("Draft assembly blocked")).toBeTruthy();
      expect(
        screen.getByText(
          "The selected mode requires a received, declared-valid image frame for every required modality.",
        ),
      ).toBeTruthy();
      expect(screen.getByText(diagnostic)).toBeTruthy();
      openLab();
      fireEvent.click(screen.getByRole("tab", { name: "Sample explorer" }));
      expect(screen.getByText("No dataset samples supplied")).toBeTruthy();
    },
  );

  it("reports missing required metadata through the service and does not add partial records", async () => {
    await renderWorkspace();
    fillAcquisitionForm("thermal_only", "missing-metadata", true);
    fillText("Sample identifier", "", document.body);
    submitDraft();

    expect(await screen.findByText("Draft assembly blocked")).toBeTruthy();
    expect(
      screen.getAllByText(
        "A supplied record does not match its declared contract.",
      ).length,
    ).toBeGreaterThan(0);
    openLab();
    fireEvent.click(screen.getByRole("tab", { name: "Sample explorer" }));
    expect(screen.getByText("No dataset samples supplied")).toBeTruthy();
  });

  it("preserves assembled records when leaving and reopening the lab without duplication", async () => {
    await renderWorkspace();
    fillAcquisitionForm("rgb_only", "persistent");
    submitDraft();
    expect(await screen.findByText("Draft sample assembled")).toBeTruthy();

    openLab();
    fireEvent.click(screen.getByRole("tab", { name: "Sample explorer" }));
    expect(
      screen.getAllByRole("button", { name: /sample-persistent/ }),
    ).toHaveLength(1);

    fireEvent.click(
      screen.getByRole("button", { name: "Return to acquisition" }),
    );
    expect(
      await screen.findByRole("heading", {
        level: 2,
        name: "Multimodal Acquisition Workspace",
      }),
    ).toBeTruthy();
    openLab();
    fireEvent.click(screen.getByRole("tab", { name: "Sample explorer" }));

    expect(
      screen.getAllByRole("button", { name: /sample-persistent/ }),
    ).toHaveLength(1);
    expect(screen.getByText("1 datasets")).toBeTruthy();
  });

  it("keeps thermal frames separate from scalar samples and fabricates no scientific outputs", async () => {
    await renderWorkspace();
    fillAcquisitionForm("thermal_only", "thermal-boundary");
    const thermalFrame = screen.getByRole("group", {
      name: /thermal image frame/i,
    });
    fireEvent.change(
      within(thermalFrame).getByLabelText("Thermal representation"),
      { target: { value: "radiometric" } },
    );
    fireEvent.change(
      within(thermalFrame).getByLabelText("Calibration status"),
      { target: { value: "uncalibrated" } },
    );
    submitDraft();

    expect(await screen.findByText("Draft sample assembled")).toBeTruthy();
    expect(
      screen.getByText(
        "A thermal SensorSampleInput is not a thermal image frame and cannot satisfy these image-frame experiment modes.",
      ),
    ).toBeTruthy();
    openLab();
    fireEvent.click(screen.getByRole("tab", { name: "Input inspection" }));
    fireEvent.click(
      screen.getByRole("button", {
        name: /Thermal imaging and samples/,
      }),
    );
    expect(screen.getByText("Radiometric (declared)")).toBeTruthy();
    expect(screen.getByText("Uncalibrated (declared)")).toBeTruthy();
    expect(screen.queryByRole("img")).toBeNull();
    fireEvent.click(
      screen.getByRole("tab", { name: "Detections and annotations" }),
    );
    expect(screen.getByText("No detection runs supplied")).toBeTruthy();
  });

  it.each([
    ["en", "Multimodal Acquisition Workspace", "ltr"],
    ["ar", "مساحة عمل الاكتساب متعدد الوسائط", "rtl"],
  ] as const)(
    "renders translated acquisition labels and correct direction in %s",
    async (locale, title, direction) => {
      await renderWorkspace(locale);
      expect(
        screen.getByRole("heading", { level: 2, name: title }),
      ).toBeTruthy();
      expect(document.documentElement.dir).toBe(direction);
      expect(screen.queryByText("acquisition.title")).toBeNull();
    },
  );
});
