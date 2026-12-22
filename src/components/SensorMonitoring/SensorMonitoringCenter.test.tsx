import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { I18nextProvider } from "react-i18next";
import type { ReactElement } from "react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import type { SensorInput } from "../../models/SensorInput";
import i18n from "../../i18n/config";
import { LanguageProvider, useLanguage } from "../../store";
import { SensorMonitoringCenter } from "./SensorMonitoringCenter";

const radiometricThermalInput: SensorInput = {
  inputId: "THERMAL-001",
  modality: "thermal",
  inputKind: "image_frame",
  provenance: "real_sensor",
  availabilityStatus: "received",
  validityStatus: "unassessed",
  timestamp: "2025-03-10T10:15:00Z",
  thermalRepresentation: "radiometric",
  calibrationStatus: "calibrated",
  emissivity: 0.94,
  imageWidth: 320,
  imageHeight: 240,
  payloadReference: "opaque-thermal-payload",
};

const visualizedThermalInput: SensorInput = {
  inputId: "THERMAL-002",
  modality: "thermal",
  inputKind: "image_frame",
  provenance: "synthetic",
  availabilityStatus: "received",
  validityStatus: "valid",
  timestamp: "2025-03-10T10:16:00Z",
  thermalRepresentation: "visualized",
  calibrationStatus: "uncalibrated",
};

const missingThermalInput: SensorInput = {
  inputId: "THERMAL-MISSING",
  modality: "thermal",
  inputKind: "image_frame",
  provenance: "unknown",
  availabilityStatus: "missing",
  thermalRepresentation: "unknown",
};

const unavailableThermalInput: SensorInput = {
  inputId: "THERMAL-UNAVAILABLE",
  modality: "thermal",
  inputKind: "image_frame",
  provenance: "manual",
  availabilityStatus: "unavailable",
};

const unassessedRgbInput: SensorInput = {
  inputId: "RGB-001",
  modality: "rgb",
  inputKind: "image_frame",
  provenance: "synthetic",
  availabilityStatus: "received",
  validityStatus: "unassessed",
  timestamp: "2025-03-10T10:15:00Z",
};

const invalidRgbInput: SensorInput = {
  inputId: "RGB-INVALID",
  modality: "rgb",
  inputKind: "image_frame",
  provenance: "manual",
  availabilityStatus: "received",
  validityStatus: "invalid",
  timestamp: "2025-03-10T10:17:00Z",
};

const thermalSensorSampleInput: SensorInput = {
  inputId: "THERMAL-SAMPLE",
  modality: "thermal",
  inputKind: "sensor_sample",
  provenance: "manual",
  availabilityStatus: "received",
  validityStatus: "invalid",
  timestamp: "2025-03-10T10:18:00Z",
  declaredUnit: "K",
  payloadReference: "opaque-sample-payload",
};

function LanguageTestControls(): ReactElement {
  const { setLanguage } = useLanguage();

  return (
    <div>
      <button type="button" onClick={() => setLanguage("ar")}>
        Use Arabic
      </button>
      <button type="button" onClick={() => setLanguage("en")}>
        Use English
      </button>
    </div>
  );
}

function renderSensorCenter(
  sensorInputs: readonly SensorInput[] = [],
  includeLanguageControls = false,
): ReturnType<typeof render> {
  return render(
    <I18nextProvider i18n={i18n}>
      <LanguageProvider>
        {includeLanguageControls && <LanguageTestControls />}
        <SensorMonitoringCenter sensorInputs={sensorInputs} />
      </LanguageProvider>
    </I18nextProvider>,
  );
}

