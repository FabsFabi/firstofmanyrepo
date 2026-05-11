import { useEffect, useState } from "react";
import { MOCK_MODE, supabase } from "../../lib/supabase.js";
import { AuthShell } from "./SignIn.jsx";
import { PrimaryButton } from "../../components/Button.jsx";

// Landing page for the parent's email link.
// The URL looks like: /parent-consent?token=<uuid>
// We call the public RPC `grant_parental_consent(p_token uuid)` which is allowed
// to UPDATE the matching profile thanks to SECURITY DEFINER (see migration).
//
// On success the child can sign in normally; the consent gate clears server-side.
export function ParentConsent() {
  const params = new URLSearchParams(window.location.search);
  const token = params.get("token");

  const [state, setState] = useState({
    status: token ? "submitting" : "missing-token",
    error: null,
  });

  useEffect(() => {
    if (!token) return;
    let cancelled = false;
    (async () => {
      if (MOCK_MODE) {
        // No backend wired — pretend it worked so the UI can be exercised in dev.
        if (!cancelled) setState({ status: "approved", error: null });
        return;
      }
      const { data, error } = await supabase.rpc("grant_parental_consent", {
        p_token: token,
      });
      if (cancelled) return;
      if (error) {
        setState({ status: "error", error: error.message });
      } else if (data === true) {
        setState({ status: "approved", error: null });
      } else {
        setState({ status: "not-found", error: null });
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [token]);

  return (
    <AuthShell title="Parental consent">
      {state.status === "submitting" && (
        <p className="text-body text-sm">Confirming…</p>
      )}

      {state.status === "approved" && (
        <>
          <p className="text-body text-sm leading-relaxed mb-3">
            Thanks for confirming. Your child can now sign in to Orinoco and
            start building funds.
          </p>
          <p className="text-mute text-[13px] leading-relaxed mb-5">
            Orinoco is a simulation — no real money is ever invested and no payment
            information is collected. They build a portfolio with virtual cash to
            learn how funds work.
          </p>
          <PrimaryButton onClick={() => (window.location.href = "/")} className="w-full">
            Done
          </PrimaryButton>
        </>
      )}

      {state.status === "not-found" && (
        <p className="text-body text-sm leading-relaxed">
          We couldn&rsquo;t find a pending request for this link. It may have
          already been approved, or the link may have expired. You can close
          this page.
        </p>
      )}

      {state.status === "missing-token" && (
        <p className="text-body text-sm leading-relaxed">
          This page is opened via the link in the email we sent. If you
          arrived here directly, please open the email and click the
          confirmation link.
        </p>
      )}

      {state.status === "error" && (
        <p className="text-red text-[13px]">{state.error}</p>
      )}
    </AuthShell>
  );
}
