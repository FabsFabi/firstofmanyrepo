import { useRef } from "react";
import { usePlayer } from "../state/PlayerContext.jsx";
import { Card } from "../components/Card.jsx";
import { Tag } from "../components/Tag.jsx";
import { SectionTitle } from "../components/SectionTitle.jsx";
import { useCoins, liveFundValue } from "../hooks/useCoins.js";

const RECENT_ACTIVITY_LIMIT = 6;

// Home / Dashboard — PRD §6.1.
// Single-glance status of the player's financial life: level, portfolio value, cash,
// achievements, two quick-action CTAs, and a recent-activity feed.
//
// Portfolio value is computed from LIVE prices each render — `liveFundValue`
// reprices each holding against the latest CoinGecko tick. Falls back to the
// stored snapshot value if market data isn't available yet.
export function Dashboard({ onNavigate }) {
  const { player } = usePlayer();
  const { liveById } = useCoins();

  const totalPortfolio = player.funds.reduce(
    (s, f) => s + liveFundValue(f, liveById),
    0,
  );
  const totalInvested = player.funds.reduce((s, f) => s + f.invested, 0);
  const totalReturn =
    totalInvested > 0
      ? (((totalPortfolio - totalInvested) / totalInvested) * 100).toFixed(1)
      : "0.0";

  // PRD §6.1: "XP bar animates on increase; never decreases visually within a
  // session." We anchor the displayed XP to a per-level high-water mark — the
  // bar can only grow within a level, and resets when the player levels up.
  const xpAnchorRef = useRef({ level: player.level, xp: player.xp });
  if (xpAnchorRef.current.level !== player.level) {
    xpAnchorRef.current = { level: player.level, xp: player.xp };
  } else if (player.xp > xpAnchorRef.current.xp) {
    xpAnchorRef.current.xp = player.xp;
  }
  const displayedXp = xpAnchorRef.current.xp;
  const xpPct = player.xpNext > 0 ? (displayedXp / player.xpNext) * 100 : 0;

  const recentActivity = player.history.slice(0, RECENT_ACTIVITY_LIMIT);

  return (
    <div>
      {/* Level & XP bar */}
      <div className="bg-surface rounded-[14px] px-5 py-4 mb-4 border border-line">
        <div className="flex justify-between items-center mb-2.5">
          <div>
            <span className="text-gold text-xs font-mono tracking-eyebrow">
              LEVEL {player.level}
            </span>
            <span className="text-mute text-xs ml-3">{player.job}</span>
          </div>
          <span className="text-mute text-[11px] font-mono">
            {player.xp}/{player.xpNext} XP
          </span>
        </div>
        <div className="h-1.5 bg-line rounded-full overflow-hidden">
          <div
            className="h-full rounded-full transition-[width] duration-500 bg-gradient-to-r from-gold to-green"
            style={{ width: `${xpPct}%` }}
          />
        </div>
      </div>

      {/* Portfolio + cash */}
      <div className="grid grid-cols-2 gap-3 mb-5">
        <Card padding="p-[18px]">
          <div className="eyebrow mb-1.5">PORTFOLIO VALUE</div>
          <div className="text-[28px] font-bold text-ink font-mono">
            €{Math.round(totalPortfolio).toLocaleString()}
          </div>
          <div
            className={`text-[13px] font-mono mt-1 ${
              Number(totalReturn) >= 0 ? "text-green" : "text-red"
            }`}
          >
            {Number(totalReturn) >= 0 ? "+" : ""}
            {totalReturn}%
          </div>
        </Card>
        <Card padding="p-[18px]">
          <div className="eyebrow mb-1.5">AVAILABLE CASH</div>
          <div className="text-[28px] font-bold text-gold font-mono">
            €{player.balance.toLocaleString()}
          </div>
          <div className="text-mute text-[13px] mt-1">
            +€{player.monthlyIncome}/mo income
          </div>
        </Card>
      </div>

      {/* Achievements */}
      <div className="mb-5">
        <div className="eyebrow mb-2">ACHIEVEMENTS</div>
        <div className="flex gap-2 flex-wrap">
          {player.badges.map((b) => (
            <Tag key={b} tone="gold" className="text-xs">
              🏅 {b}
            </Tag>
          ))}
          <Tag tone="mute" muted className="text-xs">🔒 Risk Manager</Tag>
          <Tag tone="mute" muted className="text-xs">🔒 Multi-Fund</Tag>
        </div>
      </div>

      {/* Quick actions */}
      <div className="grid grid-cols-2 gap-2.5 mb-5">
        <button
          onClick={() => onNavigate("earn")}
          className="bg-card border rounded-[14px] p-4 text-center cursor-pointer transition-colors hover:border-line-hi"
          style={{ borderColor: "rgba(46,204,113,0.30)" }}
        >
          <div className="text-2xl mb-1.5">★</div>
          <div className="text-green text-[13px] font-semibold">Earn Money</div>
          <div className="text-mute text-[11px] mt-0.5">Answer trivia to earn</div>
        </button>
        <button
          onClick={() => onNavigate("create")}
          className="bg-card border rounded-[14px] p-4 text-center cursor-pointer transition-colors hover:border-line-hi"
          style={{ borderColor: "rgba(232,180,48,0.30)" }}
        >
          <div className="text-2xl mb-1.5">✦</div>
          <div className="text-gold text-[13px] font-semibold">Create Fund</div>
          <div className="text-mute text-[11px] mt-0.5">Build your portfolio</div>
        </button>
      </div>

      {/* Recent activity — capped to last 6 events per PRD §6.1. */}
      <SectionTitle title="Recent Activity" />
      {recentActivity.length === 0 ? (
        <div className="bg-card border border-line rounded-[10px] px-3.5 py-5 text-center">
          <div className="text-body text-[13px]">No activity yet</div>
          <div className="text-mute text-[11px] mt-1">
            Answer a trivia question to start earning.
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
          {recentActivity.map((h, i) => (
            <div
              key={i}
              className="bg-card border border-line rounded-[10px] px-3.5 py-3 flex justify-between items-center"
            >
              <div>
                <div className="text-body text-[13px]">{h.source ?? h.fund}</div>
                <div className="text-mute text-[11px] mt-0.5">{h.date}</div>
              </div>
              <div
                className={`text-sm font-semibold font-mono ${
                  h.type === "earn" ? "text-green" : "text-blue"
                }`}
              >
                {h.type === "earn" ? "+" : "−"}€{h.amount}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
