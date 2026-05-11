import { useState, useEffect, useRef } from "react";

// ─── DESIGN TOKENS ───
const T = {
  bg: "#06060e",
  surface: "#0c0c18",
  card: "#101020",
  cardHover: "#161630",
  border: "#1e1e3a",
  borderActive: "#e8b430",
  gold: "#e8b430",
  goldDim: "#c49a20",
  goldGlow: "rgba(232,180,48,0.12)",
  green: "#2ecc71",
  greenDim: "#1a7a42",
  greenGlow: "rgba(46,204,113,0.1)",
  red: "#e74c3c",
  redGlow: "rgba(231,76,60,0.1)",
  blue: "#3498db",
  purple: "#9b59b6",
  orange: "#e67e22",
  cyan: "#1abc9c",
  text: "#d8d5ce",
  dim: "#6a6880",
  white: "#f0efe8",
  font: "'Avenir Next','Segoe UI','Helvetica Neue',sans-serif",
  mono: "'SF Mono','Fira Code','Consolas',monospace",
};

// ─── MOCK DATA ───
const COINS = [
  { id:"btc", name:"Bitcoin", sym:"BTC", chain:"Bitcoin", created:"2009", price:67842, change:2.4, mcap:"1.33T", hold:92, color:"#f7931a", desc:"The original cryptocurrency. Digital gold and store of value." },
  { id:"eth", name:"Ethereum", sym:"ETH", chain:"Ethereum", created:"2015", price:3521, change:-0.8, mcap:"423B", hold:88, color:"#627eea", desc:"Smart contract platform. The backbone of DeFi and NFTs." },
  { id:"sol", name:"Solana", sym:"SOL", chain:"Solana", created:"2020", price:178, change:5.2, mcap:"82B", hold:72, color:"#9945ff", desc:"High-speed blockchain. Known for low fees and fast transactions." },
  { id:"ada", name:"Cardano", sym:"ADA", chain:"Cardano", created:"2017", price:0.62, change:1.1, mcap:"22B", hold:68, color:"#0033ad", desc:"Research-driven blockchain focused on sustainability and scalability." },
  { id:"dot", name:"Polkadot", sym:"DOT", chain:"Polkadot", created:"2020", price:8.45, change:-2.1, mcap:"12B", hold:65, color:"#e6007a", desc:"Multi-chain protocol connecting different blockchains together." },
  { id:"avax", name:"Avalanche", sym:"AVAX", chain:"Avalanche", created:"2020", price:42.30, change:3.7, mcap:"17B", hold:70, color:"#e84142", desc:"Fast, low-cost platform for dApps and custom blockchain networks." },
  { id:"link", name:"Chainlink", sym:"LINK", chain:"Ethereum", created:"2017", price:18.90, change:0.5, mcap:"11B", hold:78, color:"#2a5ada", desc:"Oracle network that connects smart contracts to real-world data." },
  { id:"matic", name:"Polygon", sym:"POL", chain:"Polygon", created:"2017", price:0.58, change:-1.3, mcap:"5.8B", hold:62, color:"#8247e5", desc:"Layer 2 scaling solution making Ethereum faster and cheaper." },
  { id:"uni", name:"Uniswap", sym:"UNI", chain:"Ethereum", created:"2020", price:12.40, change:4.1, mcap:"7.4B", hold:71, color:"#ff007a", desc:"The largest decentralized exchange. Trade tokens without intermediaries." },
  { id:"atom", name:"Cosmos", sym:"ATOM", chain:"Cosmos", created:"2019", price:9.80, change:1.8, mcap:"3.8B", hold:64, color:"#2e3148", desc:"Internet of blockchains. Enables communication between different chains." },
  { id:"usdc", name:"USD Coin", sym:"USDC", chain:"Multi-chain", created:"2018", price:1.00, change:0.0, mcap:"33B", hold:98, color:"#2775ca", desc:"Stablecoin pegged to the US dollar. Safe harbor during volatility." },
  { id:"arb", name:"Arbitrum", sym:"ARB", chain:"Arbitrum", created:"2023", price:1.24, change:6.3, mcap:"5.1B", hold:58, color:"#28a0f0", desc:"Leading Ethereum Layer 2 with fast and cheap transactions." },
];

// Jurisdictions per PRD §6.3 Step 1.
// Only Luxembourg is selectable at MVP; the rest are visible-but-locked behind
// player level (PRD §5 out-of-scope for Phase 1, unlocks in Phase 2).
const COUNTRIES = [
  { code:"LU", name:"Luxembourg",    flag:"🇱🇺", tax:"Low",    regulation:"MiCA Compliant", difficulty:"Medium", desc:"EU financial hub. Strong regulation, crypto-friendly.",        fundTypes:["UCITS","RAIF","SIF"],         unlocked:true,  unlockLevel:1 },
  { code:"SG", name:"Singapore",     flag:"🇸🇬", tax:"None",   regulation:"MAS Licensed",   difficulty:"Easy",   desc:"Asian fintech hub. Progressive crypto policies.",            fundTypes:["VCC","LP Fund"],             unlocked:false, unlockLevel:4 },
  { code:"AE", name:"UAE (Dubai)",   flag:"🇦🇪", tax:"None",   regulation:"VARA Regulated", difficulty:"Easy",   desc:"Crypto-forward jurisdiction. Zero tax on gains.",            fundTypes:["Free Zone Fund","SPV"],      unlocked:false, unlockLevel:4 },
  { code:"CH", name:"Switzerland",   flag:"🇨🇭", tax:"Low",    regulation:"FINMA Regulated",difficulty:"Medium", desc:"Crypto Valley. Pioneer in blockchain regulation.",           fundTypes:["FCP","SICAV"],               unlocked:false, unlockLevel:5 },
  { code:"DE", name:"Germany",       flag:"🇩🇪", tax:"Medium", regulation:"BaFin + MiCA",   difficulty:"Hard",   desc:"Strict but clear rules. Tax-free after 1 year hold.",        fundTypes:["Spezialfonds","AIFM"],       unlocked:false, unlockLevel:7 },
  { code:"US", name:"United States", flag:"🇺🇸", tax:"High",   regulation:"SEC Regulated",  difficulty:"Hard",   desc:"Largest market. Complex regulatory landscape.",              fundTypes:["ETF","LLC Fund"],            unlocked:false, unlockLevel:8 },
];

