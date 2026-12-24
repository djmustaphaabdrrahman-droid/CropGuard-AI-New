import { useEffect, useRef, useState } from "react";
import { Capacitor } from "@capacitor/core";
import { useTranslation } from "react-i18next";
import type { ComponentRef, ReactElement } from "react";
import { LanguageProvider } from "./store";
import "./i18n/config";
import "./index.css";
import "./styles/command-center.css";
import "./styles/showcase.css";
import "./styles/launch-splash.css";
import { Sidebar } from "./components/Sidebar/Sidebar";
import { Header } from "./components/Header/Header";
import { DashboardOverview } from "./components/Dashboard/DashboardOverview";
import { DataQualityCard } from "./components/Dashboard/DataQualityCard";
import { ScientificVisualization } from "./components/Dashboard/ScientificVisualization";
import { AnalysisSection } from "./components/Dashboard/AnalysisSection";
import { SensorMonitoringCenter } from "./components/SensorMonitoring/SensorMonitoringCenter";
import { AcquisitionWorkspace } from "./components/Acquisition/AcquisitionWorkspace";
import { DecisionSupportPanel } from "./components/Acquisition/DecisionSupportPanel";
import { NodeImport } from "./components/Acquisition/NodeImport";
import { WorkspaceBackupControls } from "./components/Acquisition/WorkspaceBackupControls";
import { ScientificReportsCenter } from "./components/Reports/ScientificReportsCenter";
import { DemoModeBanner } from "./components/Demo/DemoModeBanner";
import { LaunchSplash } from "./components/LaunchSplash/LaunchSplash";
import {
  AcquisitionRecordsProvider,
  useAcquisitionRecords,
} from "./store/acquisitionRecords";
import { clampSectorNumber } from "./models/Sector";
import type { SectorResolution } from "./models/Sector";
import { demoScenario } from "./demo/demoScenario";

const sectionKeys: Record<string, string> = {
  overview: "dashboard",
  "field-monitoring": "field",
  "sector-analysis": "sectors",
  "sensor-monitoring": "sensors",
  acquisition: "acquisition",
  "data-analysis": "analysis",
  "decision-support": "decisions",
  reports: "reports",
  settings: "settings",
};

const sectionIds: Record<string, string> = {
  dashboard: "overview",
  field: "field-monitoring",
  sectors: "sector-analysis",
  sensors: "sensor-monitoring",
  acquisition: "acquisition",
  analysis: "data-analysis",
  decisions: "decision-support",
  reports: "reports",
  settings: "settings",
};

function getActiveSection(): string {
  return sectionKeys[window.location.hash.slice(1)] ?? "dashboard";
}

