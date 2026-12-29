-- NOVARA membership workflow foundation. This migration is unapplied.
-- Use only in an isolated Supabase/PostgreSQL test project after the
-- 202612290001 RLS migration has passed its isolated security tests.
-- Never apply to the hosted project based on unit tests alone.

begin;

do $$
begin
  if pg_catalog.to_regnamespace('novara_private') is null
     or pg_catalog.to_regprocedure('novara_private.current_identity_id()') is null then
    raise exception 'Apply the reviewed RLS foundation first';
  end if;
  if pg_catalog.to_regrole('novara_workflow_executor') is not null then
    raise exception 'novara_workflow_executor already exists; inspect the isolated database';
  end if;
  if pg_catalog.to_regclass('public.novara_authority_assignments') is not null
     or pg_catalog.to_regclass('public.novara_invitations') is not null
     or pg_catalog.to_regclass('public.novara_invitation_claims') is not null
     or pg_catalog.to_regclass('public.novara_membership_transitions') is not null
     or pg_catalog.to_regclass('public.novara_first_admin_appointments') is not null then
    raise exception 'A membership workflow table already exists; inspect before continuing';
  end if;
end
$$;

-- A fixed owner for narrow RPCs. It cannot log in, inherit roles, or bypass
-- RLS. No role membership is granted to anon, authenticated, or service_role.
create role novara_workflow_executor nologin noinherit nobypassrls;

create table public.novara_authority_assignments (
  id uuid primary key default gen_random_uuid(),
  identity_id uuid not null references public.novara_identities(id) on delete restrict,
  authority_key text not null check (authority_key in (
    'platform_custodian', 'congregation_admin', 'membership_verifier'
  )),
  congregation_id uuid references public.novara_congregations(id) on delete restrict,
  status text not null default 'active' check (status in ('active', 'revoked')),
  granted_by_identity_id uuid not null references public.novara_identities(id) on delete restrict,
  grant_audit_event_id uuid not null references public.novara_audit_events(id) on delete restrict,
  granted_at timestamptz not null default now(),
  revoked_by_identity_id uuid references public.novara_identities(id) on delete restrict,
  revoked_at timestamptz,
  revoke_audit_event_id uuid references public.novara_audit_events(id) on delete restrict,
  check (
    (authority_key = 'platform_custodian' and congregation_id is null)
    or (authority_key <> 'platform_custodian' and congregation_id is not null)
  ),
  check (
    (status = 'active' and revoked_by_identity_id is null and revoked_at is null and revoke_audit_event_id is null)
    or (status = 'revoked' and revoked_by_identity_id is not null and revoked_at is not null and revoke_audit_event_id is not null)
  )
);
create unique index novara_authority_assignments_one_active_scope_idx
  on public.novara_authority_assignments (
    identity_id, authority_key,
    coalesce(congregation_id, '00000000-0000-0000-0000-000000000000'::uuid)
  ) where status = 'active';

create table public.novara_invitations (
  id uuid primary key default gen_random_uuid(),
  congregation_id uuid not null references public.novara_congregations(id) on delete restrict,
  email text not null check (email = lower(btrim(email)) and length(email) between 3 and 254),
  token_hash bytea not null unique,
  status text not null default 'issued' check (status in ('issued', 'claimed', 'cancelled', 'expired')),
  invited_by_identity_id uuid not null references public.novara_identities(id) on delete restrict,
  created_audit_event_id uuid not null references public.novara_audit_events(id) on delete restrict,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null,
  claimed_identity_id uuid references public.novara_identities(id) on delete restrict,
  claimed_at timestamptz,
  claim_audit_event_id uuid references public.novara_audit_events(id) on delete restrict,
  cancelled_by_identity_id uuid references public.novara_identities(id) on delete restrict,
  cancelled_at timestamptz,
  cancellation_audit_event_id uuid references public.novara_audit_events(id) on delete restrict,
  check (expires_at > created_at),
  check (
    (status = 'issued' and claimed_identity_id is null and claimed_at is null and claim_audit_event_id is null
      and cancelled_by_identity_id is null and cancelled_at is null and cancellation_audit_event_id is null)
    or (status = 'claimed' and claimed_identity_id is not null and claimed_at is not null and claim_audit_event_id is not null
      and cancelled_by_identity_id is null and cancelled_at is null and cancellation_audit_event_id is null)
    or (status = 'cancelled' and claimed_identity_id is null and claimed_at is null and claim_audit_event_id is null
      and cancelled_by_identity_id is not null and cancelled_at is not null and cancellation_audit_event_id is not null)
    or (status = 'expired' and claimed_identity_id is null and claimed_at is null and claim_audit_event_id is null
      and cancelled_by_identity_id is null and cancelled_at is null and cancellation_audit_event_id is null)
  )
);
create index novara_invitations_congregation_status_idx
  on public.novara_invitations (congregation_id, status, expires_at);

