import i18n from "i18next";
import { initReactI18next } from "react-i18next";
import en from "./locales/en.json";
import fr from "./locales/fr.json";
import de from "./locales/de.json";
import lb from "./locales/lb.json";
import es from "./locales/es.json";

// Five supported UI languages — chosen for Luxembourg's polyglot demographic
// plus a Spanish reach for international audiences (PRD §10.1 / §10.3).
// Order matters: it's the order shown in the Settings picker.
export const SUPPORTED_LANGUAGES = [
  { code: "en", label: "English",        native: "English" },
  { code: "fr", label: "French",         native: "Français" },
  { code: "de", label: "German",         native: "Deutsch" },
  { code: "lb", label: "Luxembourgish",  native: "Lëtzebuergesch" },
  { code: "es", label: "Spanish",        native: "Español" },
];

const LANG_STORAGE_KEY = "orinoco-lang";

// Read initial language from localStorage; fall back to the browser locale's
// base tag (e.g. "fr-LU" → "fr") if supported; otherwise English.
function detectInitialLanguage() {
  const stored = typeof window !== "undefined" ? localStorage.getItem(LANG_STORAGE_KEY) : null;
  if (stored && SUPPORTED_LANGUAGES.some((l) => l.code === stored)) return stored;
  if (typeof navigator !== "undefined") {
    const base = (navigator.language || "en").slice(0, 2).toLowerCase();
    if (SUPPORTED_LANGUAGES.some((l) => l.code === base)) return base;
  }
  return "en";
}

i18n.use(initReactI18next).init({
  resources: {
    en: { translation: en },
    fr: { translation: fr },
    de: { translation: de },
    lb: { translation: lb },
    es: { translation: es },
  },
  lng: detectInitialLanguage(),
  fallbackLng: "en",
  interpolation: { escapeValue: false }, // React already escapes
  react: { useSuspense: false },
});

// Persist preference + sync to <html lang> attr so the document language is
// announced correctly to screen readers and tools.
export function setLanguage(code) {
  if (!SUPPORTED_LANGUAGES.some((l) => l.code === code)) return;
  i18n.changeLanguage(code);
  if (typeof window !== "undefined") {
    localStorage.setItem(LANG_STORAGE_KEY, code);
    document.documentElement.setAttribute("lang", code);
  }
}

if (typeof document !== "undefined") {
  document.documentElement.setAttribute("lang", i18n.language);
}

export default i18n;
