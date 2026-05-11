import { useTranslation } from "react-i18next";
import { GOD_MODE } from "../lib/supabase.js";

// Top-of-screen banner shown when the app is running without Supabase
// configured. Reminds the developer that nothing persists. Appends a god-mode
// suffix when the QA seed is loaded (VITE_GOD_MODE=true).
export function MockModeBanner() {
  const { t } = useTranslation();
  return (
    <div className="bg-gold/10 border-b border-gold/30 text-gold text-[11px] font-mono px-3 py-1.5 text-center tracking-[0.04em]">
      {t("mockMode.banner")}
      {GOD_MODE && t("mockMode.godSuffix")}
    </div>
  );
}
