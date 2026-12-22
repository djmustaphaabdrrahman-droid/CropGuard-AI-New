import { cleanup, render, screen } from "@testing-library/react";
import { I18nextProvider } from "react-i18next";
import { afterEach, describe, expect, it } from "vitest";
import i18n from "../../i18n/config";
import { LaunchSplash } from "./LaunchSplash";

afterEach(() => {
  cleanup();
  void i18n.changeLanguage("en");
});

describe("native launch splash", () => {
  it("renders the brand and English tagline", async () => {
    await i18n.changeLanguage("en");
    render(
      <I18nextProvider i18n={i18n}>
        <LaunchSplash exiting={false} />
      </I18nextProvider>,
    );

    expect(screen.getByRole("heading", { name: "CropGuard AI" })).toBeTruthy();
    expect(
      screen.getByText("Intelligent Agricultural Monitoring"),
    ).toBeTruthy();
    expect(screen.getByRole("status").className).not.toContain("is-exiting");
  });

  it("localizes its accessible label and tagline in Arabic while exiting", async () => {
    await i18n.changeLanguage("ar");
    render(
      <I18nextProvider i18n={i18n}>
        <LaunchSplash exiting />
      </I18nextProvider>,
    );

    expect(screen.getByRole("status").getAttribute("aria-label")).toBe(
      "شاشة بدء تشغيل CropGuard AI",
    );
    expect(screen.getByText("مراقبة زراعية ذكية")).toBeTruthy();
    expect(screen.getByRole("status").className).toContain("is-exiting");
    expect(
      screen.getByRole("status").querySelector("img")?.getAttribute("src"),
    ).toBe("/cropguard-emblem.png");
  });
});
