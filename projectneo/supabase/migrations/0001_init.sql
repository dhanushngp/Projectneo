-- ProjectNeo initial schema

create extension if not exists "pgcrypto";

-- Helpers
create or replace function public.is_admin()
returns boolean
language sql
stable
as $$
  select coalesce(auth.jwt() ->> 'email', '') ilike 'dhanush31101@gmail.com'
$$;

-- Profiles
create table if not exists public.profiles (
  user_id uuid primary key references auth.users (id) on delete cascade,
  display_name text,
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

create policy "profiles: read own"
on public.profiles for select
using (user_id = auth.uid() or public.is_admin());

create policy "profiles: update own"
on public.profiles for update
using (user_id = auth.uid())
with check (user_id = auth.uid());

-- Create profile row on signup
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (user_id, display_name)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'name', split_part(new.email, '@', 1)))
  on conflict (user_id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute procedure public.handle_new_user();

-- YouTube account connection (OAuth tokens)
create table if not exists public.youtube_accounts (
  user_id uuid primary key references auth.users (id) on delete cascade,
  channel_id text,
  channel_title text,
  access_token text,
  refresh_token text,
  scope text,
  token_type text,
  expires_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.youtube_accounts enable row level security;

create policy "youtube_accounts: read own"
on public.youtube_accounts for select
using (user_id = auth.uid() or public.is_admin());

create policy "youtube_accounts: upsert own"
on public.youtube_accounts for insert
with check (user_id = auth.uid());

create policy "youtube_accounts: update own"
on public.youtube_accounts for update
using (user_id = auth.uid())
with check (user_id = auth.uid());

-- Courses (from playlists)
create table if not exists public.courses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  playlist_url text not null,
  playlist_id text not null,
  title text,
  channel_title text,
  total_videos int not null default 0,
  total_seconds int not null default 0,
  status text not null default 'draft', -- draft | synced | completed
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists courses_user_id_idx on public.courses (user_id);
create index if not exists courses_playlist_id_idx on public.courses (playlist_id);

alter table public.courses enable row level security;

create policy "courses: read own"
on public.courses for select
using (user_id = auth.uid() or public.is_admin());

create policy "courses: insert own"
on public.courses for insert
with check (user_id = auth.uid());

create policy "courses: update own"
on public.courses for update
using (user_id = auth.uid() or public.is_admin())
with check (user_id = auth.uid() or public.is_admin());

-- Course videos (playlist items)
create table if not exists public.course_videos (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.courses (id) on delete cascade,
  video_id text not null,
  position int not null,
  title text,
  duration_seconds int not null default 0,
  created_at timestamptz not null default now(),
  unique (course_id, video_id)
);

create index if not exists course_videos_course_id_idx on public.course_videos (course_id);

alter table public.course_videos enable row level security;

create policy "course_videos: read course owner"
on public.course_videos for select
using (
  exists (
    select 1 from public.courses c
    where c.id = course_id and (c.user_id = auth.uid() or public.is_admin())
  )
);

create policy "course_videos: admin manage"
on public.course_videos for all
using (public.is_admin())
with check (public.is_admin());

-- Per-user progress per video
create table if not exists public.video_progress (
  user_id uuid not null references auth.users (id) on delete cascade,
  course_video_id uuid not null references public.course_videos (id) on delete cascade,
  watched_seconds int not null default 0,
  completed boolean not null default false,
  completed_at timestamptz,
  last_watched_at timestamptz,
  updated_at timestamptz not null default now(),
  primary key (user_id, course_video_id)
);

alter table public.video_progress enable row level security;

create policy "video_progress: read own"
on public.video_progress for select
using (user_id = auth.uid() or public.is_admin());

create policy "video_progress: upsert own"
on public.video_progress for insert
with check (user_id = auth.uid());

create policy "video_progress: update own"
on public.video_progress for update
using (user_id = auth.uid())
with check (user_id = auth.uid());

-- Certificates
create table if not exists public.certificate_templates (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  template_html text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.certificate_templates enable row level security;

create policy "certificate_templates: admin only"
on public.certificate_templates for all
using (public.is_admin())
with check (public.is_admin());

create table if not exists public.admin_settings (
  id int primary key default 1,
  certification_mode text not null default 'self_issued', -- self_issued | channel_owner
  active_template_id uuid references public.certificate_templates (id),
  updated_at timestamptz not null default now()
);

alter table public.admin_settings enable row level security;

create policy "admin_settings: read all"
on public.admin_settings for select
using (true);

create policy "admin_settings: admin update"
on public.admin_settings for all
using (public.is_admin())
with check (public.is_admin());

insert into public.admin_settings (id, certification_mode)
values (1, 'self_issued')
on conflict (id) do nothing;

create table if not exists public.certificates (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  course_id uuid not null references public.courses (id) on delete cascade,
  verification_code text not null unique,
  issued_at timestamptz not null default now(),
  issued_by uuid references auth.users (id),
  certificate_html text not null,
  created_at timestamptz not null default now(),
  unique (user_id, course_id)
);

create index if not exists certificates_user_id_idx on public.certificates (user_id);

alter table public.certificates enable row level security;

create policy "certificates: read own"
on public.certificates for select
using (user_id = auth.uid() or public.is_admin());

create policy "certificates: admin issue"
on public.certificates for insert
with check (public.is_admin());

create policy "certificates: admin update"
on public.certificates for update
using (public.is_admin())
with check (public.is_admin());

-- Channel-owner verification requests (when certification_mode = channel_owner)
create table if not exists public.channel_verification_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  course_id uuid not null references public.courses (id) on delete cascade,
  channel_contact text,
  status text not null default 'pending', -- pending | approved | rejected
  notes text,
  requested_at timestamptz not null default now(),
  resolved_at timestamptz,
  resolved_by uuid references auth.users (id),
  unique (user_id, course_id)
);

alter table public.channel_verification_requests enable row level security;

create policy "channel_requests: read own"
on public.channel_verification_requests for select
using (user_id = auth.uid() or public.is_admin());

create policy "channel_requests: insert own"
on public.channel_verification_requests for insert
with check (user_id = auth.uid());

create policy "channel_requests: admin update"
on public.channel_verification_requests for update
using (public.is_admin())
with check (public.is_admin());