const TRIVIA = [
  { q:"What does 'HODL' originally come from?", opts:["A typo of 'hold'","A trading strategy","An acronym for 'Hold On for Dear Life'","A blockchain protocol"], correct:0, xp:50, reward:200 },
  { q:"What is a stablecoin?", opts:["A coin that never changes price","A crypto pegged to a real-world asset","The oldest cryptocurrency","A coin backed by gold only"], correct:1, xp:40, reward:150 },
  { q:"What does diversification mean in investing?", opts:["Buying only one strong asset","Spreading investments across different assets","Selling everything at once","Investing only in stablecoins"], correct:1, xp:60, reward:250 },
  { q:"What is a blockchain?", opts:["A type of cryptocurrency","A centralized database","A distributed ledger of transactions","An app for trading"], correct:2, xp:40, reward:150 },
  { q:"What happens during a Bitcoin halving?", opts:["Bitcoin price is cut in half","Mining rewards are reduced by 50%","Half of all Bitcoin is destroyed","Transaction fees double"], correct:1, xp:70, reward:300 },
  { q:"What is market capitalization?", opts:["The maximum price of a coin","Total value = price × supply","The amount of money in your wallet","Government regulation amount"], correct:1, xp:50, reward:200 },
  { q:"Why might a fund manager hold stablecoins?", opts:["They always go up","To reduce volatility risk","Because they are the cheapest","Stablecoins have the best technology"], correct:1, xp:60, reward:250 },
  { q:"What is an ETF?", opts:["Electronic Token Fund","Exchange-Traded Fund","Encrypted Transfer Fee","External Trading Feature"], correct:1, xp:50, reward:200 },
];

// ─── NAVIGATION ───
const NAV_ITEMS = [
  { id:"dashboard", icon:"◈", label:"Home" },
  { id:"market", icon:"◉", label:"Market" },
  { id:"create", icon:"✦", label:"Create Fund" },
  { id:"funds", icon:"◆", label:"My Funds" },
  { id:"bank", icon:"◇", label:"Bank" },
  { id:"earn", icon:"★", label:"Earn" },
];

