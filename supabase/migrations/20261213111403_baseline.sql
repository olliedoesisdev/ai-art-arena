-- =============================================================================
-- Baseline schema: AI Art Arena relaunch
-- Design record: docs/schema-design.md
--
-- Principles:
--   1. Deny by default: no table, column or function is reachable by anon or
--      authenticated unless granted below.
--   2. Grants decide WHICH COLUMNS a role may touch; RLS decides WHICH ROWS.
--   3. Authorization never reads user_metadata (user-editable). Roles come from
--      app_metadata; verification comes from auth.users.
--   4. SECURITY DEFINER code lives in the unexposed `private` schema with an
--      empty search_path.
-- =============================================================================


-- -----------------------------------------------------------------------------
-- 0. Default privileges: make every future object deny-by-default
-- -----------------------------------------------------------------------------

-- Postgres grants EXECUTE on new functions to PUBLIC. Stop that for anything
-- created by this role, in any schema.
alter default privileges for role postgres revoke execute on functions from public;

-- Supabase grants table, sequence and function rights in `public` to anon and
-- authenticated. Remove those so new objects start locked.
alter default privileges for role postgres in schema public revoke all on tables    from anon, authenticated;
alter default privileges for role postgres in schema public revoke all on sequences from anon, authenticated;
alter default privileges for role postgres in schema public revoke all on functions from anon, authenticated;

create schema if not exists private;
revoke all on schema private from public;
-- authenticated needs USAGE so RLS policies can call private helpers.
-- `private` is not in PostgREST's exposed schemas, so nothing here is
-- callable through the API.
grant usage on schema private to authenticated;


-- -----------------------------------------------------------------------------
-- 1. Tables
-- -----------------------------------------------------------------------------

-- profiles: one per auth user. Deliberately holds no email and no role.
create table public.profiles (
  id            uuid primary key references auth.users (id) on delete cascade,
  username      text,
  display_name  text,
  bio           text,
  website_url   text,
  avatar_path   text,
  is_public     boolean     not null default true,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),

  constraint profiles_username_format
    check (username ~ '^[a-zA-Z0-9_-]{3,30}$'),
  constraint profiles_display_name_length
    check (char_length(display_name) between 1 and 50),
  constraint profiles_bio_length
    check (char_length(bio) <= 300),
  -- https only: blocks javascript: and data: URLs rendered as profile links
  constraint profiles_website_url_format
    check (website_url ~ '^https://[^\s<>"'']+$' and char_length(website_url) <= 200),
  -- avatar must live in the owner's own storage folder
  constraint profiles_avatar_path_owned
    check (avatar_path ~ ('^' || id::text || '/[A-Za-z0-9._-]+$'))
);

create unique index profiles_username_lower_key on public.profiles (lower(username));


-- contests: phase is computed from the dates (see contest_phase), not stored.
create table public.contests (
  id                    uuid primary key default gen_random_uuid(),
  contest_number        integer     not null unique check (contest_number > 0),
  title                 text        not null check (char_length(title) between 1 and 120),
  description           text        check (char_length(description) <= 2000),
  contest_type          text        not null default 'ai_art' check (contest_type in ('ai_art', 'photo')),
  theme                 text        check (char_length(theme) <= 80),
  theme_description     text        check (char_length(theme_description) <= 1000),
  published_at          timestamptz,                -- null = draft
  submissions_open_at   timestamptz,                -- null = admin-curated only
  start_date            timestamptz not null,       -- voting opens
  end_date              timestamptz not null,       -- voting closes
  max_entries_per_user  smallint    not null default 1 check (max_entries_per_user between 1 and 10),
  max_entries           integer     check (max_entries > 0),   -- null = unlimited
  created_by            uuid        default auth.uid() references public.profiles (id) on delete set null,
  created_at            timestamptz not null default now(),
  updated_at            timestamptz not null default now(),

  constraint contests_dates_order
    check (end_date > start_date),
  constraint contests_submission_window
    check (submissions_open_at is null or submissions_open_at < start_date)
);

create index contests_created_by_idx on public.contests (created_by);


-- entries: merged artworks + submissions. One row from upload to archive.
create table public.entries (
  id                uuid primary key default gen_random_uuid(),
  contest_id        uuid        not null references public.contests (id) on delete cascade,
  submitted_by      uuid        references public.profiles (id) on delete cascade, -- null = admin-curated
  title             text        not null check (char_length(title) between 1 and 100),
  description       text        check (char_length(description) <= 500),
  status            text        not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  rejection_reason  text        check (char_length(rejection_reason) <= 500),
  original_path     text,       -- key in private `entry-uploads` bucket
  public_path       text,       -- key in public `entries` bucket, set on approval
  display_order     integer     not null default 0,
  vote_count        integer     not null default 0 check (vote_count >= 0), -- trigger-maintained only
  reviewed_by       uuid        references public.profiles (id) on delete set null,
  reviewed_at       timestamptz,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now(),

  -- lets votes reference (entry, contest) together so a vote can never point
  -- at an entry from a different contest
  constraint entries_id_contest_key unique (id, contest_id),
  constraint entries_approved_has_public_image
    check (status <> 'approved' or public_path is not null),
  constraint entries_has_image
    check (original_path is not null or public_path is not null)
);

