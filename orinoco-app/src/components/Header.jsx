import { usePlayer } from "../state/PlayerContext.jsx";
import { useAuth } from "../state/AuthContext.jsx";

// Sticky top bar. Brand on the left, level + initial + sign-out on the right.
export function Header() {
  const { player } = usePlayer();
  const { isMockMode, signOut } = useAuth();
  const initial = player?.name?.[0] ?? "P";
  return (
    <header className="sticky top-0 z-10 bg-surface border-b border-line">
      <div className="flex justify-between items-center px-[18px] py-3.5">
        <div className="flex items-center gap-2.5">
          <span className="text-gold text-[20px] font-extrabold -tracking-[0.02em] leading-none">◐</span>
          <div className="flex flex-col leading-none">
            <span className="text-ink text-[15px] font-bold -tracking-[0.01em]">Orinoco</span>
            <span className="text-mute text-[9px] font-mono tracking-[0.08em] mt-0.5">
              BUILD YOUR FIRST FUND
            </span>
          </div>
        </div>
        <div className="flex items-center gap-3">
          {player && (
            <span className="text-gold text-xs font-mono font-semibold">
              Lvl {player.level}
            </span>
          )}
          <div
            className="w-8 h-8 rounded-[10px] flex items-center justify-center text-gold text-sm font-extrabold"
            style={{ background: "rgba(232,180,48,0.13)" }}
            aria-label="Account avatar"
          >
            {initial}
          </div>
          {!isMockMode && (
            <button
              onClick={signOut}
              className="text-mute text-[11px] font-mono hover:text-body"
              aria-label="Sign out"
            >
              SIGN OUT
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
