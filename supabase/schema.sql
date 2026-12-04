-- Optional Supabase schema for multi-device production sync on Vercel.
-- Paste this into your Supabase SQL Editor, then set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in Vercel.

create table if not exists public.trips (
  slug text primary key,
  payload jsonb not null,
  updated_at timestamptz not null default now()
);

create index if not exists trips_updated_at_idx on public.trips (updated_at desc);

-- Disable direct anon access since all reads/writes go through Next.js server routes with passcode verification.
alter table public.trips enable row level security;
