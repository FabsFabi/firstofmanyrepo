// Top-of-screen banner shown when the app is running without Supabase configured.
// Reminds the developer that nothing persists. Appends " · GOD MODE" when the
// QA-seed flag is on (VITE_GOD_MODE=true; see PlayerContext.jsx + .env.example).
const GOD_MODE = import.meta.env.VITE_GOD_MODE === "true";

export function MockModeBanner() {
  return (
    <div className="bg-gold/10 border-b border-gold/30 text-gold text-[11px] font-mono px-3 py-1.5 text-center tracking-[0.04em]">
      MOCK MODE · no backend wired · state resets on reload
      {GOD_MODE && " · GOD MODE"}
    </div>
  );
}