create table public.novara_invitation_claims (
  id uuid primary key default gen_random_uuid(),
  invitation_id uuid not null unique references public.novara_invitations(id) on delete restrict,
  identity_id uuid not null references public.novara_identities(id) on delete restrict,
  membership_id uuid not null,
  congregation_id uuid not null,
  provider text not null check (provider = 'supabase'),
  provider_subject text not null,
  claimed_at timestamptz not null default now(),
  audit_event_id uuid not null unique references public.novara_audit_events(id) on delete restrict,
  foreign key (membership_id, congregation_id)
    references public.novara_memberships(id, congregation_id) on delete restrict,
  unique (identity_id, congregation_id)
);

create table public.novara_membership_transitions (
  id uuid primary key default gen_random_uuid(),
  membership_id uuid not null,
  congregation_id uuid not null,
  from_status text check (from_status in ('pending', 'active', 'suspended', 'revoked')),
  to_status text not null check (to_status in ('pending', 'active', 'suspended', 'revoked')),
  actor_identity_id uuid not null references public.novara_identities(id) on delete restrict,
  reason text not null check (length(btrim(reason)) between 1 and 500),
  source text not null check (source in ('invitation_claim', 'membership_verification')),
  audit_event_id uuid not null unique references public.novara_audit_events(id) on delete restrict,
  occurred_at timestamptz not null default now(),
  foreign key (membership_id, congregation_id)
    references public.novara_memberships(id, congregation_id) on delete restrict
);
create index novara_membership_transitions_scope_time_idx
  on public.novara_membership_transitions (congregation_id, occurred_at desc);

create table public.novara_first_admin_appointments (
  congregation_id uuid primary key references public.novara_congregations(id) on delete restrict,
  membership_id uuid not null,
  appointed_by_identity_id uuid not null references public.novara_identities(id) on delete restrict,
  audit_event_id uuid not null unique references public.novara_audit_events(id) on delete restrict,
  appointed_at timestamptz not null default now(),
  foreign key (membership_id, congregation_id)
    references public.novara_memberships(id, congregation_id) on delete restrict
);

alter table public.novara_authority_assignments enable row level security;
alter table public.novara_invitations enable row level security;
alter table public.novara_invitation_claims enable row level security;
alter table public.novara_membership_transitions enable row level security;
alter table public.novara_first_admin_appointments enable row level security;

-- Workflow owner has only the relation privileges used by these operations.
-- It has no LOGIN and is not granted to any request role.
grant usage on schema public, novara_private to novara_workflow_executor;
grant create on schema public to novara_workflow_executor;
grant select, insert on public.novara_identities to novara_workflow_executor;
grant select on public.novara_congregations, public.novara_profiles to novara_workflow_executor;
grant select, insert on public.novara_memberships to novara_workflow_executor;
grant update (status, verified_by_identity_id, verified_at, updated_at)
  on public.novara_memberships to novara_workflow_executor;
grant insert on public.novara_audit_events to novara_workflow_executor;
grant execute on function novara_private.current_identity_id() to novara_workflow_executor;
grant select, insert on public.novara_authority_assignments to novara_workflow_executor;
grant select, insert, update on public.novara_invitations to novara_workflow_executor;
grant insert on public.novara_invitation_claims to novara_workflow_executor;
grant insert on public.novara_membership_transitions to novara_workflow_executor;
grant select, insert on public.novara_first_admin_appointments to novara_workflow_executor;

-- Internal RLS policies apply only to the fixed non-login function owner.
create policy novara_workflow_executor_identities on public.novara_identities
  for all to novara_workflow_executor using (true) with check (true);
