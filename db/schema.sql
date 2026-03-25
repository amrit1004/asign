-- Supabase/PostgreSQL schema starter for production adaptation

create table if not exists profiles (
  id uuid primary key,
  email text unique not null,
  full_name text not null,
  role text not null check (role in ('subscriber', 'admin')),
  charity_percent numeric(5,2) not null check (charity_percent >= 10 and charity_percent <= 100),
  charity_id bigint,
  created_at timestamptz not null default now()
);

create table if not exists charities (
  id bigserial primary key,
  name text not null,
  description text,
  image_url text,
  featured boolean not null default false,
  created_at timestamptz not null default now()
);

alter table profiles add constraint fk_profiles_charity
  foreign key (charity_id) references charities(id);

create table if not exists subscriptions (
  id bigserial primary key,
  user_id uuid not null references profiles(id),
  stripe_subscription_id text,
  plan text not null check (plan in ('monthly', 'yearly')),
  status text not null check (status in ('active', 'lapsed', 'canceled')),
  amount numeric(10,2) not null,
  renewal_date timestamptz not null,
  created_at timestamptz not null default now()
);

create table if not exists scores (
  id bigserial primary key,
  user_id uuid not null references profiles(id),
  score int not null check (score between 1 and 45),
  played_at date not null,
  created_at timestamptz not null default now()
);

create table if not exists draws (
  id bigserial primary key,
  draw_month date not null,
  mode text not null check (mode in ('random', 'weighted')),
  numbers int[] not null,
  status text not null check (status in ('simulated', 'published')),
  five_pool numeric(12,2) not null,
  four_pool numeric(12,2) not null,
  three_pool numeric(12,2) not null,
  jackpot_rollover numeric(12,2) not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists winner_claims (
  id bigserial primary key,
  draw_id bigint not null references draws(id),
  user_id uuid not null references profiles(id),
  match_count int not null check (match_count in (3,4,5)),
  amount numeric(12,2) not null,
  proof_url text,
  verification_status text not null default 'pending' check (verification_status in ('pending', 'approved', 'rejected')),
  payout_status text not null default 'pending' check (payout_status in ('pending', 'paid')),
  created_at timestamptz not null default now()
);

create index if not exists idx_scores_user_played on scores(user_id, played_at desc);
create index if not exists idx_draws_month on draws(draw_month desc);
create index if not exists idx_winner_claims_user on winner_claims(user_id);
