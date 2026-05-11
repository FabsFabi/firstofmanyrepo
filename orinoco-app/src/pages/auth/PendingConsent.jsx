import { useAuth } from "../../state/AuthContext.jsx";
import { AuthShell } from "./SignIn.jsx";
import { SecondaryButton } from "../../components/Button.jsx";

// Shown to a signed-in under-16 player whose profile still has
// parent_consent_status = 'pending'. Blocks access to the main app.
export function PendingConsent() {
  const { signOut } = useAuth();
  return (
    <AuthShell title="Waiting for parental approval">
      <p className="text-body text-sm leading-relaxed mb-4">
        Thanks for signing up. Before you can build your first fund, we need a
        grown-up to give the green light.
      </p>
      <p className="text-mute text-[13px] leading-relaxed mb-6">
        We&rsquo;ve emailed the address you gave us at sign-up. Once they click
        the link to confirm, sign in again and you&rsquo;ll be ready to go.
      </p>
      <SecondaryButton onClick={signOut} className="w-full">
        Sign out
      </SecondaryButton>
    </AuthShell>
  );
}
