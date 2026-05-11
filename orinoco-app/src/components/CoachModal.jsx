import { useEffect, useState } from "react";
import { fetchCoachRead } from "../services/coach.js";
import { usePlayer } from "../state/PlayerContext.jsx";
import { SecondaryButton } from "./Button.jsx";

// Bottom-sheet modal showing the AI Fund Coach's plain-English read.
// Per PRD §6.7: errors degrade silently — if the coach is unavailable we just
// don't render the modal contents (the trigger button shows the failure once
// and the user can dismiss).
//
// Visual: dark gold-tinted surface, scroll inside the sheet, dismissible via
// backdrop tap, close button, or Esc.
export function CoachModal({ fund, onClose }) {
  const { player } = usePlayer();
  const [state, setState] = useState({ status: "loading", text: null, reason: null, mock: false });

  useEffect(() => {
    let cancelled = false;
    setState({ status: "loading", text: null, reason: null, mock: false });
    fetchCoachRead({ fund, playerLevel: player?.level ?? 1 }).then((res) => {
      if (cancelled) return;
      if (res.ok) setState({ status: "ready", text: res.text, mock: !!res.mock });
      else setState({ status: "error", reason: res.reason ?? "Unavailable" });
    });
    return () => {
      cancelled = true;
    };
  }, [fund, player?.level]);

  // Esc to close.
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end md:items-center justify-center bg-black/60 backdrop-blur-[2px] md:p-6"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={
          "w-full max-w-phone md:max-w-lg bg-card " +
          "border-t md:border border-line-hi " +
          "rounded-t-[18px] md:rounded-2xl " +
          "px-5 pt-5 pb-7 " +
          "max-h-[80vh] md:max-h-[75vh] overflow-y-auto " +
          "md:shadow-2xl"
        }
        style={{
          // Honour iOS safe-area on mobile bottom sheets; the value is ~0 on desktop
          // so it falls back to the 1.75rem floor — which matches `pb-7`.
          paddingBottom: "max(1.75rem, env(safe-area-inset-bottom))",
        }}
      >
        <div className="flex justify-between items-center mb-4">
          <div className="flex items-center gap-2.5">
            <span className="text-gold text-[20px] leading-none">◐</span>
            <div>
              <div className="text-ink text-[15px] font-semibold leading-tight">
                Fund Coach
              </div>
              <div className="text-mute text-[10px] font-mono tracking-eyebrow">
                {state.mock ? "MOCK PREVIEW" : "READ ON YOUR FUND"}
              </div>
            </div>
          </div>
          <button
            onClick={onClose}
            aria-label="Close"
            className="text-mute text-[20px] hover:text-body w-7 h-7"
          >
            ×
          </button>
        </div>

        {state.status === "loading" && (
          <div className="text-mute text-[13px] font-mono">Thinking…</div>
        )}

        {state.status === "ready" && (
          <div className="text-body text-[14px] leading-relaxed whitespace-pre-line">
            {state.text}
          </div>
        )}

        {state.status === "error" && (
          <div className="text-mute text-[13px] leading-relaxed">
            The coach isn&rsquo;t available right now. Have another look at your
            fund — the allocation bar and rule checklist tell most of the story.
          </div>
        )}

        <div className="mt-5 flex justify-end">
          <SecondaryButton onClick={onClose} className="px-5 py-2 text-[13px]">
            Got it
          </SecondaryButton>
        </div>
      </div>
    </div>
  );
}
