import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useAuth } from "../state/AuthContext.jsx";
import { usePlayer } from "../state/PlayerContext.jsx";
import { Card } from "../components/Card.jsx";
import { Tag } from "../components/Tag.jsx";
import { SectionTitle } from "../components/SectionTitle.jsx";
import { PrimaryButton, SecondaryButton, BackLink } from "../components/Button.jsx";
import { SUPPORTED_LANGUAGES } from "../i18n/index.js";
import { COMMON_TIMEZONES, detectTimezone } from "../lib/timezones.js";

// Settings — reached from the Header avatar. Sections:
//   1. Profile      — name (editable), email, level, parental consent
//   2. Preferences  — language, timezone, weekly summary opt-in
//   3. Security     — change password, change email
//   4. Account      — export data, sign-out, delete account
//   5. Parental     — placeholder until the parent dashboard is built
//   6. About        — version + links
//
// Spec references: PRD §8.4 (GDPR right-to-access/deletion + consent),
// AI requirements v1 §6 (Settings section layout, deferred Coach/NPC toggles).

export function Settings({ onNavigate }) {
  const { t } = useTranslation();
  const { isMockMode } = useAuth();

  return (
    <div>
      <BackLink onClick={() => onNavigate("dashboard")}>← {t("common.back")}</BackLink>
      <SectionTitle title={t("settings.title")} sub={t("settings.subtitle")} />

      {isMockMode && (
        <div className="bg-gold/10 border border-gold/30 text-gold text-[11px] font-mono px-3 py-2 rounded-lg mb-4 tracking-[0.04em]">
          {t("settings.mockBanner")}
        </div>
      )}

      <ProfileSection />
      <PreferencesSection />
      <SecuritySection />
      <AccountSection />
      <ParentalSection />
      <AboutSection />
    </div>
  );
}

// ── 1. Profile ──────────────────────────────────────────────────────────────
function ProfileSection() {
  const { t } = useTranslation();
  const { player, updateProfile } = usePlayer();
  const { session } = useAuth();
  const [draftName, setDraftName] = useState(player?.name ?? "");
  const [editingName, setEditingName] = useState(false);
  const [saving, setSaving] = useState(false);

  const saveName = async () => {
    const trimmed = draftName.trim();
    if (!trimmed || trimmed === player?.name) {
      setEditingName(false);
      return;
    }
    setSaving(true);
    const res = await updateProfile({ name: trimmed });
    setSaving(false);
    if (res.ok) setEditingName(false);
  };

  return (
    <Card padding="p-5" className="mb-4">
      <div className="eyebrow mb-4">{t("settings.profile.section")}</div>

      {/* Display name */}
      <div className="mb-4">
        <div className="text-mute text-[11px] font-mono tracking-eyebrow mb-1.5">
          {t("settings.profile.displayName")}
        </div>
        {editingName ? (
          <div className="flex flex-col md:flex-row gap-2">
            <input
              value={draftName}
              onChange={(e) => setDraftName(e.target.value)}
              autoFocus
              onKeyDown={(e) => {
                if (e.key === "Enter") saveName();
                if (e.key === "Escape") {
                  setDraftName(player.name);
                  setEditingName(false);
                }
              }}
              className="flex-1 bg-surface border border-line rounded-lg px-3.5 py-2.5 text-ink text-sm outline-none focus:border-line-hi"
            />
            <div className="flex gap-2">
              <PrimaryButton
                onClick={saveName}
                disabled={saving}
                className="flex-1 md:flex-none px-4 py-2 text-[13px]"
              >
                {saving ? t("common.loading") : t("common.save")}
              </PrimaryButton>
              <SecondaryButton
                onClick={() => {
                  setDraftName(player.name);
                  setEditingName(false);
                }}
                className="flex-1 md:flex-none px-4 py-2 text-[13px]"
              >
                {t("common.cancel")}
              </SecondaryButton>
            </div>
          </div>
        ) : (
          <div className="flex justify-between items-center">
            <span className="text-ink text-base">{player?.name ?? "—"}</span>
            <button
              onClick={() => {
                setDraftName(player?.name ?? "");
                setEditingName(true);
              }}
              className="text-gold text-xs font-mono hover:underline"
            >
              {t("common.edit")}
            </button>
          </div>
        )}
      </div>

      <ReadOnlyField
        label={t("settings.profile.email")}
        value={session?.user?.email ?? "—"}
      />

      <ReadOnlyField
        label={t("settings.profile.level")}
        value={player ? `${player.level} · ${player.job}` : "—"}
      />

      {player?.parentConsentStatus &&
        player.parentConsentStatus !== "not_required" && (
          <div>
            <div className="text-mute text-[11px] font-mono tracking-eyebrow mb-1.5">
              {t("settings.profile.parentConsent")}
            </div>
            <Tag
              tone={
                player.parentConsentStatus === "approved"
                  ? "green"
                  : player.parentConsentStatus === "denied"
                  ? "red"
                  : "orange"
              }
            >
              {player.parentConsentStatus}
            </Tag>
          </div>
        )}
    </Card>
  );
}

