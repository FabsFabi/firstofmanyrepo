// Small pill used for status, difficulty, fund mode, etc.
// `tone` picks a colour from the design tokens. We use inline style for the tinted
// background because Tailwind can't generate arbitrary alpha-channel classes for
// dynamic colour values — the 18-hex suffix matches the prototype's 0x18 alpha.
const TONES = {
  gold:   "#e8b430",
  green:  "#2ecc71",
  red:    "#e74c3c",
  blue:   "#3498db",
  purple: "#9b59b6",
  orange: "#e67e22",
  cyan:   "#1abc9c",
  mute:   "#6a6880",
};

export function Tag({ tone = "gold", muted = false, className = "", children }) {
  const color = TONES[tone] ?? TONES.gold;
  return (
    <span
      className={
        "inline-block px-2.5 py-[3px] rounded-md text-[11px] font-mono font-semibold tracking-[0.04em] " +
        (muted ? "opacity-50 " : "") +
        className
      }
      style={{ background: `${color}18`, color }}
    >
      {children}
    </span>
  );
}