create index entries_contest_listing_idx on public.entries (contest_id, status, display_order);
create index entries_submitted_by_idx    on public.entries (submitted_by) where submitted_by is not null;
create index entries_reviewed_by_idx     on public.entries (reviewed_by)  where reviewed_by  is not null;
create index entries_leaderboard_idx     on public.entries (vote_count desc) where status = 'approved';


-- votes: one per user per contest, immutable.
create table public.votes (
  id          uuid primary key default gen_random_uuid(),
  contest_id  uuid        not null,
  entry_id    uuid        not null,
  user_id     uuid        not null default auth.uid() references public.profiles (id) on delete cascade,
  created_at  timestamptz not null default now(),

  constraint votes_one_per_contest unique (user_id, contest_id),
  constraint votes_entry_in_contest
    foreign key (entry_id, contest_id) references public.entries (id, contest_id) on delete cascade
);

create index votes_entry_contest_idx on public.votes (entry_id, contest_id);
create index votes_contest_idx       on public.votes (contest_id);


-- -----------------------------------------------------------------------------
-- 2. Helper functions (private, never exposed via the API)
-- -----------------------------------------------------------------------------

-- Admin role comes from app_metadata, which only the service role can write.
create function private.is_admin()
returns boolean
language sql stable
set search_path = ''
as $$
  select coalesce((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin', false);
$$;

-- Verified = confirmed email, not anonymous, not banned, not soft-deleted.
-- Reads auth.users (not the JWT) so it reflects current state.
create function private.is_verified_user()
returns boolean
language sql stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from auth.users u
    where u.id = auth.uid()
      and u.email_confirmed_at is not null
      and u.is_anonymous is false
      and (u.banned_until is null or u.banned_until <= now())
      and u.deleted_at is null
  );
$$;

grant execute on function private.is_admin()         to authenticated;
grant execute on function private.is_verified_user() to authenticated;


-- -----------------------------------------------------------------------------
-- 3. Trigger functions
-- -----------------------------------------------------------------------------

create function private.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- Create a profile row for every new auth user.
create function private.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id) values (new.id);
  return new;
end;
$$;

-- Username is a URL contract: settable once, then only changeable outside the
-- API (SQL editor / service role).
create function private.lock_username()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if old.username is not null
     and new.username is distinct from old.username
     and current_user in ('anon', 'authenticated') then
    raise exception 'USERNAME_IMMUTABLE' using errcode = 'P0001';
  end if;
  return new;
end;
$$;

-- Review stamps are written by the database, so they cannot be spoofed.
create function private.stamp_review()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.status is distinct from old.status then
    new.reviewed_by := auth.uid();
    new.reviewed_at := now();
  end if;
  return new;
end;
$$;

-- Per-user and total entry caps. Locks the contest row so concurrent
-- submissions are serialized and cannot both slip under the cap.
create function private.enforce_entry_limits()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_per_user  smallint;
  v_total     integer;
  v_count     integer;
begin
  if new.submitted_by is null then
    return new; -- admin-curated entries are not capped
  end if;

  select c.max_entries_per_user, c.max_entries
    into v_per_user, v_total
  from public.contests c
  where c.id = new.contest_id
  for no key update;

  select count(*) into v_count
  from public.entries e
  where e.contest_id = new.contest_id
    and e.submitted_by = new.submitted_by
    and e.status <> 'rejected';

  if v_count >= v_per_user then
    raise exception 'ENTRY_LIMIT_PER_USER' using errcode = 'P0001';
  end if;

  if v_total is not null then
    select count(*) into v_count
    from public.entries e
    where e.contest_id = new.contest_id
      and e.status <> 'rejected';

    if v_count >= v_total then
      raise exception 'ENTRY_LIMIT_TOTAL' using errcode = 'P0001';
    end if;
  end if;

  return new;
end;
$$;

-- The only writer of entries.vote_count. Voters have no UPDATE right on entries.
create function private.sync_vote_count()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    update public.entries set vote_count = vote_count + 1 where id = new.entry_id;
  elsif tg_op = 'DELETE' then
    update public.entries set vote_count = vote_count - 1 where id = old.entry_id;
  end if;
  return null;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function private.handle_new_user();

