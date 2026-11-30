-- AcademiaFlow PostgreSQL Schema for Supabase
-- Run against: db.nffwljkfvybsncvxtmlz.supabase.co

-- 1. Normalized Relational Tables (visible in Supabase Table Editor)
create table if not exists public.af_users (
  id text primary key,
  name text not null,
  initials text not null,
  email text not null unique,
  role text not null check (role in ('student', 'lecturer')),
  institution text not null,
  student_id text,
  password text,
  created_at timestamptz default now()
);

alter table public.af_users add column if not exists password text;
alter table public.af_users enable row level security;

drop policy if exists "Allow anon read af_users" on public.af_users;
create policy "Allow anon read af_users"
  on public.af_users for select
  using (true);

drop policy if exists "Allow anon insert af_users" on public.af_users;
create policy "Allow anon insert af_users"
  on public.af_users for insert
  with check (true);

drop policy if exists "Allow anon update af_users" on public.af_users;
create policy "Allow anon update af_users"
  on public.af_users for update
  using (true)
  with check (true);

drop policy if exists "Allow anon delete af_users" on public.af_users;
create policy "Allow anon delete af_users"
  on public.af_users for delete
  using (true);

create table if not exists public.af_courses (
  id text primary key,
  code text not null,
  section text not null,
  semester text,
  title text not null,
  join_code text not null unique,
  lecturer_id text not null references public.af_users(id),
  lecturer_name text not null,
  student_count integer not null default 0,
  group_count integer not null default 0,
  enrolled_student_ids jsonb not null default '[]'::jsonb,
  created_at timestamptz default now()
);

create table if not exists public.af_assignments (
  id text primary key,
  course_id text not null references public.af_courses(id) on delete cascade,
  course_code text not null,
  title text not null,
  description text not null,
  due_date text not null,
  require_evidence boolean not null default true,
  auto_remind_overdue boolean not null default true,
  max_hold_days integer not null default 3,
  group_count integer not null default 11,
  created_at timestamptz default now()
);

create table if not exists public.af_groups (
  id text primary key,
  name text not null,
  course_id text not null references public.af_courses(id) on delete cascade,
  course_code text not null,
  assignment_id text not null,
  assignment_title text not null,
  progress_pct integer not null default 0,
  health text not null check (health in ('on_track', 'stalled', 'overdue')),
  issue_summary text,
  issue_since text,
  members jsonb not null default '[]'::jsonb,
  created_at timestamptz default now()
);

create table if not exists public.af_subtasks (
  id text primary key,
  "order" integer not null,
  title text not null,
  description text not null,
  group_id text not null references public.af_groups(id) on delete cascade,
  holder_id text not null,
  holder_name text not null,
  pending_to_id text,
  pending_to_name text,
  status text not null check (status in ('waiting', 'holding', 'handover_pending', 'done', 'returned', 'overdue')),
  due_date text not null,
  updated_at text not null,
  evidence_url text,
  evidence_label text,
  handover_note text,
  evidences jsonb not null default '[]'::jsonb,
  history jsonb not null default '[]'::jsonb
);

create table if not exists public.af_handovers (
  id text primary key,
  subtask_id text not null,
  subtask_title text not null,
  group_id text not null,
  group_name text not null,
  course_code text not null,
  from_id text not null,
  from_name text not null,
  to_id text not null,
  to_name text not null,
  note text not null,
  evidence_url text,
  evidence_label text,
  sent_at text not null,
  status text not null check (status in ('pending', 'accepted', 'returned')),
  return_reason text,
  created_at timestamptz default now()
);

create table if not exists public.af_reports (
  id text primary key,
  group_id text not null,
  group_name text not null,
  course_code text not null,
  reporter_name text not null,
  target_member_name text not null,
  reason text not null,
  created_at text not null,
  status text not null check (status in ('open', 'resolved')),
  lecturer_note text
);

-- 2. Realtime Sync Table for Live Multi-Browser Demo
create table if not exists public.af_app_state (
  id text primary key,
  payload jsonb not null,
  updated_at timestamptz not null default now()
);

alter table public.af_app_state enable row level security;

drop policy if exists "Allow anon read af_app_state" on public.af_app_state;
create policy "Allow anon read af_app_state"
  on public.af_app_state for select
  using (true);

drop policy if exists "Allow anon upsert af_app_state" on public.af_app_state;
create policy "Allow anon upsert af_app_state"
  on public.af_app_state for insert
  with check (true);

drop policy if exists "Allow anon update af_app_state" on public.af_app_state;
create policy "Allow anon update af_app_state"
  on public.af_app_state for update
  using (true)
  with check (true);

-- Enable Realtime on af_app_state (ignore error if already added)
do $$
begin
  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'af_app_state'
  ) then
    alter publication supabase_realtime add table public.af_app_state;
  end if;
end $$;

