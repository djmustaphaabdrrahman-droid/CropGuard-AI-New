import { useEffect, useRef, useState } from "react";
import type { ComponentRef, ReactElement, ReactNode } from "react";
import { useTranslation } from "react-i18next";
import {
  Activity,
  Camera,
  MapPin,
  Radio,
  ScanEye,
  Thermometer,
  type LucideIcon,
} from "lucide-react";
import type { ObservationProvenance } from "../../models/Observation";
import type { SensorDataModality, SensorInput } from "../../models/SensorInput";

interface SensorMonitoringCenterProps {
  sensorInputs?: readonly SensorInput[];
}

interface ModalityDefinition {
  readonly key: SensorDataModality;
  readonly icon: LucideIcon;
}

const modalityDefinitions: readonly ModalityDefinition[] = [
  { key: "rgb", icon: Camera },
  { key: "thermal", icon: Thermometer },
  { key: "uv", icon: ScanEye },
  { key: "position", icon: MapPin },
  { key: "motion", icon: Activity },
  { key: "other", icon: Radio },
];

const provenanceTranslationKeys: Readonly<
  Record<ObservationProvenance, string>
> = {
  synthetic: "sensorCenter.provenance.synthetic",
  real_sensor: "sensorCenter.provenance.realSensor",
  manual: "sensorCenter.provenance.manual",
  unknown: "sensorCenter.provenance.unknown",
};

interface MetadataRowProps {
  label: string;
  children: ReactNode;
}

function MetadataRow({ label, children }: MetadataRowProps): ReactElement {
  return (
    <div className="sensor-metadata-row">
      <dt>{label}</dt>
      <dd>{children}</dd>
    </div>
  );
}

interface SensorInputMetadataProps {
  input: SensorInput;
  modality: SensorDataModality;
}

function SensorInputMetadata({
  input,
  modality,
}: SensorInputMetadataProps): ReactElement {
  const { t } = useTranslation();
  const thermalImage =
    input.inputKind === "image_frame" && input.modality === "thermal";
  const thermalSensorSample =
    input.inputKind === "sensor_sample" && input.modality === "thermal";
  const thermalRepresentation = thermalImage
    ? (input.thermalRepresentation ?? "notProvided")
    : "notApplicable";
  const calibrationStatus = thermalImage
    ? (input.calibrationStatus ?? "notProvided")
    : "notApplicable";

  return (
    <dl className="sensor-metadata-list">
      <MetadataRow label={t("sensorCenter.metadata.inputId")}>
        <code dir="ltr">{input.inputId}</code>
      </MetadataRow>
      <MetadataRow label={t("sensorCenter.metadata.inputKind")}>
        {t(`sensorCenter.inputKinds.${input.inputKind}`)}
      </MetadataRow>
      <MetadataRow label={t("sensorCenter.metadata.modality")}>
        {t(`sensorCenter.modalities.${modality}`)}
      </MetadataRow>
      <MetadataRow label={t("sensorCenter.metadata.availability")}>
        <span
          className={`sensor-state-badge sensor-state-badge--${input.availabilityStatus}`}
        >
          {t(`sensorCenter.availability.${input.availabilityStatus}`)}
        </span>
      </MetadataRow>
      <MetadataRow label={t("sensorCenter.metadata.validity")}>
        {input.availabilityStatus === "received"
          ? t(`sensorCenter.validity.${input.validityStatus}`)
          : t("sensorCenter.states.notApplicable")}
      </MetadataRow>
      <MetadataRow label={t("sensorCenter.metadata.provenance")}>
        {t(provenanceTranslationKeys[input.provenance])}
      </MetadataRow>
      {input.sensorId !== undefined && (
        <MetadataRow label={t("sensorCenter.metadata.sensorId")}>
          <code dir="ltr">{input.sensorId}</code>
        </MetadataRow>
      )}
      {input.availabilityStatus === "received" && (
        <MetadataRow label={t("sensorCenter.metadata.timestamp")}>
          <time dateTime={input.timestamp} dir="ltr">
            {input.timestamp}
          </time>
        </MetadataRow>
      )}
      {input.inputKind === "image_frame" && (
        <>
          {input.imageWidth !== undefined && (
            <MetadataRow label={t("sensorCenter.metadata.imageWidth")}>
              <span dir="ltr">{input.imageWidth}</span>
            </MetadataRow>
          )}
          {input.imageHeight !== undefined && (
            <MetadataRow label={t("sensorCenter.metadata.imageHeight")}>
              <span dir="ltr">{input.imageHeight}</span>
            </MetadataRow>
          )}
          {input.declaredFormat !== undefined && (
            <MetadataRow label={t("sensorCenter.metadata.format")}>
              {input.declaredFormat}
            </MetadataRow>
          )}
          {input.declaredEncoding !== undefined && (
            <MetadataRow label={t("sensorCenter.metadata.encoding")}>
              {input.declaredEncoding}
            </MetadataRow>
          )}
        </>
      )}
      {input.declaredUnit !== undefined && (
        <MetadataRow label={t("sensorCenter.metadata.declaredUnit")}>
          {input.declaredUnit}
        </MetadataRow>
      )}
      {input.inputKind === "image_frame" && input.modality === "thermal" && (
        <>
          <MetadataRow label={t("sensorCenter.thermal.representation")}>
            {t(`sensorCenter.thermal.representations.${thermalRepresentation}`)}
          </MetadataRow>
          <MetadataRow label={t("sensorCenter.thermal.calibration")}>
            {t(`sensorCenter.thermal.calibrationStates.${calibrationStatus}`)}
          </MetadataRow>
          <MetadataRow label={t("sensorCenter.thermal.emissivity")}>
            {input.emissivity === undefined ? (
              t("sensorCenter.states.notProvided")
            ) : (
              <span dir="ltr">{String(input.emissivity)}</span>
            )}
          </MetadataRow>
        </>
      )}
      {thermalSensorSample && (
        <>
          <MetadataRow label={t("sensorCenter.thermal.representation")}>
            {t("sensorCenter.thermal.representations.notApplicable")}
          </MetadataRow>
          <MetadataRow label={t("sensorCenter.thermal.calibration")}>
            {t("sensorCenter.thermal.calibrationStates.notApplicable")}
          </MetadataRow>
          <MetadataRow label={t("sensorCenter.thermal.emissivity")}>
            {t("sensorCenter.thermal.representations.notApplicable")}
          </MetadataRow>
        </>
      )}
      {input.sectorId !== undefined && (
        <MetadataRow label={t("sensorCenter.metadata.declaredSector")}>
          <code dir="ltr">{input.sectorId}</code>
        </MetadataRow>
      )}
      {input.pivotAngleDegrees !== undefined && (
        <MetadataRow label={t("sensorCenter.metadata.declaredPivotAngle")}>
          <span dir="ltr">{String(input.pivotAngleDegrees)}°</span>
        </MetadataRow>
      )}
      {input.payloadReference !== undefined && (
        <MetadataRow label={t("sensorCenter.metadata.opaquePayloadReference")}>
          <code dir="ltr">{input.payloadReference}</code>
        </MetadataRow>
      )}
    </dl>
  );
}

