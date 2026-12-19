-- LelapTrack schema for plain PostgreSQL (17+). Applied once by the API at start-up
-- (see server/db.ts); every applied file is recorded in schema_migrations.
-- Access control lives in the API: every query is scoped to the signed-in user's id
-- (except admin endpoints which require role = 'admin').

create table users (
  id uuid primary key default gen_random_uuid(),
  username text not null unique check (username ~ '^[a-z0-9._]{3,20}$'),
  password_hash text not null,
  display_name text not null default '',
  role text not null default 'user' check (role in ('user', 'admin')),
  created_at timestamptz not null default now()
);

-- Only a SHA-256 hash of each session token is stored, so a database leak does not leak sessions.
create table sessions (
  token_hash text primary key,
  user_id uuid not null references users (id) on delete cascade,
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);

create index sessions_user_idx on sessions (user_id);

create table profiles (
  user_id uuid primary key references users (id) on delete cascade,
  data jsonb not null,
  updated_at timestamptz not null default now()
);

create table sleep_logs (
  user_id uuid not null references users (id) on delete cascade,
  id text not null,
  entry_date date not null,
  data jsonb not null,
  updated_at timestamptz not null default now(),
  primary key (user_id, id)
);

create index sleep_logs_user_date_idx on sleep_logs (user_id, entry_date desc);