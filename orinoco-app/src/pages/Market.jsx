import { useState } from "react";
import { formatPrice } from "../data/coins.js";
import { useCoins } from "../hooks/useCoins.js";
import { Sparkline, genSparkline } from "../components/Sparkline.jsx";
import { HoldMeter, holdBandLabel } from "../components/HoldMeter.jsx";
import { SectionTitle } from "../components/SectionTitle.jsx";
import { Card } from "../components/Card.jsx";
import { BackLink } from "../components/Button.jsx";

// Coin Market — PRD §6.2.
// Discovery surface only. Deliberately no buy/sell affordance — Market is for
// learning, Create Fund is for committing.
//
// Prices, 24h change, and sparklines are live from CoinGecko (60s refresh per
// PRD acceptance criterion). When live data isn't yet available we fall back
// to the static COINS snapshot and a synthetic sparkline.
export function Market() {
  const { coins, isLive, lastUpdated, error } = useCoins();
  const [selected, setSelected] = useState(null);

  if (selected) {
    // Re-resolve from the live list so the fiche reflects the latest tick.
    const fresh = coins.find((c) => c.id === selected.id) ?? selected;
    return <CoinFiche coin={fresh} onBack={() => setSelected(null)} />;
  }

  return (
    <div>
      <SectionTitle
        title="Coin Market"
        sub="Explore assets. Tap any coin to see its full fiche."
      />

      <LiveTag isLive={isLive} lastUpdated={lastUpdated} error={error} />

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5">
        {coins.map((c) => {
          const spark = c.sparkline ?? genSparkline(c.price, c.change);
          const up = c.change >= 0;
          return (
            <button
              key={c.id}
              onClick={() => setSelected(c)}
              className="bg-card border border-line rounded-[14px] p-4 flex items-center gap-3.5 text-left w-full cursor-pointer transition-colors hover:border-line-hi"
            >
              <div
                className="w-[42px] h-[42px] rounded-[12px] flex items-center justify-center text-base font-extrabold font-mono shrink-0"
                style={{ background: `${c.color}20`, color: c.color }}
              >
                {c.sym.slice(0, 2)}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex justify-between items-center">
                  <span className="text-ink text-sm font-semibold">{c.name}</span>
                  <span className="text-ink text-sm font-semibold font-mono">
                    {formatPrice(c.price)}
                  </span>
                </div>
                <div className="flex justify-between items-center mt-1">
                  <div className="flex items-center gap-2">
                    <span className="text-mute text-[11px] font-mono">{c.sym}</span>
                    <Sparkline data={spark} color={up ? "#2ecc71" : "#e74c3c"} />
                  </div>
                  <span
                    className={`text-xs font-mono font-semibold ${
                      up ? "text-green" : "text-red"
                    }`}
                  >
                    {up ? "+" : ""}
                    {c.change}%
                  </span>
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}

function LiveTag({ isLive, lastUpdated, error }) {
  const ago = lastUpdated ? secondsAgo(lastUpdated) : null;
  return (
    <div className="flex items-center gap-1.5 mb-3 -mt-2">
      <span
        className={
          "inline-block w-1.5 h-1.5 rounded-full " +
          (error ? "bg-red" : isLive ? "bg-green animate-pulse" : "bg-mute")
        }
        aria-hidden
      />
      <span className="text-mute text-[10px] font-mono tracking-[0.08em]">
        {error ? "OFFLINE · USING SNAPSHOT" : isLive ? `LIVE · ${ago}S AGO` : "LOADING…"}
      </span>
    </div>
  );
}

function secondsAgo(date) {
  return Math.max(0, Math.floor((Date.now() - date.getTime()) / 1000));
}

function CoinFiche({ coin: c, onBack }) {
  const up = c.change >= 0;
  return (
    <div>
      <BackLink onClick={onBack}>← Back to Market</BackLink>

      {/* Hero */}
      <div
        className="rounded-[16px] px-5 py-6 border mb-4"
        style={{
          background: `linear-gradient(135deg, ${c.color}15, #101020)`,
          borderColor: `${c.color}30`,
        }}
      >
        <div className="flex items-center gap-3.5 mb-4">
          <div
            className="w-14 h-14 rounded-[16px] flex items-center justify-center text-xl font-extrabold font-mono"
            style={{ background: `${c.color}25`, color: c.color }}
          >
            {c.sym.slice(0, 3)}
          </div>
          <div>
            <h2 className="text-[22px] font-bold text-ink m-0">{c.name}</h2>
            <span className="text-mute text-[13px] font-mono">
              {c.sym} · {c.chain}
            </span>
          </div>
        </div>
        <div className="text-[32px] font-bold text-ink font-mono mb-1">
          {formatPrice(c.price)}
        </div>
        <span
          className={`text-sm font-mono font-semibold ${up ? "text-green" : "text-red"}`}
        >
          {up ? "▲" : "▼"} {Math.abs(c.change)}% (24h)
        </span>
      </div>

      {/* Description */}
      <Card className="mb-3" padding="p-4">
        <div className="eyebrow mb-1.5">ABOUT</div>
        <p className="text-body text-sm leading-relaxed m-0">{c.desc}</p>
      </Card>

      {/* Stats grid */}
      <div className="grid grid-cols-2 gap-2.5 mb-3">
        <StatCell label="CREATED" value={c.created} />
        <StatCell label="BLOCKCHAIN" value={c.chain} color={c.color} />
        <StatCell label="MARKET CAP" value={`€${c.mcap}`} colorClass="text-gold" />
        <StatCell
          label="24H CHANGE"
          value={`${up ? "+" : ""}${c.change}%`}
          colorClass={up ? "text-green" : "text-red"}
        />
      </div>

      {/* Hold score */}
      <Card padding="p-4">
        <div className="flex items-center gap-4">
          <HoldMeter value={c.hold} size={52} />
          <div>
            <div className="eyebrow mb-0.5">HOLD SCORE</div>
            <div className="text-body text-[13px] leading-relaxed">
              {holdBandLabel(c.hold)}
            </div>
          </div>
        </div>
      </Card>
    </div>
  );
}

function StatCell({ label, value, color, colorClass = "text-body" }) {
  return (
    <Card padding="px-3.5 py-3">
      <div className="text-mute text-[10px] font-mono tracking-eyebrow mb-1">
        {label}
      </div>
      <div
        className={`text-[15px] font-semibold ${color ? "" : colorClass}`}
        style={color ? { color } : undefined}
      >
        {value}
      </div>
    </Card>
  );
}
