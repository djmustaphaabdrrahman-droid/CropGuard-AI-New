import { describe, it, expect } from "vitest";
import { renderHook, act, waitFor } from "@testing-library/react";
import { LanguageProvider, useLanguage } from "./index";
import i18n from "../i18n/config";

describe("LanguageProvider", () => {
  it("should provide default language as Arabic", () => {
    const { result } = renderHook(() => useLanguage(), {
      wrapper: ({ children }) => (
        <LanguageProvider>{children}</LanguageProvider>
      ),
    });

    expect(result.current.language).toBe("ar");
  });

  it("should toggle language", () => {
    const { result } = renderHook(() => useLanguage(), {
      wrapper: ({ children }) => (
        <LanguageProvider>{children}</LanguageProvider>
      ),
    });

    expect(result.current.language).toBe("ar");

    act(() => {
      result.current.toggleLanguage();
    });

    expect(result.current.language).toBe("en");
  });

  it("should synchronize the selected language, translations, and document direction", async () => {
    const { result } = renderHook(() => useLanguage(), {
      wrapper: ({ children }) => (
        <LanguageProvider>{children}</LanguageProvider>
      ),
    });

    act(() => {
      result.current.setLanguage("en");
    });

    expect(result.current.language).toBe("en");
    await waitFor(() => expect(i18n.language).toBe("en"));
    expect(document.documentElement.lang).toBe("en");
    expect(document.documentElement.dir).toBe("ltr");

    act(() => {
      result.current.setLanguage("ar");
    });
  });

  it("should throw error when used outside provider", () => {
    expect(() => renderHook(() => useLanguage())).toThrow(
      "useLanguage must be used within a LanguageProvider",
    );
  });
});
