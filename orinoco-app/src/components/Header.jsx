import { useTranslation } from "react-i18next";
import { usePlayer } from "../state/PlayerContext.jsx";

// Sticky top bar. Brand on the left, level + avatar-as-settings-launcher on
// the right. The avatar opens the Settings page (PRD: profile / sign-out /
// delete-account live there now, not in the header).
export function Header({ onNavigate }) {
  const { t } = useTranslation();
  const { player } = usePlayer();
  const initial = player?.name?.[0] ?? "P";
  return (
    <header className="sticky top-0 z-10 bg-surface border-b border-line">
      <div className="flex justify-between items-center px-[18px] py-3.5">
        <div className="flex items-center gap-2.5">
          <span className="text-gold text-[20px] font-extrabold -tracking-[0.02em] leading-none">◐</span>
          <div className="flex flex-col leading-none">
            <span className="text-ink text-[15px] font-bold -tracking-[0.01em]">Orinoco</span>
            <span className="text-mute text-[9px] font-mono tracking-[0.08em] mt-0.5">
              {t("brand.tagline")}
            </span>
          </div>
        </div>
        <div className="flex items-center gap-3">
          {player && (
            <span className="text-gold text-xs font-mono font-semibold">
              Lvl {player.level}
            </span>
          )}
          <button
            onClick={() => onNavigate?.("settings")}
            aria-label="Open settings"
            className={
              "w-8 h-8 rounded-[10px] flex items-center justify-center " +
              "text-gold text-sm font-extrabold cursor-pointer " +
              "hover:ring-1 hover:ring-gold/40 focus-visible:ring-1 focus-visible:ring-gold/60 " +
              "transition-shadow"
            }
            style={{ background: "rgba(232,180,48,0.13)" }}
          >
            {initial}
          </button>
        </div>
      </div>
    </header>
  );
}
