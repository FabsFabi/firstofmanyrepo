import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Header } from "./components/Header.jsx";
import { BottomNav } from "./components/BottomNav.jsx";
import { MockModeBanner } from "./components/MockModeBanner.jsx";
import { useAuth } from "./state/AuthContext.jsx";
import { usePlayer } from "./state/PlayerContext.jsx";
import { Dashboard } from "./pages/Dashboard.jsx";
import { Market } from "./pages/Market.jsx";
import { CreateFund } from "./pages/CreateFund.jsx";
import { MyFunds } from "./pages/MyFunds.jsx";
import { Bank } from "./pages/Bank.jsx";
import { Earn } from "./pages/Earn.jsx";
import { Settings } from "./pages/Settings.jsx";
import { SignIn } from "./pages/auth/SignIn.jsx";
import { SignUp } from "./pages/auth/SignUp.jsx";
import { ForgotPassword } from "./pages/auth/ForgotPassword.jsx";
import { ResetPassword } from "./pages/auth/ResetPassword.jsx";
import { PendingConsent } from "./pages/auth/PendingConsent.jsx";
import { ParentConsent } from "./pages/auth/ParentConsent.jsx";
import { LAYOUT_WIDTH } from "./layout.js";

// Top-level routing:
//   /parent-consent?token=...     → parent's confirmation landing (no auth required)
//   /auth/reset-password#...      → set-new-password landing from the recovery email
//   not signed in                 → sign-in / sign-up / forgot-password shell
//   signed in, consent pending    → blocking PendingConsent screen
//   signed in, ready              → the main 6-tab app
//
// We only check window.location once on mount — the parent-consent and
// reset-password URLs are terminal destinations, not navigated to from
// inside the app.

const PARENT_CONSENT_PATH = "/parent-consent";
const RESET_PASSWORD_PATH = "/auth/reset-password";

export default function App() {
  if (typeof window !== "undefined") {
    const path = window.location.pathname;
    if (path === PARENT_CONSENT_PATH) return <ParentConsent />;
    if (path === RESET_PASSWORD_PATH) return <ResetPassword />;
  }

  return <AuthedApp />;
}

function AuthedApp() {
  const { loading, isAuthed, isMockMode } = useAuth();
  const { player, loading: playerLoading } = usePlayer();
  const [authView, setAuthView] = useState("signin");

  if (loading || (isAuthed && playerLoading)) {
    return <Boot />;
  }

  if (!isAuthed) {
    if (authView === "forgot") {
      return <ForgotPassword onBack={() => setAuthView("signin")} />;
    }
    return authView === "signin" ? (
      <SignIn
        onSwitch={() => setAuthView("signup")}
        onForgot={() => setAuthView("forgot")}
      />
    ) : (
      <SignUp onSwitch={() => setAuthView("signin")} />
    );
  }

  if (player?.parentConsentStatus === "pending") {
    return <PendingConsent />;
  }

  return (
    <div className={`min-h-screen bg-night text-body font-sans flex flex-col ${LAYOUT_WIDTH} mx-auto relative`}>
      {isMockMode && <MockModeBanner />}
      <MainApp />
    </div>
  );
}

function MainApp() {
  const [page, setPage] = useState("dashboard");
  const Page = PAGES[page] ?? Dashboard;
  // Settings isn't a primary destination — it's reachable from the Header
  // avatar but doesn't get a slot in the bottom nav. While on Settings, no
  // tab highlights.
  const navPage = page === "settings" ? null : page;
  return (
    <>
      <Header onNavigate={setPage} />
      <main
        key={page}
        className="flex-1 px-4 pt-5 overflow-auto"
        style={{ paddingBottom: "calc(100px + env(safe-area-inset-bottom, 0px))" }}
      >
        <Page onNavigate={setPage} />
      </main>
      <BottomNav page={navPage} onNavigate={setPage} />
    </>
  );
}

function Boot() {
  const { t } = useTranslation();
  return (
    <div className="min-h-screen bg-night flex flex-col items-center justify-center gap-3">
      <div
        className="w-2.5 h-2.5 rounded-full bg-gold"
        style={{ animation: "pulse 1.2s ease-in-out infinite" }}
      />
      <div className="text-mute text-[13px] font-mono tracking-[0.08em]">
        {t("boot.loading")}
      </div>
      <style>{`@keyframes pulse { 0%,100% { opacity:0.3; transform:scale(0.9); } 50% { opacity:1; transform:scale(1.1); } }`}</style>
    </div>
  );
}

const PAGES = {
  dashboard: Dashboard,
  market: Market,
  create: CreateFund,
  funds: MyFunds,
  bank: Bank,
  earn: Earn,
  settings: Settings,
};
