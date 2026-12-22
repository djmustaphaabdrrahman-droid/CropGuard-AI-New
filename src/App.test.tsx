import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { Capacitor } from "@capacitor/core";
import { I18nextProvider } from "react-i18next";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import App from "./App";
import i18n from "./i18n/config";

describe("App navigation", () => {
  beforeEach(async () => {
    await i18n.changeLanguage("en");
  });

  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    vi.restoreAllMocks();
    window.history.replaceState(null, "", window.location.pathname);
    document.documentElement.lang = "";
    document.documentElement.dir = "";
  });

  it("keeps the dashboard hidden during native launch and reveals it after the splash", async () => {
    vi.spyOn(Capacitor, "isNativePlatform").mockReturnValue(true);
    vi.useFakeTimers();
    await i18n.changeLanguage("ar");

    render(
      <I18nextProvider i18n={i18n}>
        <App />
      </I18nextProvider>,
    );

    const launchSplash = screen.getByRole("status", {
      name: "شاشة بدء تشغيل CropGuard AI",
    });
    expect(launchSplash.className).not.toContain("is-exiting");
    expect(screen.queryByRole("link", { name: "لوحة المتابعة" })).toBeNull();

    await act(async () => {
      await vi.advanceTimersByTimeAsync(1850);
    });
    expect(launchSplash.className).toContain("is-exiting");

    await act(async () => {
      await vi.advanceTimersByTimeAsync(250);
    });
    expect(
      screen.queryByRole("status", {
        name: "شاشة بدء تشغيل CropGuard AI",
      }),
    ).toBeNull();
    expect(screen.getByRole("link", { name: "لوحة المتابعة" })).toBeTruthy();
  });

  it("renders the shared shell and keeps navigation, active state, and breadcrumbs aligned", async () => {
    render(
      <I18nextProvider i18n={i18n}>
        <App />
      </I18nextProvider>,
    );

    expect(
      screen
        .getByRole("link", { name: "Skip to content" })
        .getAttribute("href"),
    ).toBe("#main-content");
    expect(screen.getByRole("main").getAttribute("id")).toBe("main-content");

    const destinations = [
      ["Dashboard", "#overview", "overview"],
      ["Field Monitoring", "#field-monitoring", "field-monitoring"],
      ["Sector Analysis", "#sector-analysis", "sector-analysis"],
      ["Sensor Monitoring", "#sensor-monitoring", "sensor-monitoring"],
      ["Multimodal Acquisition", "#acquisition", "acquisition"],
      ["Data Analysis", "#data-analysis", "data-analysis"],
      ["Decision Support", "#decision-support", "decision-support"],
      ["Reports", "#reports", "reports"],
      ["Settings", "#settings", "settings"],
    ];

    expect(
      screen
        .getByRole("link", { name: "Dashboard" })
        .getAttribute("aria-current"),
    ).toBe("page");

    for (const [label, href, targetId] of destinations) {
      expect(
        screen.getByRole("link", { name: label }).getAttribute("href"),
      ).toBe(href);
      const link = screen.getByRole("link", { name: label });
      fireEvent.click(link);
      await waitFor(() => {
        expect(link.getAttribute("aria-current")).toBe("page");
        expect(document.getElementById(targetId)).toBeTruthy();
        expect(
          within(
            screen.getByRole("navigation", { name: "Breadcrumb" }),
          ).getByText(label),
        ).toBeTruthy();
      });
    }

    expect(screen.queryByText("navigation.dashboard")).toBeNull();
  });

  it("shares sector selection and resolution between Sector Analysis and Decision Support", async () => {
    render(
      <I18nextProvider i18n={i18n}>
        <App />
      </I18nextProvider>,
    );

    fireEvent.click(screen.getByRole("link", { name: "Sector Analysis" }));
    await waitFor(() =>
      expect(
        screen
          .getByRole("link", { name: "Sector Analysis" })
          .getAttribute("aria-current"),
      ).toBe("page"),
    );
    fireEvent.change(document.querySelector("#sector-resolution")!, {
      target: { value: "16" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Select sector 16" }));
    const sectorDetails = document.querySelector(".sector-details-panel");
    expect(sectorDetails).not.toBeNull();
    expect(
      within(sectorDetails as HTMLElement).getByText("sector-16"),
    ).toBeTruthy();

    fireEvent.click(screen.getByRole("link", { name: "Decision Support" }));
    await waitFor(() => {
      const resolutionSelect = document.querySelector(
        "#decision-sector-resolution",
      );
      expect(resolutionSelect).toBeInstanceOf(window.HTMLSelectElement);
      if (resolutionSelect instanceof window.HTMLSelectElement) {
        expect(resolutionSelect.value).toBe("16");
      }
      expect(screen.getByRole("heading", { name: "sector-16" })).toBeTruthy();
    });

    fireEvent.click(
      within(
        screen.getByRole("group", { name: "Sector evidence selector" }),
      ).getByRole("button", { name: /Sector 15/ }),
    );
    fireEvent.click(screen.getByRole("link", { name: "Sector Analysis" }));
    await waitFor(() => {
      expect(
        screen
          .getByRole("button", { name: "Select sector 15" })
          .getAttribute("aria-pressed"),
      ).toBe("true");
    });

    fireEvent.change(document.querySelector("#sector-resolution")!, {
      target: { value: "8" },
    });
    expect(
      within(
        document.querySelector(".sector-details-panel") as HTMLElement,
      ).getByText("sector-08"),
    ).toBeTruthy();
    fireEvent.click(screen.getByRole("link", { name: "Decision Support" }));
    await waitFor(() =>
      expect(screen.getByRole("heading", { name: "sector-08" })).toBeTruthy(),
    );
  });

  it("shows a concise dashboard overview and truthful empty data states", () => {
    render(
      <I18nextProvider i18n={i18n}>
        <App />
      </I18nextProvider>,
    );

    expect(
      screen.getByRole("heading", { level: 1, name: "Dashboard" }),
    ).toBeTruthy();

    const summary = screen.getByRole("region", {
      name: "Monitoring summary",
    });
    expect(summary.querySelectorAll(".manifest-metric")).toHaveLength(4);
    expect(
      Array.from(summary.querySelectorAll(".manifest-metric-value")).map(
        (element) => element.textContent,
      ),
    ).toEqual(["0", "0", "0", "0"]);
    expect(screen.getAllByText("Simulation environment")).toHaveLength(1);
    expect(
      screen.getByText("No observation data is available in this interface."),
    ).toBeTruthy();
    expect(
      screen.getByText(
        "Without observations, pest presence or absence cannot be inferred.",
      ),
    ).toBeTruthy();

    const preview = screen.getByRole("article", {
      name: "Sector analysis preview",
    });
    expect(
      within(preview).getByRole("img", {
        name: "Conceptual center-pivot field divided into 8 sectors. No observation data is shown.",
      }),
    ).toBeTruthy();
    expect(
      within(preview)
        .getByRole("link", { name: "Open sector analysis" })
        .getAttribute("href"),
    ).toBe("#sector-analysis");
  });

  it("provides an implemented target and active state for Settings navigation", async () => {
    render(
      <I18nextProvider i18n={i18n}>
        <App />
      </I18nextProvider>,
    );

    const settingsLink = screen.getByRole("link", { name: "Settings" });
    expect(settingsLink.getAttribute("href")).toBe("#settings");
    fireEvent.click(settingsLink);
    expect(document.getElementById("settings")).toBeTruthy();
    expect(
      screen.getByText(
        "No physical devices or connection settings are configured in this version.",
      ),
    ).toBeTruthy();
    expect(screen.getByText("Not implemented")).toBeTruthy();
    expect(screen.getAllByText("Settings are not enabled")).toHaveLength(1);
    await waitFor(() =>
      expect(settingsLink.getAttribute("aria-current")).toBe("page"),
    );
  });

  it("retains assembled acquisition records across navigation without duplicates", async () => {
    render(
      <I18nextProvider i18n={i18n}>
        <App />
      </I18nextProvider>,
    );

    fireEvent.click(
      screen.getByRole("link", { name: "Multimodal Acquisition" }),
    );
    await waitFor(() =>
      expect(
        screen
          .getByRole("link", { name: "Multimodal Acquisition" })
          .getAttribute("aria-current"),
      ).toBe("page"),
    );
    const formValues: Readonly<Record<string, string>> = {
      "acquisition-sample-id": "retained-audit-sample",
      "acquisition-event-id": "retained-audit-event",
      "acquisition-session-id": "retained-audit-session",
      "acquisition-input-set-id": "retained-audit-input-set",
      "acquisition-event-timestamp": "2026-12-09T12:00:00Z",
      "acquisition-rgb-input-id": "retained-audit-rgb-input",
      "acquisition-rgb-event-input-id": "retained-audit-event-input",
      "acquisition-rgb-timestamp": "2026-12-09T12:00:00Z",
    };
    for (const [id, value] of Object.entries(formValues)) {
      fireEvent.change(document.getElementById(id)!, {
        target: { value },
      });
    }
    fireEvent.click(
      screen.getByRole("button", { name: "Validate and assemble draft" }),
    );
    expect(
      screen.getByRole("heading", { name: "Draft sample assembled" }),
    ).toBeTruthy();
    fireEvent.click(screen.getByRole("link", { name: "Reports" }));
    await waitFor(() =>
      expect(
        screen
          .getByRole("link", { name: "Reports" })
          .getAttribute("aria-current"),
      ).toBe("page"),
    );
    const acquisitionReport = screen
      .getByRole("heading", { name: "Supplied acquisition records" })
      .closest("article");
    expect(acquisitionReport).not.toBeNull();
    expect(
      within(acquisitionReport as HTMLElement).getByText(
        "retained-audit-event",
      ),
    ).toBeTruthy();
    expect(
      within(acquisitionReport as HTMLElement).getAllByText(
        "Synthetic (declared)",
      ).length,
    ).toBeGreaterThan(0);

    fireEvent.click(screen.getByRole("link", { name: "Data Analysis" }));
    await waitFor(() =>
      expect(
        screen
          .getByRole("link", { name: "Data Analysis" })
          .getAttribute("aria-current"),
      ).toBe("page"),
    );
    fireEvent.click(screen.getByRole("tab", { name: "Sample explorer" }));
    const samplePanel = screen.getByRole("tabpanel", {
      name: "Sample explorer",
    });
    expect(
      within(samplePanel).getAllByRole("button", {
        name: /retained-audit-sample/,
      }),
    ).toHaveLength(1);
    expect(
      within(samplePanel).getByText("retained-audit-rgb-input"),
    ).toBeTruthy();

    fireEvent.click(
      screen.getByRole("link", { name: "Multimodal Acquisition" }),
    );
    await waitFor(() =>
      expect(
        screen
          .getByRole("link", { name: "Multimodal Acquisition" })
          .getAttribute("aria-current"),
      ).toBe("page"),
    );
    expect(
      screen.getByRole("heading", { name: "Draft sample assembled" }),
    ).toBeTruthy();
    fireEvent.click(screen.getByRole("link", { name: "Data Analysis" }));
    await waitFor(() =>
      expect(
        screen
          .getByRole("link", { name: "Data Analysis" })
          .getAttribute("aria-current"),
      ).toBe("page"),
    );
    expect(
      within(
        screen.getByRole("tabpanel", { name: "Sample explorer" }),
      ).getAllByRole("button", { name: /retained-audit-sample/ }),
    ).toHaveLength(1);
  });

  it("isolates the synthetic showcase scenario from session acquisition records", async () => {
    render(
      <I18nextProvider i18n={i18n}>
        <App />
      </I18nextProvider>,
    );

    fireEvent.click(
      screen.getByRole("link", { name: "Multimodal Acquisition" }),
    );
    await waitFor(() =>
      expect(
        screen
          .getByRole("link", { name: "Multimodal Acquisition" })
          .getAttribute("aria-current"),
      ).toBe("page"),
    );

    const formValues: Readonly<Record<string, string>> = {
      "acquisition-sample-id": "session-only-sample",
      "acquisition-event-id": "session-only-event",
      "acquisition-session-id": "session-only-session",
      "acquisition-input-set-id": "session-only-input-set",
      "acquisition-event-timestamp": "2026-03-01T11:00:00Z",
      "acquisition-rgb-input-id": "session-only-rgb",
      "acquisition-rgb-event-input-id": "session-only-rgb-association",
      "acquisition-rgb-timestamp": "2026-03-01T11:00:01Z",
    };
    for (const [id, value] of Object.entries(formValues)) {
      fireEvent.change(document.getElementById(id)!, { target: { value } });
    }
    fireEvent.click(
      screen.getByRole("button", { name: "Validate and assemble draft" }),
    );

    fireEvent.click(screen.getByRole("link", { name: "Data Analysis" }));
    await waitFor(() =>
      expect(
        screen
          .getByRole("link", { name: "Data Analysis" })
          .getAttribute("aria-current"),
      ).toBe("page"),
    );
    fireEvent.click(screen.getByRole("tab", { name: "Sample explorer" }));
    const samplePanel = screen.getByRole("tabpanel", {
      name: "Sample explorer",
    });
    expect(
      within(samplePanel).getByRole("button", {
        name: /session-only-sample/,
      }),
    ).toBeTruthy();

    fireEvent.click(
      screen.getByRole("button", { name: "Load synthetic scenario" }),
    );
    expect(screen.getAllByText("Synthetic scenario active")).toHaveLength(2);
    expect(
      within(samplePanel).getByRole("button", { name: /demo-sample-rgb/ }),
    ).toBeTruthy();
    expect(
      within(samplePanel).queryByRole("button", {
        name: /session-only-sample/,
      }),
    ).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "Exit demo" }));
    expect(
      within(samplePanel).getByRole("button", {
        name: /session-only-sample/,
      }),
    ).toBeTruthy();
    expect(
      within(samplePanel).queryByRole("button", { name: /demo-sample-rgb/ }),
    ).toBeNull();
  });

  it("opens mobile navigation as a keyboard-accessible drawer and restores focus on Escape", () => {
    render(
      <I18nextProvider i18n={i18n}>
        <App />
      </I18nextProvider>,
    );

    const menuButton = screen.getByRole("button", {
      name: "Open navigation menu",
    });
    expect(menuButton.getAttribute("aria-expanded")).toBe("false");

    fireEvent.click(menuButton);

    const navigationDialog = screen.getByRole("dialog", {
      name: "Navigation",
    });
    expect(navigationDialog.getAttribute("aria-modal")).toBe("true");
    expect(menuButton.getAttribute("aria-expanded")).toBe("true");
    const firstFocusable = document.activeElement;
    expect(firstFocusable).toBe(
      navigationDialog.querySelector(".sidebar-close"),
    );
    expect(navigationDialog.contains(firstFocusable)).toBe(true);
    expect(document.querySelector(".workspace")?.hasAttribute("inert")).toBe(
      true,
    );

    const lastNavigationLink = screen.getByRole("link", { name: "Settings" });
    lastNavigationLink.focus();
    fireEvent.keyDown(lastNavigationLink, { key: "Tab" });
    expect(document.activeElement).toBe(firstFocusable);

    fireEvent.keyDown(document, { key: "Escape" });

    expect(screen.queryByRole("dialog")).toBeNull();
    expect(menuButton.getAttribute("aria-expanded")).toBe("false");
    expect(document.activeElement).toBe(menuButton);
  });

  it("switches English LTR and Arabic RTL through the shared header control", async () => {
    render(
      <I18nextProvider i18n={i18n}>
        <App />
      </I18nextProvider>,
    );

    fireEvent.click(screen.getByRole("button", { name: "Switch to Arabic" }));
    await waitFor(() => {
      expect(document.documentElement.lang).toBe("ar");
      expect(document.documentElement.dir).toBe("rtl");
    });
    expect(screen.getByRole("link", { name: "تحليل القطاعات" })).toBeTruthy();
    expect(
      screen.getByRole("heading", { level: 1, name: "لوحة المتابعة" }),
    ).toBeTruthy();
    expect(
      screen.getByRole("article", { name: "معاينة تحليل القطاعات" }),
    ).toBeTruthy();
    expect(
      screen.getByRole("button", { name: "التبديل إلى الإنجليزية" }),
    ).toBeTruthy();
    fireEvent.click(
      screen.getByRole("button", { name: "تحميل سيناريو اصطناعي" }),
    );
    expect(screen.getAllByText("السيناريو الاصطناعي نشط")).toHaveLength(2);
    fireEvent.click(
      screen.getByRole("button", { name: "إنهاء العرض التجريبي" }),
    );

    fireEvent.click(screen.getByRole("link", { name: "تحليل القطاعات" }));
    await waitFor(() =>
      expect(
        screen
          .getByRole("link", { name: "تحليل القطاعات" })
          .getAttribute("aria-current"),
      ).toBe("page"),
    );
    expect(
      screen.getByRole("heading", { level: 1, name: "تحليل القطاعات" }),
    ).toBeTruthy();
    fireEvent.click(
      screen.getByRole("button", { name: "التبديل إلى الإنجليزية" }),
    );
    await waitFor(() => {
      expect(document.documentElement.lang).toBe("en");
      expect(document.documentElement.dir).toBe("ltr");
    });
    expect(screen.getByRole("link", { name: "Sector Analysis" })).toBeTruthy();
    expect(
      screen.getByRole("heading", { level: 1, name: "Sector Analysis" }),
    ).toBeTruthy();
  });
});