create policy novara_workflow_executor_congregations on public.novara_congregations
  for select to novara_workflow_executor using (true);
create policy novara_workflow_executor_profiles on public.novara_profiles
  for select to novara_workflow_executor using (true);
create policy novara_workflow_executor_memberships on public.novara_memberships
  for all to novara_workflow_executor using (true) with check (true);
create policy novara_workflow_executor_roles on public.novara_roles
  for select to novara_workflow_executor using (true);
create policy novara_workflow_executor_permissions on public.novara_permissions
  for select to novara_workflow_executor using (true);
create policy novara_workflow_executor_role_permissions on public.novara_role_permissions
  for select to novara_workflow_executor using (true);
create policy novara_workflow_executor_membership_roles on public.novara_membership_roles
  for select to novara_workflow_executor using (true);
create policy novara_workflow_executor_audit_insert on public.novara_audit_events
  for insert to novara_workflow_executor with check (true);
create policy novara_workflow_executor_authorities on public.novara_authority_assignments
  for all to novara_workflow_executor using (true) with check (true);
create policy novara_workflow_executor_invitations on public.novara_invitations
  for all to novara_workflow_executor using (true) with check (true);
create policy novara_workflow_executor_claims on public.novara_invitation_claims
  for all to novara_workflow_executor using (true) with check (true);
create policy novara_workflow_executor_transitions on public.novara_membership_transitions
  for all to novara_workflow_executor using (true) with check (true);
create policy novara_workflow_executor_first_admin on public.novara_first_admin_appointments
  for all to novara_workflow_executor using (true) with check (true);

-- Never expose the workflow tables directly to browser roles. They are in the
-- public schema, but RLS plus SQL ACLs leave only the explicit RPC functions.
revoke all privileges on table
  public.novara_authority_assignments,
  public.novara_invitations,
  public.novara_invitation_claims,
  public.novara_membership_transitions,
  public.novara_first_admin_appointments
from public, anon, authenticated;

create function public.novara_my_admin_congregations()
returns table (congregation_id uuid, congregation_name text)
language plpgsql security definer set search_path = pg_catalog
as $$
declare v_actor uuid := novara_private.current_identity_id();
begin
  if v_actor is null then raise exception using errcode = '42501', message = 'not_authorized'; end if;
  return query
    select c.id, c.name
    from public.novara_authority_assignments as a
    join public.novara_memberships as m
      on m.identity_id = a.identity_id and m.congregation_id = a.congregation_id
    join public.novara_congregations as c on c.id = a.congregation_id
    where a.identity_id = v_actor and a.authority_key = 'congregation_admin'
      and a.status = 'active' and m.status = 'active' and c.status in ('pilot', 'active')
    order by c.name, c.id;
end
$$;

create function public.novara_my_verifier_congregations()
returns table (congregation_id uuid, congregation_name text)
language plpgsql security definer set search_path = pg_catalog
as $$
declare v_actor uuid := novara_private.current_identity_id();
begin
  if v_actor is null then raise exception using errcode = '42501', message = 'not_authorized'; end if;
  return query
    select c.id, c.name
    from public.novara_authority_assignments as a
    join public.novara_memberships as m
      on m.identity_id = a.identity_id and m.congregation_id = a.congregation_id
    join public.novara_congregations as c on c.id = a.congregation_id
    where a.identity_id = v_actor and a.authority_key = 'membership_verifier'
      and a.status = 'active' and m.status = 'active' and c.status in ('pilot', 'active')
    order by c.name, c.id;
end
$$;

create function public.novara_list_pending_memberships(p_congregation_id uuid)
returns table (
  membership_id uuid, congregation_id uuid, identity_id uuid,
  member_email text, display_name text, created_at timestamptz
)
language plpgsql security definer set search_path = pg_catalog
as $$
declare v_actor uuid := novara_private.current_identity_id();
begin
  if v_actor is null or p_congregation_id is null or not exists (
    select 1
    from public.novara_authority_assignments as a
    join public.novara_memberships as verifier_membership
      on verifier_membership.identity_id = a.identity_id
     and verifier_membership.congregation_id = a.congregation_id
    where a.identity_id = v_actor and a.congregation_id = p_congregation_id
      and a.authority_key = 'membership_verifier' and a.status = 'active'
      and verifier_membership.status = 'active'
  ) then
    raise exception using errcode = '42501', message = 'not_authorized';
  end if;
  return query
    select m.id, m.congregation_id, m.identity_id, i.email, p.display_name, m.created_at
    from public.novara_memberships as m
    join public.novara_identities as i on i.id = m.identity_id and i.status = 'active'
    left join public.novara_profiles as p on p.identity_id = m.identity_id
    join public.novara_congregations as c on c.id = m.congregation_id
    where m.congregation_id = p_congregation_id and m.status = 'pending'
      and m.identity_id <> v_actor and c.status in ('pilot', 'active')
    order by m.created_at, m.id;
