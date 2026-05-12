import { useState } from "react";
import { useAuth } from "../../state/AuthContext.jsx";
import { PrimaryButton } from "../../components/Button.jsx";
import { AuthShell, Field } from "./SignIn.jsx";

// Step 2 of the recovery flow — the user lands here from the email link.
// Supabase's detectSessionInUrl (lib/supabase.js) has already parsed the
// hash and activated a short-lived recovery session, so updateUser({
// password }) works without the old password.
//
// After a successful update we drop the user at "/" so the normal
// AuthedApp routing picks up a now-fully-authenticated session.
export function ResetPassword() {
  const { setNewPassword } = useAuth();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [done, setDone] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setError(null);
    if (password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }
    if (password !== confirm) {
      setError("Passwords don't match.");
      return;
    }
    setBusy(true);
    const { ok, error: err } = await setNewPassword(password);
    setBusy(false);
    if (!ok) {
      setError(
        err ??
          "Could not set new password — the reset link may have expired. Request a new one.",
      );
      return;
    }
    setDone(true);
    setTimeout(() => {
      window.location.href = "/";
    }, 1500);
  };

  if (done) {
    return (
      <AuthShell title="Password updated">
        <p className="text-body text-[14px] text-center">
          Redirecting you to the app…
        </p>
      </AuthShell>
    );
  }

  return (
    <AuthShell title="Set a new password">
      <form onSubmit={submit} className="flex flex-col gap-3">
        <Field
          label="New password"
          type="password"
          value={password}
          onChange={setPassword}
          autoComplete="new-password"
          helper="At least 8 characters"
        />
        <Field
          label="Confirm password"
          type="password"
          value={confirm}
          onChange={setConfirm}
          autoComplete="new-password"
        />
        {error && <div className="text-red text-[13px]">{error}</div>}
        <PrimaryButton type="submit" disabled={busy} className="w-full mt-1">
          {busy ? "Updating…" : "Update password"}
        </PrimaryButton>
      </form>
    </AuthShell>
  );
}
