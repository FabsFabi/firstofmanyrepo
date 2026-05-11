-- ─────────────────────────────────────────────────────────────────────────────
-- Orinoco — initial schema
-- PRD §8.3 data model. RLS-locked so each user sees only their own data.
-- Apply via:   supabase db push           (CLI workflow)
-- or paste into the Supabase dashboard SQL editor.
-- ─────────────────────────────────────────────────────────────────────────────

create extension if not exists "uuid-ossp" with schema public;

-- ============================================================================
-- profiles — 1:1 extension of auth.users
-- ============================================================================
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  name text not null default 'Player 1',
  dob date,
  -- Parental-consent state for under-16 sign-ups (PRD §8.4 / §13).
  -- 'not_required' for 16+, 'pending' until parent clicks the email link, then 'approved'.
  parent_email text,
  parent_consent_status text not null default 'not_required'
    check (parent_consent_status in ('not_required','pending','approved','denied')),
  parent_consent_token uuid default uuid_generate_v4(),
  parent_consent_approved_at timestamptz,
  -- Game state
  level int not null default 1,
  xp int not null default 0,
  xp_next int not null default 200,
  balance numeric(14,2) not null default 5000,
  monthly_income numeric(10,2) not null default 400,
  job text not null default 'Student Intern',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

create policy "profiles_select_own"
  on public.profiles for select using (auth.uid() = id);
create policy "profiles_update_own"
  on public.profiles for update using (auth.uid() = id);
-- INSERT happens only via the on_auth_user_created trigger below.

-- Trigger: when Supabase Auth creates a user, mirror a profile row.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, name)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'name', 'Player 1')
  );
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Keep updated_at fresh on profile mutations.
create or replace function public.touch_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists profiles_touch_updated_at on public.profiles;
create trigger profiles_touch_updated_at
  before update on public.profiles
  for each row execute function public.touch_updated_at();

-- ============================================================================
-- funds
-- ============================================================================
create table public.funds (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  name text not null,
  jurisdiction text not null,                          -- ISO 2-letter (LU, CH, ...)
  mode text not null check (mode in ('balanced','aggressive')),
  invested numeric(14,2) not null default 0,
  value numeric(14,2) not null default 0,
  created_at timestamptz not null default now()
);

create index funds_user_id_idx on public.funds(user_id);

alter table public.funds enable row level security;
create policy "funds_select_own"  on public.funds for select using (auth.uid() = user_id);
create policy "funds_insert_own"  on public.funds for insert with check (auth.uid() = user_id);
create policy "funds_update_own"  on public.funds for update using (auth.uid() = user_id);
create policy "funds_delete_own"  on public.funds for delete using (auth.uid() = user_id);

-- ============================================================================
-- holdings  (PRD §8.3 — "holdings")
-- ============================================================================
create table public.holdings (
  id uuid primary key default uuid_generate_v4(),
  fund_id uuid not null references public.funds(id) on delete cascade,
  coin_id text not null,
  allocation_pct numeric(5,2) not null check (allocation_pct >= 0 and allocation_pct <= 100),
  invested_amount numeric(14,2),
  created_at timestamptz not null default now()
);

create index holdings_fund_id_idx on public.holdings(fund_id);

alter table public.holdings enable row level security;

-- Membership check via the fund's owner.
create policy "holdings_select_own" on public.holdings for select
  using (exists (select 1 from public.funds f where f.id = fund_id and f.user_id = auth.uid()));
create policy "holdings_insert_own" on public.holdings for insert
  with check (exists (select 1 from public.funds f where f.id = fund_id and f.user_id = auth.uid()));
create policy "holdings_update_own" on public.holdings for update
  using (exists (select 1 from public.funds f where f.id = fund_id and f.user_id = auth.uid()));
create policy "holdings_delete_own" on public.holdings for delete
  using (exists (select 1 from public.funds f where f.id = fund_id and f.user_id = auth.uid()));

-- ============================================================================
-- transactions
-- ============================================================================
create table public.transactions (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  type text not null check (type in ('invest','earn','payout')),
  amount numeric(14,2) not null,
  source text,
  fund_id uuid references public.funds(id) on delete set null,
  created_at timestamptz not null default now()
);

create index transactions_user_id_idx on public.transactions(user_id, created_at desc);

alter table public.transactions enable row level security;
create policy "tx_select_own" on public.transactions for select using (auth.uid() = user_id);
create policy "tx_insert_own" on public.transactions for insert with check (auth.uid() = user_id);

-- ============================================================================
-- trivia_attempts
-- ============================================================================
create table public.trivia_attempts (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  question_id text not null,
  correct boolean not null,
  reward numeric(10,2) not null default 0,
  xp int not null default 0,
  created_at timestamptz not null default now()
);

create index trivia_attempts_user_id_idx on public.trivia_attempts(user_id, created_at desc);

alter table public.trivia_attempts enable row level security;
create policy "trivia_select_own" on public.trivia_attempts for select using (auth.uid() = user_id);
create policy "trivia_insert_own" on public.trivia_attempts for insert with check (auth.uid() = user_id);

-- ============================================================================
-- badges_earned
-- ============================================================================
create table public.badges_earned (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  badge_id text not null,
  earned_at timestamptz not null default now(),
  unique (user_id, badge_id)
);

create index badges_earned_user_id_idx on public.badges_earned(user_id);

alter table public.badges_earned enable row level security;
create policy "badges_select_own" on public.badges_earned for select using (auth.uid() = user_id);
create policy "badges_insert_own" on public.badges_earned for insert with check (auth.uid() = user_id);

-- ============================================================================
-- coin_market_cache — public-read, server-write (PRD §8.3)
-- ============================================================================
create table public.coin_market_cache (
  coin_id text primary key,
  price numeric(20,8) not null,
  change_24h numeric(8,4),
  market_cap text,
  updated_at timestamptz not null default now()
);

alter table public.coin_market_cache enable row level security;
create policy "market_select_all" on public.coin_market_cache for select using (true);
-- No insert/update policy → only the service role (server-side fetcher) writes.

-- ============================================================================
-- grant_parental_consent — callable by anon (the parent doesn't have an account).
-- ============================================================================
create or replace function public.grant_parental_consent(p_token uuid)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  rows_updated int;
begin
  update public.profiles
  set parent_consent_status = 'approved',
      parent_consent_approved_at = now(),
      updated_at = now()
  where parent_consent_token = p_token
    and parent_consent_status = 'pending';
  get diagnostics rows_updated = row_count;
  return rows_updated > 0;
end;
$$;

grant execute on function public.grant_parental_consent(uuid) to anon, authenticated;
