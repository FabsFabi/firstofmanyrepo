-- ─────────────────────────────────────────────────────────────────────────────
-- Orinoco — synthetic user flag
--
-- Marks profiles created by the test harness so production analytics can filter
-- them out (synthetic = false) while staging dashboards can opt them in.
--
-- Defaults to false: real signups never need to set this. The harness seeder
-- explicitly stamps synthetic = true when calling the admin API to provision
-- a persona account.
--
-- Apply via:  supabase db push   (or paste into the SQL editor).
-- IMPORTANT:  apply to STAGING first, then prod. The column is additive and
-- safe to roll out to prod ahead of any synthetic users existing.
-- ─────────────────────────────────────────────────────────────────────────────

alter table public.profiles
  add column if not exists synthetic boolean not null default false;

comment on column public.profiles.synthetic is
  'True for profiles created by the test harness (test-harness/scripts/seedSyntheticUsers.mjs). '
  'Analytics views in production must filter on synthetic = false to avoid contaminating real metrics.';

-- Partial index optimised for the common "give me all real users" query.
-- Tiny because the predicate matches almost every row in production — the index
-- payoff comes in staging where synthetic ≈ real-user count.
create index if not exists profiles_real_users_idx
  on public.profiles (id)
  where synthetic = false;