end
$$;

create function public.novara_list_issued_invitations(p_congregation_id uuid)
returns table (invitation_id uuid, congregation_id uuid, email text, created_at timestamptz, expires_at timestamptz)
language plpgsql security definer set search_path = pg_catalog
as $$
declare v_actor uuid := novara_private.current_identity_id();
begin
  if v_actor is null or p_congregation_id is null or not exists (
    select 1
    from public.novara_authority_assignments as a
    join public.novara_memberships as m
      on m.identity_id = a.identity_id and m.congregation_id = a.congregation_id
    where a.identity_id = v_actor and a.congregation_id = p_congregation_id
      and a.authority_key = 'congregation_admin' and a.status = 'active'
      and m.status = 'active'
  ) then
    raise exception using errcode = '42501', message = 'not_authorized';
  end if;
  return query
    select i.id, i.congregation_id, i.email, i.created_at, i.expires_at
    from public.novara_invitations as i
    join public.novara_congregations as c on c.id = i.congregation_id
    where i.congregation_id = p_congregation_id and i.status = 'issued'
      and i.expires_at > clock_timestamp() and c.status in ('pilot', 'active')
    order by i.created_at desc, i.id;
end
$$;

create function public.novara_list_first_admin_options()
returns table (
  congregation_id uuid, congregation_name text, membership_id uuid,
  candidate_email text, candidate_name text
)
language plpgsql security definer set search_path = pg_catalog
as $$
declare v_actor uuid := novara_private.current_identity_id();
begin
  if v_actor is null or not exists (
    select 1 from public.novara_authority_assignments as a
    where a.identity_id = v_actor and a.authority_key = 'platform_custodian'
      and a.congregation_id is null and a.status = 'active'
  ) then
    raise exception using errcode = '42501', message = 'not_authorized';
  end if;
  return query
    select c.id, c.name, m.id, i.email, p.display_name
    from public.novara_congregations as c
    join public.novara_memberships as m on m.congregation_id = c.id and m.status = 'active'
    join public.novara_identities as i on i.id = m.identity_id and i.status = 'active'
    left join public.novara_profiles as p on p.identity_id = m.identity_id
    where c.status in ('pilot', 'active') and m.identity_id <> v_actor
      and not exists (
        select 1 from public.novara_first_admin_appointments as f where f.congregation_id = c.id
      )
    order by c.name, p.display_name nulls last, i.email;
end
$$;

create function public.novara_appoint_first_congregation_admin(
  p_congregation_id uuid, p_membership_id uuid
)
returns jsonb
language plpgsql security definer set search_path = pg_catalog
as $$
declare
  v_actor uuid := novara_private.current_identity_id();
  v_target_identity uuid;
  v_tenant_id uuid;
  v_status text;
  v_audit_id uuid := gen_random_uuid();
