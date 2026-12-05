import { cleanup, render, screen } from "@testing-library/react";
import { I18nextProvider } from "react-i18next";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import App from "./App";
import i18n from "./i18n/config";

describe("App navigation", () => {
  beforeEach(async () => {
    await i18n.changeLanguage("en");
  });

  afterEach(() => {
    cleanup();
    window.history.replaceState(null, "", window.location.pathname);
  });

  it("provides an implemented target for the Settings navigation link", () => {
    render(
      <I18nextProvider i18n={i18n}>
        <App />
      </I18nextProvider>,
    );

    const settingsLink = screen.getByRole("link", { name: "Settings" });
    expect(settingsLink.getAttribute("href")).toBe("#settings");
    expect(document.getElementById("settings")).toBeTruthy();
    expect(
      screen.getByText(
        "No physical devices or connection settings are configured in this version.",
      ),
    ).toBeTruthy();
  });
});
