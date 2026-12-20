-- Roles and an activity log, so admins can see new activity (a coffee, a journal entry) as it arrives.
-- Admin and user share one sign-in; the role decides whether the admin panel is shown and allowed.

alter table users add column if not exists role text not null default 'user' check (role in ('user', 'admin'));

-- One row per thing a user logged. `id` comes from the app (quick logs) or is 'log:<sleep log id>'
-- for a new journal entry, so sending the same activity twice stores it once.
create table activity_logs (
  user_id uuid not null references users (id) on delete cascade,
  id text not null check (length(id) between 1 and 100),
  kind text not null check (kind in ('coffee', 'exercise', 'screen', 'dark_room', 'sleep_log')),
  detail text not null default '' check (length(detail) <= 120),
  created_at timestamptz not null default now(),
  primary key (user_id, id)
);

create index activity_logs_created_idx on activity_logs (created_at desc);
