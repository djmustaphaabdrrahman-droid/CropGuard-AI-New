import {
  ReactNode,
  ReactElement,
  createContext,
  useContext,
  useState,
  useEffect,
} from "react";
import i18n from "../i18n/config";

type Language = "ar" | "en";

type LanguageContextType = {
  language: Language;
  setLanguage: (lang: Language) => void;
  toggleLanguage: () => void;
};

const LanguageContext = createContext<LanguageContextType | undefined>(
  undefined,
);

export function LanguageProvider({
  children,
}: {
  children: ReactNode;
}): ReactElement {
  const [language, setLanguage] = useState<Language>(() =>
    i18n.language === "en" ? "en" : "ar",
  );

  useEffect(() => {
    document.documentElement.dir = language === "ar" ? "rtl" : "ltr";
    document.documentElement.lang = language;
  }, [language]);

  const changeLanguage = (lang: Language): void => {
    setLanguage(lang);
    void i18n.changeLanguage(lang);
  };

  const toggleLanguage = (): void => {
    changeLanguage(language === "ar" ? "en" : "ar");
  };

  return (
    <LanguageContext.Provider
      value={{ language, setLanguage: changeLanguage, toggleLanguage }}
    >
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage(): LanguageContextType {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error("useLanguage must be used within a LanguageProvider");
  }
  return context;
}
