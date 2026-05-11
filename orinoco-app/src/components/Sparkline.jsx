// SVG sparkline — framework-agnostic, ported as-is from the prototype.
// Only the container styling needed to change for the Tailwind port (PRD §8.2 migration note).
export function Sparkline({ data, color, w = 80, h = 24 }) {
  const min = Math.min(...data);
  const max = Math.max(...data);
  const range = max - min || 1;
  const pts = data
    .map((v, i) => `${(i / (data.length - 1)) * w},${h - ((v - min) / range) * h}`)
    .join(" ");
  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`}>
      <polyline
        points={pts}
        fill="none"
        stroke={color}
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

// Deterministic-feeling but synthetic price walk for display.
// Real prices arrive from CoinGecko in Phase 1 — this stays as fallback / loading state.
export function genSparkline(base, change) {
  const d = [];
  let v = base * 0.95;
  for (let i = 0; i < 20; i++) {
    v +=
      (Math.random() - 0.45) * base * 0.02 +
      (change > 0 ? base * 0.001 : -base * 0.001);
    d.push(v);
  }
  d.push(base);
  return d;
}
