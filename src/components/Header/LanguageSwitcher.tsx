import type { ReactElement } from "react";
import { useLanguage } from "../../store";
import { useTranslation } from "react-i18next";
import { Globe2 } from "lucide-react";

export function LanguageSwitcher(): ReactElement {
  const { language, toggleLanguage } = useLanguage();
  const { t } = useTranslation();

  return (
    <button
      type="button"
      onClick={toggleLanguage}
      className="language-toggle"
      aria-label={t("header.switchLanguage")}
      title={t("header.switchLanguage")}
    >
      <Globe2 size={16} aria-hidden="true" />
      <span>{language === "ar" ? "EN" : "AR"}</span>
    </button>
  );
}