// ─── SPARKLINE COMPONENT ───
function Sparkline({ data, color, w = 80, h = 24 }) {
  const min = Math.min(...data);
  const max = Math.max(...data);
  const range = max - min || 1;
  const pts = data.map((v, i) => `${(i / (data.length - 1)) * w},${h - ((v - min) / range) * h}`).join(" ");
  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`}>
      <polyline points={pts} fill="none" stroke={color} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function genSparkline(base, change) {
  const d = [];
  let v = base * 0.95;
  for (let i = 0; i < 20; i++) {
    v += (Math.random() - 0.45) * base * 0.02 + (change > 0 ? base * 0.001 : -base * 0.001);
    d.push(v);
  }
  d.push(base);
  return d;
}

// ─── HOLD METER ───
function HoldMeter({ value, size = 36 }) {
  const r = (size - 4) / 2;
  const circ = 2 * Math.PI * r;
  const offset = circ - (value / 100) * circ;
  const color = value >= 80 ? T.green : value >= 60 ? T.gold : T.red;
  return (
    <svg width={size} height={size}>
      <circle cx={size/2} cy={size/2} r={r} fill="none" stroke={T.border} strokeWidth="3"/>
      <circle cx={size/2} cy={size/2} r={r} fill="none" stroke={color} strokeWidth="3"
        strokeDasharray={circ} strokeDashoffset={offset}
        transform={`rotate(-90 ${size/2} ${size/2})`} strokeLinecap="round"/>
      <text x={size/2} y={size/2+4} textAnchor="middle" fill={color}
        style={{fontSize:9,fontFamily:T.mono,fontWeight:700}}>{value}</text>
    </svg>
  );
}

// ─── MAIN APP ───
export default function Orinoco() {
  const [page, setPage] = useState("dashboard");
  const [player, setPlayer] = useState({
    name: "Player 1",
    level: 3,
    xp: 340,
    xpNext: 500,
    balance: 5000,
    monthlyIncome: 800,
    job: "Junior Analyst",
    funds: [
      { name: "My First Fund", country: "LU", type: "balanced", coins: [
        { id:"btc", pct:35 }, { id:"eth", pct:25 }, { id:"usdc", pct:20 }, { id:"sol", pct:10 }, { id:"link", pct:10 }
      ], invested: 2400, value: 2680, created: "2 weeks ago" },
    ],
    badges: ["First Fund", "Diversifier", "HODL 7 days"],
    history: [
      { type:"invest", amount:800, fund:"My First Fund", date:"Apr 1" },
      { type:"earn", amount:200, source:"Trivia: Blockchain basics", date:"Mar 28" },
      { type:"earn", amount:150, source:"Trivia: What is DeFi?", date:"Mar 25" },
      { type:"invest", amount:600, fund:"My First Fund", date:"Mar 15" },
    ]
  });
  const [selectedCoin, setSelectedCoin] = useState(null);
  const [selectedCountry, setSelectedCountry] = useState(null);
  const [fundMode, setFundMode] = useState(null); // "balanced" | "aggressive"
  const [triviaIdx, setTriviaIdx] = useState(0);
  const [triviaAnswer, setTriviaAnswer] = useState(null);
  const [triviaResult, setTriviaResult] = useState(null);
  // Create-Fund draft state. The prototype previously left these unwired —
  // the Launch button did nothing. Now they back the inputs, drive the live
  // Balanced rule checklist, and feed setPlayer on launch.
  const [newFundName, setNewFundName] = useState("");
  const [allocations, setAllocations] = useState({}); // {coinId: pct}
  const [fundSize, setFundSize] = useState(1000);
  const [confirming, setConfirming] = useState(false);
  const [fadeKey, setFadeKey] = useState(0);

  const resetDraft = () => {
    setNewFundName("");
    setAllocations({});
    setFundSize(1000);
    setConfirming(false);
  };

  const navigate = (p) => {
    setPage(p);
    setFadeKey(k => k + 1);
    setSelectedCoin(null);
    setSelectedCountry(null);
    setFundMode(null);
    resetDraft();
  };

  // Live analysis of the current allocation map — feeds both the Balanced
  // checklist (PRD §6.3 Step 2) and the launch button's enabled state.
  const allocEntries = Object.entries(allocations).filter(([, p]) => p > 0);
  const allocAnalysis = {
    assetCount: allocEntries.length,
    totalPct: allocEntries.reduce((s, [, p]) => s + p, 0),
    maxPct: allocEntries.reduce((m, [, p]) => Math.max(m, p), 0),
    stablePct: allocEntries.filter(([id]) => id === "usdc").reduce((s, [, p]) => s + p, 0),
    chainCount: new Set(allocEntries.map(([id]) => COINS.find(c => c.id === id)?.chain).filter(Boolean)).size,
  };
  const balancedRules = [
    { rule: "Minimum 5 different assets", met: allocAnalysis.assetCount >= 5 },
    { rule: "No single asset > 40%",      met: allocAnalysis.maxPct <= 40 && allocAnalysis.maxPct > 0 },
    { rule: "At least 15% in stablecoins",met: allocAnalysis.stablePct >= 15 },
    { rule: "Assets from 3+ blockchains", met: allocAnalysis.chainCount >= 3 },
    { rule: "Total allocation = 100%",    met: allocAnalysis.totalPct === 100 },
  ];
  const allRulesMet = balancedRules.every(r => r.met);
  const sizeIssue =
    fundSize < 100
      ? "Minimum fund size is €100."
      : fundSize > player.balance
      ? `You only have €${player.balance.toLocaleString()} available.`
      : null;
  const canLaunch =
    newFundName.trim().length > 0 &&
    allocAnalysis.assetCount > 0 &&
    allocAnalysis.totalPct === 100 &&
    !sizeIssue &&
    (fundMode === "aggressive" || allRulesMet);

  // Materialise the draft into player.funds and navigate to the funds tab.
  // XP per PRD §6.3: +50 base, +20 per rule satisfied beyond minimum, +100 for first fund.
  const launchDraft = () => {
    const rulesSatisfied = balancedRules.filter(r => r.met).length;
    const xpGain = 50 + 20 * Math.max(0, rulesSatisfied - 1) + (player.funds.length === 0 ? 100 : 0);
    const trimmed = newFundName.trim();
    setPlayer(p => ({
      ...p,
      balance: p.balance - fundSize,
      xp: p.xp + xpGain,
      funds: [
        ...p.funds,
        {
          name: trimmed,
          country: selectedCountry.code,
          type: fundMode,
          coins: allocEntries.map(([id, pct]) => ({ id, pct })),
          invested: fundSize,
          value: fundSize,
          created: "Just now",
        },
      ],
      history: [
        { type: "invest", amount: fundSize, fund: trimmed, date: "Today" },
        ...p.history,
      ].slice(0, 20),
    }));
    resetDraft();
    setFundMode(null);
    setSelectedCountry(null);
    setPage("funds");
    setFadeKey(k => k + 1);
  };

  const totalPortfolio = player.funds.reduce((s, f) => s + f.value, 0);
  const totalInvested = player.funds.reduce((s, f) => s + f.invested, 0);
  const totalReturn = totalInvested > 0 ? ((totalPortfolio - totalInvested) / totalInvested * 100).toFixed(1) : 0;

  // ─── STYLES ───
  const cardStyle = (hover) => ({
    background: T.card, border: `1px solid ${hover ? T.borderActive : T.border}`,
    borderRadius: 14, padding: "16px", transition: "all 0.2s ease", cursor: "pointer",
  });

  const tagStyle = (color) => ({
    display:"inline-block", padding:"3px 10px", borderRadius:6,
    background:`${color}18`, color:color, fontSize:11,
    fontFamily:T.mono, fontWeight:600, letterSpacing:"0.04em",
  });

  const btnPrimary = {
    background:`linear-gradient(135deg,${T.gold},${T.goldDim})`, color:T.bg,
    border:"none", borderRadius:10, padding:"12px 28px", fontSize:14,
    fontFamily:T.font, fontWeight:700, cursor:"pointer",
    boxShadow:`0 0 20px ${T.goldGlow}`, transition:"transform 0.15s",
  };

  const btnSecondary = {
    background:"none", border:`1px solid ${T.border}`, borderRadius:10,
    padding:"10px 22px", color:T.dim, fontSize:13, fontFamily:T.font,
    cursor:"pointer", transition:"all 0.2s",
  };

  const sectionTitle = (text, sub) => (
    <div style={{marginBottom:20}}>
      <h2 style={{fontSize:20,fontWeight:600,color:T.white,margin:0,letterSpacing:"-0.01em"}}>{text}</h2>
      {sub && <p style={{color:T.dim,fontSize:13,margin:"4px 0 0",letterSpacing:"0.02em"}}>{sub}</p>}
    </div>
  );

  // ─── RENDER PAGES ───
  const renderDashboard = () => (
    <div>
      {/* Level & XP bar */}
      <div style={{background:T.surface,borderRadius:14,padding:"18px 20px",marginBottom:16,border:`1px solid ${T.border}`}}>
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:10}}>
          <div>
            <span style={{color:T.gold,fontSize:12,fontFamily:T.mono,letterSpacing:"0.1em"}}>LEVEL {player.level}</span>
            <span style={{color:T.dim,fontSize:12,marginLeft:12}}>{player.job}</span>
          </div>
          <span style={{color:T.dim,fontSize:11,fontFamily:T.mono}}>{player.xp}/{player.xpNext} XP</span>
        </div>
        <div style={{height:6,background:T.border,borderRadius:3,overflow:"hidden"}}>
          <div style={{height:"100%",background:`linear-gradient(90deg,${T.gold},${T.green})`,width:`${(player.xp/player.xpNext)*100}%`,borderRadius:3,transition:"width 0.5s ease"}}/>
        </div>
      </div>

      {/* Portfolio overview */}
      <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:12,marginBottom:20}}>
        <div style={{background:T.card,borderRadius:14,padding:"18px",border:`1px solid ${T.border}`}}>
          <div style={{color:T.dim,fontSize:11,fontFamily:T.mono,letterSpacing:"0.1em",marginBottom:6}}>PORTFOLIO VALUE</div>
          <div style={{fontSize:28,fontWeight:700,color:T.white,fontFamily:T.mono}}>€{totalPortfolio.toLocaleString()}</div>
          <div style={{color:Number(totalReturn)>=0?T.green:T.red,fontSize:13,fontFamily:T.mono,marginTop:4}}>
            {Number(totalReturn)>=0?"+":""}{totalReturn}%
          </div>
        </div>
        <div style={{background:T.card,borderRadius:14,padding:"18px",border:`1px solid ${T.border}`}}>
          <div style={{color:T.dim,fontSize:11,fontFamily:T.mono,letterSpacing:"0.1em",marginBottom:6}}>AVAILABLE CASH</div>
          <div style={{fontSize:28,fontWeight:700,color:T.gold,fontFamily:T.mono}}>€{player.balance.toLocaleString()}</div>
          <div style={{color:T.dim,fontSize:13,marginTop:4}}>+€{player.monthlyIncome}/mo income</div>
        </div>
      </div>

      {/* Badges */}
      <div style={{marginBottom:20}}>
        <div style={{color:T.dim,fontSize:11,fontFamily:T.mono,letterSpacing:"0.1em",marginBottom:8}}>ACHIEVEMENTS</div>
        <div style={{display:"flex",gap:8,flexWrap:"wrap"}}>
          {player.badges.map((b,i) => (
            <span key={i} style={{...tagStyle(T.gold),fontSize:12}}>🏅 {b}</span>
          ))}
          <span style={{...tagStyle(T.dim),opacity:0.5,fontSize:12}}>🔒 Risk Manager</span>
          <span style={{...tagStyle(T.dim),opacity:0.5,fontSize:12}}>🔒 Multi-Fund</span>
        </div>
      </div>

      {/* Quick actions */}
      <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10,marginBottom:20}}>
        <button onClick={()=>navigate("earn")} style={{...cardStyle(false),textAlign:"center",border:`1px solid ${T.green}30`}}>
          <div style={{fontSize:24,marginBottom:6}}>★</div>
          <div style={{color:T.green,fontSize:13,fontWeight:600}}>Earn Money</div>
          <div style={{color:T.dim,fontSize:11,marginTop:2}}>Answer trivia to earn</div>
        </button>
        <button onClick={()=>navigate("create")} style={{...cardStyle(false),textAlign:"center",border:`1px solid ${T.gold}30`}}>
          <div style={{fontSize:24,marginBottom:6}}>✦</div>
          <div style={{color:T.gold,fontSize:13,fontWeight:600}}>Create Fund</div>
          <div style={{color:T.dim,fontSize:11,marginTop:2}}>Build your portfolio</div>
        </button>
      </div>

      {/* Recent activity */}
      {sectionTitle("Recent Activity")}
      <div style={{display:"flex",flexDirection:"column",gap:8}}>
        {player.history.map((h,i) => (
          <div key={i} style={{background:T.card,borderRadius:10,padding:"12px 14px",border:`1px solid ${T.border}`,display:"flex",justifyContent:"space-between",alignItems:"center"}}>
            <div>
              <div style={{color:T.text,fontSize:13}}>{h.source||h.fund}</div>
              <div style={{color:T.dim,fontSize:11,marginTop:2}}>{h.date}</div>
            </div>
            <div style={{color:h.type==="earn"?T.green:T.blue,fontSize:14,fontWeight:600,fontFamily:T.mono}}>
              {h.type==="earn"?"+":"−"}€{h.amount}
            </div>
          </div>
        ))}
      </div>
    </div>
  );

  // ─── MARKET ───
  const renderMarket = () => (
    <div>
      {selectedCoin ? renderCoinFiche(selectedCoin) : (
        <>
          {sectionTitle("Coin Market","Explore assets. Tap any coin to see its full fiche.")}
          <div style={{display:"flex",flexDirection:"column",gap:10}}>
            {COINS.map(c => {
              const spark = genSparkline(c.price, c.change);
              return (
                <button key={c.id} onClick={()=>setSelectedCoin(c)} style={{
                  ...cardStyle(false),display:"flex",alignItems:"center",gap:14,textAlign:"left",width:"100%",
                }}>
                  <div style={{
                    width:42,height:42,borderRadius:12,background:`${c.color}20`,
                    display:"flex",alignItems:"center",justifyContent:"center",
                    fontSize:16,fontWeight:800,color:c.color,fontFamily:T.mono,flexShrink:0,
                  }}>{c.sym.slice(0,2)}</div>
                  <div style={{flex:1,minWidth:0}}>
                    <div style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}>
                      <span style={{color:T.white,fontSize:14,fontWeight:600}}>{c.name}</span>
                      <span style={{color:T.white,fontSize:14,fontWeight:600,fontFamily:T.mono}}>
                        {c.price >= 1 ? `€${c.price.toLocaleString()}` : `€${c.price}`}
                      </span>
                    </div>
                    <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginTop:4}}>
                      <div style={{display:"flex",alignItems:"center",gap:8}}>
                        <span style={{color:T.dim,fontSize:11,fontFamily:T.mono}}>{c.sym}</span>
                        <Sparkline data={spark} color={c.change>=0?T.green:T.red}/>
                      </div>
                      <span style={{color:c.change>=0?T.green:T.red,fontSize:12,fontFamily:T.mono,fontWeight:600}}>
                        {c.change>=0?"+":""}{c.change}%
                      </span>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </>
      )}
    </div>
  );

  const renderCoinFiche = (c) => (
    <div>
      <button onClick={()=>setSelectedCoin(null)} style={{background:"none",border:"none",color:T.dim,fontSize:13,fontFamily:T.font,cursor:"pointer",padding:0,marginBottom:16}}>← Back to Market</button>

      {/* Hero */}
      <div style={{background:`linear-gradient(135deg,${c.color}15,${T.card})`,borderRadius:16,padding:"24px 20px",border:`1px solid ${c.color}30`,marginBottom:16}}>
        <div style={{display:"flex",alignItems:"center",gap:14,marginBottom:16}}>
          <div style={{width:56,height:56,borderRadius:16,background:`${c.color}25`,display:"flex",alignItems:"center",justifyContent:"center",fontSize:20,fontWeight:800,color:c.color,fontFamily:T.mono}}>
            {c.sym.slice(0,3)}
          </div>
          <div>
            <h2 style={{fontSize:22,fontWeight:700,color:T.white,margin:0}}>{c.name}</h2>
            <span style={{color:T.dim,fontSize:13,fontFamily:T.mono}}>{c.sym} · {c.chain}</span>
          </div>
        </div>
        <div style={{fontSize:32,fontWeight:700,color:T.white,fontFamily:T.mono,marginBottom:4}}>
          {c.price >= 1 ? `€${c.price.toLocaleString()}` : `€${c.price}`}
        </div>
        <span style={{color:c.change>=0?T.green:T.red,fontSize:14,fontFamily:T.mono,fontWeight:600}}>
          {c.change>=0?"▲":"▼"} {Math.abs(c.change)}% (24h)
        </span>
      </div>

      {/* Description */}
      <div style={{background:T.card,borderRadius:12,padding:"16px",border:`1px solid ${T.border}`,marginBottom:12}}>
        <div style={{color:T.dim,fontSize:11,fontFamily:T.mono,letterSpacing:"0.1em",marginBottom:6}}>ABOUT</div>
        <p style={{color:T.text,fontSize:14,lineHeight:1.6,margin:0}}>{c.desc}</p>
      </div>

      {/* Stats grid */}
      <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10,marginBottom:12}}>
        {[
          {label:"Created",value:c.created,color:T.text},
          {label:"Blockchain",value:c.chain,color:c.color},
          {label:"Market Cap",value:`€${c.mcap}`,color:T.gold},
          {label:"24h Change",value:`${c.change>=0?"+":""}${c.change}%`,color:c.change>=0?T.green:T.red},
        ].map((s,i)=>(
          <div key={i} style={{background:T.card,borderRadius:10,padding:"12px 14px",border:`1px solid ${T.border}`}}>
            <div style={{color:T.dim,fontSize:10,fontFamily:T.mono,letterSpacing:"0.1em",marginBottom:4}}>{s.label.toUpperCase()}</div>
            <div style={{color:s.color,fontSize:15,fontWeight:600}}>{s.value}</div>
          </div>
        ))}
      </div>

      {/* Hold probability */}
      <div style={{background:T.card,borderRadius:12,padding:"16px",border:`1px solid ${T.border}`,display:"flex",alignItems:"center",gap:16}}>
        <HoldMeter value={c.hold} size={52}/>
        <div>
          <div style={{color:T.dim,fontSize:10,fontFamily:T.mono,letterSpacing:"0.1em",marginBottom:2}}>HOLD SCORE</div>
          <div style={{color:T.text,fontSize:13,lineHeight:1.5}}>
            {c.hold >= 80 ? "Strong long-term hold. Low volatility relative to market." :
             c.hold >= 60 ? "Moderate hold. Some volatility but solid fundamentals." :
             "Higher risk. Significant price swings expected."}
          </div>
        </div>
      </div>
    </div>
  );

  // ─── CREATE FUND ───
  const renderCreate = () => (
    <div>
      {!selectedCountry && !fundMode && (
        <>
          {sectionTitle("Create a Fund","First, choose where to register your fund.")}
          <div style={{display:"flex",flexDirection:"column",gap:10}}>
            {COUNTRIES.map(c => {
              const locked = !c.unlocked || player.level < c.unlockLevel;
              return (
                <button
                  key={c.code}
                  disabled={locked}
                  onClick={() => { if (!locked) setSelectedCountry(c); }}
                  style={{
                    ...cardStyle(false),
                    display:"flex",gap:14,alignItems:"flex-start",textAlign:"left",width:"100%",
                    opacity: locked ? 0.55 : 1,
                    cursor: locked ? "not-allowed" : "pointer",
                  }}
                >
                  <div style={{fontSize:32,lineHeight:1,flexShrink:0,filter: locked ? "grayscale(0.5)" : "none"}}>{c.flag}</div>
                  <div style={{flex:1}}>
                    <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:4,gap:8}}>
                      <span style={{color:T.white,fontSize:15,fontWeight:600,display:"flex",alignItems:"center",gap:6}}>
                        {c.name}
                        {locked && (
                          <span style={{color:T.dim,fontSize:11,fontFamily:T.mono,letterSpacing:"0.04em"}}>
                            🔒 Lvl {c.unlockLevel}
                          </span>
                        )}
                      </span>
                      <span style={tagStyle(c.difficulty==="Easy"?T.green:c.difficulty==="Medium"?T.gold:T.red)}>{c.difficulty}</span>
                    </div>
                    <p style={{color:T.dim,fontSize:13,margin:"0 0 8px",lineHeight:1.4}}>{c.desc}</p>
                    <div style={{display:"flex",gap:6,flexWrap:"wrap"}}>
                      <span style={tagStyle(T.blue)}>Tax: {c.tax}</span>
                      <span style={tagStyle(T.purple)}>{c.regulation}</span>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </>
      )}

      {selectedCountry && !fundMode && (
        <>
          <button onClick={()=>setSelectedCountry(null)} style={{background:"none",border:"none",color:T.dim,fontSize:13,fontFamily:T.font,cursor:"pointer",padding:0,marginBottom:16}}>← Change country</button>

          <div style={{background:`linear-gradient(135deg,${T.goldGlow},${T.card})`,borderRadius:14,padding:"20px",border:`1px solid ${T.gold}30`,marginBottom:20,textAlign:"center"}}>
            <div style={{fontSize:40,marginBottom:8}}>{selectedCountry.flag}</div>
            <h3 style={{color:T.white,fontSize:18,margin:"0 0 4px"}}>{selectedCountry.name}</h3>
            <span style={{color:T.dim,fontSize:13}}>{selectedCountry.regulation}</span>
          </div>

          {sectionTitle("Choose your strategy")}
          <div style={{display:"flex",flexDirection:"column",gap:12}}>
            <button onClick={()=>setFundMode("balanced")} style={{...cardStyle(false),textAlign:"left",border:`1px solid ${T.green}30`}}>
              <div style={{display:"flex",alignItems:"center",gap:10,marginBottom:10}}>
                <span style={{fontSize:22}}>🛡️</span>
                <div>
                  <div style={{color:T.green,fontSize:16,fontWeight:700}}>Balanced Fund</div>
                  <div style={{color:T.dim,fontSize:12}}>Guided mode with checklist</div>
                </div>
              </div>
              <p style={{color:T.dim,fontSize:13,lineHeight:1.5,margin:0}}>
                Follow a professional checklist: minimum 5 assets, max 40% in one coin, at least 15% stablecoins, diversified across 3+ blockchains. Learn the fundamentals of risk management.
              </p>
              <div style={{marginTop:10,display:"flex",gap:6,flexWrap:"wrap"}}>
                <span style={tagStyle(T.green)}>✓ Guided</span>
                <span style={tagStyle(T.green)}>✓ Lower risk</span>
                <span style={tagStyle(T.green)}>✓ Recommended</span>
              </div>
            </button>

            <button onClick={()=>setFundMode("aggressive")} style={{...cardStyle(false),textAlign:"left",border:`1px solid ${T.red}30`}}>
              <div style={{display:"flex",alignItems:"center",gap:10,marginBottom:10}}>
                <span style={{fontSize:22}}>🔥</span>
                <div>
                  <div style={{color:T.red,fontSize:16,fontWeight:700}}>Aggressive Fund</div>
                  <div style={{color:T.dim,fontSize:12}}>Free mode, no guardrails</div>
                </div>
              </div>
              <p style={{color:T.dim,fontSize:13,lineHeight:1.5,margin:0}}>
                No rules. Allocate however you want. Go 100% on one coin if you dare. High risk, high reward — but also high learning when things go wrong.
              </p>
              <div style={{marginTop:10,display:"flex",gap:6,flexWrap:"wrap"}}>
                <span style={tagStyle(T.red)}>⚡ Unrestricted</span>
                <span style={tagStyle(T.red)}>⚡ Higher risk</span>
                <span style={tagStyle(T.orange)}>⚠ Advanced</span>
              </div>
            </button>
          </div>
        </>
      )}

      {fundMode && (
        <>
          <button onClick={()=>setFundMode(null)} style={{background:"none",border:"none",color:T.dim,fontSize:13,fontFamily:T.font,cursor:"pointer",padding:0,marginBottom:16}}>← Change strategy</button>

          <div style={{background:T.card,borderRadius:14,padding:"20px",border:`1px solid ${T.border}`,marginBottom:16}}>
            <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:12}}>
              <div>
                <span style={{color:T.white,fontSize:16,fontWeight:600}}>New {fundMode==="balanced"?"Balanced":"Aggressive"} Fund</span>
                <span style={{color:T.dim,fontSize:12,marginLeft:8}}>{selectedCountry.flag} {selectedCountry.code}</span>
              </div>
              <span style={tagStyle(fundMode==="balanced"?T.green:T.red)}>{fundMode}</span>
            </div>

            <input
              value={newFundName}
              onChange={e => setNewFundName(e.target.value)}
              placeholder="Name your fund..."
              style={{
                width:"100%",boxSizing:"border-box",background:T.surface,border:`1px solid ${T.border}`,
                borderRadius:8,padding:"12px 14px",color:T.white,fontSize:14,fontFamily:T.font,
                outline:"none",marginBottom:16,
              }}
            />

            {fundMode==="balanced" && (
              <div style={{background:T.surface,borderRadius:10,padding:"14px",marginBottom:16,border:`1px solid ${T.green}20`}}>
                <div style={{color:T.green,fontSize:11,fontFamily:T.mono,letterSpacing:"0.1em",marginBottom:8}}>BALANCED FUND CHECKLIST</div>
                {balancedRules.map((r,i)=>(
                  <div key={i} style={{display:"flex",alignItems:"center",gap:8,marginBottom:6}}>
                    <span style={{color:r.met?T.green:T.dim,fontSize:14}}>{r.met?"✓":"○"}</span>
                    <span style={{color:r.met?T.green:T.dim,fontSize:13}}>{r.rule}</span>
                  </div>
                ))}
              </div>
            )}

            {/* Fund size */}
            <div style={{background:T.surface,borderRadius:10,padding:"12px 14px",marginBottom:16,border:`1px solid ${T.border}`}}>
              <div style={{display:"flex",justifyContent:"space-between",alignItems:"baseline",marginBottom:6}}>
                <span style={{color:T.dim,fontSize:11,fontFamily:T.mono,letterSpacing:"0.1em"}}>FUND SIZE</span>
                <span style={{color:T.dim,fontSize:11,fontFamily:T.mono}}>Available: €{player.balance.toLocaleString()}</span>
              </div>
              <div style={{display:"flex",alignItems:"center",gap:8}}>
                <span style={{color:T.gold,fontSize:18,fontFamily:T.mono}}>€</span>
                <input
                  type="number"
                  inputMode="numeric"
                  min={0}
                  step={50}
                  value={fundSize === 0 ? "" : fundSize}
                  onChange={e => {
                    const raw = e.target.value;
                    if (raw === "") return setFundSize(0);
                    const n = Math.max(0, Math.floor(Number(raw)));
                    setFundSize(Number.isFinite(n) ? n : 0);
                  }}
                  placeholder="1000"
                  style={{
                    flex:1,background:T.card,border:`1px solid ${T.border}`,borderRadius:6,
                    padding:"8px 10px",color:T.white,fontSize:15,fontFamily:T.mono,outline:"none",
                  }}
                />
              </div>
              {sizeIssue && (
                <div style={{color:T.red,fontSize:11,marginTop:6}}>{sizeIssue}</div>
              )}
            </div>

            <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:10}}>
              <div style={{color:T.dim,fontSize:11,fontFamily:T.mono,letterSpacing:"0.1em"}}>SELECT ASSETS & ALLOCATE</div>
              <div style={{fontSize:11,fontFamily:T.mono}}>
                <span style={{color:allocAnalysis.totalPct===100?T.green:allocAnalysis.totalPct>100?T.red:T.dim}}>
                  {allocAnalysis.totalPct}%
                </span>
                <span style={{color:T.dim}}> / 100%</span>
              </div>
            </div>
            <div style={{display:"flex",flexDirection:"column",gap:6}}>
              {COINS.map(c => {
                const pct = allocations[c.id] ?? "";
                const euros = fundSize > 0 && pct > 0 ? Math.round((fundSize * pct) / 100) : null;
                return (
                  <div key={c.id} style={{display:"flex",alignItems:"center",gap:10,background:T.surface,borderRadius:8,padding:"10px 12px",border:`1px solid ${T.border}`}}>
                    <div style={{width:28,height:28,borderRadius:8,background:`${c.color}20`,display:"flex",alignItems:"center",justifyContent:"center",fontSize:10,fontWeight:800,color:c.color,fontFamily:T.mono,flexShrink:0}}>
                      {c.sym.slice(0,2)}
                    </div>
                    <span style={{color:T.text,fontSize:13,flex:1}}>{c.sym}</span>
                    <span style={{color:T.dim,fontSize:11,fontFamily:T.mono}}>€{c.price>=1?c.price.toLocaleString():c.price}</span>
                    {euros !== null && (
                      <span style={{color:T.gold,fontSize:11,fontFamily:T.mono,width:60,textAlign:"right"}}>
                        €{euros.toLocaleString()}
                      </span>
                    )}
                    <input
                      type="number"
                      inputMode="numeric"
                      min={0}
                      max={100}
                      value={pct === 0 ? "" : pct}
                      onChange={e => {
                        const raw = e.target.value;
                        const cleaned = raw === "" ? 0 : Math.max(0, Math.min(100, Number(raw)));
                        setAllocations({ ...allocations, [c.id]: cleaned });
                      }}
                      placeholder="%"
                      style={{
                        width:54,background:T.card,border:`1px solid ${T.border}`,borderRadius:6,
                        padding:"6px 8px",color:T.gold,fontSize:13,fontFamily:T.mono,textAlign:"right",outline:"none",
                      }}
                    />
                  </div>
                );
              })}
            </div>

            {!confirming && (
              <button
                disabled={!canLaunch}
                onClick={() => {
                  if (fundMode === "aggressive") setConfirming(true);
                  else launchDraft();
                }}
                style={{
                  ...btnPrimary,
                  width:"100%",
                  marginTop:16,
                  fontSize:15,
                  opacity: canLaunch ? 1 : 0.4,
                  cursor: canLaunch ? "pointer" : "not-allowed",
                  boxShadow: canLaunch ? btnPrimary.boxShadow : "none",
                }}
              >
                Launch Fund 🚀
              </button>
            )}

            {confirming && (
              <div style={{
                marginTop:16,background:`${T.red}15`,border:`1px solid ${T.red}50`,
                borderRadius:10,padding:"14px",
              }}>
                <div style={{color:T.red,fontSize:14,fontWeight:600,marginBottom:6}}>
                  ⚠ Aggressive mode — uncapped risk
                </div>
                <div style={{color:T.text,fontSize:13,lineHeight:1.5,marginBottom:12}}>
                  No diversification rules. You could lose more than a Balanced fund. Continue?
                </div>
                <div style={{display:"flex",gap:8}}>
                  <button
                    onClick={() => { setConfirming(false); launchDraft(); }}
                    style={{...btnPrimary,flex:1,padding:"10px",fontSize:13}}
                  >
                    Yes, launch
                  </button>
                  <button
                    onClick={() => setConfirming(false)}
                    style={{...btnSecondary,flex:1,padding:"10px",fontSize:13}}
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );

  // ─── MY FUNDS ───
  const renderFunds = () => (
    <div>
      {sectionTitle("My Funds","Track performance, exposure, and strategy.")}

      {player.funds.map((f,i) => {
        const pnl = f.value - f.invested;
        const pnlPct = ((pnl / f.invested) * 100).toFixed(1);
        return (
          <div key={i} style={{background:T.card,borderRadius:14,padding:"20px",border:`1px solid ${T.border}`,marginBottom:16}}>
            <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:14}}>
              <div>
                <h3 style={{color:T.white,fontSize:17,fontWeight:600,margin:0}}>{f.name}</h3>
                <span style={{color:T.dim,fontSize:12}}>{COUNTRIES.find(c=>c.code===f.country)?.flag} {f.country} · {f.type} · {f.created}</span>
              </div>
              <span style={tagStyle(f.type==="balanced"?T.green:T.red)}>{f.type}</span>
            </div>

            {/* Value */}
            <div style={{display:"grid",gridTemplateColumns:"1fr 1fr 1fr",gap:10,marginBottom:16}}>
              <div>
                <div style={{color:T.dim,fontSize:10,fontFamily:T.mono,letterSpacing:"0.08em"}}>VALUE</div>
                <div style={{color:T.white,fontSize:18,fontWeight:700,fontFamily:T.mono}}>€{f.value.toLocaleString()}</div>
              </div>
              <div>
                <div style={{color:T.dim,fontSize:10,fontFamily:T.mono,letterSpacing:"0.08em"}}>INVESTED</div>
                <div style={{color:T.text,fontSize:18,fontFamily:T.mono}}>€{f.invested.toLocaleString()}</div>
              </div>
              <div>
                <div style={{color:T.dim,fontSize:10,fontFamily:T.mono,letterSpacing:"0.08em"}}>P&L</div>
                <div style={{color:pnl>=0?T.green:T.red,fontSize:18,fontWeight:700,fontFamily:T.mono}}>
                  {pnl>=0?"+":""}€{pnl} <span style={{fontSize:12}}>({pnlPct}%)</span>
                </div>
              </div>
            </div>

            {/* Allocation bar */}
            <div style={{color:T.dim,fontSize:10,fontFamily:T.mono,letterSpacing:"0.08em",marginBottom:6}}>ALLOCATION</div>
            <div style={{display:"flex",height:10,borderRadius:5,overflow:"hidden",marginBottom:10}}>
              {f.coins.map((fc,j) => {
                const coin = COINS.find(c=>c.id===fc.id);
                return <div key={j} style={{width:`${fc.pct}%`,background:coin?.color||T.dim,transition:"width 0.3s"}}/>;
              })}
            </div>
            <div style={{display:"flex",gap:8,flexWrap:"wrap"}}>
              {f.coins.map((fc,j) => {
                const coin = COINS.find(c=>c.id===fc.id);
                return (
                  <div key={j} style={{display:"flex",alignItems:"center",gap:4}}>
                    <div style={{width:8,height:8,borderRadius:2,background:coin?.color||T.dim}}/>
                    <span style={{color:T.dim,fontSize:11,fontFamily:T.mono}}>{coin?.sym} {fc.pct}%</span>
                  </div>
                );
              })}
            </div>

            {/* Exposure */}
            <div style={{marginTop:14,background:T.surface,borderRadius:10,padding:"12px",border:`1px solid ${T.border}`}}>
              <div style={{color:T.dim,fontSize:10,fontFamily:T.mono,letterSpacing:"0.08em",marginBottom:6}}>BLOCKCHAIN EXPOSURE</div>
              <div style={{display:"flex",gap:6,flexWrap:"wrap"}}>
                {[...new Set(f.coins.map(fc => COINS.find(c=>c.id===fc.id)?.chain))].map((chain,j)=>(
                  <span key={j} style={tagStyle(T.blue)}>{chain}</span>
                ))}
              </div>
            </div>
          </div>
        );
      })}

      <button onClick={()=>navigate("create")} style={{...btnPrimary,width:"100%"}}>+ Create Another Fund</button>
    </div>
  );

  // ─── BANK ───
  const renderBank = () => (
    <div>
      {sectionTitle("Bank Account","Your cash reserves, income, and investment history.")}

      <div style={{background:`linear-gradient(135deg,${T.gold}12,${T.card})`,borderRadius:16,padding:"24px 20px",border:`1px solid ${T.gold}25`,marginBottom:16}}>
        <div style={{color:T.gold,fontSize:11,fontFamily:T.mono,letterSpacing:"0.12em",marginBottom:6}}>AVAILABLE BALANCE</div>
        <div style={{fontSize:36,fontWeight:700,color:T.white,fontFamily:T.mono}}>€{player.balance.toLocaleString()}</div>
        <div style={{display:"flex",gap:16,marginTop:12}}>
          <div>
            <div style={{color:T.dim,fontSize:10,fontFamily:T.mono}}>MONTHLY INCOME</div>
            <div style={{color:T.green,fontSize:16,fontWeight:600,fontFamily:T.mono}}>+€{player.monthlyIncome}</div>
          </div>
          <div>
            <div style={{color:T.dim,fontSize:10,fontFamily:T.mono}}>TOTAL INVESTED</div>
            <div style={{color:T.blue,fontSize:16,fontWeight:600,fontFamily:T.mono}}>€{totalInvested.toLocaleString()}</div>
          </div>
        </div>
      </div>

      {/* Job card */}
      <div style={{background:T.card,borderRadius:14,padding:"18px",border:`1px solid ${T.border}`,marginBottom:16}}>
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:10}}>
          <div>
            <div style={{color:T.dim,fontSize:10,fontFamily:T.mono,letterSpacing:"0.1em"}}>YOUR JOB</div>
            <div style={{color:T.white,fontSize:16,fontWeight:600,marginTop:2}}>{player.job}</div>
          </div>
          <span style={tagStyle(T.green)}>Active</span>
        </div>
        <div style={{background:T.surface,borderRadius:8,padding:"10px 12px",border:`1px solid ${T.border}`}}>
          <div style={{color:T.dim,fontSize:12,lineHeight:1.5}}>
            Earn €{player.monthlyIncome}/month. Upgrade your job by leveling up through trivia and fund management achievements.
          </div>
        </div>
        <div style={{marginTop:12}}>
          <div style={{color:T.dim,fontSize:10,fontFamily:T.mono,letterSpacing:"0.08em",marginBottom:6}}>CAREER PATH</div>
          {[
            {title:"Student Intern",salary:"€400/mo",lvl:1,unlocked:true},
            {title:"Junior Analyst",salary:"€800/mo",lvl:3,unlocked:true},
            {title:"Fund Associate",salary:"€1,500/mo",lvl:6,unlocked:false},
            {title:"Portfolio Manager",salary:"€3,000/mo",lvl:10,unlocked:false},
            {title:"Fund Director",salary:"€5,000/mo",lvl:15,unlocked:false},
          ].map((j,i)=>(
            <div key={i} style={{display:"flex",alignItems:"center",gap:10,padding:"8px 0",borderBottom:i<4?`1px solid ${T.border}`:"none",opacity:j.unlocked?1:0.4}}>
              <span style={{color:j.unlocked?T.gold:T.dim,fontSize:14,width:20,textAlign:"center"}}>{j.unlocked?"✓":"🔒"}</span>
              <span style={{color:j.unlocked?T.text:T.dim,fontSize:13,flex:1}}>{j.title}</span>
              <span style={{color:T.green,fontSize:12,fontFamily:T.mono}}>{j.salary}</span>
              <span style={{color:T.dim,fontSize:10,fontFamily:T.mono}}>Lvl {j.lvl}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Monthly investment schedule */}
      <div style={{background:T.card,borderRadius:14,padding:"18px",border:`1px solid ${T.border}`}}>
        <div style={{color:T.dim,fontSize:10,fontFamily:T.mono,letterSpacing:"0.1em",marginBottom:10}}>MONTHLY INVESTMENT PLAN</div>
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:12}}>
          <span style={{color:T.text,fontSize:14}}>Auto-invest to "My First Fund"</span>
          <span style={{color:T.gold,fontSize:15,fontWeight:600,fontFamily:T.mono}}>€400/mo</span>
        </div>
        <div style={{display:"flex",gap:8}}>
          <button style={{...btnPrimary,flex:1,padding:"10px",fontSize:13}}>Invest Now</button>
          <button style={{...btnSecondary,flex:1,padding:"10px",fontSize:13}}>Edit Plan</button>
        </div>
      </div>
    </div>
  );

  // ─── EARN (TRIVIA) ───
  const renderEarn = () => {
    const t = TRIVIA[triviaIdx % TRIVIA.length];
    return (
      <div>
        {sectionTitle("Earn Money","Answer financial trivia to earn cash and XP for your account.")}

        <div style={{background:T.card,borderRadius:14,padding:"20px",border:`1px solid ${T.border}`,marginBottom:16}}>
          <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:14}}>
            <span style={tagStyle(T.gold)}>+€{t.reward} reward</span>
            <span style={tagStyle(T.purple)}>+{t.xp} XP</span>
          </div>

          <h3 style={{color:T.white,fontSize:17,fontWeight:500,lineHeight:1.4,margin:"0 0 18px"}}>{t.q}</h3>

          <div style={{display:"flex",flexDirection:"column",gap:8}}>
            {t.opts.map((opt,i) => {
              let bg = T.surface;
              let border = T.border;
              let color = T.text;
              if (triviaAnswer !== null) {
                if (i === t.correct) { bg = `${T.green}18`; border = T.green; color = T.green; }
                else if (i === triviaAnswer && i !== t.correct) { bg = `${T.red}18`; border = T.red; color = T.red; }
              }
              return (
                <button key={i} disabled={triviaAnswer!==null}
                  onClick={() => {
                    setTriviaAnswer(i);
                    setTriviaResult(i === t.correct);
                    if (i === t.correct) {
                      setTimeout(() => {
                        setPlayer(p => ({...p, balance: p.balance + t.reward, xp: p.xp + t.xp}));
                      }, 500);
                    }
                  }}
                  style={{
                    background:bg, border:`1px solid ${border}`, borderRadius:10,
                    padding:"13px 16px", textAlign:"left", cursor: triviaAnswer!==null?"default":"pointer",
                    color:color, fontSize:14, fontFamily:T.font, transition:"all 0.2s",
                  }}>
                  <span style={{color:T.dim,fontSize:12,marginRight:8,fontFamily:T.mono}}>{String.fromCharCode(65+i)}</span>
                  {opt}
                </button>
              );
            })}
          </div>

          {triviaAnswer !== null && (
            <div style={{marginTop:16,textAlign:"center"}}>
              <div style={{
                color:triviaResult?T.green:T.red,fontSize:16,fontWeight:600,marginBottom:12,
              }}>
                {triviaResult ? `✓ Correct! +€${t.reward} earned` : "✗ Wrong answer. No reward this time."}
              </div>
              <button onClick={() => {
                setTriviaIdx(triviaIdx + 1);
                setTriviaAnswer(null);
                setTriviaResult(null);
              }} style={btnPrimary}>
                Next Question →
              </button>
            </div>
          )}
        </div>

        {/* Stats */}
        <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10}}>
          <div style={{background:T.card,borderRadius:12,padding:"14px",border:`1px solid ${T.border}`,textAlign:"center"}}>
            <div style={{color:T.dim,fontSize:10,fontFamily:T.mono,letterSpacing:"0.08em"}}>EARNED TODAY</div>
            <div style={{color:T.green,fontSize:20,fontWeight:700,fontFamily:T.mono,marginTop:4}}>€350</div>
          </div>
          <div style={{background:T.card,borderRadius:12,padding:"14px",border:`1px solid ${T.border}`,textAlign:"center"}}>
            <div style={{color:T.dim,fontSize:10,fontFamily:T.mono,letterSpacing:"0.08em"}}>STREAK</div>
            <div style={{color:T.gold,fontSize:20,fontWeight:700,fontFamily:T.mono,marginTop:4}}>🔥 5 days</div>
          </div>
        </div>
      </div>
    );
  };

  // ─── MAIN RENDER ───
  const pages = {
    dashboard: renderDashboard,
    market: renderMarket,
    create: renderCreate,
    funds: renderFunds,
    bank: renderBank,
    earn: renderEarn,
  };

  return (
    <div style={{
      minHeight:"100vh",background:T.bg,fontFamily:T.font,color:T.text,
      display:"flex",flexDirection:"column",maxWidth:480,margin:"0 auto",
      position:"relative",
    }}>
      {/* Header */}
      <div style={{
        padding:"14px 18px",display:"flex",justifyContent:"space-between",alignItems:"center",
        borderBottom:`1px solid ${T.border}`,background:T.surface,position:"sticky",top:0,zIndex:10,
      }}>
        <div style={{display:"flex",alignItems:"center",gap:10}}>
          <span style={{color:T.gold,fontSize:20,fontWeight:800,letterSpacing:"-0.02em"}}>◐</span>
          <div style={{display:"flex",flexDirection:"column",lineHeight:1}}>
            <span style={{color:T.white,fontSize:15,fontWeight:700,letterSpacing:"-0.01em"}}>Orinoco</span>
            <span style={{color:T.dim,fontSize:9,fontFamily:T.mono,letterSpacing:"0.08em",marginTop:2}}>BUILD YOUR FIRST FUND</span>
          </div>
        </div>
        <div style={{display:"flex",alignItems:"center",gap:12}}>
          <span style={{color:T.gold,fontSize:12,fontFamily:T.mono,fontWeight:600}}>Lvl {player.level}</span>
          <div style={{width:32,height:32,borderRadius:10,background:`${T.gold}20`,display:"flex",alignItems:"center",justifyContent:"center",color:T.gold,fontSize:14,fontWeight:800}}>
            {player.name[0]}
          </div>
        </div>
      </div>

      {/* Content */}
      <div style={{flex:1,padding:"20px 16px 100px",overflow:"auto"}} key={fadeKey}>
        {pages[page]?.()}
      </div>

      {/* Bottom Nav */}
      <div style={{
        position:"fixed",bottom:0,left:"50%",transform:"translateX(-50%)",
        width:"100%",maxWidth:480,
        display:"flex",justifyContent:"space-around",alignItems:"center",
        padding:"8px 0 12px",background:T.surface,
        borderTop:`1px solid ${T.border}`,zIndex:10,
      }}>
        {NAV_ITEMS.map(n => {
          const active = page === n.id;
          return (
            <button key={n.id} onClick={()=>navigate(n.id)} style={{
              background:"none",border:"none",cursor:"pointer",display:"flex",
              flexDirection:"column",alignItems:"center",gap:2,padding:"4px 8px",
              color:active?T.gold:T.dim,transition:"color 0.2s",
            }}>
              <span style={{fontSize:18,lineHeight:1}}>{n.icon}</span>
              <span style={{fontSize:9,fontFamily:T.mono,letterSpacing:"0.06em",fontWeight:active?700:400}}>{n.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