// ── 2. Preferences — language, timezone, email summary ──────────────────────
function PreferencesSection() {
  const { t } = useTranslation();
  const { player, updateProfile } = usePlayer();

  const detected = detectTimezone();
  const currentTz = player?.timezone ?? detected ?? "";

  const setLanguage = (code) => {
    updateProfile({ language: code });
  };
  const setTimezone = (zone) => {
    updateProfile({ timezone: zone });
  };
  const setSummary = (enabled) => {
    updateProfile({ emailSummaryEnabled: enabled });
  };

  // Make sure the player's current timezone shows up even if it's not in our
  // curated list — surface it as an extra option at the top.
  const tzOptions = COMMON_TIMEZONES.some((t) => t.zone === currentTz)
    ? COMMON_TIMEZONES
    : currentTz
    ? [{ zone: currentTz, label: currentTz }, ...COMMON_TIMEZONES]
    : COMMON_TIMEZONES;

  return (
    <Card padding="p-5" className="mb-4">
      <div className="eyebrow mb-4">{t("settings.preferences.section")}</div>

      {/* Language */}
      <div className="mb-4">
        <div className="text-mute text-[11px] font-mono tracking-eyebrow mb-1.5">
          {t("settings.preferences.language")}
        </div>
        <select
          value={player?.language ?? "en"}
          onChange={(e) => setLanguage(e.target.value)}
          className="w-full bg-surface border border-line rounded-lg px-3.5 py-2.5 text-ink text-sm outline-none focus:border-line-hi"
        >
          {SUPPORTED_LANGUAGES.map((l) => (
            <option key={l.code} value={l.code}>
              {l.native} ({l.label})
            </option>
          ))}
        </select>
      </div>

      {/* Timezone */}
      <div className="mb-4">
        <div className="text-mute text-[11px] font-mono tracking-eyebrow mb-1.5">
          {t("settings.preferences.timezone")}
        </div>
        {detected && (
          <div className="text-mute text-[11px] mb-1.5">
            {t("settings.preferences.detected", { tz: detected })}
          </div>
        )}
        <select
          value={currentTz}
          onChange={(e) => setTimezone(e.target.value)}
          className="w-full bg-surface border border-line rounded-lg px-3.5 py-2.5 text-ink text-sm outline-none focus:border-line-hi"
        >
          {tzOptions.map((tz) => (
            <option key={tz.zone} value={tz.zone}>
              {tz.label}
            </option>
          ))}
        </select>
      </div>

      {/* Weekly summary opt-in */}
      <label className="flex items-start gap-3 cursor-pointer">
        <input
          type="checkbox"
          checked={!!player?.emailSummaryEnabled}
          onChange={(e) => setSummary(e.target.checked)}
          className="mt-0.5 w-4 h-4 accent-gold cursor-pointer"
        />
        <div>
          <div className="text-body text-sm">
            {t("settings.preferences.weeklySummary")}
          </div>
          <div className="text-mute text-[11px] mt-1">
            {t("settings.preferences.weeklySummaryHelp")}
          </div>
        </div>
      </label>
    </Card>
  );
}

