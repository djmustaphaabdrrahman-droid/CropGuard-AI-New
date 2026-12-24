/* global HTMLInputElement, File */
import { useState } from "react";
import type { ChangeEvent, ReactElement } from "react";
import { useTranslation } from "react-i18next";
import { AlertTriangle, ClipboardCheck, Upload } from "lucide-react";
import { STARTER_REGISTRY } from "../../data/pesticideRegistry";
import type {
  Crop,
  FieldReport,
  PesticideProduct,
  Recommendation,
  TargetId,
} from "../../models/DecisionSupport";
import { CROPS, TARGET_IDS } from "../../models/DecisionSupport";
import {
  evaluateFieldReport,
  parseRegistry,
  validateFieldReport,
} from "../../services/decisionSupportService";
import { useAcquisitionRecords } from "../../store/acquisitionRecords";

interface FormState {
  crop: Crop;
  targetId: TargetId;
  growthStage: string;
  incidencePct: string;
  severityPct: string;
  relativeHumidityPct: string;
  daysSinceLastTreatment: string;
  lastFrac: string;
  areaHa: string;
}

const initial: FormState = {
  crop: "durum_wheat",
  targetId: "septoria",
  growthStage: "",
  incidencePct: "",
  severityPct: "",
  relativeHumidityPct: "",
  daysSinceLastTreatment: "",
  lastFrac: "",
  areaHa: "",
};

function num(v: string): number | undefined {
  const t = v.trim();
  return t === "" ? undefined : Number(t);
}

