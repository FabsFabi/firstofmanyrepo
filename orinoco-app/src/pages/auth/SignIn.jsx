import { useState } from "react";
import { useAuth } from "../../state/AuthContext.jsx";
import { PrimaryButton } from "../../components/Button.jsx";

export function SignIn({ onSwitch, onForgot }) {
  const { signIn } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const { ok, error: err } = await signIn({ email, password });
    if (!ok) setError(err ?? "Sign-in failed");
    setBusy(false);
  };

  return (
    <AuthShell title="Welcome back">
      <form onSubmit={submit} className="flex flex-col gap-3">
        <Field
          label="Email"
          type="email"
          value={email}
          onChange={setEmail}
          autoComplete="email"
        />
        <Field
          label="Password"
          type="password"
          value={password}
          onChange={setPassword}
          autoComplete="current-password"
        />
        {onForgot && (
          <button
            type="button"
            onClick={onForgot}
            className="text-mute text-[12px] hover:text-ink self-end -mt-1"
          >
            Forgot password?
          </button>
        )}
        {error && <div className="text-red text-[13px]">{error}</div>}
        <PrimaryButton type="submit" disabled={busy} className="w-full mt-1">
          {busy ? "Signing in…" : "Sign in"}
        </PrimaryButton>
      </form>
      <p className="text-mute text-[13px] text-center mt-4">
        New here?{" "}
        <button
          onClick={onSwitch}
          className="text-gold underline-offset-2 hover:underline"
        >
          Create an account
        </button>
      </p>
    </AuthShell>
  );
}

export function AuthShell({ title, children }) {
  return (
    <div className="min-h-screen bg-night flex flex-col items-center justify-center p-5">
      <div className="w-full max-w-[400px]">
        <div className="flex items-center justify-center gap-2 mb-2">
          <span className="text-gold text-[24px] font-extrabold -tracking-[0.02em] leading-none">◐</span>
          <span className="text-ink text-[20px] font-bold -tracking-[0.01em]">Orinoco</span>
        </div>
        <p className="text-mute text-xs font-mono tracking-[0.08em] text-center mb-7">
          BUILD YOUR FIRST FUND
        </p>
        <h1 className="text-ink text-[22px] font-semibold mb-5">{title}</h1>
        {children}
      </div>
    </div>
  );
}

export function Field({ label, type = "text", value, onChange, autoComplete, helper, required = true }) {
  return (
    <label className="flex flex-col gap-1">
      <span className="text-mute text-[11px] font-mono tracking-eyebrow">{label}</span>
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        autoComplete={autoComplete}
        required={required}
        className="bg-surface border border-line rounded-lg px-3.5 py-3 text-ink text-sm outline-none focus:border-line-hi"
      />
      {helper && <span className="text-mute text-[11px]">{helper}</span>}
    </label>
  );
}
