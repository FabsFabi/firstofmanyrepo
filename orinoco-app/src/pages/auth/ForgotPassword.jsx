import { useState } from "react";
import { useAuth } from "../../state/AuthContext.jsx";
import { PrimaryButton } from "../../components/Button.jsx";
import { AuthShell, Field } from "./SignIn.jsx";

// Step 1 of the recovery flow — collect the email and ask Supabase to
// send the reset link. We always show the generic "check your email"
// confirmation, even on a Supabase error, so we don't leak which
// addresses are registered.
export function ForgotPassword({ onBack }) {
  const { requestPasswordReset } = useAuth();
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState(null);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const { ok, error: err } = await requestPasswordReset(email);
    setBusy(false);
    if (!ok) {
      setError(err ?? "Could not send reset email");
      return;
    }
    setSent(true);
  };

  if (sent) {
    return (
      <AuthShell title="Check your email">
        <p className="text-body text-[14px] mb-5">
          If an account exists for{" "}
          <span className="text-ink font-medium">{email}</span>, a
          password-reset link has been sent. Open it on this device to
          choose a new password.
        </p>
        <p className="text-mute text-[13px] text-center">
          <button
            onClick={onBack}
            className="text-gold underline-offset-2 hover:underline"
          >
            Back to sign in
          </button>
        </p>
      </AuthShell>
    );
  }

  return (
    <AuthShell title="Reset your password">
      <p className="text-mute text-[13px] mb-4">
        Enter the email you used to sign up. We'll send you a link to
        choose a new password.
      </p>
      <form onSubmit={submit} className="flex flex-col gap-3">
        <Field
          label="Email"
          type="email"
          value={email}
          onChange={setEmail}
          autoComplete="email"
        />
        {error && <div className="text-red text-[13px]">{error}</div>}
        <PrimaryButton type="submit" disabled={busy} className="w-full mt-1">
          {busy ? "Sending…" : "Send reset link"}
        </PrimaryButton>
      </form>
      <p className="text-mute text-[13px] text-center mt-4">
        <button
          onClick={onBack}
          className="text-gold underline-offset-2 hover:underline"
        >
          Back to sign in
        </button>
      </p>
    </AuthShell>
  );
}
