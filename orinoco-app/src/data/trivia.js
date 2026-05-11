// Editorial trivia bank for the Earn screen (PRD §6.6).
// MVP ships with a static pool — personalisation moves to Phase 2.
export const TRIVIA = [
  {
    q: "What does 'HODL' originally come from?",
    opts: [
      "A typo of 'hold'",
      "A trading strategy",
      "An acronym for 'Hold On for Dear Life'",
      "A blockchain protocol",
    ],
    correct: 0,
    xp: 50,
    reward: 200,
    explain:
      "It started as a typo in a 2013 Bitcoin forum post by a user named GameKyuubi. The backronym 'Hold On for Dear Life' came later as a joke.",
  },
  {
    q: "What is a stablecoin?",
    opts: [
      "A coin that never changes price",
      "A crypto pegged to a real-world asset",
      "The oldest cryptocurrency",
      "A coin backed by gold only",
    ],
    correct: 1,
    xp: 40,
    reward: 150,
    explain:
      "Stablecoins are pegged to assets like the US dollar (USDC, USDT) or commodities. They're used as safe-harbour exposure inside a portfolio.",
  },
  {
    q: "What does diversification mean in investing?",
    opts: [
      "Buying only one strong asset",
      "Spreading investments across different assets",
      "Selling everything at once",
      "Investing only in stablecoins",
    ],
    correct: 1,
    xp: 60,
    reward: 250,
    explain:
      "Diversification reduces idiosyncratic risk — when one asset drops, others may not, so the portfolio's overall variance is lower than any single holding.",
  },
  {
    q: "What is a blockchain?",
    opts: [
      "A type of cryptocurrency",
      "A centralized database",
      "A distributed ledger of transactions",
      "An app for trading",
    ],
    correct: 2,
    xp: 40,
    reward: 150,
    explain:
      "A blockchain is a distributed ledger replicated across many nodes. No single party controls it, which is what gives it censorship resistance.",
  },
  {
    q: "What happens during a Bitcoin halving?",
    opts: [
      "Bitcoin price is cut in half",
      "Mining rewards are reduced by 50%",
      "Half of all Bitcoin is destroyed",
      "Transaction fees double",
    ],
    correct: 1,
    xp: 70,
    reward: 300,
    explain:
      "Roughly every four years the block reward halves. It's the schedule that makes Bitcoin disinflationary — total supply is capped at 21 million.",
  },
  {
    q: "What is market capitalization?",
    opts: [
      "The maximum price of a coin",
      "Total value = price × supply",
      "The amount of money in your wallet",
      "Government regulation amount",
    ],
    correct: 1,
    xp: 50,
    reward: 200,
    explain:
      "Market cap = current price × circulating supply. It's the headline metric for sizing a coin against the broader market.",
  },
  {
    q: "Why might a fund manager hold stablecoins?",
    opts: [
      "They always go up",
      "To reduce volatility risk",
      "Because they are the cheapest",
      "Stablecoins have the best technology",
    ],
    correct: 1,
    xp: 60,
    reward: 250,
    explain:
      "Stablecoins act as portfolio ballast — they don't move when the rest of the market does, so the fund can survive drawdowns and rebalance opportunistically.",
  },
  {
    q: "What is an ETF?",
    opts: [
      "Electronic Token Fund",
      "Exchange-Traded Fund",
      "Encrypted Transfer Fee",
      "External Trading Feature",
    ],
    correct: 1,
    xp: 50,
    reward: 200,
    explain:
      "An Exchange-Traded Fund holds a basket of assets and trades on a stock exchange like a single share. Spot Bitcoin ETFs launched in the US in 2024.",
  },
];