// ── 3. Security — password + email change ──────────────────────────────────
function SecuritySection() {
  const { t } = useTranslation();
  const { session, isMockMode, changePassword, changeEmail } = useAuth();

  const [showPasswordForm, setShowPasswordForm] = useState(false);
  const [pw, setPw] = useState("");
  const [pwConfirm, setPwConfirm] = useState("");
  const [pwBusy, setPwBusy] = useState(false);
  const [pwMessage, setPwMessage] = useState(null);
  const [pwError, setPwError] = useState(null);

  const [showEmailForm, setShowEmailForm] = useState(false);
  const [newEmail, setNewEmail] = useState("");
  const [emailBusy, setEmailBusy] = useState(false);
  const [emailMessage, setEmailMessage] = useState(null);
  const [emailError, setEmailError] = useState(null);

  const submitPassword = async (e) => {
    e.preventDefault();
    setPwError(null);
    setPwMessage(null);
    if (pw.length < 8) {
      setPwError(t("settings.security.passwordTooShort"));
      return;
    }
    if (pw !== pwConfirm) {
      setPwError(t("settings.security.passwordMismatch"));
      return;
    }
    setPwBusy(true);
    const res = await changePassword(pw);
    setPwBusy(false);
    if (!res.ok) {
      setPwError(res.error ?? t("auth.errors.generic"));
      return;
    }
    setPw("");
    setPwConfirm("");
    setPwMessage(t("settings.security.passwordUpdated"));
    setShowPasswordForm(false);
  };

  const submitEmail = async (e) => {
    e.preventDefault();
    setEmailError(null);
    setEmailMessage(null);
    if (!newEmail || !newEmail.includes("@")) {
      setEmailError(t("auth.errors.generic"));
      return;
    }
    setEmailBusy(true);
    const res = await changeEmail(newEmail);
    setEmailBusy(false);
    if (!res.ok) {
      setEmailError(res.error ?? t("auth.errors.generic"));
      return;
    }
    setNewEmail("");
    setEmailMessage(t("settings.security.emailChangePending"));
    setShowEmailForm(false);
  };

  // Security actions are auth-gated; in mock mode we surface a soft note and
  // disable the forms.
  return (
    <Card padding="p-5" className="mb-4">
      <div className="eyebrow mb-4">{t("settings.security.section")}</div>

      {/* Password */}
      {!showPasswordForm ? (
        <button
          onClick={() => setShowPasswordForm(true)}
          disabled={isMockMode}
          className="w-full text-left text-body text-sm py-2 hover:text-ink transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {t("settings.security.changePassword")} <span className="text-gold ml-1">›</span>
        </button>
      ) : (
        <form onSubmit={submitPassword} className="mb-3">
          <Field
            label={t("settings.security.newPassword")}
            type="password"
            value={pw}
            onChange={setPw}
            autoComplete="new-password"
          />
          <div className="h-2" />
          <Field
            label={t("settings.security.confirmPassword")}
            type="password"
            value={pwConfirm}
            onChange={setPwConfirm}
            autoComplete="new-password"
          />
          {pwError && <div className="text-red text-[12px] mt-2">{pwError}</div>}
          <div className="flex gap-2 mt-3">
            <PrimaryButton type="submit" disabled={pwBusy} className="flex-1 py-2 text-[13px]">
              {pwBusy ? t("common.loading") : t("common.save")}
            </PrimaryButton>
            <SecondaryButton
              type="button"
              onClick={() => {
                setShowPasswordForm(false);
                setPw("");
                setPwConfirm("");
                setPwError(null);
              }}
              className="flex-1 py-2 text-[13px]"
            >
              {t("common.cancel")}
            </SecondaryButton>
          </div>
        </form>
      )}
      {pwMessage && <div className="text-green text-[12px] mt-2">{pwMessage}</div>}

      <div className="h-px bg-line my-3" />

      {/* Email */}
      {!showEmailForm ? (
        <>
          <button
            onClick={() => setShowEmailForm(true)}
            disabled={isMockMode}
            className="w-full text-left text-body text-sm py-2 hover:text-ink transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {t("settings.security.changeEmail")} <span className="text-gold ml-1">›</span>
          </button>
          {session?.user?.email && !isMockMode && (
            <div className="text-mute text-[11px] mt-1">
              {t("settings.security.currentEmail", { email: session.user.email })}
            </div>
          )}
        </>
      ) : (
        <form onSubmit={submitEmail} className="mb-3">
          <Field
            label={t("settings.security.newEmail")}
            type="email"
            value={newEmail}
            onChange={setNewEmail}
            autoComplete="email"
          />
          {emailError && <div className="text-red text-[12px] mt-2">{emailError}</div>}
          <div className="flex gap-2 mt-3">
            <PrimaryButton type="submit" disabled={emailBusy} className="flex-1 py-2 text-[13px]">
              {emailBusy ? t("common.loading") : t("common.save")}
            </PrimaryButton>
            <SecondaryButton
              type="button"
              onClick={() => {
                setShowEmailForm(false);
                setNewEmail("");
                setEmailError(null);
              }}
              className="flex-1 py-2 text-[13px]"
            >
              {t("common.cancel")}
            </SecondaryButton>
          </div>
        </form>
      )}
      {emailMessage && (
        <div className="text-green text-[12px] mt-2">{emailMessage}</div>
      )}
    </Card>
  );
}

