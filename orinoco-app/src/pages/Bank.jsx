import { usePlayer } from "../state/PlayerContext.jsx";
import { CAREER_LADDER } from "../data/careerLadder.js";
import { SectionTitle } from "../components/SectionTitle.jsx";
import { Card } from "../components/Card.jsx";
import { Tag } from "../components/Tag.jsx";
import { PrimaryButton, SecondaryButton } from "../components/Button.jsx";

// Bank Account — PRD §6.5.
// Cash hero + job card + career ladder + monthly auto-invest plan.
export function Bank() {
  const { player } = usePlayer();
  const totalInvested = player.funds.reduce((s, f) => s + f.invested, 0);

  return (
    <div>
      <SectionTitle
        title="Bank Account"
        sub="Your cash reserves, income, and investment history."
      />

      {/* Balance hero */}
      <div
        className="rounded-[16px] px-5 py-6 border mb-4"
        style={{
          background: "linear-gradient(135deg, rgba(232,180,48,0.07), #101020)",
          borderColor: "rgba(232,180,48,0.25)",
        }}
      >
        <div className="text-gold text-[11px] font-mono tracking-wider2 mb-1.5">
          AVAILABLE BALANCE
        </div>
        <div className="text-[36px] font-bold text-ink font-mono">
          €{player.balance.toLocaleString()}
        </div>
        <div className="flex gap-4 mt-3">
          <div>
            <div className="text-mute text-[10px] font-mono">MONTHLY INCOME</div>
            <div className="text-green text-base font-semibold font-mono">
              +€{player.monthlyIncome}
            </div>
          </div>
          <div>
            <div className="text-mute text-[10px] font-mono">TOTAL INVESTED</div>
            <div className="text-blue text-base font-semibold font-mono">
              €{totalInvested.toLocaleString()}
            </div>
          </div>
        </div>
      </div>

      {/* Job card + career ladder */}
      <Card padding="p-[18px]" className="mb-4">
        <div className="flex justify-between items-center mb-2.5">
          <div>
            <div className="eyebrow">YOUR JOB</div>
            <div className="text-ink text-base font-semibold mt-0.5">
              {player.job}
            </div>
          </div>
          <Tag tone="green">Active</Tag>
        </div>
        <div className="bg-surface rounded-lg px-3 py-2.5 border border-line">
          <div className="text-mute text-xs leading-relaxed">
            Earn €{player.monthlyIncome}/month. Upgrade your job by levelling
            up through trivia and fund management achievements.
          </div>
        </div>

        <div className="mt-3">
          <div className="text-mute text-[10px] font-mono tracking-[0.08em] mb-1.5">
            CAREER PATH
          </div>
          {CAREER_LADDER.map((tier, i) => {
            const unlocked = player.level >= tier.level;
            return (
              <div
                key={tier.title}
                className={
                  `flex items-center gap-2.5 py-2 ` +
                  (i < CAREER_LADDER.length - 1 ? "border-b border-line " : "") +
                  (unlocked ? "" : "opacity-40")
                }
              >
                <span
                  className={`text-sm w-5 text-center ${
                    unlocked ? "text-gold" : "text-mute"
                  }`}
                >
                  {unlocked ? "✓" : "🔒"}
                </span>
                <span
                  className={`text-[13px] flex-1 ${
                    unlocked ? "text-body" : "text-mute"
                  }`}
                >
                  {tier.title}
                </span>
                <span className="text-green text-xs font-mono">
                  €{tier.salary.toLocaleString()}/mo
                </span>
                <span className="text-mute text-[10px] font-mono">
                  Lvl {tier.level}
                </span>
              </div>
            );
          })}
        </div>
      </Card>

      {/* Auto-invest plan */}
      <Card padding="p-[18px]">
        <div className="text-mute text-[10px] font-mono tracking-eyebrow mb-2.5">
          MONTHLY INVESTMENT PLAN
        </div>
        <div className="flex justify-between items-center mb-3">
          <span className="text-body text-sm">
            Auto-invest to &ldquo;
            {player.funds[0]?.name ?? "—"}&rdquo;
          </span>
          <span className="text-gold text-[15px] font-semibold font-mono">
            €400/mo
          </span>
        </div>
        <div className="flex gap-2">
          <PrimaryButton className="flex-1 px-3 py-2.5 text-[13px]">
            Invest Now
          </PrimaryButton>
          <SecondaryButton className="flex-1 px-3 py-2.5 text-[13px]">
            Edit Plan
          </SecondaryButton>
        </div>
      </Card>
    </div>
  );
}
