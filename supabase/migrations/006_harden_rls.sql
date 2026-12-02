-- DIY Calc Pro by Seiton Home
-- 006: close privilege escalation and free-license holes (audit 2026-12-02: C-01,
-- C-02, M-01, M-08, B-01, B-02).
--
-- DEPLOY ORDER: ship the app version where /api/activate-license writes with the
-- service_role key (same commit as this file) BEFORE or together with this SQL.
-- If this runs first, buyers activating a code get "license_update_failed".
-- See docs/seguridad-migraciones.md.

-- ------------------------------------------------------------
-- users_profile: a user may only edit their own display name.
-- Rows are created by handle_new_user() (security definer), never by clients.
-- `role` and `email` are no longer writable from the browser (C-01, B-01).
-- ------------------------------------------------------------
drop policy if exists "users_profile_insert" on public.users_profile;
drop policy if exists "users_profile_update" on public.users_profile;
create policy "users_profile_update" on public.users_profile
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

revoke insert, update, delete on public.users_profile from anon, authenticated;
grant update (full_name) on public.users_profile to authenticated;

-- ------------------------------------------------------------
-- licenses: read own (or admin), write only from the server (service_role) (C-02).
-- ------------------------------------------------------------
drop policy if exists "licenses_insert" on public.licenses;
drop policy if exists "licenses_update" on public.licenses;
revoke insert, update, delete on public.licenses from anon, authenticated;

-- ------------------------------------------------------------
-- app_settings: the only table without RLS. The app doesn't use it; make it
-- read-only for signed-in users and closed to anon (M-01).
-- ------------------------------------------------------------
alter table public.app_settings enable row level security;
revoke insert, update, delete on public.app_settings from anon, authenticated;
revoke select on public.app_settings from anon;
drop policy if exists "app_settings_read" on public.app_settings;
create policy "app_settings_read" on public.app_settings
  for select to authenticated using (true);

-- ------------------------------------------------------------
-- activation_codes: legacy since 004 (codes live in Seiton). Nobody but admins
-- reads it, and the anon-callable checker is retired (M-08). The table itself is
-- kept until Cesar exports a backup; drop it in a later migration.
-- ------------------------------------------------------------
drop policy if exists "activation_codes_read" on public.activation_codes;
drop function if exists public.check_activation_code(text);
revoke all on public.activation_codes from anon;

-- ------------------------------------------------------------
-- formulas: "public" formulas are only readable by signed-in users (B-02).
-- No UI sets is_public today; this stops anonymous publishing via REST.
-- ------------------------------------------------------------
drop policy if exists "formulas_select" on public.formulas;
create policy "formulas_select" on public.formulas
  for select using (auth.uid() = user_id or (is_public and auth.role() = 'authenticated'));

-- is_admin() only makes sense for a signed-in user.
revoke execute on function public.is_admin() from public, anon;
grant execute on function public.is_admin() to authenticated;

-- ------------------------------------------------------------
-- Read-only checks after applying (SQL Editor):
--   select tablename, rowsecurity from pg_tables where schemaname = 'public';
--   select grantee, table_name, privilege_type, column_name
--     from information_schema.column_privileges
--     where table_schema = 'public' and table_name in ('users_profile', 'licenses')
--       and grantee in ('anon', 'authenticated');
-- ------------------------------------------------------------

-- ROLLBACK (only if something breaks; it reopens C-01/C-02):
--   grant insert, update on public.users_profile to authenticated;
--   create policy "users_profile_insert" on public.users_profile for insert with check (auth.uid() = user_id);
--   grant insert, update on public.licenses to authenticated;
--   create policy "licenses_insert" on public.licenses for insert with check (auth.uid() = user_id);
--   create policy "licenses_update" on public.licenses for update using (auth.uid() = user_id);
--   alter table public.app_settings disable row level security;
--   (check_activation_code: re-run its definition from 002_purchase_gated_access.sql)