begin
  if v_actor is null or p_congregation_id is null or p_membership_id is null
     or not exists (
       select 1 from public.novara_authority_assignments as a
       where a.identity_id = v_actor and a.authority_key = 'platform_custodian'
         and a.congregation_id is null and a.status = 'active'
     ) then
    raise exception using errcode = '42501', message = 'not_authorized';
  end if;
  -- Serialize appointment attempts without granting the executor UPDATE on
  -- congregation rows merely to acquire a row lock.
  perform pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended(p_congregation_id::text, 0)
  );
  select c.platform_tenant_id, c.status into v_tenant_id, v_status
  from public.novara_congregations as c where c.id = p_congregation_id;
  if not found or v_status not in ('pilot', 'active') then
    raise exception using errcode = 'P0001', message = 'congregation_unavailable';
  end if;
  if exists (select 1 from public.novara_first_admin_appointments as f
             where f.congregation_id = p_congregation_id) then
    raise exception using errcode = 'P0001', message = 'first_administrator_already_appointed';
  end if;
  select m.identity_id into v_target_identity
  from public.novara_memberships as m
  join public.novara_identities as target_identity
    on target_identity.id = m.identity_id and target_identity.status = 'active'
  where m.id = p_membership_id and m.congregation_id = p_congregation_id and m.status = 'active'
  for update of m;
  if not found or v_target_identity = v_actor then
    raise exception using errcode = '42501', message = 'invalid_first_administrator_target';
  end if;

  insert into public.novara_audit_events (
    id, platform_tenant_id, congregation_id, actor_identity_id,
    action, target_type, target_id, outcome, metadata
  ) values (
    v_audit_id, v_tenant_id, p_congregation_id, v_actor,
    'congregation.admin.appoint_first', 'membership', p_membership_id::text,
    'success', '{}'::jsonb
  );
  insert into public.novara_authority_assignments (
    identity_id, authority_key, congregation_id, granted_by_identity_id, grant_audit_event_id
  ) values (v_target_identity, 'congregation_admin', p_congregation_id, v_actor, v_audit_id);
  insert into public.novara_first_admin_appointments (
    congregation_id, membership_id, appointed_by_identity_id, audit_event_id
  ) values (p_congregation_id, p_membership_id, v_actor, v_audit_id);
  return jsonb_build_object('ok', true, 'congregation_id', p_congregation_id, 'membership_id', p_membership_id);
end
$$;

create function public.novara_create_member_invitation(p_congregation_id uuid, p_email text)
returns jsonb
language plpgsql security definer set search_path = pg_catalog
as $$
declare
  v_actor uuid := novara_private.current_identity_id();
  v_email text := lower(btrim(coalesce(p_email, '')));
  v_tenant_id uuid;
  v_status text;
  v_invitation_id uuid := gen_random_uuid();
  v_audit_id uuid := gen_random_uuid();
  v_token text := replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '');
  v_expires_at timestamptz := now() + interval '7 days';
begin
  if v_actor is null or p_congregation_id is null
     or length(v_email) < 3 or length(v_email) > 254
     or v_email !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$'
     or not exists (
       select 1 from public.novara_authority_assignments as a
       join public.novara_memberships as m
         on m.identity_id = a.identity_id and m.congregation_id = a.congregation_id
       where a.identity_id = v_actor and a.authority_key = 'congregation_admin'
         and a.congregation_id = p_congregation_id and a.status = 'active'
         and m.status = 'active'
     ) then
    raise exception using errcode = '42501', message = 'not_authorized_or_invalid_email';
  end if;
  perform pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended(p_congregation_id::text, 0)
  );
  select c.platform_tenant_id, c.status into v_tenant_id, v_status
  from public.novara_congregations as c where c.id = p_congregation_id;
  if not found or v_status not in ('pilot', 'active') then
    raise exception using errcode = 'P0001', message = 'congregation_unavailable';
  end if;
  insert into public.novara_audit_events (
    id, platform_tenant_id, congregation_id, actor_identity_id,
    action, target_type, target_id, outcome, metadata
  ) values (
    v_audit_id, v_tenant_id, p_congregation_id, v_actor,
    'members.invite_ordinary', 'invitation', v_invitation_id::text,
    'success', jsonb_build_object('expires_at', v_expires_at)
  );
  insert into public.novara_invitations (
    id, congregation_id, email, token_hash, invited_by_identity_id,
    created_audit_event_id, expires_at
  ) values (
    v_invitation_id, p_congregation_id, v_email,
    pg_catalog.sha256(convert_to(v_token, 'UTF8')),
    v_actor, v_audit_id, v_expires_at
  );
  return jsonb_build_object('ok', true, 'invitation_id', v_invitation_id,
    'token', v_token, 'expires_at', v_expires_at);
end
$$;

create function public.novara_cancel_member_invitation(p_invitation_id uuid)
returns jsonb
language plpgsql security definer set search_path = pg_catalog
as $$
declare
  v_actor uuid := novara_private.current_identity_id();
  v_inv public.novara_invitations%rowtype;
  v_tenant_id uuid;
  v_audit_id uuid := gen_random_uuid();