create trigger profiles_set_updated_at before update on public.profiles
  for each row execute function private.set_updated_at();
create trigger profiles_lock_username before update of username on public.profiles
  for each row execute function private.lock_username();

create trigger contests_set_updated_at before update on public.contests
  for each row execute function private.set_updated_at();

create trigger entries_set_updated_at before update on public.entries
  for each row execute function private.set_updated_at();
create trigger entries_stamp_review before update of status on public.entries
  for each row execute function private.stamp_review();
create trigger entries_enforce_limits before insert on public.entries
  for each row execute function private.enforce_entry_limits();

create trigger votes_sync_count after insert or delete on public.votes
  for each row execute function private.sync_vote_count();


-- -----------------------------------------------------------------------------
-- 4. Public functions (callable via the API)
-- -----------------------------------------------------------------------------

-- Computed column: select=*,contest_phase via PostgREST.
create function public.contest_phase(c public.contests)
returns text
language sql stable
set search_path = ''
as $$
  select case
    when c.published_at is null or c.published_at > now() then 'draft'
    when now() < c.start_date                              then 'upcoming'
    when now() < c.end_date                                then 'active'
    else 'archived'
  end;
$$;

-- SECURITY INVOKER: counts only what the caller may already see via RLS.
-- total_votes sums the visible denormalized counters, so anon never touches votes.
create function public.get_homepage_stats()
returns table (total_votes bigint, total_entries bigint, total_contests bigint, active_contests bigint)
language sql stable
set search_path = ''
as $$
  select
    (select coalesce(sum(e.vote_count), 0)::bigint from public.entries e where e.status = 'approved'),
    (select count(*) from public.entries e where e.status = 'approved'),
    (select count(*) from public.contests c where c.published_at <= now()),
    (select count(*) from public.contests c
       where c.published_at <= now() and c.start_date <= now() and now() < c.end_date);
$$;

grant execute on function public.contest_phase(public.contests) to anon, authenticated;
grant execute on function public.get_homepage_stats()           to anon, authenticated;


-- -----------------------------------------------------------------------------
-- 5. Grants (columns) — RLS below decides rows
-- -----------------------------------------------------------------------------

revoke all on public.profiles, public.contests, public.entries, public.votes from anon, authenticated;

grant select on public.profiles to anon, authenticated;
grant update (username, display_name, bio, website_url, avatar_path, is_public)
  on public.profiles to authenticated;

grant select on public.contests to anon, authenticated;
grant insert (contest_number, title, description, contest_type, theme, theme_description,
              published_at, submissions_open_at, start_date, end_date,
              max_entries_per_user, max_entries)
  on public.contests to authenticated;
grant update (contest_number, title, description, contest_type, theme, theme_description,
              published_at, submissions_open_at, start_date, end_date,
              max_entries_per_user, max_entries)
  on public.contests to authenticated;
grant delete on public.contests to authenticated;

grant select on public.entries to anon, authenticated;
-- vote_count, reviewed_by, reviewed_at are never client-writable
grant insert (contest_id, submitted_by, title, description, status,
              original_path, public_path, display_order)
  on public.entries to authenticated;
grant update (title, description, status, rejection_reason, public_path, display_order)
  on public.entries to authenticated;
grant delete on public.entries to authenticated;

-- user_id is filled by its default (auth.uid()); clients cannot supply it
grant select on public.votes to authenticated;
grant insert (contest_id, entry_id) on public.votes to authenticated;
grant delete on public.votes to authenticated;


-- -----------------------------------------------------------------------------
-- 6. Row Level Security
--    One permissive policy per (role, action) to avoid OR-ed policy overhead.
-- -----------------------------------------------------------------------------

alter table public.profiles enable row level security;
alter table public.contests enable row level security;
alter table public.entries  enable row level security;
alter table public.votes    enable row level security;

-- profiles --------------------------------------------------------------------
create policy profiles_select_anon on public.profiles
  for select to anon
  using (is_public);

create policy profiles_select_auth on public.profiles
  for select to authenticated
  using (is_public or id = (select auth.uid()) or (select private.is_admin()));

create policy profiles_update_own on public.profiles
  for update to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

-- contests --------------------------------------------------------------------
create policy contests_select_anon on public.contests
  for select to anon
  using (published_at <= now());

create policy contests_select_auth on public.contests
  for select to authenticated
  using (published_at <= now() or (select private.is_admin()));

create policy contests_insert_admin on public.contests
  for insert to authenticated
  with check ((select private.is_admin()));

create policy contests_update_admin on public.contests
  for update to authenticated
  using ((select private.is_admin()))
  with check ((select private.is_admin()));

create policy contests_delete_admin on public.contests
  for delete to authenticated
  using ((select private.is_admin()));