describe("SensorMonitoringCenter", () => {
  beforeEach(async () => {
    await i18n.changeLanguage("en");
  });

  afterEach(() => {
    cleanup();
    document.documentElement.lang = "";
    document.documentElement.dir = "";
  });

  it("shows truthful empty states and supports modality keyboard navigation", () => {
    renderSensorCenter();

    expect(
      screen.getByRole("heading", {
        level: 2,
        name: "Multimodal Sensor Monitoring",
      }),
    ).toBeTruthy();
    expect(
      screen.getByText("No live acquisition is represented."),
    ).toBeTruthy();
    expect(screen.getByText("No input records available")).toBeTruthy();
    expect(screen.queryByRole("img")).toBeNull();

    const tabs = screen.getAllByRole("tab");
    expect(tabs).toHaveLength(6);
    expect(
      screen
        .getByRole("tab", { name: /RGB imaging/ })
        .getAttribute("aria-selected"),
    ).toBe("true");

    fireEvent.keyDown(screen.getByRole("tab", { name: /RGB imaging/ }), {
      key: "ArrowRight",
    });

    const thermalTab = screen.getByRole("tab", {
      name: /Thermal imaging and samples/,
    });
    expect(thermalTab.getAttribute("aria-selected")).toBe("true");
    expect(document.activeElement).toBe(thermalTab);
    expect(
      screen.getByText(
        "A visualized thermal image may not retain the original temperature information.",
      ),
    ).toBeTruthy();
  });

  it("keeps received, validity, availability, and provenance states distinct", () => {
    renderSensorCenter([unassessedRgbInput, invalidRgbInput]);

    const metadata = screen.getByRole("complementary");
    expect(within(metadata).getByText("Received")).toBeTruthy();
    expect(within(metadata).getByText("Unassessed")).toBeTruthy();
    expect(within(metadata).getByText("Synthetic demonstration")).toBeTruthy();
    expect(within(metadata).getByText("Image frame")).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: /RGB-INVALID/ }));
    expect(within(metadata).getByText("Declared invalid")).toBeTruthy();
  });

  it("keeps scalar sensor samples distinct from image-frame inputs", () => {
    renderSensorCenter([thermalSensorSampleInput]);
    fireEvent.click(
      screen.getByRole("tab", { name: /Thermal imaging and samples/ }),
    );

    const metadata = screen.getByRole("complementary");
    expect(within(metadata).getByText("Sensor sample")).toBeTruthy();
    expect(
      within(metadata).getAllByText("Not applicable to a sensor sample"),
    ).toHaveLength(3);
    expect(within(metadata).getByText("K")).toBeTruthy();
    expect(within(metadata).getByText("Declared invalid")).toBeTruthy();
  });

  it("shows supplied thermal metadata without rendering a fabricated image", () => {
    const { container } = renderSensorCenter([
      radiometricThermalInput,
      visualizedThermalInput,
    ]);

    fireEvent.click(
      screen.getByRole("tab", { name: /Thermal imaging and samples/ }),
    );

    const metadata = screen.getByRole("complementary");
    expect(within(metadata).getByText("Radiometric (declared)")).toBeTruthy();
    expect(within(metadata).getByText("Calibrated (declared)")).toBeTruthy();
    expect(within(metadata).getByText("0.94")).toBeTruthy();
    expect(within(metadata).getByText("THERMAL-001")).toBeTruthy();
    expect(
      within(metadata).getByText("Real sensor (declared provenance)"),
    ).toBeTruthy();
    expect(within(metadata).getByText("Unassessed")).toBeTruthy();
    expect(within(metadata).getByText("2025-03-10T10:15:00Z")).toBeTruthy();
    expect(within(metadata).getByText("opaque-thermal-payload")).toBeTruthy();
    expect(container.querySelector("img")).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: /THERMAL-002/ }));
    expect(within(metadata).getByText("Visualized (declared)")).toBeTruthy();
    expect(within(metadata).getByText("Uncalibrated (declared)")).toBeTruthy();
    expect(within(metadata).getByText("Synthetic demonstration")).toBeTruthy();
    expect(
      screen.getByText(
        "A visualized thermal image may not retain the original temperature information.",
      ),
    ).toBeTruthy();
  });

  it("does not collapse missing, unavailable, or unknown-provenance states", () => {
    renderSensorCenter([missingThermalInput, unavailableThermalInput]);
    fireEvent.click(
      screen.getByRole("tab", { name: /Thermal imaging and samples/ }),
    );

    const metadata = screen.getByRole("complementary");
    expect(within(metadata).getByText("Missing")).toBeTruthy();
    expect(within(metadata).getAllByText("Unknown")).toHaveLength(2);
    expect(
      within(metadata).getByText("Not applicable for this input"),
    ).toBeTruthy();
    expect(within(metadata).queryByText("Unassessed")).toBeNull();

    fireEvent.click(
      screen.getByRole("button", { name: /THERMAL-UNAVAILABLE/ }),
    );
    expect(within(metadata).getByText("Unavailable")).toBeTruthy();
    expect(within(metadata).getByText("Manual")).toBeTruthy();
    expect(within(metadata).queryByText("Missing")).toBeNull();
  });

  it("switches between Arabic RTL and English LTR with localized labels", async () => {
    renderSensorCenter([], true);

    await waitFor(() => expect(document.documentElement.dir).toBe("ltr"));
    expect(
      screen.getByRole("heading", {
        level: 2,
        name: "Multimodal Sensor Monitoring",
      }),
    ).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Use Arabic" }));
    await waitFor(() => expect(document.documentElement.dir).toBe("rtl"));
    expect(
      screen.getByRole("heading", {
        level: 2,
        name: "مركز مراقبة المستشعرات متعددة الوسائط",
      }),
    ).toBeTruthy();
    expect(screen.queryByText("sensorCenter.title")).toBeNull();
    fireEvent.keyDown(screen.getByRole("tab", { name: /تصوير RGB/ }), {
      key: "ArrowLeft",
    });
    expect(
      screen
        .getByRole("tab", { name: /صور وعينات حرارية/ })
        .getAttribute("aria-selected"),
    ).toBe("true");

    fireEvent.click(screen.getByRole("button", { name: "Use English" }));
    await waitFor(() => expect(document.documentElement.dir).toBe("ltr"));
    expect(
      screen.getByRole("heading", {
        level: 2,
        name: "Multimodal Sensor Monitoring",
      }),
    ).toBeTruthy();
  });
});
