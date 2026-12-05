import type { ReactElement } from "react";
import { useTranslation } from "react-i18next";
import { useLanguage } from "../../store";
import { ChevronLeft, ChevronRight, Globe2, Menu } from "lucide-react";

interface HeaderProps {
  activeSection: string;
  onMenuClick: () => void;
}

const sectionKeys: Record<string, string> = {
  home: "home",
  field: "field",
  sectors: "sectors",
  sensors: "sensors",
  analysis: "analysis",
  decisions: "decisions",
  reports: "reports",
  settings: "settings",
};

export function Header({
  activeSection,
  onMenuClick,
}: HeaderProps): ReactElement {
  const { t } = useTranslation();
  const { language, toggleLanguage } = useLanguage();
  const BreadcrumbArrow = language === "ar" ? ChevronLeft : ChevronRight;

  return (
    <header className="topbar">
      <div className="flex items-center gap-12">
        <button
          className="mobile-menu-button"
          type="button"
          aria-label={t("sidebar.toggleMenu")}
          onClick={onMenuClick}
        >
          <Menu size={17} />
        </button>
        <div className="breadcrumb" aria-label={t("header.breadcrumb")}>
          <span>{t("header.systemName")}</span>
          <BreadcrumbArrow size={13} aria-hidden="true" />
          <span className="breadcrumb-current">
            {t(`navigation.${sectionKeys[activeSection] ?? "home"}`)}
          </span>
        </div>
      </div>

      <div className="topbar-controls">
        <div className="system-pill" role="status">
          <span className="status-dot" aria-hidden="true" />
          <span className="system-label">{t("status.simulationMode")}</span>
        </div>
        <button
          className="language-toggle"
          type="button"
          onClick={toggleLanguage}
          aria-label={t("header.switchLanguage")}
          title={t("header.switchLanguage")}
        >
          <Globe2 size={14} aria-hidden="true" />
          <span>{language === "ar" ? "EN" : "AR"}</span>
        </button>
      </div>
    </header>
  );
}
