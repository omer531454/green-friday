-- =====================================================================
-- GREEN FRIDAY — initial schema
-- =====================================================================
-- Security model
--   * Anonymous visitors: may ONLY read the aggregated `campaign_stats` row
--     and the non-sensitive public fields of `campaign_settings`.
--   * Admins (auth user whose email is in admin_users): may read everything.
--   * All writes happen server-side through the service role (Next.js
--     route handlers / server actions) after an explicit admin check.
-- =====================================================================

create extension if not exists pgcrypto;

-- ---------- Enums ----------
create type participant_status as enum ('pending', 'approved', 'rejected');
create type pledge_status      as enum ('pledged', 'planted');
create type campaign_state     as enum ('draft', 'active', 'paused', 'closed');
create type admin_role         as enum ('admin', 'reviewer');

-- ---------- admin_users ----------
create table public.admin_users (
  id          uuid primary key default gen_random_uuid(),
  email       text not null,
  role        admin_role not null default 'admin',
  created_at  timestamptz not null default now()
);
create unique index admin_users_email_key on public.admin_users (lower(email));

-- ---------- campaign_settings (single row) ----------
create table public.campaign_settings (
  id                    smallint primary key default 1 check (id = 1),
  campaign_name         text not null default 'Green Friday',
  campaign_description  text not null default 'Laat de auto staan. Pak het OV. Samen planten we bomen.',
  campaign_goal         integer not null default 100 check (campaign_goal > 0),
  max_tree_pledges      integer not null default 100 check (max_tree_pledges >= 0),
  campaign_status       campaign_state not null default 'active',
  start_date            date,
  end_date              date,
  default_planting_project text not null default '',
  retention_days        integer not null default 365 check (retention_days between 30 and 3650),
  updated_at            timestamptz not null default now(),
  constraint campaign_dates_valid check (end_date is null or start_date is null or end_date >= start_date)
);
insert into public.campaign_settings (id) values (1);

