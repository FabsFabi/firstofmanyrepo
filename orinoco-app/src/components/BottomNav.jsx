import { useTranslation } from "react-i18next";
import { NAV_ITEMS } from "../data/navigation.js";
import { LAYOUT_WIDTH } from "../layout.js";

// Six-tab bottom nav (PRD §6).
// Active tab is gold; inactive tabs are muted. Labels run through i18n so the
// nav reads correctly in EN/FR/DE/LB/ES (PRD launch markets).
export function BottomNav({ page, onNavigate }) {
  const { t } = useTranslation();
  return (
    <nav
      className={
        `fixed bottom-0 left-1/2 -translate-x-1/2 w-full ${LAYOUT_WIDTH} z-10 ` +
        "flex justify-around items-center pt-2 pb-3 " +
        "bg-surface border-t border-line"
      }
      style={{ paddingBottom: "max(0.75rem, env(safe-area-inset-bottom))" }}
    >
      {NAV_ITEMS.map((n) => {
        const active = page === n.id;
        return (
          <button
            key={n.id}
            onClick={() => onNavigate(n.id)}
            aria-current={active ? "page" : undefined}
            className={
              "bg-transparent border-0 cursor-pointer flex flex-col items-center gap-0.5 px-2 py-1 " +
              "transition-colors " +
              (active ? "text-gold" : "text-mute hover:text-body")
            }
          >
            <span className="text-[18px] leading-none">{n.icon}</span>
            <span
              className={
                "text-[9px] font-mono tracking-[0.06em] " +
                (active ? "font-bold" : "font-normal")
              }
            >
              {t(`nav.${navKey(n.id)}`)}
            </span>
          </button>
        );
      })}
    </nav>
  );
}

// Internal page ids → i18n nav keys. The page id "dashboard" maps to the
// nav.home translation, not nav.dashboard — keep this mapping local.
function navKey(id) {
  return id === "dashboard" ? "home" : id;
}
