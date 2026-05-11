import { useMemo, useState } from "react";
import { formatPrice, STABLECOIN_IDS } from "../data/coins.js";
import { COUNTRIES } from "../data/countries.js";
import { usePlayer } from "../state/PlayerContext.jsx";
import { useCoins } from "../hooks/useCoins.js";
import { GOD_MODE } from "../lib/supabase.js";
import { SectionTitle } from "../components/SectionTitle.jsx";
import { Card } from "../components/Card.jsx";
import { Tag } from "../components/Tag.jsx";
import { PrimaryButton, BackLink } from "../components/Button.jsx";

const MIN_FUND_SIZE = 100;
const DEFAULT_FUND_SIZE = 1000;

// Balanced-mode rule checklist per PRD §6.3 Step 2.
const BALANCED_RULES = [
  { id: "five-assets",      label: "Minimum 5 different assets",  check: (a) => a.assetCount >= 5 },
  { id: "max-forty",        label: "No single asset > 40%",       check: (a) => a.maxPct <= 40 },
  { id: "stable-fifteen",   label: "At least 15% in stablecoins", check: (a) => a.stablePct >= 15 },
  { id: "three-chains",     label: "Assets from 3+ blockchains",  check: (a) => a.chainCount >= 3 },
  { id: "sums-100",         label: "Total allocation = 100%",     check: (a) => a.totalPct === 100 },
];

