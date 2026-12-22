import type { ReactElement } from "react";
import { useTranslation } from "react-i18next";
import type { RefObject } from "react";
import {
  BarChart3,
  Cable,
  FileText,
  LayoutDashboard,
  Map,
  Radio,
  Settings,
  ShieldCheck,
  Sprout,
  X,
} from "lucide-react";

interface SidebarProps {
  sidebarRef: RefObject<HTMLElement | null>;
  activeSection: string;
  isOpen: boolean;
  onClose: () => void;
}

const navigationSections = [
  {
    label: "sidebar.navigation",
    items: [{ key: "dashboard", icon: LayoutDashboard, href: "#overview" }],
  },
  {
    label: "sidebar.monitoring",
    items: [
      { key: "field", icon: Map, href: "#field-monitoring" },
      { key: "sectors", icon: Sprout, href: "#sector-analysis" },
      { key: "sensors", icon: Radio, href: "#sensor-monitoring" },
      { key: "acquisition", icon: Cable, href: "#acquisition" },
    ],
  },
  {
    label: "sidebar.analytics",
    items: [
      { key: "analysis", icon: BarChart3, href: "#data-analysis" },
      { key: "decisions", icon: ShieldCheck, href: "#decision-support" },
      { key: "reports", icon: FileText, href: "#reports" },
    ],
  },
  {
    label: "sidebar.system",
    items: [{ key: "settings", icon: Settings, href: "#settings" }],
  },
];

export function Sidebar({
  sidebarRef,
  activeSection,
  isOpen,
  onClose,
}: SidebarProps): ReactElement {
  const { t } = useTranslation();

  return (
    <aside
      ref={sidebarRef}
      className={`sidebar${isOpen ? " sidebar-open" : ""}`}
      role={isOpen ? "dialog" : undefined}
      aria-modal={isOpen ? true : undefined}
      aria-label={t("sidebar.navigation")}
    >
      <div className="brand-lockup">
        <div className="brand-mark" aria-hidden="true">
          <Sprout size={19} strokeWidth={1.8} />
        </div>
        <div>
          <div className="brand-name">{t("header.systemName")}</div>
          <div className="brand-caption">{t("header.subtitle")}</div>
        </div>
        <button
          className="sidebar-close"
          type="button"
          aria-label={t("common.close")}
          onClick={onClose}
        >
          <X size={17} />
        </button>
      </div>

      <nav id="primary-navigation" aria-label={t("sidebar.navigation")}>
        {navigationSections.map((section) => (
          <div className="nav-group" key={section.label}>
            <div className="nav-label">{t(section.label)}</div>
            {section.items.map((item) => {
              const Icon = item.icon;
              return (
                <a
                  key={item.key}
                  className={`nav-item${activeSection === item.key ? " active" : ""}`}
                  href={item.href}
                  aria-current={activeSection === item.key ? "page" : undefined}
                  onClick={onClose}
                >
                  <Icon size={16} strokeWidth={1.7} aria-hidden="true" />
                  <span>{t(`navigation.${item.key}`)}</span>
                </a>
              );
            })}
          </div>
        ))}
      </nav>
    </aside>
  );
}
