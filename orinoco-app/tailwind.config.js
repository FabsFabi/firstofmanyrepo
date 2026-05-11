/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      // Design tokens ported from the prototype's `T` object.
      // The visual identity is fixed — these names are the single source of truth
      // for the MVP build. Don't introduce new colors without updating this file
      // and adding a one-line rationale next to the entry.
      colors: {
        night: "#06060e",      // page background
        surface: "#0c0c18",    // elevated surface (header, secondary cards)
        card: "#101020",       // standard card
        "card-hi": "#161630",  // hover state
        line: "#1e1e3a",       // default border
        "line-hi": "#e8b430",  // active/focus border (mirrors gold)
        gold: {
          DEFAULT: "#e8b430",
          dim: "#c49a20",
        },
        green: {
          DEFAULT: "#2ecc71",
          dim: "#1a7a42",
        },
        red: "#e74c3c",
        blue: "#3498db",
        purple: "#9b59b6",
        orange: "#e67e22",
        cyan: "#1abc9c",
        body: "#d8d5ce",       // body text
        mute: "#6a6880",       // dim/secondary text
        ink: "#f0efe8",        // headlines / white-ish
      },
      fontFamily: {
        sans: [
          "Avenir Next",
          "Segoe UI",
          "Helvetica Neue",
          "system-ui",
          "sans-serif",
        ],
        mono: [
          "SF Mono",
          "Fira Code",
          "Consolas",
          "ui-monospace",
          "monospace",
        ],
      },
      boxShadow: {
        "gold-glow": "0 0 20px rgba(232,180,48,0.12)",
        "green-glow": "0 0 16px rgba(46,204,113,0.10)",
        "red-glow": "0 0 16px rgba(231,76,60,0.10)",
      },
      maxWidth: {
        phone: "480px",
      },
      letterSpacing: {
        eyebrow: "0.1em",
        wider2: "0.12em",
      },
    },
  },
  plugins: [],
};