// Create Fund — PRD §6.3.
// 3-step funnel: jurisdiction → strategy → allocation.
// In Balanced mode the Launch button is disabled until all five rules are green.
// In Aggressive mode the player can launch with anything, but we ask for confirmation first.
export function CreateFund({ onNavigate }) {
  const { player, launchFund } = usePlayer();
  const { coins } = useCoins();
  const [country, setCountry] = useState(null);
  const [mode, setMode] = useState(null);            // "balanced" | "aggressive"
  const [name, setName] = useState("");
  const [allocations, setAllocations] = useState({}); // { [coinId]: pctNumber }
  const [fundSize, setFundSize] = useState(DEFAULT_FUND_SIZE);
  const [confirming, setConfirming] = useState(false);

  // ── Step 1 — Jurisdiction ─────────────────────────────────────
  if (!country) {
    return (
      <div>
        <SectionTitle
          title="Create a Fund"
          sub="First, choose where to register your fund."
        />
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5">
          {COUNTRIES.map((c) => {
            // PRD §5 hard-blocks non-LU jurisdictions at MVP; GOD_MODE QA seed
            // bypasses the gate so every tile is selectable for testing.
            const locked = !c.unlocked && !GOD_MODE;
            return (
              <button
                key={c.code}
                disabled={locked}
                onClick={() => !locked && setCountry(c)}
                className={
                  "bg-card border border-line rounded-[14px] p-4 flex gap-3.5 items-start text-left w-full transition-colors " +
                  (locked
                    ? "opacity-60 cursor-not-allowed"
                    : "cursor-pointer hover:border-line-hi")
                }
              >
                <div className="text-[32px] leading-none shrink-0">{c.flag}</div>
                <div className="flex-1">
                  <div className="flex justify-between items-center mb-1">
                    <span className="text-ink text-[15px] font-semibold">
                      {c.name}{" "}
                      {locked && (
                        <span className="text-mute text-[11px] font-mono ml-1">
                          🔒 Lvl {c.unlockLevel}
                        </span>
                      )}
                    </span>
                    <Tag
                      tone={
                        c.difficulty === "Easy"
                          ? "green"
                          : c.difficulty === "Medium"
                          ? "gold"
                          : "red"
                      }
                    >
                      {c.difficulty}
                    </Tag>
                  </div>
                  <p className="text-mute text-[13px] my-0 mb-2 leading-snug">
                    {c.desc}
                  </p>
                  <div className="flex gap-1.5 flex-wrap">
                    <Tag tone="blue">Tax: {c.tax}</Tag>
                    <Tag tone="purple">{c.regulation}</Tag>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  // ── Step 2 — Strategy ─────────────────────────────────────────
  if (!mode) {
    return (
      <div>
        <BackLink onClick={() => setCountry(null)}>← Change country</BackLink>

        <div
          className="rounded-[14px] p-5 border mb-5 text-center"
          style={{
            background: "linear-gradient(135deg, rgba(232,180,48,0.12), #101020)",
            borderColor: "rgba(232,180,48,0.30)",
          }}
        >
          <div className="text-[40px] mb-2">{country.flag}</div>
          <h3 className="text-ink text-lg m-0 mb-1">{country.name}</h3>
          <span className="text-mute text-[13px]">{country.regulation}</span>
        </div>

        <SectionTitle title="Choose your strategy" />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <button
            onClick={() => setMode("balanced")}
            className="bg-card border rounded-[14px] p-4 text-left cursor-pointer transition-colors hover:border-line-hi"
            style={{ borderColor: "rgba(46,204,113,0.30)" }}
          >
            <div className="flex items-center gap-2.5 mb-2.5">
              <span className="text-[22px]">🛡️</span>
              <div>
                <div className="text-green text-base font-bold">Balanced Fund</div>
                <div className="text-mute text-xs">Guided mode with checklist</div>
              </div>
            </div>
            <p className="text-mute text-[13px] leading-relaxed m-0">
              Follow a professional checklist: minimum 5 assets, max 40% in one
              coin, at least 15% stablecoins, diversified across 3+ blockchains.
              Learn the fundamentals of risk management.
            </p>
            <div className="mt-2.5 flex gap-1.5 flex-wrap">
              <Tag tone="green">✓ Guided</Tag>
              <Tag tone="green">✓ Lower risk</Tag>
              <Tag tone="green">✓ Recommended</Tag>
            </div>
          </button>

          <button
            onClick={() => setMode("aggressive")}
            className="bg-card border rounded-[14px] p-4 text-left cursor-pointer transition-colors hover:border-line-hi"
            style={{ borderColor: "rgba(231,76,60,0.30)" }}
          >
            <div className="flex items-center gap-2.5 mb-2.5">
              <span className="text-[22px]">🔥</span>
              <div>
                <div className="text-red text-base font-bold">Aggressive Fund</div>
                <div className="text-mute text-xs">Free mode, no guardrails</div>
              </div>
            </div>
            <p className="text-mute text-[13px] leading-relaxed m-0">
              No rules. Allocate however you want. Go 100% on one coin if you
              dare. High risk, high reward — but also high learning when things
              go wrong.
            </p>
            <div className="mt-2.5 flex gap-1.5 flex-wrap">
              <Tag tone="red">⚡ Unrestricted</Tag>
              <Tag tone="red">⚡ Higher risk</Tag>
              <Tag tone="orange">⚠ Advanced</Tag>
            </div>
          </button>
        </div>
      </div>
    );
  }

  // ── Step 3 — Allocation ───────────────────────────────────────
  // Build live validation against the rule checklist.
  return (
    <AllocationStep
      coins={coins}
      country={country}
      mode={mode}
      name={name}
      onNameChange={setName}
      allocations={allocations}
      onAllocationsChange={setAllocations}
      fundSize={fundSize}
      onFundSizeChange={setFundSize}
      balance={player?.balance ?? 0}
      onBack={() => setMode(null)}
      onLaunch={(args) =>
        launch({
          player,
          launchFund,
          country,
          mode,
          name,
          allocations,
          fundSize,
          coins,
          onNavigate,
          ...args,
        })
      }
      confirming={confirming}
      onConfirm={setConfirming}
    />
  );
}

function AllocationStep({
  coins,
  country,
  mode,
  name,
  onNameChange,
  allocations,
  onAllocationsChange,
  fundSize,
  onFundSizeChange,
  balance,
  onBack,
  onLaunch,
  confirming,
  onConfirm,
}) {
  const analysis = useMemo(
    () => analyseAllocations(allocations, coins),
    [allocations, coins],
  );
  const rulesMet = BALANCED_RULES.map((r) => ({ ...r, met: r.check(analysis) }));
  const allRulesMet = rulesMet.every((r) => r.met);

  const sizeIssue =
    fundSize < MIN_FUND_SIZE
      ? `Minimum fund size is €${MIN_FUND_SIZE}.`
      : fundSize > balance
      ? `You only have €${Math.floor(balance).toLocaleString()} available.`
      : null;

  const canLaunch =
    name.trim().length > 0 &&
    analysis.assetCount > 0 &&
    analysis.totalPct === 100 &&
    !sizeIssue &&
    (mode === "aggressive" || allRulesMet);

  const updatePct = (coinId, raw) => {
    const cleaned = raw === "" ? 0 : Math.max(0, Math.min(100, Number(raw)));
    onAllocationsChange({ ...allocations, [coinId]: cleaned });
  };

  const updateFundSize = (raw) => {
    if (raw === "") return onFundSizeChange(0);
    const n = Math.max(0, Math.floor(Number(raw)));
    onFundSizeChange(Number.isFinite(n) ? n : 0);
  };

  return (
    <div>
      <BackLink onClick={onBack}>← Change strategy</BackLink>

      <Card padding="p-5" className="mb-4">
        <div className="flex justify-between items-center mb-3">
          <div>
            <span className="text-ink text-base font-semibold">
              New {mode === "balanced" ? "Balanced" : "Aggressive"} Fund
            </span>
            <span className="text-mute text-xs ml-2">
              {country.flag} {country.code}
            </span>
          </div>
          <Tag tone={mode === "balanced" ? "green" : "red"}>{mode}</Tag>
        </div>

        <input
          value={name}
          onChange={(e) => onNameChange(e.target.value)}
          placeholder="Name your fund..."
          className={
            "w-full box-border bg-surface border border-line rounded-lg " +
            "px-3.5 py-3 text-ink text-sm outline-none mb-4 " +
            "focus:border-line-hi"
          }
        />

        {mode === "balanced" && (
          <div
            className="bg-surface rounded-[10px] p-3.5 mb-4 border"
            style={{ borderColor: "rgba(46,204,113,0.20)" }}
          >
            <div className="text-green text-[11px] font-mono tracking-eyebrow mb-2">
              BALANCED FUND CHECKLIST
            </div>
            {rulesMet.map((r) => (
              <div
                key={r.id}
                className={`flex items-center gap-2 mb-1.5 last:mb-0 ${
                  r.met ? "text-green" : "text-mute"
                }`}
              >
                <span className="text-sm">{r.met ? "✓" : "○"}</span>
                <span className="text-[13px]">{r.label}</span>
              </div>
            ))}
          </div>
        )}

        {/* Fund size */}
        <div className="bg-surface border border-line rounded-[10px] px-3.5 py-3 mb-4">
          <div className="flex justify-between items-baseline mb-1.5">
            <span className="eyebrow">FUND SIZE</span>
            <span className="text-mute text-[11px] font-mono">
              Available: €{Math.floor(balance).toLocaleString()}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-gold text-lg font-mono">€</span>
            <input
              type="number"
              inputMode="numeric"
              min={0}
              step={50}
              value={fundSize === 0 ? "" : fundSize}
              onChange={(e) => updateFundSize(e.target.value)}
              className="flex-1 bg-card border border-line rounded-md px-3 py-2 text-ink text-[15px] font-mono outline-none focus:border-line-hi"
              placeholder={String(DEFAULT_FUND_SIZE)}
            />
          </div>
          {sizeIssue && (
            <div className="text-red text-[11px] mt-1.5">{sizeIssue}</div>
          )}
        </div>

        <div className="flex justify-between items-center mb-2.5">
          <div className="eyebrow">SELECT ASSETS & ALLOCATE</div>
          <div className="text-[11px] font-mono">
            <span
              className={
                analysis.totalPct === 100
                  ? "text-green"
                  : analysis.totalPct > 100
                  ? "text-red"
                  : "text-mute"
              }
            >
              {analysis.totalPct}%
            </span>
            <span className="text-mute"> / 100%</span>
          </div>
        </div>

        <div className="flex flex-col gap-1.5">
          {coins.map((c) => {
            const pct = allocations[c.id] ?? "";
            const euros = fundSize > 0 && pct ? Math.round((fundSize * pct) / 100) : null;
            return (
              <div
                key={c.id}
                className="flex items-center gap-2.5 bg-surface rounded-lg px-3 py-2.5 border border-line"
              >
                <div
                  className="w-7 h-7 rounded-lg flex items-center justify-center text-[10px] font-extrabold font-mono shrink-0"
                  style={{ background: `${c.color}20`, color: c.color }}
                >
                  {c.sym.slice(0, 2)}
                </div>
                <span className="text-body text-[13px] flex-1">{c.sym}</span>
                <span className="text-mute text-[11px] font-mono">
                  {formatPrice(c.price)}
                </span>
                {euros !== null && (
                  <span className="text-gold text-[11px] font-mono w-16 text-right">
                    €{euros.toLocaleString()}
                  </span>
                )}
                <input
                  type="number"
                  inputMode="numeric"
                  min={0}
                  max={100}
                  value={pct === 0 ? "" : pct}
                  onChange={(e) => updatePct(c.id, e.target.value)}
                  placeholder="%"
                  className={
                    "w-14 bg-card border border-line rounded-md " +
                    "px-2 py-1.5 text-gold text-[13px] font-mono text-right outline-none " +
                    "focus:border-line-hi"
                  }
                />
              </div>
            );
          })}
        </div>

        {/* Launch */}
        {!confirming && (
          <PrimaryButton
            disabled={!canLaunch}
            onClick={() => {
              if (mode === "aggressive") onConfirm(true);
              else onLaunch({ rulesSatisfied: rulesMet.filter((r) => r.met).length });
            }}
            className="w-full mt-4 text-[15px]"
          >
            Launch Fund 🚀
          </PrimaryButton>
        )}

        {confirming && (
          <div
            className="mt-4 rounded-[10px] p-4 border"
            style={{
              background: "rgba(231,76,60,0.08)",
              borderColor: "rgba(231,76,60,0.40)",
            }}
          >
            <div className="text-red text-sm font-semibold mb-2">
              ⚠ Aggressive mode — uncapped risk
            </div>
            <p className="text-body text-[13px] leading-relaxed mb-3">
              No diversification rules. You could lose more than a Balanced fund.
              Continue?
            </p>
            <div className="flex gap-2">
              <PrimaryButton
                className="flex-1 text-[13px] px-3 py-2.5"
                onClick={() => {
                  onConfirm(false);
                  onLaunch({ rulesSatisfied: 0 });
                }}
              >
                Yes, launch
              </PrimaryButton>
              <button
                onClick={() => onConfirm(false)}
                className="flex-1 bg-transparent border border-line text-mute rounded-[10px] px-3 py-2.5 text-[13px] cursor-pointer hover:text-body"
              >
                Cancel
              </button>
            </div>
          </div>
        )}
      </Card>
    </div>
  );
}

// Compute everything the rule checks need from the allocation map.
// Takes the (potentially live) coin list so the chain lookup matches whatever
// the UI is showing — stablecoin detection still goes through STABLECOIN_IDS.
function analyseAllocations(allocations, coins) {
  const entries = Object.entries(allocations).filter(([, pct]) => pct > 0);
  const totalPct = entries.reduce((s, [, p]) => s + p, 0);
  const maxPct = entries.reduce((m, [, p]) => Math.max(m, p), 0);
  const stablePct = entries
    .filter(([id]) => STABLECOIN_IDS.has(id))
    .reduce((s, [, p]) => s + p, 0);
  const chains = new Set(
    entries
      .map(([id]) => coins.find((c) => c.id === id)?.chain)
      .filter(Boolean),
  );
  return {
    assetCount: entries.length,
    totalPct,
    maxPct,
    stablePct,
    chainCount: chains.size,
  };
}

// Materialise the fund into player state per PRD §6.3 acceptance criteria.
// XP: +50 base, +20 per rule satisfied beyond minimum, +100 for first-ever fund.
// Each holding carries `priceAtPurchase` — the live price at the moment of
// launch — so future P&L computations have an honest baseline rather than the
// static price baked into src/data/coins.js.
function launch({
  player,
  launchFund,
  country,
  mode,
  name,
  allocations,
  fundSize,
  coins,
  onNavigate,
  rulesSatisfied,
}) {
  const entries = Object.entries(allocations).filter(([, pct]) => pct > 0);
  if ((player?.balance ?? 0) < fundSize) return;

  const xpGain =
    50 + 20 * Math.max(0, rulesSatisfied - 1) + (player.funds.length === 0 ? 100 : 0);

  launchFund({
    name: name.trim(),
    country: country.code,
    type: mode,
    coins: entries.map(([id, pct]) => ({
      id,
      pct,
      priceAtPurchase: coins.find((c) => c.id === id)?.price ?? null,
    })),
    invested: fundSize,
    xpGain,
  });

  onNavigate("funds");
}
