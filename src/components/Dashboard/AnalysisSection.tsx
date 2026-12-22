import type { ReactElement } from "react";
import { useTranslation } from "react-i18next";
import {
  AlertTriangle,
  Database,
  FlaskConical,
  LockKeyhole,
  Radio,
  ShieldAlert,
} from "lucide-react";
import { MultimodalDataAnalysisLab } from "../DataAnalysis/MultimodalDataAnalysisLab";
import type { MultimodalDataAnalysisLabProps } from "../DataAnalysis/MultimodalDataAnalysisLab";
import { EvidenceAwareDecisionSupport } from "../DecisionSupport/EvidenceAwareDecisionSupport";
import type { SectorResolution } from "../../models/Sector";

interface AnalysisSectionProps {
  readonly analysisLabProps?: MultimodalDataAnalysisLabProps;
  readonly view?: "analysis" | "decisions" | "both";
  readonly sectorResolution?: SectorResolution;
  readonly selectedSectorId?: string;
  readonly onSectorResolutionChange?: (resolution: SectorResolution) => void;
  readonly onSectorSelect?: (sectorId: string) => void;
}

export function AnalysisSection({
  analysisLabProps,
  view = "both",
  sectorResolution,
  selectedSectorId,
  onSectorResolutionChange,
  onSectorSelect,
}: AnalysisSectionProps = {}): ReactElement {
  const { t } = useTranslation();
  const sectionId = view === "decisions" ? "decision-support" : "data-analysis";

  return (
    <section className="analysis-section section-anchor" id={sectionId}>
      {(view === "analysis" || view === "both") && (
        <MultimodalDataAnalysisLab {...analysisLabProps} />
      )}

      {(view === "decisions" || view === "both") && (
        <EvidenceAwareDecisionSupport
          {...analysisLabProps}
          sectorResolution={sectorResolution}
          selectedSectorId={selectedSectorId}
          onSectorResolutionChange={onSectorResolutionChange}
          onSectorSelect={onSectorSelect}
        />
      )}

      {(view === "analysis" || view === "both") && (
        <article className="panel">
          <div className="panel-heading">
            <div>
              <h2 className="panel-title">{t("limitations.title")}</h2>
              <p className="panel-subtitle">{t("limitations.subtitle")}</p>
            </div>
            <AlertTriangle
              size={17}
              className="text-warning"
              aria-hidden="true"
            />
          </div>
          <div className="panel-content">
            <div className="limitation-grid">
              {[
                { key: "synthetic", icon: FlaskConical },
                { key: "sensors", icon: Radio },
                { key: "model", icon: Database },
                { key: "prescription", icon: ShieldAlert },
                { key: "control", icon: LockKeyhole },
              ].map(({ key, icon: Icon }) => (
                <div className="limitation-item" key={key}>
                  <div className="limitation-heading">
                    <Icon
                      size={14}
                      className="text-primary-light"
                      aria-hidden="true"
                    />
                    {t(`limitations.${key}.title`)}
                  </div>
                  <p className="limitation-copy">
                    {t(`limitations.${key}.description`)}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </article>
      )}
    </section>
  );
}