begin
  if v_actor is null or p_invitation_id is null then
    raise exception using errcode = '42501', message = 'not_authorized';
  end if;
  select * into v_inv from public.novara_invitations where id = p_invitation_id for update;
  if not found or v_inv.status <> 'issued' or not exists (
    select 1 from public.novara_authority_assignments as a
    join public.novara_memberships as m
      on m.identity_id = a.identity_id and m.congregation_id = a.congregation_id
    where a.identity_id = v_actor and a.authority_key = 'congregation_admin'
      and a.congregation_id = v_inv.congregation_id and a.status = 'active'
      and m.status = 'active'
  ) then
    raise exception using errcode = '42501', message = 'invitation_not_cancellable';
  end if;
  select c.platform_tenant_id into v_tenant_id from public.novara_congregations as c
  where c.id = v_inv.congregation_id;
  insert into public.novara_audit_events (
    id, platform_tenant_id, congregation_id, actor_identity_id,
    action, target_type, target_id, outcome, metadata
  ) values (
    v_audit_id, v_tenant_id, v_inv.congregation_id, v_actor,
    'members.invitation.cancel', 'invitation', v_inv.id::text, 'success', '{}'::jsonb
  );
  update public.novara_invitations
  set status = 'cancelled', cancelled_by_identity_id = v_actor,
      cancelled_at = now(), cancellation_audit_event_id = v_audit_id
  where id = v_inv.id;
  return jsonb_build_object('ok', true);
end
$$;

create function public.novara_claim_member_invitation(p_token text)
returns jsonb
language plpgsql security definer set search_path = pg_catalog
as $$
declare
  v_subject uuid := nullif(
    nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'sub', ''
  )::uuid;
  v_email text := lower(btrim(coalesce(
    nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'email', ''
  )));
  v_inv public.novara_invitations%rowtype;
  v_identity_id uuid;
  v_identity_status text;
  v_membership_id uuid := gen_random_uuid();
  v_audit_id uuid := gen_random_uuid();
  v_tenant_id uuid;
  v_congregation_name text;
