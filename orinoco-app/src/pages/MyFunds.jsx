import { useState } from "react";
import { usePlayer } from "../state/PlayerContext.jsx";
import { findCoin } from "../data/coins.js";
import { findCountry } from "../data/countries.js";
import { SectionTitle } from "../components/SectionTitle.jsx";
import { Card } from "../components/Card.jsx";
import { Tag } from "../components/Tag.jsx";
import { PrimaryButton, SecondaryButton } from "../components/Button.jsx";
import { CoachModal } from "../components/CoachModal.jsx";
import { useCoins, liveFundValue } from "../hooks/useCoins.js";

// My Funds — PRD §6.4. Portfolio management view.
// One card per fund: header, performance grid, allocation bar, blockchain exposure.
// Allocation bar absorbs rounding errors in the largest position (acceptance criterion).
export function MyFunds({ onNavigate }) {
  const { player } = usePlayer();
  const { liveById } = useCoins();
  const [coachFund, setCoachFund] = useState(null);

  if (player.funds.length === 0) {
    return (
      <div>
        <SectionTitle title="My Funds" sub="You haven't launched a fund yet." />
        <Card className="text-center" padding="p-6">
          <div className="text-[40px] mb-2">✦</div>
          <p className="text-body text-sm mb-4">
            Create your first fund and start building your portfolio.
          </p>
          <PrimaryButton onClick={() => onNavigate("create")}>
            Create a Fund
          </PrimaryButton>
        </Card>
      </div>
    );
  }

  return (
    <div>
      <SectionTitle
        title="My Funds"
        sub="Track performance, exposure, and strategy."
      />

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
      {player.funds.map((f, i) => {
        const liveValue = liveFundValue(f, liveById);
        const pnl = liveValue - f.invested;
        const pnlPct = ((pnl / f.invested) * 100).toFixed(1);
        const country = findCountry(f.country);
        const chains = [
          ...new Set(f.coins.map((fc) => findCoin(fc.id)?.chain).filter(Boolean)),
        ];

        return (
          <Card key={i} padding="p-5">
            <div className="flex justify-between items-center mb-3.5">
              <div>
                <h3 className="text-ink text-[17px] font-semibold m-0">{f.name}</h3>
                <span className="text-mute text-xs">
                  {country?.flag} {f.country} · {f.type} · {f.created}
                </span>
              </div>
              <Tag tone={f.type === "balanced" ? "green" : "red"}>{f.type}</Tag>
            </div>

            <div className="grid grid-cols-3 gap-2.5 mb-4">
              <div>
                <div className="text-mute text-[10px] font-mono tracking-[0.08em]">VALUE</div>
                <div className="text-ink text-lg font-bold font-mono">
                  €{Math.round(liveValue).toLocaleString()}
                </div>
              </div>
              <div>
                <div className="text-mute text-[10px] font-mono tracking-[0.08em]">INVESTED</div>
                <div className="text-body text-lg font-mono">
                  €{f.invested.toLocaleString()}
                </div>
              </div>
              <div>
                <div className="text-mute text-[10px] font-mono tracking-[0.08em]">P&amp;L</div>
                <div
                  className={`text-lg font-bold font-mono ${
                    pnl >= 0 ? "text-green" : "text-red"
                  }`}
                >
                  {pnl >= 0 ? "+" : ""}€{Math.round(pnl).toLocaleString()}{" "}
                  <span className="text-xs">({pnlPct}%)</span>
                </div>
              </div>
            </div>

            <div className="text-mute text-[10px] font-mono tracking-[0.08em] mb-1.5">
              ALLOCATION
            </div>
            <AllocationBar coins={f.coins} />

            <div className="flex gap-2 flex-wrap">
              {f.coins.map((fc) => {
                const coin = findCoin(fc.id);
                return (
                  <div key={fc.id} className="flex items-center gap-1">
                    <div
                      className="w-2 h-2 rounded-sm"
                      style={{ background: coin?.color ?? "#6a6880" }}
                    />
                    <span className="text-mute text-[11px] font-mono">
                      {coin?.sym} {fc.pct}%
                    </span>
                  </div>
                );
              })}
            </div>

            <div className="mt-3.5 bg-surface rounded-[10px] p-3 border border-line">
              <div className="text-mute text-[10px] font-mono tracking-[0.08em] mb-1.5">
                BLOCKCHAIN EXPOSURE
              </div>
              <div className="flex gap-1.5 flex-wrap">
                {chains.map((chain) => (
                  <Tag key={chain} tone="blue">
                    {chain}
                  </Tag>
                ))}
              </div>
            </div>

            <div className="mt-3.5">
              <SecondaryButton
                onClick={() => setCoachFund(f)}
                className="w-full py-2.5 text-[13px] flex items-center justify-center gap-2"
              >
                <span className="text-gold text-base leading-none">◐</span>
                Ask the Fund Coach
              </SecondaryButton>
            </div>
          </Card>
        );
      })}
      </div>

      <PrimaryButton
        onClick={() => onNavigate("create")}
        className="w-full"
      >
        + Create Another Fund
      </PrimaryButton>

      {coachFund && (
        <CoachModal fund={coachFund} onClose={() => setCoachFund(null)} />
      )}
    </div>
  );
}

// Stacked horizontal bar of coin allocations. The largest position absorbs
// rounding so the bar always sums to 100% visually (PRD §6.4 acceptance).
function AllocationBar({ coins }) {
  if (coins.length === 0) return null;
  const total = coins.reduce((s, c) => s + c.pct, 0);
  const largestIdx = coins.reduce(
    (best, c, i, arr) => (c.pct > arr[best].pct ? i : best),
    0,
  );
  const segs = coins.map((c, i) => ({
    ...c,
    visualPct: i === largestIdx ? c.pct + (100 - total) : c.pct,
  }));
  return (
    <div className="flex h-2.5 rounded overflow-hidden mb-2.5">
      {segs.map((c) => {
        const coin = findCoin(c.id);
        return (
          <div
            key={c.id}
            className="transition-[width] duration-300"
            style={{ width: `${c.visualPct}%`, background: coin?.color ?? "#6a6880" }}
          />
        );
      })}
    </div>
  );
}
