import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { MOCK_MODE, supabase } from "../lib/supabase.js";
import { ageGateVerdict, computeAge } from "../lib/age.js";

// Auth surface for the app.
// In MOCK_MODE we stub a permanent fake session so the rest of the app can ignore
// authentication entirely — the prototype experience is preserved.
//
// In real mode we proxy Supabase Auth: signUp validates DOB → applies the age gate;
// signIn returns the session; signOut clears it; the consent gate is read off the
// profile row by PlayerContext.

const AuthContext = createContext(null);

const MOCK_SESSION = {
  user: { id: "mock-user", email: "demo@orinoco.local" },
  parentConsentRequired: false,
};

export function AuthProvider({ children }) {
  const [session, setSession] = useState(MOCK_MODE ? MOCK_SESSION : null);
  const [loading, setLoading] = useState(!MOCK_MODE);

  useEffect(() => {
    if (MOCK_MODE) return;

    // Hydrate from any persisted session, then subscribe to changes.
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session ? toAppSession(data.session) : null);
      setLoading(false);
    });

    const { data: sub } = supabase.auth.onAuthStateChange((_event, s) => {
      setSession(s ? toAppSession(s) : null);
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  const signUp = useCallback(async ({ email, password, name, dob }) => {
    if (MOCK_MODE) return { ok: true, requiresParentalConsent: false };

    const dobDate = new Date(dob);
    const verdict = ageGateVerdict(computeAge(dobDate));
    if (!verdict.ok) {
      const msg =
        verdict.reason === "under_minimum"
          ? "You need to be at least 13 to sign up."
          : "Please enter a valid date of birth.";
      return { ok: false, error: msg };
    }

    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { name } },
    });
    if (error) return { ok: false, error: error.message };

    // The on_auth_user_created trigger has already created a bare profile row.
    // Now we layer in dob + parental-consent state.
    const userId = data.user?.id;
    if (userId) {
      const update = {
        name,
        dob,
        parent_consent_status: verdict.requiresParentalConsent ? "pending" : "not_required",
      };
      const { error: profileErr } = await supabase
        .from("profiles")
        .update(update)
        .eq("id", userId);
      if (profileErr) {
        // Soft-fail: the account exists, but profile finishing didn't land.
        // Surfacing the underlying error helps debugging without blocking signin.
        // eslint-disable-next-line no-console
        console.warn("Profile finishing failed:", profileErr.message);
      }
    }

    return { ok: true, requiresParentalConsent: verdict.requiresParentalConsent };
  }, []);

  const signIn = useCallback(async ({ email, password }) => {
    if (MOCK_MODE) return { ok: true };
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) return { ok: false, error: error.message };
    return { ok: true };
  }, []);

  const signOut = useCallback(async () => {
    if (MOCK_MODE) return;
    await supabase.auth.signOut();
  }, []);

  // Change the password of the currently-signed-in user.
  // Supabase requires no current-password re-auth here because the user is
  // already signed in. Caller (Settings) enforces the min-length + confirm.
  const changePassword = useCallback(async (newPassword) => {
    if (MOCK_MODE) {
      return { ok: false, error: "Password change requires Supabase to be wired." };
    }
    const { error } = await supabase.auth.updateUser({ password: newPassword });
    if (error) return { ok: false, error: error.message };
    return { ok: true };
  }, []);

  // Initiate an email change. Supabase sends a confirmation link to both the
  // old AND new addresses; the change completes when the user clicks either.
  // Until then `auth.users.email` keeps the old value.
  const changeEmail = useCallback(async (newEmail) => {
    if (MOCK_MODE) {
      return { ok: false, error: "Email change requires Supabase to be wired." };
    }
    const { error } = await supabase.auth.updateUser({ email: newEmail });
    if (error) return { ok: false, error: error.message };
    return { ok: true };
  }, []);

  // Email a password-reset link to the address. The link lands on
  // /auth/reset-password (handled in App.jsx) with a short-lived recovery
  // session that lets the user call setNewPassword without their old one.
  // Supabase's resetPasswordForEmail is anti-enumeration by design — it
  // succeeds even when the email isn't registered — so the UI can show a
  // generic "check your email" confirmation either way.
  const requestPasswordReset = useCallback(async (email) => {
    if (MOCK_MODE) return { ok: true };
    const redirectTo =
      typeof window !== "undefined"
        ? `${window.location.origin}/auth/reset-password`
        : undefined;
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo,
    });
    if (error) return { ok: false, error: error.message };
    return { ok: true };
  }, []);

  // Set a new password during the recovery flow. Reuses Supabase's
  // updateUser — the recovery session activated by detectSessionInUrl
  // (lib/supabase.js) is what authorizes the call without a current password.
  const setNewPassword = useCallback(async (newPassword) => {
    if (MOCK_MODE) {
      return { ok: false, error: "Password reset requires Supabase to be wired." };
    }
    const { error } = await supabase.auth.updateUser({ password: newPassword });
    if (error) return { ok: false, error: error.message };
    return { ok: true };
  }, []);

  const value = useMemo(
    () => ({
      session,
      loading,
      isAuthed: !!session,
      isMockMode: MOCK_MODE,
      signUp,
      signIn,
      signOut,
      changePassword,
      changeEmail,
      requestPasswordReset,
      setNewPassword,
    }),
    [
      session,
      loading,
      signUp,
      signIn,
      signOut,
      changePassword,
      changeEmail,
      requestPasswordReset,
      setNewPassword,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside <AuthProvider>");
  return ctx;
}

function toAppSession(s) {
  return {
    user: { id: s.user.id, email: s.user.email },
    accessToken: s.access_token,
  };
}