begin
  if v_subject is null or p_token is null or p_token !~ '^[0-9a-f]{64}$' then
    return jsonb_build_object('ok', false, 'reason', 'invalid_invitation');
  end if;
  select * into v_inv from public.novara_invitations
  where token_hash = pg_catalog.sha256(convert_to(p_token, 'UTF8')) for update;
  if not found then return jsonb_build_object('ok', false, 'reason', 'invalid_invitation'); end if;
  -- Evaluate after the invitation row lock. now() is transaction-start time
  -- and could accept a claim that waited on a lock past the expiry deadline.
  if v_inv.status = 'issued' and v_inv.expires_at <= clock_timestamp() then
    -- Expiry is derived from expires_at. Do not write an unaudited lifecycle
    -- transition here; the invitation remains unusable and can be explicitly
    -- cancelled by its authorised administrator.
    return jsonb_build_object('ok', false, 'reason', 'expired_invitation');
  end if;
  if v_inv.status = 'claimed' then
    return jsonb_build_object('ok', false, 'reason', 'invitation_already_used');
  end if;
  if v_inv.status <> 'issued' then return jsonb_build_object('ok', false, 'reason', 'invalid_invitation'); end if;
  if v_email = '' or v_email <> v_inv.email then
    return jsonb_build_object('ok', false, 'reason', 'email_mismatch');
  end if;

  select i.id, i.status into v_identity_id, v_identity_status
  from public.novara_identities as i
  where i.provider = 'supabase' and i.provider_subject = v_subject::text;
  if not found then
    insert into public.novara_identities (provider, provider_subject, email, email_verified_at, status)
    values ('supabase', v_subject::text, v_email, now(), 'active')
    on conflict (provider, provider_subject) do nothing
    returning id, status into v_identity_id, v_identity_status;
    if v_identity_id is null then
      select i.id, i.status into v_identity_id, v_identity_status
      from public.novara_identities as i
      where i.provider = 'supabase' and i.provider_subject = v_subject::text;
    end if;
  end if;
  if v_identity_id is null or v_identity_status <> 'active' then
    return jsonb_build_object('ok', false, 'reason', 'identity_unavailable');
  end if;
  if exists (select 1 from public.novara_memberships as m
             where m.identity_id = v_identity_id and m.congregation_id = v_inv.congregation_id) then
    return jsonb_build_object('ok', false, 'reason', 'membership_already_exists');
  end if;
  select c.platform_tenant_id, c.name into v_tenant_id, v_congregation_name
  from public.novara_congregations as c
  where c.id = v_inv.congregation_id and c.status in ('pilot', 'active');
  if not found then return jsonb_build_object('ok', false, 'reason', 'congregation_unavailable'); end if;

  insert into public.novara_audit_events (
    id, platform_tenant_id, congregation_id, actor_identity_id,
    action, target_type, target_id, outcome, metadata
  ) values (
    v_audit_id, v_tenant_id, v_inv.congregation_id, v_identity_id,
    'members.invitation.claim', 'membership', v_membership_id::text,
    'success', jsonb_build_object('invitation_id', v_inv.id)
  );
  insert into public.novara_memberships (id, identity_id, congregation_id, status)
  values (v_membership_id, v_identity_id, v_inv.congregation_id, 'pending');
  insert into public.novara_membership_transitions (
    membership_id, congregation_id, from_status, to_status,
    actor_identity_id, reason, source, audit_event_id
  ) values (
    v_membership_id, v_inv.congregation_id, null, 'pending',
    v_identity_id, 'Invitation claimed; awaiting independent verification',
    'invitation_claim', v_audit_id
  );
  insert into public.novara_invitation_claims (
    invitation_id, identity_id, membership_id, congregation_id,
    provider, provider_subject, audit_event_id
  ) values (
    v_inv.id, v_identity_id, v_membership_id, v_inv.congregation_id,
    'supabase', v_subject::text, v_audit_id
  );
  update public.novara_invitations
  set status = 'claimed', claimed_identity_id = v_identity_id,
      claimed_at = now(), claim_audit_event_id = v_audit_id
  where id = v_inv.id;
  return jsonb_build_object('ok', true, 'reason', 'accepted',
    'membership_id', v_membership_id, 'congregation_id', v_inv.congregation_id,
    'congregation_name', v_congregation_name);
end
$$;

create function public.novara_verify_pending_membership(p_membership_id uuid)
returns jsonb
language plpgsql security definer set search_path = pg_catalog
as $$
declare
  v_actor uuid := novara_private.current_identity_id();
  v_target_identity uuid;
  v_congregation_id uuid;
  v_tenant_id uuid;
  v_audit_id uuid := gen_random_uuid();
begin
  if v_actor is null or p_membership_id is null then
    raise exception using errcode = '42501', message = 'not_authorized';
  end if;
  select m.identity_id, m.congregation_id, c.platform_tenant_id
    into v_target_identity, v_congregation_id, v_tenant_id
  from public.novara_memberships as m
  join public.novara_identities as target_identity
    on target_identity.id = m.identity_id and target_identity.status = 'active'
  join public.novara_congregations as c on c.id = m.congregation_id
  where m.id = p_membership_id and m.status = 'pending' and c.status in ('pilot', 'active')
  for update of m;
  if not found or v_target_identity = v_actor
     or not exists (
       select 1
       from public.novara_authority_assignments as a
       join public.novara_memberships as verifier_membership
         on verifier_membership.identity_id = a.identity_id
        and verifier_membership.congregation_id = a.congregation_id
       where a.identity_id = v_actor and a.congregation_id = v_congregation_id
         and a.authority_key = 'membership_verifier' and a.status = 'active'
         and verifier_membership.status = 'active'
     ) then
    raise exception using errcode = '42501', message = 'membership_verification_denied';
  end if;
  insert into public.novara_audit_events (
    id, platform_tenant_id, congregation_id, actor_identity_id,
    action, target_type, target_id, outcome, metadata
  ) values (
    v_audit_id, v_tenant_id, v_congregation_id, v_actor,
    'members.verify', 'membership', p_membership_id::text, 'success', '{}'::jsonb
  );
  update public.novara_memberships
  set status = 'active', verified_by_identity_id = v_actor, verified_at = now(), updated_at = now()
  where id = p_membership_id and congregation_id = v_congregation_id and status = 'pending';
  if not found then raise exception using errcode = '40001', message = 'membership_changed_retry'; end if;
  insert into public.novara_membership_transitions (
    membership_id, congregation_id, from_status, to_status,
    actor_identity_id, reason, source, audit_event_id
  ) values (
    p_membership_id, v_congregation_id, 'pending', 'active',
    v_actor, 'Approved by an independent authorised verifier',
    'membership_verification', v_audit_id
  );
  return jsonb_build_object('ok', true, 'membership_id', p_membership_id,
    'congregation_id', v_congregation_id, 'status', 'active');