-- ---------- participants ----------
create table public.participants (
  id                 uuid primary key default gen_random_uuid(),
  reference          text not null unique
                     default ('GF-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8))),
  first_name         text not null check (char_length(first_name) between 1 and 60),
  last_name          text not null check (char_length(last_name) between 1 and 80),
  email              text not null check (char_length(email) between 5 and 254),
  age_confirmed      boolean not null check (age_confirmed),
  participation_confirmed boolean not null check (participation_confirmed),
  privacy_accepted   boolean not null check (privacy_accepted),
  pledge_terms_accepted boolean not null check (pledge_terms_accepted),
  photo_marketing_consent boolean not null default false,
  photo_path         text,
  status             participant_status not null default 'pending',
  rejection_reason   text,
  created_at         timestamptz not null default now(),
  approved_at        timestamptz,
  rejected_at        timestamptz,
  reviewed_by        text,
  confirmation_email_sent_at timestamptz,
  approval_email_sent_at     timestamptz
);
-- One active (non-rejected) submission per e-mail address.
create unique index participants_email_active_key
  on public.participants (lower(email)) where status <> 'rejected';
create index participants_status_idx     on public.participants (status);
create index participants_created_at_idx on public.participants (created_at desc);

-- ---------- tree_pledges ----------
create sequence public.certificate_seq start 1;

create table public.tree_pledges (
  id                  uuid primary key default gen_random_uuid(),
  participant_id      uuid not null references public.participants(id) on delete cascade,
  status              pledge_status not null default 'pledged',
  pledged_at          timestamptz not null default now(),
  pledged_by          text,
  planted_at          date,
  planting_location   text,
  planting_project    text,
  evidence_path       text,
  planting_recorded_at timestamptz,
  planting_recorded_by text,
  certificate_number  text unique,
  certificate_sent_at timestamptz,
  constraint planted_requires_evidence check (
    status = 'pledged'
    or (planted_at is not null and planting_project is not null and planting_recorded_at is not null)
  )
);
-- Prevents duplicate pledges: max one tree per participant.
create unique index tree_pledges_participant_key on public.tree_pledges (participant_id);
create index tree_pledges_status_idx on public.tree_pledges (status);

-- ---------- registration rate limiting ----------
create table public.registration_attempts (
  id         bigint generated always as identity primary key,
  ip_hash    text not null,
  created_at timestamptz not null default now()
);
create index registration_attempts_ip_idx on public.registration_attempts (ip_hash, created_at desc);

-- ---------- GDPR deletion requests ----------
create table public.deletion_requests (
  id          uuid primary key default gen_random_uuid(),
  email       text not null,
  reference   text,
  message     text,
  status      text not null default 'open' check (status in ('open', 'completed', 'rejected')),
  created_at  timestamptz not null default now(),
  handled_at  timestamptz,
  handled_by  text
);
create index deletion_requests_status_idx on public.deletion_requests (status, created_at desc);

-- ---------- Admin audit log ----------
create table public.audit_log (
  id          bigint generated always as identity primary key,
  actor       text not null,
  action      text not null,
  target_id   uuid,
  details     jsonb,
  created_at  timestamptz not null default now()
);
create index audit_log_target_idx on public.audit_log (target_id);

-- ---------- Public aggregated statistics (single row) ----------
create table public.campaign_stats (
  id                   smallint primary key default 1 check (id = 1),
  campaign_name        text not null default 'Green Friday',
  campaign_status      campaign_state not null default 'active',
  campaign_goal        integer not null default 100,
  participants         integer not null default 0,
  trees_pledged        integer not null default 0,
  trees_planted        integer not null default 0,
  updated_at           timestamptz not null default now()
);
insert into public.campaign_stats (id) values (1);

-- =====================================================================
-- Functions
-- =====================================================================

create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.admin_users
    where lower(email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  );
$$;

-- Recalculate aggregated stats. Only approved participants count; only
-- confirmed pledges count; only verified planting records count.
create or replace function public.refresh_campaign_stats()
returns void language plpgsql security definer set search_path = public as $$
begin
  update public.campaign_stats s set
    campaign_name   = c.campaign_name,
    campaign_status = c.campaign_status,
    campaign_goal   = c.campaign_goal,
    participants    = (select count(*) from public.participants where status = 'approved'),
    trees_pledged   = (select count(*) from public.tree_pledges tp
                         join public.participants p on p.id = tp.participant_id
                        where p.status = 'approved'),
    trees_planted   = (select count(*) from public.tree_pledges tp
                         join public.participants p on p.id = tp.participant_id
                        where p.status = 'approved' and tp.status = 'planted'
                          and tp.planted_at is not null),
    updated_at      = now()
  from public.campaign_settings c
  where s.id = 1 and c.id = 1;
end;
$$;

create or replace function public.trg_refresh_campaign_stats()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  perform public.refresh_campaign_stats();
  return null;
end;
$$;

create trigger participants_stats   after insert or update or delete on public.participants
  for each statement execute function public.trg_refresh_campaign_stats();
create trigger tree_pledges_stats   after insert or update or delete on public.tree_pledges
  for each statement execute function public.trg_refresh_campaign_stats();
create trigger campaign_settings_stats after update on public.campaign_settings
  for each statement execute function public.trg_refresh_campaign_stats();

create or replace function public.touch_updated_at()
returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end;
$$;
create trigger campaign_settings_touch before update on public.campaign_settings
  for each row execute function public.touch_updated_at();

-- Atomic tree pledge: participant must be approved, no existing pledge,
-- and capacity (max_tree_pledges) must not be exceeded.
create or replace function public.admin_pledge_tree(p_participant_id uuid, p_actor text)
returns public.tree_pledges language plpgsql security definer set search_path = public as $$
declare
  v_participant public.participants;
  v_max integer;
  v_count integer;
  v_row public.tree_pledges;
begin
  -- Serialize pledges so capacity checks cannot race.
  perform 1 from public.campaign_settings where id = 1 for update;

  select * into v_participant from public.participants where id = p_participant_id for update;
  if not found then raise exception 'PARTICIPANT_NOT_FOUND'; end if;
  if v_participant.status <> 'approved' then raise exception 'PARTICIPANT_NOT_APPROVED'; end if;
  if exists (select 1 from public.tree_pledges where participant_id = p_participant_id) then
    raise exception 'ALREADY_PLEDGED';
  end if;

  select max_tree_pledges into v_max from public.campaign_settings where id = 1;
  select count(*) into v_count from public.tree_pledges;
  if v_count >= v_max then raise exception 'PLEDGE_CAPACITY_REACHED'; end if;

  insert into public.tree_pledges (participant_id, pledged_by)
  values (p_participant_id, p_actor)
  returning * into v_row;

  insert into public.audit_log (actor, action, target_id) values (p_actor, 'tree_pledged', p_participant_id);
  return v_row;
end;
$$;

-- Atomic planting record. Can only be recorded once.
create or replace function public.admin_record_planting(
  p_participant_id uuid,
  p_planted_at date,
  p_location text,
  p_project text,
  p_evidence_path text,
  p_actor text
) returns public.tree_pledges language plpgsql security definer set search_path = public as $$
declare
  v_row public.tree_pledges;
begin
  select * into v_row from public.tree_pledges where participant_id = p_participant_id for update;
  if not found then raise exception 'NOT_PLEDGED'; end if;
  if v_row.status = 'planted' then raise exception 'ALREADY_PLANTED'; end if;
  if p_planted_at is null or p_planted_at > current_date then raise exception 'INVALID_PLANTING_DATE'; end if;
  if coalesce(trim(p_project), '') = '' then raise exception 'PROJECT_REQUIRED'; end if;

  update public.tree_pledges set
    status = 'planted',
    planted_at = p_planted_at,
    planting_location = nullif(trim(p_location), ''),
    planting_project = trim(p_project),
    evidence_path = p_evidence_path,
    planting_recorded_at = now(),
    planting_recorded_by = p_actor,
    certificate_number = 'GFC-' || to_char(now(), 'YYYY') || '-' || lpad(nextval('public.certificate_seq')::text, 5, '0')
  where id = v_row.id
  returning * into v_row;

  insert into public.audit_log (actor, action, target_id, details)
  values (p_actor, 'tree_planted', p_participant_id,
          jsonb_build_object('planted_at', p_planted_at, 'project', p_project));
  return v_row;
end;
$$;

-- Claim the right to send a certificate exactly once (returns false if already sent).
create or replace function public.claim_certificate_send(p_participant_id uuid)
returns boolean language plpgsql security definer set search_path = public as $$
declare v_updated integer;
begin
  update public.tree_pledges set certificate_sent_at = now()
   where participant_id = p_participant_id and status = 'planted' and certificate_sent_at is null;
  get diagnostics v_updated = row_count;
  return v_updated = 1;
end;
$$;

-- Rate limit helper: records an attempt and returns true when allowed.
create or replace function public.check_registration_rate_limit(p_ip_hash text, p_max integer, p_window_minutes integer)
returns boolean language plpgsql security definer set search_path = public as $$
declare v_count integer;
begin
  delete from public.registration_attempts where created_at < now() - interval '1 day';
  select count(*) into v_count from public.registration_attempts
   where ip_hash = p_ip_hash and created_at > now() - make_interval(mins => p_window_minutes);
  if v_count >= p_max then return false; end if;
  insert into public.registration_attempts (ip_hash) values (p_ip_hash);
  return true;
end;
$$;

-- Restrict privileged functions to the service role.
revoke all on function public.admin_pledge_tree(uuid, text)                          from public, anon, authenticated;
revoke all on function public.admin_record_planting(uuid, date, text, text, text, text) from public, anon, authenticated;
revoke all on function public.claim_certificate_send(uuid)                            from public, anon, authenticated;
revoke all on function public.check_registration_rate_limit(text, integer, integer)   from public, anon, authenticated;
revoke all on function public.refresh_campaign_stats()                                from public, anon, authenticated;
grant execute on function public.admin_pledge_tree(uuid, text)                          to service_role;
grant execute on function public.admin_record_planting(uuid, date, text, text, text, text) to service_role;
grant execute on function public.claim_certificate_send(uuid)                            to service_role;
grant execute on function public.check_registration_rate_limit(text, integer, integer)   to service_role;
grant execute on function public.refresh_campaign_stats()                                to service_role;

-- =====================================================================
-- Row Level Security
-- =====================================================================
alter table public.admin_users           enable row level security;
alter table public.campaign_settings     enable row level security;
alter table public.participants          enable row level security;
alter table public.tree_pledges          enable row level security;
alter table public.registration_attempts enable row level security;
alter table public.deletion_requests     enable row level security;
alter table public.audit_log             enable row level security;
alter table public.campaign_stats        enable row level security;

-- Public: aggregated stats only.
create policy "stats are public" on public.campaign_stats for select to anon, authenticated using (true);

-- Public: campaign settings are non-personal and may be read.
create policy "settings are public" on public.campaign_settings for select to anon, authenticated using (true);

-- Admins: read access to operational data (writes go through service role).
create policy "admins read participants" on public.participants      for select to authenticated using (public.is_admin());
create policy "admins read pledges"      on public.tree_pledges      for select to authenticated using (public.is_admin());
create policy "admins read deletion"     on public.deletion_requests for select to authenticated using (public.is_admin());
create policy "admins read audit"        on public.audit_log         for select to authenticated using (public.is_admin());
create policy "admins read admins"       on public.admin_users       for select to authenticated using (public.is_admin());
-- registration_attempts: no policies => no access except service role.

-- Column-level hardening: anon never needs anything but SELECT on public tables.
revoke all on public.participants, public.tree_pledges, public.admin_users,
              public.registration_attempts, public.deletion_requests, public.audit_log
  from anon;
revoke insert, update, delete on public.campaign_stats, public.campaign_settings from anon, authenticated;

-- =====================================================================
-- Realtime: only the aggregated stats table is broadcast.
-- =====================================================================
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    alter publication supabase_realtime add table public.campaign_stats;
  end if;
end $$;

-- =====================================================================
-- Storage: private buckets (no public URLs; access via signed URLs only)
-- =====================================================================
do $$
begin
  if exists (select 1 from pg_namespace where nspname = 'storage') then
    insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
    values
      ('submissions', 'submissions', false, 5242880, array['image/jpeg','image/png','image/webp']),
      ('planting-evidence', 'planting-evidence', false, 10485760, array['image/jpeg','image/png','image/webp'])
    on conflict (id) do nothing;
  end if;
end $$;
-- No storage.objects policies are created on purpose: anon/authenticated
-- users have no direct access. The server uses the service role and
-- issues short-lived signed URLs to verified admins only.

select public.refresh_campaign_stats();
