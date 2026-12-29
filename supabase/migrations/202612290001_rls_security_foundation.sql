-- PROPOSED SECURITY DRAFT ONLY. DO NOT APPLY until PostgreSQL RLS tests and
-- governance/schema review are complete. This file was not executed.
--
-- Scope: read-only, congregation-scoped SELECT access for the existing
-- foundation tables. No browser-side writes or privileged operations are
-- enabled. Authority, invitation, transition-history and audit-write schemas
-- do not yet exist, so those capabilities deliberately remain denied.

begin;

-- Fail closed instead of combining these permissive SELECT policies with
-- unknown pre-existing policies, or replacing/retaining unknown helper objects.
-- This draft requires a clean disposable database and is intentionally not
-- re-runnable after successful application.
do $$
declare
  existing_policy record;
begin
  select n.nspname as schema_name, c.relname as table_name, p.polname as policy_name
    into existing_policy
  from pg_catalog.pg_policy as p
  join pg_catalog.pg_class as c on c.oid = p.polrelid
  join pg_catalog.pg_namespace as n on n.oid = c.relnamespace
  where n.nspname = 'public'
    and c.relname = any (array[
      'novara_identities',
      'novara_profiles',
      'novara_platform_tenants',
      'novara_governance_units',
      'novara_congregations',
      'novara_memberships',
      'novara_roles',
      'novara_permissions',
      'novara_role_permissions',
      'novara_membership_roles',
      'novara_audit_events'
    ]::text[])
  limit 1;

  if found then
    raise exception 'Refusing RLS draft: unexpected existing policy %.% on table %',
      existing_policy.schema_name, existing_policy.policy_name, existing_policy.table_name;
  end if;

  if pg_catalog.to_regnamespace('novara_private') is not null then
    raise exception 'Refusing RLS draft: schema novara_private already exists';
  end if;

  if pg_catalog.to_regprocedure('novara_private.current_identity_id()') is not null
     or pg_catalog.to_regprocedure('novara_private.has_active_membership(uuid)') is not null
     or pg_catalog.to_regprocedure('novara_private.has_congregation_permission(uuid,text)') is not null then
    raise exception 'Refusing RLS draft: one or more helper functions already exist';
  end if;
end
$$;

-- The precondition above requires this schema to be absent. It is intentionally
-- outside the configured PostgREST exposed schemas. Helpers are invoker-only.
create schema novara_private;
revoke all on schema novara_private from public, anon, authenticated;
grant usage on schema novara_private to authenticated;
-- RLS helpers intentionally call the supported Auth identity functions. Grant
-- namespace access only; this does not grant access to auth.users or its data.
grant usage on schema auth to authenticated;

create function novara_private.current_identity_id()
returns uuid
language sql
stable
security invoker
set search_path = pg_catalog
as $$
  -- PostgREST installs this transaction-local claim set only after validating
  -- the signed Auth JWT. The browser never supplies a NOVARA identity ID.
  select i.id
  from public.novara_identities as i
  where nullif(current_setting('request.jwt.claims', true), '') is not null
    and i.provider = 'supabase'
    and i.provider_subject = ((current_setting('request.jwt.claims', true)::jsonb) ->> 'sub')
    and i.status = 'active'
  limit 1
$$;

create function novara_private.has_active_membership(p_congregation_id uuid)
returns boolean
language sql
stable
security invoker
set search_path = pg_catalog
as $$
  select p_congregation_id is not null
    and novara_private.current_identity_id() is not null
    and exists (
      select 1
      from public.novara_memberships as m
      where m.identity_id = novara_private.current_identity_id()
        and m.congregation_id = p_congregation_id
        and m.status = 'active'
    )
$$;

create function novara_private.has_congregation_permission(
  p_congregation_id uuid,
  p_permission_key text
)
returns boolean
language sql
stable
security invoker
set search_path = pg_catalog
as $$
  select p_congregation_id is not null
    and p_permission_key is not null
    and novara_private.current_identity_id() is not null
    and exists (
      select 1
      from public.novara_memberships as m
      join public.novara_membership_roles as mr
        on mr.membership_id = m.id
       and mr.congregation_id = m.congregation_id
      join public.novara_roles as r
        on r.id = mr.role_id
       and r.congregation_id = mr.congregation_id
      join public.novara_role_permissions as rp
        on rp.role_id = r.id
       and rp.congregation_id = r.congregation_id
      join public.novara_permissions as p
        on p.permission_key = rp.permission_key
      join public.novara_congregations as c
        on c.id = m.congregation_id
      where m.identity_id = novara_private.current_identity_id()
        and m.congregation_id = p_congregation_id
        and mr.congregation_id = p_congregation_id
        and r.congregation_id = p_congregation_id
        and rp.congregation_id = p_congregation_id
        and p.permission_key = p_permission_key
        and m.status = 'active'
        and c.status in ('pilot', 'active')
    )
$$;

-- Helpers are invoker-only, use a fixed search_path, and qualify all data
-- relations. Revoke PostgreSQL's default PUBLIC execute grant explicitly.
revoke all on function novara_private.current_identity_id() from public, anon, authenticated;
revoke all on function novara_private.has_active_membership(uuid) from public, anon, authenticated;
revoke all on function novara_private.has_congregation_permission(uuid, text) from public, anon, authenticated;
grant execute on function novara_private.current_identity_id() to authenticated;
grant execute on function novara_private.has_active_membership(uuid) to authenticated;
grant execute on function novara_private.has_congregation_permission(uuid, text) to authenticated;

