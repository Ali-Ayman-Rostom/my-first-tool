-- =============================================================================
-- EUI Campus Hub — Row Level Security (RLS) Policies
-- =============================================================================
-- Review carefully before executing in the Supabase SQL Editor.
-- Covers all public tables:
--   - public.profiles
--   - public.events
--   - public.registrations
--   - public.clubs
--   - public.lost_and_found
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1. Helper Function: public.is_admin()
-- -----------------------------------------------------------------------------
-- SECURITY DEFINER prevents RLS recursion when policies on public.profiles
-- (or other tables) need to check whether the current user is an admin.
-- Uses `set search_path = ''` and explicit `(select auth.uid())` per Supabase
-- Postgres security & performance best practices.
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.profiles
    where id = (select auth.uid())
      and role = 'admin'
  );
$$;

revoke all on function public.is_admin() from public;
revoke execute on function public.is_admin() from anon;
grant execute on function public.is_admin() to authenticated;

-- -----------------------------------------------------------------------------
-- 2. Enable RLS on all public tables
-- -----------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.events enable row level security;
alter table public.registrations enable row level security;
alter table public.clubs enable row level security;
alter table public.lost_and_found enable row level security;

-- -----------------------------------------------------------------------------
-- 3. Policies for public.profiles
-- -----------------------------------------------------------------------------
drop policy if exists "profiles_select_own_or_admin" on public.profiles;
create policy "profiles_select_own_or_admin"
  on public.profiles
  for select
  to authenticated
  using (
    (select auth.uid()) = id
    or (select public.is_admin())
  );

drop policy if exists "profiles_insert_own_student" on public.profiles;
create policy "profiles_insert_own_student"
  on public.profiles
  for insert
  to authenticated
  with check (
    (select auth.uid()) = id
    and role = 'student'
  );

drop policy if exists "profiles_update_own_non_admin" on public.profiles;
create policy "profiles_update_own_non_admin"
  on public.profiles
  for update
  to authenticated
  using ((select auth.uid()) = id)
  with check (
    (select auth.uid()) = id
    and (
      role = 'student'
      or (select public.is_admin())
    )
  );

drop policy if exists "profiles_update_admin" on public.profiles;
create policy "profiles_update_admin"
  on public.profiles
  for update
  to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

drop policy if exists "profiles_delete_admin" on public.profiles;
create policy "profiles_delete_admin"
  on public.profiles
  for delete
  to authenticated
  using ((select public.is_admin()));

-- -----------------------------------------------------------------------------
-- 4. Policies for public.events
-- -----------------------------------------------------------------------------
drop policy if exists "events_select_public" on public.events;
create policy "events_select_public"
  on public.events
  for select
  to anon, authenticated
  using (true);

drop policy if exists "events_insert_admin" on public.events;
create policy "events_insert_admin"
  on public.events
  for insert
  to authenticated
  with check ((select public.is_admin()));

drop policy if exists "events_update_admin" on public.events;
create policy "events_update_admin"
  on public.events
  for update
  to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

drop policy if exists "events_delete_admin" on public.events;
create policy "events_delete_admin"
  on public.events
  for delete
  to authenticated
  using ((select public.is_admin()));

-- -----------------------------------------------------------------------------
-- 5. Policies for public.clubs
-- -----------------------------------------------------------------------------
drop policy if exists "clubs_select_public" on public.clubs;
create policy "clubs_select_public"
  on public.clubs
  for select
  to anon, authenticated
  using (true);

drop policy if exists "clubs_insert_admin" on public.clubs;
create policy "clubs_insert_admin"
  on public.clubs
  for insert
  to authenticated
  with check ((select public.is_admin()));

drop policy if exists "clubs_update_admin" on public.clubs;
create policy "clubs_update_admin"
  on public.clubs
  for update
  to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

drop policy if exists "clubs_delete_admin" on public.clubs;
create policy "clubs_delete_admin"
  on public.clubs
  for delete
  to authenticated
  using ((select public.is_admin()));

-- -----------------------------------------------------------------------------
-- 6. Policies for public.lost_and_found
-- -----------------------------------------------------------------------------
drop policy if exists "lost_and_found_select_public" on public.lost_and_found;
create policy "lost_and_found_select_public"
  on public.lost_and_found
  for select
  to anon, authenticated
  using (true);

drop policy if exists "lost_and_found_insert_authenticated_owner" on public.lost_and_found;
create policy "lost_and_found_insert_authenticated_owner"
  on public.lost_and_found
  for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "lost_and_found_update_owner_or_admin" on public.lost_and_found;
create policy "lost_and_found_update_owner_or_admin"
  on public.lost_and_found
  for update
  to authenticated
  using (
    (select auth.uid()) = user_id
    or (select public.is_admin())
  )
  with check (
    (select auth.uid()) = user_id
    or (select public.is_admin())
  );

drop policy if exists "lost_and_found_delete_owner_or_admin" on public.lost_and_found;
create policy "lost_and_found_delete_owner_or_admin"
  on public.lost_and_found
  for delete
  to authenticated
  using (
    (select auth.uid()) = user_id
    or (select public.is_admin())
  );

-- -----------------------------------------------------------------------------
-- 7. Policies for public.registrations
-- -----------------------------------------------------------------------------
-- Note: public.registrations identifies attendees via `student_email` (matching
-- the authenticated user's JWT email claim) rather than a `user_id` column.
--
-- IMPORTANT NOTE FOR SEAT COUNTS:
-- The policy below strictly scopes SELECT to a student's own rows + admins.
-- Because `getRegistrationCount()` / `getRegistrationCountsByEventIds()` query
-- `public.registrations` directly as an authenticated student, seat counts on
-- `/` and `/events/[id]` will only reflect the student's own rows unless you
-- also switch seat-count queries to a SECURITY DEFINER RPC (recommended).
drop policy if exists "registrations_select_own_or_admin" on public.registrations;
create policy "registrations_select_own_or_admin"
  on public.registrations
  for select
  to authenticated
  using (
    lower(student_email) = lower(coalesce((select auth.jwt() ->> 'email'), ''))
    or (select public.is_admin())
  );

drop policy if exists "registrations_insert_own_or_admin" on public.registrations;
create policy "registrations_insert_own_or_admin"
  on public.registrations
  for insert
  to authenticated
  with check (
    lower(student_email) = lower(coalesce((select auth.jwt() ->> 'email'), ''))
    or (select public.is_admin())
  );

-- QR check-in / manual attendance toggling is restricted to admins.
drop policy if exists "registrations_update_admin_checkin" on public.registrations;
create policy "registrations_update_admin_checkin"
  on public.registrations
  for update
  to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

drop policy if exists "registrations_delete_own_or_admin" on public.registrations;
create policy "registrations_delete_own_or_admin"
  on public.registrations
  for delete
  to authenticated
  using (
    lower(student_email) = lower(coalesce((select auth.jwt() ->> 'email'), ''))
    or (select public.is_admin())
  );
