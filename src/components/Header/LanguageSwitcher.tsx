import { ReactElement } from "react";
import { useLanguage } from "../../store";
import { useTranslation } from "react-i18next";

export function LanguageSwitcher(): ReactElement {
  const { language, toggleLanguage } = useLanguage();
  const { t } = useTranslation();

  return (
    <button
      onClick={toggleLanguage}
      className="flex items-center space-x-2 px-3 py-2 text-sm font-medium text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors"
      aria-label={
        language === "ar"
          ? t("app.switchToEnglish", { lng: "en" })
          : t("app.switchToArabic")
      }
    >
      <span className="text-base font-bold">
        {language === "ar" ? "EN" : "AR"}
      </span>
      <span className="hidden sm:inline">
        {language === "ar"
          ? t("app.switchToEnglish", { lng: "en" })
          : t("app.switchToArabic")}
      </span>
    </button>
  );
}