function AppContent(): ReactElement {
  const { t } = useTranslation();
  const { records } = useAcquisitionRecords();
  const [launchSplashPhase, setLaunchSplashPhase] = useState<
    "active" | "exiting" | "hidden"
  >(() => (Capacitor.isNativePlatform() ? "active" : "hidden"));
  const [activeSection, setActiveSection] = useState(getActiveSection);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [demoMode, setDemoMode] = useState(false);
  const [sectorResolution, setSectorResolution] = useState<SectorResolution>(8);
  const [selectedSectorNumber, setSelectedSectorNumber] = useState(1);
  const menuButtonRef = useRef<ComponentRef<"button">>(null);
  const sidebarRef = useRef<HTMLElement>(null);
  const sidebarWasOpen = useRef(false);
  const selectedSectorId = `sector-${String(selectedSectorNumber).padStart(2, "0")}`;
  const activeRecords = demoMode ? demoScenario.records : records;
  const activeDetectionRuns = demoMode ? demoScenario.detectionRuns : [];
  const analysisLabProps = {
    datasets: activeRecords.datasets,
    sampleInputSets: activeRecords.sampleInputSets,
    acquisitionEvents: activeRecords.acquisitionEvents,
    acquisitionEventInputs: activeRecords.acquisitionEventInputs,
    sensorInputs: activeRecords.sensorInputs,
    annotationSets: activeRecords.annotationSets,
    detectionRuns: activeDetectionRuns,
    referenceReports: activeRecords.referenceReports,
  };

  useEffect(() => {
    if (!Capacitor.isNativePlatform()) {
      return;
    }

    const exitTimer = window.setTimeout(
      () => setLaunchSplashPhase("exiting"),
      1850,
    );
    const hideTimer = window.setTimeout(
      () => setLaunchSplashPhase("hidden"),
      2100,
    );

    return (): void => {
      window.clearTimeout(exitTimer);
      window.clearTimeout(hideTimer);
    };
  }, []);

  const handleSectorResolutionChange = (
    nextResolution: SectorResolution,
  ): void => {
    setSectorResolution(nextResolution);
    setSelectedSectorNumber((current) =>
      clampSectorNumber(current, nextResolution),
    );
  };
  const handleSectorSelect = (sectorId: string): void => {
    setSelectedSectorNumber(
      clampSectorNumber(Number(sectorId.slice(-2)), sectorResolution),
    );
  };

  useEffect(() => {
    const updateSection = (): void => setActiveSection(getActiveSection());
    window.addEventListener("hashchange", updateSection);
    return (): void => window.removeEventListener("hashchange", updateSection);
  }, []);

  useEffect(() => {
    const targetId =
      activeSection === "acquisition" && demoMode
        ? "demo-acquisition-lockout"
        : (sectionIds[activeSection] ?? "overview");
    const target = document.getElementById(targetId);
    if (!target || typeof target.scrollIntoView !== "function") {
      return;
    }

    const prefersReducedMotion =
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    target.scrollIntoView({
      behavior: prefersReducedMotion ? "auto" : "smooth",
      block: "start",
    });
  }, [activeSection, demoMode, launchSplashPhase]);

  useEffect(() => {
    if (!sidebarOpen) {
      if (sidebarWasOpen.current) {
        menuButtonRef.current?.focus();
      }
      sidebarWasOpen.current = false;
      return;
    }

    sidebarWasOpen.current = true;
    const sidebar = sidebarRef.current;
    const focusableElements = (): HTMLElement[] =>
      Array.from(
        sidebar?.querySelectorAll<HTMLElement>(
          "a[href], button:not([disabled])",
        ) ?? [],
      ).filter((element) => {
        const styles = window.getComputedStyle(element);
        return styles.display !== "none" && styles.visibility !== "hidden";
      });
    focusableElements()[0]?.focus();
    const previousBodyOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (event: Event): void => {
      if (!(event instanceof window.KeyboardEvent)) {
        return;
      }

      if (event.key === "Escape") {
        event.preventDefault();
        setSidebarOpen(false);
        return;
      }

      if (event.key !== "Tab") {
        return;
      }

      const focusable = focusableElements();
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (!first || !last) {
        return;
      }

      if (!sidebar?.contains(document.activeElement)) {
        event.preventDefault();
        first.focus();
      } else if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return (): void => {
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = previousBodyOverflow;
    };
  }, [sidebarOpen]);

  if (launchSplashPhase !== "hidden") {
    return <LaunchSplash exiting={launchSplashPhase === "exiting"} />;
  }

  return (
    <div className="app-shell">
      <a className="skip-link" href="#main-content">
        {t("common.skipToContent")}
      </a>
      <Sidebar
        sidebarRef={sidebarRef}
        activeSection={activeSection}
        isOpen={sidebarOpen}
        onClose={(): void => setSidebarOpen(false)}
      />
      {sidebarOpen && (
        <button
          className="mobile-overlay"
          type="button"
          tabIndex={-1}
          aria-label={t("common.close")}
          onClick={(): void => setSidebarOpen(false)}
        />
      )}

      <div className="workspace" inert={sidebarOpen}>
        <Header
          activeSection={activeSection}
          demoMode={demoMode}
          isSidebarOpen={sidebarOpen}
          menuButtonRef={menuButtonRef}
          onDemoModeToggle={(): void => setDemoMode((isActive) => !isActive)}
          onMenuClick={(): void => setSidebarOpen(true)}
        />

        <main className="main-content" id="main-content" tabIndex={-1}>
          {demoMode && <DemoModeBanner />}

          <div
            className={`screen-view${activeSection === "dashboard" || activeSection === "field" ? " is-current" : ""}`}
            hidden={activeSection !== "dashboard" && activeSection !== "field"}
          >
            <DashboardOverview
              records={activeRecords}
              demoMode={demoMode}
              sectorResolution={sectorResolution}
              selectedSectorNumber={selectedSectorNumber}
              sectionId={
                activeSection === "field" ? "field-monitoring" : "overview"
              }
            />
          </div>

          <div
            className={`screen-view${activeSection === "sectors" ? " is-current" : ""}`}
            hidden={activeSection !== "sectors"}
          >
            <section className="sector-analysis-screen" id="sector-analysis">
              <header className="page-intro sector-page-intro">
                <div>
                  <p className="eyebrow">{t("sectorAnalysis.pageEyebrow")}</p>
                  <h1 className="page-title">
                    {t("sectorAnalysis.pageTitle")}
                  </h1>
                  <p className="page-description">
                    {t("sectorAnalysis.pageDescription")}
                  </p>
                </div>
              </header>
              <ScientificVisualization
                resolution={sectorResolution}
                selectedSectorNumber={selectedSectorNumber}
                onResolutionChange={handleSectorResolutionChange}
                onSectorSelect={(sectorNumber): void =>
                  handleSectorSelect(
                    `sector-${String(sectorNumber).padStart(2, "0")}`,
                  )
                }
              />
            </section>
          </div>

          <div
            className={`screen-view${activeSection === "sensors" ? " is-current" : ""}`}
            id="sensor-monitoring"
            hidden={activeSection !== "sensors"}
          >
            <SensorMonitoringCenter sensorInputs={activeRecords.sensorInputs} />
          </div>

          <div
            className={`screen-view${activeSection === "acquisition" && !demoMode ? " is-current" : ""}`}
            hidden={activeSection !== "acquisition" || demoMode}
          >
            <WorkspaceBackupControls />
            <AcquisitionWorkspace />
            <NodeImport />
            <DecisionSupportPanel />
          </div>
          {activeSection === "acquisition" && demoMode && (
            <section
              className="demo-acquisition-lockout"
              id="demo-acquisition-lockout"
            >
              <p className="eyebrow">{t("demo.synthetic")}</p>
              <h1 className="page-title">{t("navigation.acquisition")}</h1>
              <p className="page-description">
                {t("demo.acquisitionReadOnly")}
              </p>
            </section>
          )}

          <div
            className={`screen-view${activeSection === "analysis" ? " is-current" : ""}`}
            hidden={activeSection !== "analysis"}
          >
            <AnalysisSection
              view="analysis"
              analysisLabProps={analysisLabProps}
            />
            <DataQualityCard
              detailed
              sensorInputs={activeRecords.sensorInputs}
            />
          </div>

          <div
            className={`screen-view${activeSection === "decisions" ? " is-current" : ""}`}
            hidden={activeSection !== "decisions"}
          >
            <AnalysisSection
              view="decisions"
              analysisLabProps={analysisLabProps}
              sectorResolution={sectorResolution}
              selectedSectorId={selectedSectorId}
              onSectorResolutionChange={handleSectorResolutionChange}
              onSectorSelect={handleSectorSelect}
            />
          </div>

          <div
            className={`screen-view${activeSection === "reports" ? " is-current" : ""}`}
            hidden={activeSection !== "reports"}
          >
            <ScientificReportsCenter
              {...activeRecords}
              detectionRuns={activeDetectionRuns}
              demoMode={demoMode}
            />
          </div>

          <div
            className={`screen-view${activeSection === "settings" ? " is-current" : ""}`}
            hidden={activeSection !== "settings"}
          >
            <section className="panel settings-placeholder" id="settings">
              <div className="panel-heading">
                <div>
                  <h1 className="panel-title">{t("navigation.settings")}</h1>
                  <p className="panel-subtitle">{t("settings.subtitle")}</p>
                </div>
                <span className="demo-badge">{t("settings.status")}</span>
              </div>
              <div className="data-state">
                <p className="data-state-title">{t("settings.unavailable")}</p>
                <p className="data-state-copy">{t("settings.description")}</p>
              </div>
            </section>
          </div>

          <footer className="page-footer">
            <span>{t("footer.project")}</span>
            <span>{t("footer.disclaimer")}</span>
          </footer>
        </main>
      </div>
    </div>
  );
}

export function App(): ReactElement {
  return (
    <AcquisitionRecordsProvider>
      <AppContent />
    </AcquisitionRecordsProvider>
  );
}

export default function AppWrapper(): ReactElement {
  return (
    <LanguageProvider>
      <App />
    </LanguageProvider>
  );
}