// ── 4. Account — export, sign-out, delete ──────────────────────────────────
function AccountSection() {
  const { t } = useTranslation();
  const { signOut, isMockMode } = useAuth();
  const { downloadMyData, deleteAccount } = usePlayer();

  const [exporting, setExporting] = useState(false);
  const [exportError, setExportError] = useState(null);

  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState(null);

  const doExport = async () => {
    setExporting(true);
    setExportError(null);
    const res = await downloadMyData();
    setExporting(false);
    if (!res.ok) setExportError(res.error ?? t("settings.account.exportFailed"));
  };

  const handleDelete = async () => {
    setDeleting(true);
    setDeleteError(null);
    const res = await deleteAccount();
    if (!res.ok) {
      setDeleteError(res.error ?? t("auth.errors.generic"));
      setDeleting(false);
    }
  };

  return (
    <Card padding="p-5" className="mb-4">
      <div className="eyebrow mb-4">{t("settings.account.section")}</div>

      {/* Export */}
      <SecondaryButton
        onClick={doExport}
        disabled={exporting}
        className="w-full mb-3 py-3 text-sm"
      >
        {exporting ? t("settings.account.exportingData") : t("settings.account.exportData")}
      </SecondaryButton>
      <div className="text-mute text-[11px] mb-3">
        {t("settings.account.exportNote")}
      </div>
      {exportError && (
        <div className="text-red text-[12px] mb-3">{exportError}</div>
      )}

      {!isMockMode && (
        <SecondaryButton onClick={signOut} className="w-full mb-3 py-3 text-sm">
          {t("common.signOut")}
        </SecondaryButton>
      )}

      {/* Delete */}
      {!confirmingDelete ? (
        <button
          onClick={() => setConfirmingDelete(true)}
          className="w-full text-red text-[13px] py-2 hover:underline"
        >
          {t("settings.account.deleteAccount")}
        </button>
      ) : (
        <div
          className="rounded-lg p-4 mt-2"
          style={{
            background: "rgba(231,76,60,0.08)",
            border: "1px solid rgba(231,76,60,0.40)",
          }}
        >
          <div className="text-red text-sm font-semibold mb-2">
            {t("settings.account.deleteWarningTitle")}
          </div>
          <p className="text-body text-[13px] leading-relaxed mb-3">
            {t("settings.account.deleteWarningBody")}
          </p>
          {deleteError && (
            <div className="text-red text-[12px] mb-2">{deleteError}</div>
          )}
          <div className="flex gap-2">
            <button
              onClick={handleDelete}
              disabled={deleting}
              className="flex-1 bg-red text-white rounded-lg py-2.5 text-[13px] font-semibold disabled:opacity-50"
            >
              {deleting ? t("settings.account.deleting") : t("settings.account.deleteConfirm")}
            </button>
            <SecondaryButton
              onClick={() => {
                setConfirmingDelete(false);
                setDeleteError(null);
              }}
              className="flex-1 py-2.5 text-[13px]"
            >
              {t("common.cancel")}
            </SecondaryButton>
          </div>
          {isMockMode && (
            <div className="text-mute text-[11px] mt-3">
              {t("settings.account.mockOnlyHint")}
            </div>
          )}
        </div>
      )}
    </Card>
  );
}

// ── 5. Parental controls placeholder ───────────────────────────────────────
// AI requirements §6.1.6 — a parent dashboard is out of scope for v1. This
// card just lets parents know the surface exists and we'll expand it later.
function ParentalSection() {
  return (
    <Card padding="p-5" className="mb-4">
      <div className="eyebrow mb-3">PARENTAL CONTROLS</div>
      <p className="text-body text-[13px] leading-relaxed mb-2">
        A dedicated parent dashboard ships in a later phase. For now, parents
        receive an email link to confirm their child&rsquo;s account at signup,
        and can request account deletion from this screen.
      </p>
      <p className="text-mute text-[11px]">
        Coming in Phase 2 — full visibility into the child&rsquo;s portfolio,
        session length, and AI Coach activity, with the ability to pause
        features remotely.
      </p>
    </Card>
  );
}

// ── 6. About ───────────────────────────────────────────────────────────────
function AboutSection() {
  return (
    <Card padding="p-5" className="mb-4">
      <div className="eyebrow mb-3">ABOUT</div>
      <div className="flex justify-between items-baseline mb-2">
        <span className="text-body text-sm">Orinoco</span>
        <span className="text-mute text-[11px] font-mono">v0.1.0 · MVP</span>
      </div>
      <p className="text-mute text-[12px] leading-relaxed mb-2">
        Educational crypto fund simulation. Build your first fund — not your
        first trade. No real money is ever invested.
      </p>
      <p className="text-mute text-[11px]">
        This is a simulation. Not financial advice.
      </p>
    </Card>
  );
}

// ── Reusable bits ──────────────────────────────────────────────────────────
function ReadOnlyField({ label, value }) {
  return (
    <div className="mb-4">
      <div className="text-mute text-[11px] font-mono tracking-eyebrow mb-1.5">
        {label}
      </div>
      <div className="text-body text-sm break-all">{value}</div>
    </div>
  );
}

function Field({ label, type = "text", value, onChange, autoComplete }) {
  return (
    <div>
      <div className="text-mute text-[11px] font-mono tracking-eyebrow mb-1.5">
        {label}
      </div>
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        autoComplete={autoComplete}
        className="w-full bg-surface border border-line rounded-lg px-3.5 py-2.5 text-ink text-sm outline-none focus:border-line-hi"
      />
    </div>
  );
}
