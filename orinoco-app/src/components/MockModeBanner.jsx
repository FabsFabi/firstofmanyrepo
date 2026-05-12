import { useTranslation } from "react-i18next";
import { GOD_MODE, MOCK_MODE } from "../lib/supabase.js";

// Top-of-screen banner shown when the app is running without Supabase
// configured. Two variants:
//   - MOCK MODE (gold, slim): VITE_SUPABASE_URL missing in .env.local.
//   - PLAYGROUND MODE (violet, loud): triggered by ?god in the URL or by
//     VITE_GOD_MODE=true in .env.local. All features unlocked; QA-friendly.
//
// In playground mode the banner is intentionally loud and the page also
// renders a corner watermark + inner frame from index.css — three independent
// signals that the user is not in the wired app.
export function MockModeBanner() {
  const { t } = useTranslation();

  if (GOD_MODE) {
    return (
      <div
        className="text-[12px] font-mono px-3 py-2 text-center tracking-[0.08em] font-bold uppercase"
        style={{
          background: "linear-gradient(90deg, #c44ef0, #8b1ed1, #c44ef0)",
          color: "#0a0a14",
          borderBottom: "1px solid rgba(196,78,240,0.6)",
          boxShadow: "0 2px 16px rgba(196,78,240,0.35)",
        }}
      >
        🎮 PLAYGROUND MODE · all features unlocked · changes don&rsquo;t persist · leave with{" "}
        <code className="bg-black/30 px-1 rounded">?nogod</code>
      </div>
    );
  }

  if (MOCK_MODE) {
    return (
      <div className="bg-gold/10 border-b border-gold/30 text-gold text-[11px] font-mono px-3 py-1.5 text-center tracking-[0.04em]">
        {t("mockMode.banner")}
      </div>
    );
  }

  return null;
}
