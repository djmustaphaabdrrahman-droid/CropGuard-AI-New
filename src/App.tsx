import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import type { ReactElement } from "react";
import { LanguageProvider } from "./store";
import "./i18n/config";
import "./index.css";
import { Sidebar } from "./components/Sidebar/Sidebar";
import { Header } from "./components/Header/Header";
import { PivotStatusCard } from "./components/Dashboard/PivotStatusCard";
import { SectorMonitoringCard } from "./components/Dashboard/SectorMonitoringCard";
import { SensorAvailabilityCard } from "./components/Dashboard/SensorAvailabilityCard";
import { DataQualityCard } from "./components/Dashboard/DataQualityCard";
import { ScientificVisualization } from "./components/Dashboard/ScientificVisualization";
import { AnalysisSection } from "./components/Dashboard/AnalysisSection";

const sectionKeys: Record<string, string> = {
  overview: "home",
  "field-monitoring": "field",
  "sector-analysis": "sectors",
  "sensor-monitoring": "sensors",
  "data-analysis": "analysis",
  "decision-support": "decisions",
  reports: "reports",
  settings: "settings",
};

function getActiveSection(): string {
  return sectionKeys[window.location.hash.slice(1)] ?? "home";
}

export function App(): ReactElement {
  const { t } = useTranslation();
  const [activeSection, setActiveSection] = useState(getActiveSection);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => {
    const updateSection = (): void => setActiveSection(getActiveSection());
    window.addEventListener("hashchange", updateSection);
    return (): void => window.removeEventListener("hashchange", updateSection);
  }, []);

  return (
    <div className="app-shell">
      <Sidebar
        activeSection={activeSection}
        isOpen={sidebarOpen}
        onClose={(): void => setSidebarOpen(false)}
      />
      {sidebarOpen && (
        <button
          className="mobile-overlay"
          type="button"
          aria-label={t("common.close")}
          onClick={(): void => setSidebarOpen(false)}
        />
      )}

      <div className="workspace">
        <Header
          activeSection={activeSection}
          onMenuClick={(): void => setSidebarOpen(true)}
        />

        <main className="main-content">
          <section className="page-intro section-anchor" id="overview">
            <div>
              <p className="eyebrow">{t("dashboard.eyebrow")}</p>
              <h1 className="page-title">{t("dashboard.title")}</h1>
              <p className="page-description">{t("dashboard.subtitle")}</p>
            </div>
            <span className="demo-badge">
              <span className="status-dot" aria-hidden="true" />
              {t("status.simulationMode")}
            </span>
          </section>

          <section
            className="summary-grid section-anchor"
            id="field-monitoring"
            aria-label={t("dashboard.monitoringSummary")}
          >
            <PivotStatusCard />
            <SectorMonitoringCard />
            <SensorAvailabilityCard />
            <DataQualityCard />
          </section>

          <section className="dashboard-grid sector-dashboard-grid">
            <div className="section-anchor" id="sector-analysis">
              <ScientificVisualization />
            </div>
            <div className="section-anchor" id="sensor-monitoring">
              <SensorAvailabilityCard detailed />
            </div>
          </section>

          <section className="dashboard-grid">
            <div>
              <DataQualityCard detailed />
            </div>
            <div className="section-anchor" id="reports">
              <div className="panel">
                <div className="panel-heading">
                  <div>
                    <h2 className="panel-title">{t("navigation.reports")}</h2>
                    <p className="panel-subtitle">{t("reports.subtitle")}</p>
                  </div>
                </div>
                <div className="data-state">
                  <p className="data-state-title">{t("reports.unavailable")}</p>
                  <p className="data-state-copy">{t("reports.description")}</p>
                </div>
              </div>
            </div>
          </section>

          <div>
            <AnalysisSection />
          </div>

          <section className="panel section-anchor mt-4" id="settings">
            <div className="panel-heading">
              <div>
                <h2 className="panel-title">{t("navigation.settings")}</h2>
                <p className="panel-subtitle">{t("settings.subtitle")}</p>
              </div>
              <span className="demo-badge">{t("settings.unavailable")}</span>
            </div>
            <div className="data-state">
              <p className="data-state-title">{t("settings.unavailable")}</p>
              <p className="data-state-copy">{t("settings.description")}</p>
            </div>
          </section>

          <footer className="page-footer">
            <span>{t("footer.project")}</span>
            <span>{t("footer.disclaimer")}</span>
          </footer>
        </main>
      </div>
    </div>
  );
}

export default function AppWrapper(): ReactElement {
  return (
    <LanguageProvider>
      <App />
    </LanguageProvider>
  );
}