export function DecisionSupportPanel(): ReactElement {
  const { t } = useTranslation();
  const { addFieldReport } = useAcquisitionRecords();
  const [form, setForm] = useState<FormState>(initial);
  const [registry, setRegistry] =
    useState<readonly PesticideProduct[]>(STARTER_REGISTRY);
  const [registryErrors, setRegistryErrors] = useState<readonly string[]>([]);
  const [result, setResult] = useState<Recommendation | null>(null);

  const set = <K extends keyof FormState>(k: K, v: FormState[K]): void =>
    setForm((f) => ({ ...f, [k]: v }));

  function run(): void {
    const report: FieldReport = {
      reportId: `report-${Date.now()}`,
      crop: form.crop,
      targetId: form.targetId,
      growthStage: Number(form.growthStage === "" ? NaN : form.growthStage),
      incidencePct: Number(form.incidencePct === "" ? NaN : form.incidencePct),
      severityPct: num(form.severityPct),
      relativeHumidityPct: num(form.relativeHumidityPct),
      daysSinceLastTreatment: num(form.daysSinceLastTreatment),
      areaHa: num(form.areaHa),
      lastFracGroups: form.lastFrac
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean),
    };
    if (validateFieldReport(report).isValid) {
      addFieldReport(report);
    }
    setResult(evaluateFieldReport(report, registry));
  }

  async function loadRegistry(e: ChangeEvent<HTMLInputElement>): Promise<void> {
    const file: File | undefined = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    try {
      const parsed = parseRegistry(JSON.parse(await file.text()));
      setRegistryErrors(parsed.errors);
      if (parsed.errors.length === 0) setRegistry(parsed.products);
    } catch {
      setRegistryErrors([t("decision.registry.badJson")]);
    }
  }

  const field = (
    k: keyof FormState,
    label: string,
    hint?: string,
  ): ReactElement => (
    <label className="acquisition-field" key={k}>
      <span>{label}</span>
      <input
        type="number"
        inputMode="decimal"
        value={form[k]}
        onChange={(e) => set(k, e.target.value as never)}
      />
      {hint && <small className="acquisition-field-hint">{hint}</small>}
    </label>
  );

  const tr = (code: string, params?: Record<string, string | number>): string =>
    t(`decision.codes.${code}`, params);

  return (
    <section className="acquisition-workspace" aria-labelledby="decision-title">
      <header className="acquisition-section-heading">
        <div>
          <h3 id="decision-title">{t("decision.title")}</h3>
          <p>{t("decision.description")}</p>
        </div>
      </header>
      <div className="acquisition-boundary-note">
        <AlertTriangle size={16} aria-hidden="true" />
        <p>{t("decision.boundary")}</p>
      </div>

      <div className="acquisition-form-grid">
        <label className="acquisition-field">
          <span>{t("decision.fields.crop")}</span>
          <select
            value={form.crop}
            onChange={(e) => set("crop", e.target.value as Crop)}
          >
            {CROPS.map((c) => (
              <option key={c} value={c}>
                {t(`decision.crops.${c}`)}
              </option>
            ))}
          </select>
        </label>
        <label className="acquisition-field">
          <span>{t("decision.fields.target")}</span>
          <select
            value={form.targetId}
            onChange={(e) => set("targetId", e.target.value as TargetId)}
          >
            {TARGET_IDS.map((x) => (
              <option key={x} value={x}>
                {t(`decision.targets.${x}`)}
              </option>
            ))}
          </select>
        </label>
        {field(
          "growthStage",
          t("decision.fields.growthStage"),
          t("decision.hints.growthStage"),
        )}
        {field("incidencePct", t("decision.fields.incidence"))}
        {field("severityPct", t("decision.fields.severity"))}
        {field("relativeHumidityPct", t("decision.fields.humidity"))}
        {field("daysSinceLastTreatment", t("decision.fields.daysSince"))}
        <label className="acquisition-field">
          <span>{t("decision.fields.lastFrac")}</span>
          <input
            value={form.lastFrac}
            onChange={(e) => set("lastFrac", e.target.value)}
            placeholder="3, 7"
            dir="ltr"
          />
        </label>
        {field("areaHa", t("decision.fields.area"))}
      </div>

      <button type="button" className="acquisition-submit" onClick={run}>
        <ClipboardCheck size={16} aria-hidden="true" />
        <span>{t("decision.evaluate")}</span>
      </button>

      {result && (
        <div
          className={`acquisition-result${result.level === "consider_treatment" ? " is-blocked" : " is-success"}`}
          aria-live="polite"
        >
          <header className="acquisition-result-heading">
            <h3>{t(`decision.levels.${result.level}`)}</h3>
          </header>
          <ul>
            {result.reasons.map((r, i) => (
              <li key={`${r.code}-${i}`}>{tr(r.code, r.params)}</li>
            ))}
          </ul>
          {result.thresholdUsed && (
            <p dir="ltr">
              {t("decision.thresholdUsed")}: severity ≥{" "}
              {result.thresholdUsed.severityPct ?? "–"}% · incidence ≥{" "}
              {result.thresholdUsed.incidencePct ?? "–"}% · Z
              {result.thresholdUsed.minStage}–{result.thresholdUsed.maxStage}
            </p>
          )}
          {result.candidates.length > 0 && (
            <>
              <h4>{t("decision.candidates")}</h4>
              {result.candidates.map((c) => (
                <article
                  className="acquisition-diagnostic"
                  key={c.product.productId}
                >
                  <strong dir="ltr">
                    {c.product.commercialName} ({c.product.formulation})
                  </strong>
                  <p dir="ltr">
                    {c.product.actives
                      .map(
                        (a) =>
                          `${a.name} ${a.concentration} ${a.unit}${a.fracGroup ? ` [FRAC ${a.fracGroup}]` : ""}`,
                      )
                      .join(" + ")}
                  </p>
                  {c.dose ? (
                    <p dir="ltr">
                      {t("decision.labelDose")}: {c.dose.doseValue}{" "}
                      {c.dose.doseUnit}
                      {c.totalProduct
                        ? ` → ${c.totalProduct.amount} ${c.totalProduct.unit}`
                        : ""}
                      {c.dose.preHarvestIntervalDays !== undefined
                        ? ` · PHI ${c.dose.preHarvestIntervalDays} d`
                        : ""}
                    </p>
                  ) : (
                    <p>{t("decision.doseHidden")}</p>
                  )}
                  <small>
                    {c.product.verified
                      ? `${t("decision.verified")}: ${c.product.verifiedBy} / ${c.product.verifiedAgainst}`
                      : t("decision.unverified")}
                  </small>
                </article>
              ))}
            </>
          )}
          {result.warnings.length > 0 && (
            <>
              <h4>{t("decision.warnings")}</h4>
              <ul>
                {result.warnings.map((w, i) => (
                  <li key={`${w.code}-${i}`}>{tr(w.code, w.params)}</li>
                ))}
              </ul>
            </>
          )}
          <p className="acquisition-finalization-note">
            {t("decision.confirm")}
          </p>
        </div>
      )}

      <div className="acquisition-boundary-note">
        <Upload size={16} aria-hidden="true" />
        <p>{t("decision.registry.info", { count: registry.length })}</p>
      </div>
      <label className="acquisition-submit" style={{ cursor: "pointer" }}>
        <Upload size={16} aria-hidden="true" />
        <span>{t("decision.registry.load")}</span>
        <input
          type="file"
          accept=".json"
          style={{ display: "none" }}
          onChange={(e) => void loadRegistry(e)}
        />
      </label>
      {registryErrors.length > 0 && (
        <ul>
          {registryErrors.map((e) => (
            <li key={e} dir="ltr">
              {e}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