function getAvailabilitySummary(
  inputs: readonly SensorInput[],
  translate: (key: string) => string,
): string {
  if (inputs.length === 0) {
    return translate("sensorCenter.states.noInputRecords");
  }

  const statuses = new Set(inputs.map((input) => input.availabilityStatus));
  if (statuses.size > 1) {
    return translate("sensorCenter.states.multipleInputStates");
  }

  const [status] = statuses;
  return translate(`sensorCenter.availability.${status}`);
}

export function SensorMonitoringCenter({
  sensorInputs = [],
}: SensorMonitoringCenterProps): ReactElement {
  const { t } = useTranslation();
  const [selectedModality, setSelectedModality] =
    useState<SensorDataModality>("rgb");
  const [selectedInputIndex, setSelectedInputIndex] = useState(0);
  const [isCompactNavigation, setIsCompactNavigation] = useState(true);
  const modalityTabRefs = useRef<Array<ComponentRef<"button"> | null>>([]);

  useEffect(() => {
    if (typeof window.matchMedia !== "function") {
      return;
    }

    const compactNavigation = window.matchMedia("(max-width: 1040px)");
    const updateNavigationOrientation = (): void =>
      setIsCompactNavigation(compactNavigation.matches);
    updateNavigationOrientation();
    compactNavigation.addEventListener("change", updateNavigationOrientation);

    return (): void =>
      compactNavigation.removeEventListener(
        "change",
        updateNavigationOrientation,
      );
  }, []);

  const modalityInputs = sensorInputs.filter(
    (input) => input.modality === selectedModality,
  );
  const selectedInput = modalityInputs[selectedInputIndex] ?? modalityInputs[0];
  const selectedModalityIndex = modalityDefinitions.findIndex(
    ({ key }) => key === selectedModality,
  );

  const selectModalityAt = (index: number): void => {
    const definition = modalityDefinitions[index];
    if (!definition) {
      return;
    }

    setSelectedModality(definition.key);
    setSelectedInputIndex(0);
    modalityTabRefs.current[index]?.focus();
  };

  const modalityGuidanceKey = `sensorCenter.guidance.${selectedModality}`;
  const isThermal = selectedModality === "thermal";
  const selectedDefinition = modalityDefinitions[selectedModalityIndex];
  const SelectedModalityIcon = selectedDefinition?.icon ?? Radio;

  return (
    <div className="sensor-center">
      <header className="sensor-center-hero">
        <div className="sensor-center-hero-copy">
          <p className="sensor-center-eyebrow">{t("sensorCenter.eyebrow")}</p>
          <h2>{t("sensorCenter.title")}</h2>
          <p className="sensor-center-description">
            {t("sensorCenter.description")}
          </p>
        </div>
        <div className="sensor-center-source">
          <span className="sensor-center-source-mark" aria-hidden="true">
            <Radio size={17} strokeWidth={1.7} />
          </span>
          <div>
            <span>{t("sensorCenter.sourceStatusLabel")}</span>
            <strong>{t("sensorCenter.noLiveAcquisition")}</strong>
          </div>
        </div>
      </header>

      <section
        className="sensor-center-overview"
        aria-labelledby="sensor-input-overview-title"
      >
        <div className="sensor-center-overview-heading">
          <div>
            <p className="sensor-center-section-kicker">
              {t("sensorCenter.overviewKicker")}
            </p>
            <h2 id="sensor-input-overview-title">
              {t("sensorCenter.overviewTitle")}
            </h2>
          </div>
          <p>{t("sensorCenter.overviewDescription")}</p>
        </div>
        <div className="sensor-state-legend">
          <span className="sensor-state-legend-label">
            {t("sensorCenter.availabilityLabel")}
          </span>
          {(["received", "unavailable", "missing"] as const).map((state) => (
            <span
              className={`sensor-state-legend-item sensor-state-legend-item--${state}`}
              key={state}
            >
              {t(`sensorCenter.availability.${state}`)}
            </span>
          ))}
          <span className="sensor-validity-scope">
            {t("sensorCenter.validityScope")}
          </span>
        </div>
      </section>

      <div className="sensor-center-layout">
        <nav
          className="sensor-modality-index"
          role="tablist"
          aria-orientation={isCompactNavigation ? "horizontal" : "vertical"}
          aria-label={t("sensorCenter.modalityNavigation")}
        >
          {modalityDefinitions.map(({ key, icon: Icon }, index) => {
            const isSelected = selectedModality === key;
            const records = sensorInputs.filter(
              (input) => input.modality === key,
            );

            return (
              <button
                className={`sensor-modality-tab${isSelected ? " is-selected" : ""}`}
                id={`sensor-modality-tab-${key}`}
                key={key}
                ref={(element): void => {
                  modalityTabRefs.current[index] = element;
                }}
                type="button"
                role="tab"
                aria-selected={isSelected}
                aria-controls={`sensor-modality-panel-${key}`}
                tabIndex={isSelected ? 0 : -1}
                onClick={(): void => {
                  setSelectedModality(key);
                  setSelectedInputIndex(0);
                }}
                onKeyDown={(event): void => {
                  if (isCompactNavigation) {
                    const isRtl = document.documentElement.dir === "rtl";
                    const forwardKey = isRtl ? "ArrowLeft" : "ArrowRight";
                    const backwardKey = isRtl ? "ArrowRight" : "ArrowLeft";
                    if (event.key === forwardKey) {
                      event.preventDefault();
                      selectModalityAt(
                        (index + 1) % modalityDefinitions.length,
                      );
                    } else if (event.key === backwardKey) {
                      event.preventDefault();
                      selectModalityAt(
                        (index - 1 + modalityDefinitions.length) %
                          modalityDefinitions.length,
                      );
                    }
                  } else if (event.key === "ArrowDown") {
                    event.preventDefault();
                    selectModalityAt((index + 1) % modalityDefinitions.length);
                  } else if (event.key === "ArrowUp") {
                    event.preventDefault();
                    selectModalityAt(
                      (index - 1 + modalityDefinitions.length) %
                        modalityDefinitions.length,
                    );
                  } else if (event.key === "Home") {
                    event.preventDefault();
                    selectModalityAt(0);
                  } else if (event.key === "End") {
                    event.preventDefault();
                    selectModalityAt(modalityDefinitions.length - 1);
                  }
                }}
              >
                <Icon size={17} strokeWidth={1.7} aria-hidden="true" />
                <span className="sensor-modality-tab-copy">
                  <strong>{t(`sensorCenter.modalities.${key}`)}</strong>
                  <small>{getAvailabilitySummary(records, t)}</small>
                </span>
                <span
                  className="sensor-modality-tab-indicator"
                  aria-hidden="true"
                />
              </button>
            );
          })}
        </nav>

        <section
          className="sensor-workspace"
          data-modality={selectedModality}
          role="tabpanel"
          id={`sensor-modality-panel-${selectedModality}`}
          aria-labelledby={`sensor-modality-tab-${selectedModality}`}
          key={selectedModality}
        >
          <header className="sensor-workspace-heading">
            <div className="sensor-workspace-title">
              <span className="sensor-workspace-icon" aria-hidden="true">
                <SelectedModalityIcon size={19} strokeWidth={1.7} />
              </span>
              <div>
                <p className="sensor-center-section-kicker">
                  {t("sensorCenter.workspaceKicker")}
                </p>
                <h2 id="sensor-workspace-title">
                  {t(`sensorCenter.modalities.${selectedModality}`)}
                </h2>
              </div>
            </div>
            <span className="sensor-workspace-state">
              {getAvailabilitySummary(modalityInputs, t)}
            </span>
          </header>

          <div className="sensor-inspector-layout">
            <section
              className="sensor-inspection-stage"
              aria-labelledby="sensor-records-title"
            >
              {modalityInputs.length === 0 ? (
                <div className="sensor-empty-state">
                  <span className="sensor-empty-mark" aria-hidden="true">
                    {isThermal ? (
                      <Thermometer size={25} strokeWidth={1.5} />
                    ) : (
                      <Radio size={25} strokeWidth={1.5} />
                    )}
                  </span>
                  <p className="sensor-empty-kicker">
                    {t("sensorCenter.emptyKicker")}
                  </p>
                  <h3 id="sensor-records-title">
                    {t("sensorCenter.emptyTitle")}
                  </h3>
                  <p>{t("sensorCenter.emptyDescription")}</p>
                </div>
              ) : (
                <div className="sensor-records-view">
                  <h3 id="sensor-records-title">
                    {t("sensorCenter.inputRecordsTitle")}
                  </h3>
                  <p className="sensor-records-description">
                    {t("sensorCenter.inputRecordsDescription")}
                  </p>
                  <div className="sensor-input-record-list">
                    {modalityInputs.map((input, index) => (
                      <button
                        className={`sensor-input-record${selectedInputIndex === index ? " is-selected" : ""}`}
                        key={`${input.inputId}-${index}`}
                        type="button"
                        aria-pressed={selectedInputIndex === index}
                        onClick={(): void => setSelectedInputIndex(index)}
                      >
                        <span
                          className="sensor-input-record-icon"
                          aria-hidden="true"
                        >
                          {input.inputKind === "image_frame" ? (
                            <Camera size={16} />
                          ) : (
                            <Activity size={16} />
                          )}
                        </span>
                        <span className="sensor-input-record-copy">
                          <strong dir="ltr">{input.inputId}</strong>
                          <small>
                            {t(`sensorCenter.inputKinds.${input.inputKind}`)}
                          </small>
                        </span>
                        <span
                          className={`sensor-state-badge sensor-state-badge--${input.availabilityStatus}`}
                        >
                          {t(
                            `sensorCenter.availability.${input.availabilityStatus}`,
                          )}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </section>

            <aside className="sensor-metadata-panel">
              {selectedInput ? (
                <>
                  <div className="sensor-metadata-heading">
                    <p className="sensor-center-section-kicker">
                      {t("sensorCenter.metadataKicker")}
                    </p>
                    <h3>{t("sensorCenter.metadataTitle")}</h3>
                  </div>
                  <SensorInputMetadata
                    input={selectedInput}
                    modality={selectedModality}
                  />
                </>
              ) : (
                <div className="sensor-guidance-panel">
                  <p className="sensor-center-section-kicker">
                    {t(
                      isThermal
                        ? "sensorCenter.thermal.guidanceTitle"
                        : "sensorCenter.guidanceTitle",
                    )}
                  </p>
                  <h3>{t(`sensorCenter.modalities.${selectedModality}`)}</h3>
                  {isThermal ? (
                    <>
                      <p>{t("sensorCenter.thermal.radiometricNote")}</p>
                      <p>{t("sensorCenter.thermal.visualizedNote")}</p>
                      <p>{t("sensorCenter.thermal.metadataNote")}</p>
                      <p className="sensor-guidance-boundary">
                        {t("sensorCenter.thermal.scientificBoundary")}
                      </p>
                    </>
                  ) : (
                    <p>{t(modalityGuidanceKey)}</p>
                  )}
                </div>
              )}
            </aside>
          </div>

          {selectedInput && (
            <div className="sensor-integrity-note">
              {isThermal ? (
                <>
                  <p>{t("sensorCenter.thermal.radiometricNote")}</p>
                  <p>{t("sensorCenter.thermal.visualizedNote")}</p>
                  {selectedInput.inputKind === "sensor_sample" && (
                    <p>{t("sensorCenter.thermal.sensorSampleNote")}</p>
                  )}
                  <p>{t("sensorCenter.thermal.scientificBoundary")}</p>
                </>
              ) : (
                t("sensorCenter.metadataIntegrityNote")
              )}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
