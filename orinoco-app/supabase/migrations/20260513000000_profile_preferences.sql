-- ─────────────────────────────────────────────────────────────────────────────
-- Orinoco — profile preferences
--
-- Per-user preferences exposed on the Settings page:
--   language               — IETF tag, default 'en'. Supported in-app:
--                            en | fr | de | lb | es (PRD: Luxembourg-first).
--   timezone               — IANA name, e.g. 'Europe/Luxembourg'. Nullable so
--                            the client can fall back to the browser locale.
--   email_summary_enabled  — opt-in to the weekly summary email (delivery
--                            infrastructure is a future task; the flag exists
--                            now so the UI can capture intent).
--
-- Apply via:  supabase db push   (or paste into the SQL editor).
-- ─────────────────────────────────────────────────────────────────────────────

alter table public.profiles
  add column if not exists language text not null default 'en'
    check (language in ('en','fr','de','lb','es')),
  add column if not exists timezone text,
  add column if not exists email_summary_enabled boolean not null default true;

comment on column public.profiles.language is
  'IETF language tag for app UI. Constrained to the in-app set: en, fr, de, lb, es.';
comment on column public.profiles.timezone is
  'IANA timezone (e.g. Europe/Luxembourg). Nullable; client falls back to browser locale.';
comment on column public.profiles.email_summary_enabled is
  'Opt-in for weekly summary email. UI captures the preference; delivery wired separately.';
