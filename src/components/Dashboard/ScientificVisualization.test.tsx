import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { I18nextProvider } from "react-i18next";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import i18n from "../../i18n/config";
import { LanguageProvider } from "../../store";
import { ScientificVisualization } from "./ScientificVisualization";

function renderVisualization(
  variant: "full" | "preview" = "full",
): ReturnType<typeof render> {
  return render(
    <I18nextProvider i18n={i18n}>
      <LanguageProvider>
        <ScientificVisualization variant={variant} />
      </LanguageProvider>
    </I18nextProvider>,
  );
}

describe("ScientificVisualization", () => {
  beforeEach(async () => {
    await i18n.changeLanguage("en");
  });

  afterEach(() => {
    cleanup();
    document.documentElement.lang = "";
    document.documentElement.dir = "";
  });

  it("shows eight selectable sectors and explicit no-data states", async () => {
    renderVisualization();

    expect(
      await screen.findAllByRole("button", { name: /Select sector/ }),
    ).toHaveLength(8);
    expect(screen.getByText("No observation data")).toBeTruthy();
    expect(screen.getByText("Insufficient data")).toBeTruthy();
    expect(screen.getByText("Analysis unavailable")).toBeTruthy();
    expect(
      screen.getByText(
        "No sector-level field observations are supplied. Acquisition records or synthetic examples do not establish pest presence.",
      ),
    ).toBeTruthy();
    expect(
      screen.getByText(
        "No observation does not mean pests are absent. Missing data is not zero pest density.",
      ),
    ).toBeTruthy();
  });

  it("renders a compact eight-sector preview with a path to full analysis", async () => {
    renderVisualization("preview");

    const preview = await screen.findByRole("article", {
      name: "Sector analysis preview",
    });
    expect(
      within(preview).getByRole("img", {
        name: "Conceptual center-pivot field divided into 8 sectors. No observation data is shown.",
      }),
    ).toBeTruthy();
    expect(
      within(preview).queryAllByRole("button", { name: /Select sector/ }),
    ).toHaveLength(0);
    expect(
      within(preview)
        .getByRole("link", { name: "Open sector analysis" })
        .getAttribute("href"),
    ).toBe("#sector-analysis");
    expect(within(preview).getByText("8-sector field layout")).toBeTruthy();
    expect(within(preview).getByText("No observation data")).toBeTruthy();
  });

  it("updates the selected sector details and supports keyboard selection", async () => {
    renderVisualization();
    const sector = await screen.findByRole("button", {
      name: "Select sector 03",
    });

    fireEvent.keyDown(sector, { key: "Enter" });

    expect(sector.getAttribute("aria-pressed")).toBe("true");
    expect(
      screen.getByText("Sector 03 · 90°–135° clockwise from north"),
    ).toBeTruthy();
  });

  it("runs and pauses only the explicitly labeled visual simulation", async () => {
    const { container } = renderVisualization();
    const simulationButton = await screen.findByRole("button", {
      name: "Start visual simulation",
    });

    expect(simulationButton.getAttribute("aria-pressed")).toBe("false");
    fireEvent.click(simulationButton);

    const arm = container.querySelector(".sector-map-reference-arm");
    expect(arm?.classList.contains("is-simulating")).toBe(true);
    expect(
      screen
        .getByRole("button", { name: "Pause visual simulation" })
        .getAttribute("aria-pressed"),
    ).toBe("true");

    fireEvent.click(
      screen.getByRole("button", { name: "Pause visual simulation" }),
    );

    expect(arm?.classList.contains("is-simulating")).toBe(false);
    expect(
      screen
        .getByRole("button", { name: "Start visual simulation" })
        .getAttribute("aria-pressed"),
    ).toBe("false");
  });

  it("switches between eight and sixteen sectors while keeping the selection valid", async () => {
    renderVisualization();

    const resolutionSelector =
      await screen.findByLabelText("Sector resolution");
    const initialBoundary = screen
      .getByRole("button", { name: "Select sector 01" })
      .querySelector("path")
      ?.getAttribute("d");

    fireEvent.click(screen.getByRole("button", { name: "Select sector 05" }));
    fireEvent.change(resolutionSelector, { target: { value: "16" } });

    expect(
      screen.getAllByRole("button", { name: /Select sector/ }),
    ).toHaveLength(16);
    expect(
      screen.getByText("Sector 05 · 90°–112.5° clockwise from north"),
    ).toBeTruthy();
    expect(
      screen
        .getByRole("button", { name: "Select sector 05" })
        .getAttribute("aria-pressed"),
    ).toBe("true");
    expect(
      screen
        .getByRole("button", { name: "Select sector 01" })
        .querySelector("path")
        ?.getAttribute("d"),
    ).not.toBe(initialBoundary);

    fireEvent.click(screen.getByRole("button", { name: "Select sector 16" }));
    fireEvent.change(resolutionSelector, { target: { value: "8" } });

    expect(
      screen.getAllByRole("button", { name: /Select sector/ }),
    ).toHaveLength(8);
    expect(
      screen
        .getByRole("button", { name: "Select sector 08" })
        .getAttribute("aria-pressed"),
    ).toBe("true");
    expect(
      screen.getByText("Sector 08 · 315°–360° clockwise from north"),
    ).toBeTruthy();
  });

  it("displays the available resolution options in English", async () => {
    renderVisualization();

    expect(await screen.findAllByRole("option")).toHaveLength(2);
    expect(
      screen.getByRole("option", { name: "8 sectors · 45° per sector" }),
    ).toBeTruthy();
    expect(
      screen.getByRole("option", { name: "16 sectors · 22.5° per sector" }),
    ).toBeTruthy();
  });

  it("renders translated labels and sets RTL document direction in Arabic", async () => {
    await act(async () => {
      await i18n.changeLanguage("ar");
    });
    renderVisualization();

    expect(await screen.findByText("مخطط القطاعات التفاعلي")).toBeTruthy();
    await waitFor(() => {
      expect(document.documentElement.lang).toBe("ar");
      expect(document.documentElement.dir).toBe("rtl");
    });
    expect(screen.getByRole("button", { name: "اختر القطاع 01" })).toBeTruthy();
    expect(screen.getByLabelText("دقة تقسيم القطاعات")).toBeTruthy();
    expect(
      screen.getByRole("option", { name: "16 قطاعاً · 22.5° لكل قطاع" }),
    ).toBeTruthy();
    expect(
      screen.getByRole("button", { name: "بدء المحاكاة البصرية" }),
    ).toBeTruthy();
  });
});