-- entries ---------------------------------------------------------------------
create policy entries_select_anon on public.entries
  for select to anon
  using (
    status = 'approved'
    and exists (
      select 1 from public.contests c
      where c.id = entries.contest_id and c.published_at <= now()
    )
  );

create policy entries_select_auth on public.entries
  for select to authenticated
  using (
    (status = 'approved'
      and exists (
        select 1 from public.contests c
        where c.id = entries.contest_id and c.published_at <= now()
      ))
    or submitted_by = (select auth.uid())
    or (select private.is_admin())
  );

create policy entries_insert on public.entries
  for insert to authenticated
  with check (
    (select private.is_admin())
    or (
      -- a regular user submitting their own work
      submitted_by = (select auth.uid())
      and status = 'pending'
      and public_path is null
      and display_order = 0
      and (select private.is_verified_user())
      -- the upload must exist, in the caller's own private folder
      and split_part(original_path, '/', 1) = (select auth.uid())::text
      and exists (
        select 1 from storage.objects o
        where o.bucket_id = 'entry-uploads' and o.name = entries.original_path
      )
      -- contest is published and inside its submission window
      and exists (
        select 1 from public.contests c
        where c.id = entries.contest_id
          and c.published_at <= now()
          and c.submissions_open_at <= now()
          and now() < c.start_date
      )
    )
  );

create policy entries_update_admin on public.entries
  for update to authenticated
  using ((select private.is_admin()))
  with check ((select private.is_admin()));

create policy entries_delete on public.entries
  for delete to authenticated
  using (
    (select private.is_admin())
    or (submitted_by = (select auth.uid()) and status = 'pending')
  );

-- votes -----------------------------------------------------------------------
create policy votes_select on public.votes
  for select to authenticated
  using (user_id = (select auth.uid()) or (select private.is_admin()));

create policy votes_insert on public.votes
  for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and (select private.is_verified_user())
    and exists (
      select 1
      from public.entries e
      join public.contests c on c.id = e.contest_id
      where e.id = votes.entry_id
        and e.contest_id = votes.contest_id
        and e.status = 'approved'
        and c.published_at <= now()
        and c.start_date <= now()
        and now() < c.end_date
    )
  );

create policy votes_delete_admin on public.votes
  for delete to authenticated
  using ((select private.is_admin()));


-- -----------------------------------------------------------------------------
-- 7. Storage
-- -----------------------------------------------------------------------------

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('avatars',       'avatars',       true,   2097152, array['image/webp', 'image/jpeg', 'image/png']),
  ('entry-uploads', 'entry-uploads', false, 10485760, array['image/webp', 'image/jpeg', 'image/png']),
  ('entries',       'entries',       true,  10485760, array['image/webp', 'image/jpeg'])
on conflict (id) do update
  set public             = excluded.public,
      file_size_limit    = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- avatars: owner manages their own {uid}/ folder. Public reads go through the
-- public URL and need no policy; listing stays private.
create policy avatars_select_own on storage.objects
  for select to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy avatars_insert_own on storage.objects
  for insert to authenticated
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy avatars_update_own on storage.objects
  for update to authenticated
  using      (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text)
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy avatars_delete_own on storage.objects
  for delete to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);

-- entry-uploads (private): verified owner writes own folder; admin reviews all.
-- No UPDATE policy: uploads cannot be overwritten after submission.
create policy entry_uploads_select on storage.objects
  for select to authenticated
  using (
    bucket_id = 'entry-uploads'
    and ((storage.foldername(name))[1] = (select auth.uid())::text or (select private.is_admin()))
  );

create policy entry_uploads_insert_own on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'entry-uploads'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and (select private.is_verified_user())
  );

create policy entry_uploads_delete on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'entry-uploads'
    and ((storage.foldername(name))[1] = (select auth.uid())::text or (select private.is_admin()))
  );

-- entries (public): admin-only writes.
create policy entries_bucket_select_admin on storage.objects
  for select to authenticated
  using (bucket_id = 'entries' and (select private.is_admin()));

create policy entries_bucket_insert_admin on storage.objects
  for insert to authenticated
  with check (bucket_id = 'entries' and (select private.is_admin()));

create policy entries_bucket_update_admin on storage.objects
  for update to authenticated
  using      (bucket_id = 'entries' and (select private.is_admin()))
  with check (bucket_id = 'entries' and (select private.is_admin()));

create policy entries_bucket_delete_admin on storage.objects
  for delete to authenticated
  using (bucket_id = 'entries' and (select private.is_admin()));


-- -----------------------------------------------------------------------------
-- 8. Realtime: live vote counts. Subscribers only receive rows RLS lets them see.
-- -----------------------------------------------------------------------------

alter publication supabase_realtime add table public.entries;
