-- DIY Calc Pro by Seiton Home
-- 007: record the Ley 1581 data-processing authorization given at registration
-- (audit M-07). Written only by /api/register with the service role; users can't
-- edit it (006 limits their UPDATE to full_name).

alter table public.users_profile
  add column if not exists data_consent_at timestamptz,
  add column if not exists privacy_policy_version text;

comment on column public.users_profile.data_consent_at is 'When the user authorized personal-data processing (Ley 1581 de 2012) at signup';
comment on column public.users_profile.privacy_policy_version is 'Version of the privacy policy the user accepted (PRIVACY_POLICY_VERSION in src/lib/api-schemas.ts)';

-- ROLLBACK:
--   alter table public.users_profile drop column if exists data_consent_at, drop column if exists privacy_policy_version;
