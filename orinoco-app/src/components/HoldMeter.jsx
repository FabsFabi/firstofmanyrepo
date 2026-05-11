// Hold Score 0–100 ring meter — bands per PRD §6.2:
//   80+   → Strong
//   60-79 → Moderate
//   <60   → Higher risk
// Algorithm for the score itself is an open question (PRD §13). For now we render whatever
// value the data layer hands us.
export function HoldMeter({ value, size = 36 }) {
  const r = (size - 4) / 2;
  const circ = 2 * Math.PI * r;
  const offset = circ - (value / 100) * circ;
  const color = value >= 80 ? "#2ecc71" : value >= 60 ? "#e8b430" : "#e74c3c";
  return (
    <svg width={size} height={size} aria-label={`Hold score ${value} out of 100`}>
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#1e1e3a" strokeWidth="3" />
      <circle
        cx={size / 2}
        cy={size / 2}
        r={r}
        fill="none"
        stroke={color}
        strokeWidth="3"
        strokeDasharray={circ}
        strokeDashoffset={offset}
        transform={`rotate(-90 ${size / 2} ${size / 2})`}
        strokeLinecap="round"
      />
      <text
        x={size / 2}
        y={size / 2 + 4}
        textAnchor="middle"
        fill={color}
        className="font-mono"
        style={{ fontSize: 9, fontWeight: 700 }}
      >
        {value}
      </text>
    </svg>
  );
}

export function holdBandLabel(value) {
  if (value >= 80) return "Strong long-term hold. Low volatility relative to market.";
  if (value >= 60) return "Moderate hold. Some volatility but solid fundamentals.";
  return "Higher risk. Significant price swings expected.";
}