-- Remove browser-role table privileges on exactly the 11 foundation tables.
-- RLS is not a replacement for SQL privileges. No write privileges are later
-- re-granted by this draft.
revoke all privileges on table
  public.novara_identities,
  public.novara_profiles,
  public.novara_platform_tenants,
  public.novara_governance_units,
  public.novara_congregations,
  public.novara_memberships,
  public.novara_roles,
  public.novara_permissions,
  public.novara_role_permissions,
  public.novara_membership_roles,
  public.novara_audit_events
from public, anon, authenticated;

grant select on table
  public.novara_identities,
  public.novara_profiles,
  public.novara_platform_tenants,
  public.novara_governance_units,
  public.novara_congregations,
  public.novara_memberships,
  public.novara_roles,
  public.novara_permissions,
  public.novara_role_permissions,
  public.novara_membership_roles
to authenticated;

-- Keep RLS enabled on every foundation relation. No FORCE RLS or privileged
-- owner changes are made by this proposal.
alter table public.novara_identities enable row level security;
alter table public.novara_profiles enable row level security;
alter table public.novara_platform_tenants enable row level security;
alter table public.novara_governance_units enable row level security;
alter table public.novara_congregations enable row level security;
alter table public.novara_memberships enable row level security;
alter table public.novara_roles enable row level security;
alter table public.novara_permissions enable row level security;
alter table public.novara_role_permissions enable row level security;
alter table public.novara_membership_roles enable row level security;
alter table public.novara_audit_events enable row level security;

-- Identity self-resolution is the root of the policy graph. It does not call a
-- helper, so current_identity_id() can read this self-visible row without a
-- recursive identity policy.
create policy novara_identities_select_self_active
on public.novara_identities
for select to authenticated
using (
  provider = 'supabase'
  and provider_subject = auth.uid()::text
  and status = 'active'
);

create policy novara_profiles_select_self
on public.novara_profiles
for select to authenticated
using (identity_id = novara_private.current_identity_id());

create policy novara_memberships_select_self
on public.novara_memberships
for select to authenticated
using (identity_id = novara_private.current_identity_id());

-- Congregation rows are visible only to an identity with an active membership
-- for that exact congregation, and only while the congregation is usable.
create policy novara_congregations_select_active_member
on public.novara_congregations
for select to authenticated
using (
  status in ('pilot', 'active')
  and novara_private.has_active_membership(id)
);

create policy novara_platform_tenants_select_related_active_member
on public.novara_platform_tenants
for select to authenticated
using (
  exists (
    select 1
    from public.novara_congregations as c
    where c.platform_tenant_id = novara_platform_tenants.id
      and c.status in ('pilot', 'active')
      and novara_private.has_active_membership(c.id)
  )
);

create policy novara_governance_units_select_related_active_member
on public.novara_governance_units
for select to authenticated
using (
  exists (
    select 1
    from public.novara_congregations as c
    where c.governance_unit_id = novara_governance_units.id
      and c.platform_tenant_id = novara_governance_units.platform_tenant_id
      and c.status in ('pilot', 'active')
      and novara_private.has_active_membership(c.id)
  )
);

-- Role definitions are visible only when assigned to the caller's own active
-- membership in the same congregation. The assignment policy below reads only
-- memberships/congregations, so this dependency does not recurse through roles.
create policy novara_roles_select_active_member_congregation
on public.novara_roles
for select to authenticated
using (
  novara_private.has_active_membership(congregation_id)
  and exists (
    select 1
    from public.novara_membership_roles as mr
    where mr.role_id = novara_roles.id
      and mr.congregation_id = novara_roles.congregation_id
  )
  and exists (
    select 1
    from public.novara_congregations as c
    where c.id = novara_roles.congregation_id
      and c.status in ('pilot', 'active')
  )
);

create policy novara_membership_roles_select_own_active_membership
on public.novara_membership_roles
for select to authenticated
using (
  exists (
    select 1
    from public.novara_memberships as m
    join public.novara_congregations as c
      on c.id = m.congregation_id
    where m.id = novara_membership_roles.membership_id
      and m.congregation_id = novara_membership_roles.congregation_id
      and m.identity_id = novara_private.current_identity_id()
      and m.status = 'active'
      and c.status in ('pilot', 'active')
  )
);

create policy novara_role_permissions_select_own_assigned_roles
on public.novara_role_permissions
for select to authenticated
using (
  exists (
    select 1
    from public.novara_membership_roles as mr
    where mr.role_id = novara_role_permissions.role_id
      and mr.congregation_id = novara_role_permissions.congregation_id
  )
);

create policy novara_permissions_select_own_assigned_roles
on public.novara_permissions
for select to authenticated
using (
  exists (
    select 1
    from public.novara_role_permissions as rp
    where rp.permission_key = novara_permissions.permission_key
  )
);

-- Intentionally no policies for INSERT, UPDATE, or DELETE on any table.
-- Audit events receive no SELECT policy and no browser table privileges.
-- No identity provisioning, membership activation, role assignment, first
-- administrator, suspension/revocation, emergency, or audit-write function is
-- defined because the required database structures/transaction workflows do
-- not yet exist. Those actions therefore remain denied.

commit;
