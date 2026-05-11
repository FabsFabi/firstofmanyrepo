import { useState } from "react";
import { useAuth } from "../../state/AuthContext.jsx";
import { PrimaryButton } from "../../components/Button.jsx";
import { AuthShell, Field } from "./SignIn.jsx";
import { ageGateVerdict, computeAge } from "../../lib/age.js";

export function SignUp({ onSwitch }) {
  const { signUp } = useAuth();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [dob, setDob] = useState("");
  const [parentEmail, setParentEmail] = useState("");
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const [pending, setPending] = useState(false);

  const verdict = dob
    ? ageGateVerdict(computeAge(new Date(dob)))
    : { ok: true, requiresParentalConsent: false };

  const submit = async (e) => {
    e.preventDefault();
    setError(null);
    if (!verdict.ok) {
      setError(
        verdict.reason === "under_minimum"
          ? "You need to be at least 13 to sign up."
          : "Please enter a valid date of birth.",
      );
      return;
    }
    if (verdict.requiresParentalConsent && !parentEmail) {
      setError("Please add your parent's email so we can ask for their permission.");
      return;
    }
    setBusy(true);
    const result = await signUp({ email, password, name, dob, parentEmail });
    setBusy(false);
    if (!result.ok) {
      setError(result.error ?? "Sign-up failed");
      return;
    }
    if (result.requiresParentalConsent) {
      setPending(true);
    }
    // Otherwise the AuthContext picks up the new session and the App routes us in.
  };

  if (pending) {
    return (
      <AuthShell title="Almost done">
        <p className="text-body text-sm leading-relaxed mb-4">
          We need your parent to confirm before you can start. We&rsquo;ve flagged
          your account as <span className="text-gold font-mono">pending</span>.
        </p>
        <p className="text-mute text-[13px] leading-relaxed mb-5">
          Once your parent gives consent, sign in and you&rsquo;ll be good to go.
          They can do this from the email link we&rsquo;ll send to{" "}
          <span className="text-body">{parentEmail}</span>.
        </p>
        <PrimaryButton onClick={onSwitch} className="w-full">
          Back to sign-in
        </PrimaryButton>
      </AuthShell>
    );
  }

  return (
    <AuthShell title="Create your account">
      <form onSubmit={submit} className="flex flex-col gap-3">
        <Field label="What should we call you?" value={name} onChange={setName} autoComplete="given-name" />
        <Field label="Email" type="email" value={email} onChange={setEmail} autoComplete="email" />
        <Field
          label="Password"
          type="password"
          value={password}
          onChange={setPassword}
          autoComplete="new-password"
          helper="At least 8 characters."
        />
        <Field
          label="Date of birth"
          type="date"
          value={dob}
          onChange={setDob}
          autoComplete="bday"
          helper="We use this to keep the experience age-appropriate."
        />
        {verdict.requiresParentalConsent && (
          <Field
            label="Parent's email"
            type="email"
            value={parentEmail}
            onChange={setParentEmail}
            autoComplete="email"
            helper="We'll email them to ask for permission before you can start."
          />
        )}
        {error && <div className="text-red text-[13px]">{error}</div>}
        <PrimaryButton type="submit" disabled={busy} className="w-full mt-1">
          {busy ? "Creating account…" : "Create account"}
        </PrimaryButton>
      </form>
      <p className="text-mute text-[13px] text-center mt-4">
        Already have an account?{" "}
        <button
          onClick={onSwitch}
          className="text-gold underline-offset-2 hover:underline"
        >
          Sign in
        </button>
      </p>
    </AuthShell>
  );
}
