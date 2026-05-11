import { useMemo, useState } from "react";
import { TRIVIA } from "../data/trivia.js";
import { usePlayer } from "../state/PlayerContext.jsx";
import { SectionTitle } from "../components/SectionTitle.jsx";
import { Card } from "../components/Card.jsx";
import { Tag } from "../components/Tag.jsx";
import { PrimaryButton } from "../components/Button.jsx";

// Earn / Trivia — PRD §6.6.
// One question at a time. Reward + XP shown up front. The question pool rotates
// so the same question doesn't appear twice within 20 attempts (acceptance criterion).
export function Earn() {
  const { grantTriviaReward } = usePlayer();

  // Maintain a shuffled queue and a recent-history ring buffer.
  // When the queue empties we reshuffle, excluding the last 20 seen.
  const [queue, setQueue] = useState(() => shuffle(TRIVIA.map((_, i) => i)));
  const [seen, setSeen] = useState([]); // ring of recent indices
  const [idx, setIdx] = useState(queue[0]);
  const [answer, setAnswer] = useState(null);
  const [streak, setStreak] = useState(5);          // cosmetic — PRD §6.6
  const [earnedToday, setEarnedToday] = useState(350);

  const t = TRIVIA[idx];
  const correct = useMemo(() => answer !== null && answer === t.correct, [answer, t]);

  const submit = (chosen) => {
    setAnswer(chosen);
    if (chosen === t.correct) {
      grantTriviaReward({ reward: t.reward, xp: t.xp, source: `Trivia: ${shortQ(t.q)}` });
      setEarnedToday((n) => n + t.reward);
    }
  };

  const next = () => {
    setAnswer(null);
    const newSeen = [idx, ...seen].slice(0, 20);
    setSeen(newSeen);

    let nextQueue = queue.slice(1);
    if (nextQueue.length === 0) {
      // Reshuffle, excluding anything in the recent window if possible.
      const fresh = TRIVIA
        .map((_, i) => i)
        .filter((i) => !newSeen.includes(i));
      nextQueue = shuffle(fresh.length > 0 ? fresh : TRIVIA.map((_, i) => i));
    }
    setQueue(nextQueue);
    setIdx(nextQueue[0]);
  };

  return (
    <div>
      <SectionTitle
        title="Earn Money"
        sub="Answer financial trivia to earn cash and XP for your account."
      />

      <Card padding="p-5" className="mb-4">
        <div className="flex justify-between items-center mb-3.5">
          <Tag tone="gold">+€{t.reward} reward</Tag>
          <Tag tone="purple">+{t.xp} XP</Tag>
        </div>

        <h3 className="text-ink text-[17px] font-medium leading-snug m-0 mb-[18px]">
          {t.q}
        </h3>

        <div className="flex flex-col gap-2">
          {t.opts.map((opt, i) => {
            const isAnswered = answer !== null;
            const isCorrect = i === t.correct;
            const isWrongChoice = isAnswered && i === answer && i !== t.correct;

            let style = "bg-surface border-line text-body";
            if (isAnswered && isCorrect) style = "bg-green/15 border-green text-green";
            else if (isWrongChoice) style = "bg-red/15 border-red text-red";

            return (
              <button
                key={i}
                disabled={isAnswered}
                onClick={() => submit(i)}
                className={
                  `border rounded-[10px] px-4 py-3 text-left text-sm transition-colors ${
                    isAnswered ? "cursor-default" : "cursor-pointer hover:border-line-hi"
                  } ${style}`
                }
                style={
                  isAnswered && isCorrect
                    ? { background: "rgba(46,204,113,0.10)", borderColor: "#2ecc71", color: "#2ecc71" }
                    : isWrongChoice
                    ? { background: "rgba(231,76,60,0.10)", borderColor: "#e74c3c", color: "#e74c3c" }
                    : undefined
                }
              >
                <span className="text-mute text-xs mr-2 font-mono">
                  {String.fromCharCode(65 + i)}
                </span>
                {opt}
              </button>
            );
          })}
        </div>

        {answer !== null && (
          <div className="mt-4">
            <div
              className={`text-base font-semibold mb-2 text-center ${
                correct ? "text-green" : "text-red"
              }`}
            >
              {correct
                ? `✓ Correct! +€${t.reward} earned`
                : "✗ Wrong answer. No reward this time."}
            </div>
            {t.explain && (
              <div className="bg-surface border border-line rounded-[10px] p-3 mb-3">
                <div className="eyebrow mb-1">WHY</div>
                <p className="text-body text-[13px] leading-relaxed m-0">
                  {t.explain}
                </p>
              </div>
            )}
            <div className="text-center">
              <PrimaryButton onClick={next}>Next Question →</PrimaryButton>
            </div>
          </div>
        )}
      </Card>

      <div className="grid grid-cols-2 gap-2.5">
        <Card padding="p-3.5" className="text-center">
          <div className="text-mute text-[10px] font-mono tracking-[0.08em]">
            EARNED TODAY
          </div>
          <div className="text-green text-xl font-bold font-mono mt-1">
            €{earnedToday}
          </div>
        </Card>
        <Card padding="p-3.5" className="text-center">
          <div className="text-mute text-[10px] font-mono tracking-[0.08em]">
            STREAK
          </div>
          <div className="text-gold text-xl font-bold font-mono mt-1">
            🔥 {streak} days
          </div>
        </Card>
      </div>
    </div>
  );
}

// Fisher-Yates, immutable form.
function shuffle(xs) {
  const a = [...xs];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// Compress the question for the activity feed label.
function shortQ(q) {
  return q.length > 40 ? q.slice(0, 40).replace(/[?!.]*$/, "") + "…" : q;
}