end
$$;

-- Transfer function ownership to the dedicated NOLOGIN executor. It must have
-- CREATE temporarily for ownership transfer; that privilege is revoked below.
-- PostgreSQL also requires the current migration role to be a member of the
-- new owner. Grant this only to the migration runner identity and revoke it
-- before commit; no request role receives this membership.
do $$
begin
  execute pg_catalog.format('grant novara_workflow_executor to %I', current_user);
end
$$;
grant create on schema public to novara_workflow_executor;
alter function public.novara_my_admin_congregations() owner to novara_workflow_executor;
alter function public.novara_my_verifier_congregations() owner to novara_workflow_executor;
alter function public.novara_list_pending_memberships(uuid) owner to novara_workflow_executor;
alter function public.novara_list_issued_invitations(uuid) owner to novara_workflow_executor;
alter function public.novara_list_first_admin_options() owner to novara_workflow_executor;
alter function public.novara_appoint_first_congregation_admin(uuid, uuid) owner to novara_workflow_executor;
alter function public.novara_create_member_invitation(uuid, text) owner to novara_workflow_executor;
alter function public.novara_cancel_member_invitation(uuid) owner to novara_workflow_executor;
alter function public.novara_claim_member_invitation(text) owner to novara_workflow_executor;
alter function public.novara_verify_pending_membership(uuid) owner to novara_workflow_executor;
revoke create on schema public from novara_workflow_executor;

revoke all on function public.novara_my_admin_congregations() from public, anon, authenticated, service_role;
revoke all on function public.novara_my_verifier_congregations() from public, anon, authenticated, service_role;
revoke all on function public.novara_list_pending_memberships(uuid) from public, anon, authenticated, service_role;
revoke all on function public.novara_list_issued_invitations(uuid) from public, anon, authenticated, service_role;
revoke all on function public.novara_list_first_admin_options() from public, anon, authenticated, service_role;
revoke all on function public.novara_appoint_first_congregation_admin(uuid, uuid) from public, anon, authenticated, service_role;
revoke all on function public.novara_create_member_invitation(uuid, text) from public, anon, authenticated, service_role;
revoke all on function public.novara_cancel_member_invitation(uuid) from public, anon, authenticated, service_role;
revoke all on function public.novara_claim_member_invitation(text) from public, anon, authenticated, service_role;
revoke all on function public.novara_verify_pending_membership(uuid) from public, anon, authenticated, service_role;

grant execute on function public.novara_my_admin_congregations() to authenticated;
grant execute on function public.novara_my_verifier_congregations() to authenticated;
grant execute on function public.novara_list_pending_memberships(uuid) to authenticated;
grant execute on function public.novara_list_issued_invitations(uuid) to authenticated;
grant execute on function public.novara_list_first_admin_options() to authenticated;
grant execute on function public.novara_appoint_first_congregation_admin(uuid, uuid) to authenticated;
grant execute on function public.novara_create_member_invitation(uuid, text) to authenticated;
grant execute on function public.novara_cancel_member_invitation(uuid) to authenticated;
grant execute on function public.novara_claim_member_invitation(text) to authenticated;
grant execute on function public.novara_verify_pending_membership(uuid) to authenticated;

-- Revoke the temporary migration-runner membership only after it has finished
-- changing RPC ACLs as a member of their new owner role.
do $$
begin
  execute pg_catalog.format('revoke novara_workflow_executor from %I', current_user);
end
$$;

-- The first platform custodian and membership-verifier authority records are
-- intentionally not self-provisioned by the app. Their audited trusted setup
-- is required before those screens can authorize anyone.

commit;
