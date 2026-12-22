import type { ReactElement } from "react";
import { useTranslation } from "react-i18next";
import { useLanguage } from "../../store";
import type { ComponentRef, RefObject } from "react";
import { Beaker, ChevronLeft, ChevronRight, Menu } from "lucide-react";
import { LanguageSwitcher } from "./LanguageSwitcher";

interface HeaderProps {
  activeSection: string;
  demoMode: boolean;
  isSidebarOpen: boolean;
  menuButtonRef: RefObject<ComponentRef<"button"> | null>;
  onDemoModeToggle: () => void;
  onMenuClick: () => void;
}

const sectionKeys: Record<string, string> = {
  dashboard: "dashboard",
  home: "home",
  field: "field",
  sectors: "sectors",
  sensors: "sensors",
  acquisition: "acquisition",
  analysis: "analysis",
  decisions: "decisions",
  reports: "reports",
  settings: "settings",
};

export function Header({
  activeSection,
  demoMode,
  isSidebarOpen,
  menuButtonRef,
  onDemoModeToggle,
  onMenuClick,
}: HeaderProps): ReactElement {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const BreadcrumbArrow = language === "ar" ? ChevronLeft : ChevronRight;

  return (
    <header className="topbar">
      <div className="topbar-leading">
        <button
          ref={menuButtonRef}
          className="mobile-menu-button"
          type="button"
          aria-label={t("sidebar.toggleMenu")}
          aria-controls="primary-navigation"
          aria-expanded={isSidebarOpen}
          onClick={onMenuClick}
        >
          <Menu size={17} />
        </button>
        <nav className="breadcrumb" aria-label={t("header.breadcrumb")}>
          <span>{t("header.systemName")}</span>
          <BreadcrumbArrow size={13} aria-hidden="true" />
          <span className="breadcrumb-current">
            {t(`navigation.${sectionKeys[activeSection] ?? "dashboard"}`)}
          </span>
        </nav>
      </div>

      <div className="topbar-controls">
        <div className="system-pill" role="status">
          <span className="status-dot" aria-hidden="true" />
          <span className="system-label">{t("status.simulationMode")}</span>
        </div>
        <button
          className={`demo-mode-toggle${demoMode ? " is-active" : ""}`}
          type="button"
          aria-label={t(demoMode ? "demo.resetButton" : "demo.loadButton")}
          aria-pressed={demoMode}
          onClick={onDemoModeToggle}
        >
          <span className="demo-mode-toggle-indicator" aria-hidden="true" />
          <Beaker
            className="demo-mode-toggle-icon"
            size={15}
            aria-hidden="true"
          />
          <span>{t(demoMode ? "demo.resetButton" : "demo.loadButton")}</span>
        </button>
        <LanguageSwitcher />
      </div>
    </header>
  );
}
