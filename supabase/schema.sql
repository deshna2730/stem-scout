-- STEM Scout Supabase schema
-- Run this in Supabase SQL Editor, then import exports/opportunities.csv into public.opportunities.

create extension if not exists pg_trgm;

create table if not exists public.opportunities (
  id text primary key,
  title text not null,
  organization text not null,
  opportunity_type text not null,
  stem_fields jsonb not null default '[]'::jsonb,
  description text,
  location text,
  city text,
  state text,
  zip text,
  remote_status text check (remote_status in ('remote','hybrid','in-person')),
  eligible_grades jsonb not null default '[]'::jsonb,
  minimum_age int,
  cost_type jsonb not null default '[]'::jsonb,
  stipend text,
  season jsonb not null default '[]'::jsonb,
  deadline text,
  status text,
  selectivity text,
  official_url text,
  tags jsonb not null default '[]'::jsonb,
  under16_friendly boolean not null default false,
  beginner_friendly boolean not null default false,
  no_experience_required boolean not null default false,
  full_description text,
  eligibility text,
  application_requirements jsonb not null default '[]'::jsonb,
  application_steps jsonb not null default '[]'::jsonb,
  required_materials jsonb not null default '[]'::jsonb,
  deadline_details text,
  cost_pay_info text,
  best_for text,
  similar_opportunities jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.student_profiles (
  id uuid primary key default gen_random_uuid(),
  client_id text not null,
  grade text,
  age int,
  zip text,
  radius int default 50,
  stem_interests jsonb not null default '[]'::jsonb,
  experience_level text,
  skills text,
  preferred_season text,
  cost_preference text,
  remote_preference text,
  resume_text text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.saved_opportunities (
  id uuid primary key default gen_random_uuid(),
  client_id text not null,
  opportunity_id text not null references public.opportunities(id) on delete cascade,
  reminder text default 'remind me 14 days before deadline',
  created_at timestamptz not null default now(),
  unique(client_id, opportunity_id)
);

create table if not exists public.applied_opportunities (
  id uuid primary key default gen_random_uuid(),
  client_id text not null,
  opportunity_id text not null references public.opportunities(id) on delete cascade,
  application_date date,
  follow_up_date date,
  status text not null default 'Applied' check (status in ('Applied','Interviewing','Accepted','Rejected','Follow Up Needed')),
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(client_id, opportunity_id)
);

create table if not exists public.alerts (
  id uuid primary key default gen_random_uuid(),
  client_id text not null,
  opportunity_id text not null references public.opportunities(id) on delete cascade,
  reminder_type text not null check (reminder_type in ('30 days before deadline','14 days before deadline','7 days before deadline','when applications open')),
  email text,
  is_mock boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.labs (
  id text primary key,
  name text not null,
  organization text,
  research_area text,
  location text,
  city text,
  state text,
  zip text,
  fields jsonb not null default '[]'::jsonb,
  website text,
  contact_url text,
  summary text,
  cold_email_angle text,
  icebreaker_questions jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.hidden_local_opportunities (
  id text primary key,
  type text not null,
  name text not null,
  location text,
  city text,
  state text,
  zip text,
  radius int default 25,
  fields jsonb not null default '[]'::jsonb,
  next_step text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists opportunities_title_trgm on public.opportunities using gin (title gin_trgm_ops);
create index if not exists opportunities_org_trgm on public.opportunities using gin (organization gin_trgm_ops);
create index if not exists opportunities_location_idx on public.opportunities (state, city, zip, remote_status);
create index if not exists opportunities_stem_fields_gin on public.opportunities using gin (stem_fields);
create index if not exists opportunities_tags_gin on public.opportunities using gin (tags);
create index if not exists saved_client_idx on public.saved_opportunities (client_id);
create index if not exists applied_client_idx on public.applied_opportunities (client_id);
create index if not exists alerts_client_idx on public.alerts (client_id);

create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end $$;

drop trigger if exists opportunities_set_updated_at on public.opportunities;
create trigger opportunities_set_updated_at before update on public.opportunities for each row execute function public.set_updated_at();
drop trigger if exists profiles_set_updated_at on public.student_profiles;
create trigger profiles_set_updated_at before update on public.student_profiles for each row execute function public.set_updated_at();
drop trigger if exists applied_set_updated_at on public.applied_opportunities;
create trigger applied_set_updated_at before update on public.applied_opportunities for each row execute function public.set_updated_at();

alter table public.opportunities enable row level security;
alter table public.student_profiles enable row level security;
alter table public.saved_opportunities enable row level security;
alter table public.applied_opportunities enable row level security;
alter table public.alerts enable row level security;
alter table public.labs enable row level security;
alter table public.hidden_local_opportunities enable row level security;

-- Demo-friendly public policies. Tighten before production auth launch.
drop policy if exists "public read opportunities" on public.opportunities;
create policy "public read opportunities" on public.opportunities for select using (true);
drop policy if exists "public read labs" on public.labs;
create policy "public read labs" on public.labs for select using (true);
drop policy if exists "public read hidden local" on public.hidden_local_opportunities;
create policy "public read hidden local" on public.hidden_local_opportunities for select using (true);

drop policy if exists "public demo read saved" on public.saved_opportunities;
create policy "public demo read saved" on public.saved_opportunities for select using (true);
drop policy if exists "public demo write saved" on public.saved_opportunities;
create policy "public demo write saved" on public.saved_opportunities for insert with check (true);
drop policy if exists "public demo update saved" on public.saved_opportunities;
create policy "public demo update saved" on public.saved_opportunities for update using (true);
drop policy if exists "public demo delete saved" on public.saved_opportunities;
create policy "public demo delete saved" on public.saved_opportunities for delete using (true);

drop policy if exists "public demo read applied" on public.applied_opportunities;
create policy "public demo read applied" on public.applied_opportunities for select using (true);
drop policy if exists "public demo write applied" on public.applied_opportunities;
create policy "public demo write applied" on public.applied_opportunities for insert with check (true);
drop policy if exists "public demo update applied" on public.applied_opportunities;
create policy "public demo update applied" on public.applied_opportunities for update using (true);
drop policy if exists "public demo delete applied" on public.applied_opportunities;
create policy "public demo delete applied" on public.applied_opportunities for delete using (true);

drop policy if exists "public demo read alerts" on public.alerts;
create policy "public demo read alerts" on public.alerts for select using (true);
drop policy if exists "public demo write alerts" on public.alerts;
create policy "public demo write alerts" on public.alerts for insert with check (true);

-- For imports: Supabase Table Editor can import exports/opportunities.csv directly.
