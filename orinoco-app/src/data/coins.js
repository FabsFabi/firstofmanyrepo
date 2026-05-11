// MVP coin universe (top 20 by market cap per PRD §5/§6.2).
// MOCK DATA — real prices come from CoinGecko at runtime once the data layer is wired (PRD §8.2).
// Hold Score values are placeholders until the algorithm is defined (PRD §13 open question).
export const COINS = [
  { id: "btc",  name: "Bitcoin",   sym: "BTC",   chain: "Bitcoin",     created: "2009", price: 67842, change: 2.4,  mcap: "1.33T", hold: 92, color: "#f7931a", desc: "The original cryptocurrency. Digital gold and store of value." },
  { id: "eth",  name: "Ethereum",  sym: "ETH",   chain: "Ethereum",    created: "2015", price: 3521,  change: -0.8, mcap: "423B",  hold: 88, color: "#627eea", desc: "Smart contract platform. The backbone of DeFi and NFTs." },
  { id: "sol",  name: "Solana",    sym: "SOL",   chain: "Solana",      created: "2020", price: 178,   change: 5.2,  mcap: "82B",   hold: 72, color: "#9945ff", desc: "High-speed blockchain. Known for low fees and fast transactions." },
  { id: "ada",  name: "Cardano",   sym: "ADA",   chain: "Cardano",     created: "2017", price: 0.62,  change: 1.1,  mcap: "22B",   hold: 68, color: "#0033ad", desc: "Research-driven blockchain focused on sustainability and scalability." },
  { id: "dot",  name: "Polkadot",  sym: "DOT",   chain: "Polkadot",    created: "2020", price: 8.45,  change: -2.1, mcap: "12B",   hold: 65, color: "#e6007a", desc: "Multi-chain protocol connecting different blockchains together." },
  { id: "avax", name: "Avalanche", sym: "AVAX",  chain: "Avalanche",   created: "2020", price: 42.30, change: 3.7,  mcap: "17B",   hold: 70, color: "#e84142", desc: "Fast, low-cost platform for dApps and custom blockchain networks." },
  { id: "link", name: "Chainlink", sym: "LINK",  chain: "Ethereum",    created: "2017", price: 18.90, change: 0.5,  mcap: "11B",   hold: 78, color: "#2a5ada", desc: "Oracle network that connects smart contracts to real-world data." },
  { id: "matic",name: "Polygon",   sym: "POL",   chain: "Polygon",     created: "2017", price: 0.58,  change: -1.3, mcap: "5.8B",  hold: 62, color: "#8247e5", desc: "Layer 2 scaling solution making Ethereum faster and cheaper." },
  { id: "uni",  name: "Uniswap",   sym: "UNI",   chain: "Ethereum",    created: "2020", price: 12.40, change: 4.1,  mcap: "7.4B",  hold: 71, color: "#ff007a", desc: "The largest decentralized exchange. Trade tokens without intermediaries." },
  { id: "atom", name: "Cosmos",    sym: "ATOM",  chain: "Cosmos",      created: "2019", price: 9.80,  change: 1.8,  mcap: "3.8B",  hold: 64, color: "#2e3148", desc: "Internet of blockchains. Enables communication between different chains." },
  { id: "usdc", name: "USD Coin",  sym: "USDC",  chain: "Multi-chain", created: "2018", price: 1.00,  change: 0.0,  mcap: "33B",   hold: 98, color: "#2775ca", desc: "Stablecoin pegged to the US dollar. Safe harbor during volatility." },
  { id: "arb",  name: "Arbitrum",  sym: "ARB",   chain: "Arbitrum",    created: "2023", price: 1.24,  change: 6.3,  mcap: "5.1B",  hold: 58, color: "#28a0f0", desc: "Leading Ethereum Layer 2 with fast and cheap transactions." },
];

export const STABLECOIN_IDS = new Set(["usdc"]);

export function findCoin(id) {
  return COINS.find((c) => c.id === id);
}

// Format coin prices the way the prototype did:
// - >=1 → "€67,842"
// - <1  → "€0.62" (no thousands grouping needed)
export function formatPrice(price) {
  if (price >= 1) return `€${price.toLocaleString()}`;
  return `€${price}`;
}
