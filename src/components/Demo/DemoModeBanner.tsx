import type { ReactElement } from "react";
import { useTranslation } from "react-i18next";
import { Beaker } from "lucide-react";

export function DemoModeBanner(): ReactElement {
  const { t } = useTranslation();

  return (
    <aside className="demo-mode-banner" role="status">
      <span className="demo-mode-banner-icon" aria-hidden="true">
        <Beaker size={18} />
      </span>
      <div className="demo-mode-banner-copy">
        <strong>{t("demo.activeTitle")}</strong>
        <p>{t("demo.activeDescription")}</p>
      </div>
      <span className="demo-mode-banner-mark">{t("demo.synthetic")}</span>
    </aside>
  );
}
