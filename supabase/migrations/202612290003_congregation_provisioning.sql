-- NOVARA custodian-only congregation provisioning workflow.
-- Apply only after the identity/RLS and membership workflow migrations.

begin;

do $$
begin
  if pg_catalog.to_regrole('novara_workflow_executor') is null
     or pg_catalog.to_regprocedure('novara_private.current_identity_id()') is null
     or pg_catalog.to_regclass('public.novara_authority_assignments') is null then
    raise exception 'Apply the NOVARA RLS and membership workflow migrations first';
  end if;
  if pg_catalog.to_regprocedure('public.novara_create_congregation(uuid,text,uuid)') is not null
     or pg_catalog.to_regprocedure('public.novara_list_custodian_provisioning_options()') is not null
     or pg_catalog.to_regprocedure('public.novara_list_custodian_congregations()') is not null then
    raise exception 'A congregation provisioning RPC already exists; inspect before continuing';
  end if;
end
$$;

-- The executor only needs tenant/governance reads, congregation reads/inserts,
-- and audit inserts for these RPCs. It remains NOLOGIN/NOBYPASSRLS.
grant select on public.novara_platform_tenants, public.novara_governance_units
  to novara_workflow_executor;
grant insert on public.novara_congregations to novara_workflow_executor;
revoke all privileges on table public.novara_congregations from service_role;

create policy novara_workflow_executor_tenants on public.novara_platform_tenants
  for select to novara_workflow_executor using (true);
create policy novara_workflow_executor_governance_units on public.novara_governance_units
  for select to novara_workflow_executor using (true);
create policy novara_workflow_executor_congregation_insert on public.novara_congregations
  for insert to novara_workflow_executor with check (true);

create function public.novara_list_custodian_provisioning_options()
returns table (
  tenant_id uuid, tenant_name text, tenant_status text,
  governance_unit_id uuid, governance_unit_name text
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
    select t.id, t.name, t.status, g.id, g.name
    from public.novara_platform_tenants as t
    left join public.novara_governance_units as g
      on g.platform_tenant_id = t.id
    where t.status in ('pilot', 'active')
    order by t.name, g.name nulls first, t.id, g.id;
end
$$;

create function public.novara_list_custodian_congregations()
returns table (
  congregation_id uuid, congregation_name text, congregation_status text,
  tenant_id uuid, tenant_name text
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
    select c.id, c.name, c.status, t.id, t.name
    from public.novara_congregations as c
    join public.novara_platform_tenants as t on t.id = c.platform_tenant_id
    order by t.name, c.name, c.id;
end
$$;

create function public.novara_create_congregation(
  p_tenant_id uuid, p_name text, p_governance_unit_id uuid default null
)
returns jsonb
language plpgsql security definer set search_path = pg_catalog
as $$
declare
  v_actor uuid := novara_private.current_identity_id();
  v_name text := btrim(coalesce(p_name, ''), E' \t\n\r');
  v_tenant_status text;
  v_congregation_id uuid := gen_random_uuid();
  v_audit_id uuid := gen_random_uuid();
begin
  if v_actor is null or not exists (
    select 1 from public.novara_authority_assignments as a
    where a.identity_id = v_actor and a.authority_key = 'platform_custodian'
      and a.congregation_id is null and a.status = 'active'
  ) then
    raise exception using errcode = '42501', message = 'not_authorized';
  end if;
  if p_tenant_id is null or length(v_name) not between 1 and 160 then
    raise exception using errcode = '22023', message = 'invalid_congregation';
  end if;

  -- Serialize same-tenant checks and insertion. Browser roles have no table
  -- write grant, so every create operation uses this lock and duplicate check.
  perform pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended(p_tenant_id::text, 0)
  );
  select t.status into v_tenant_status
  from public.novara_platform_tenants as t where t.id = p_tenant_id;
  if not found or v_tenant_status not in ('pilot', 'active') then
    raise exception using errcode = 'P0001', message = 'tenant_unavailable';
  end if;
  if p_governance_unit_id is not null and not exists (
    select 1 from public.novara_governance_units as g
    where g.id = p_governance_unit_id and g.platform_tenant_id = p_tenant_id
  ) then
    raise exception using errcode = '22023', message = 'invalid_governance_scope';
  end if;
  if exists (
    select 1 from public.novara_congregations as c
    where c.platform_tenant_id = p_tenant_id
      and lower(btrim(c.name)) = lower(v_name)
  ) then
    raise exception using errcode = '23505', message = 'congregation_name_conflict';
  end if;

  insert into public.novara_congregations (
    id, platform_tenant_id, governance_unit_id, name, status
  ) values (
    v_congregation_id, p_tenant_id, p_governance_unit_id, v_name, 'pilot'
  );
  insert into public.novara_audit_events (
    id, platform_tenant_id, congregation_id, actor_identity_id,
    action, target_type, target_id, outcome, metadata
  ) values (
    v_audit_id, p_tenant_id, v_congregation_id, v_actor,
    'congregation.create', 'congregation', v_congregation_id::text,
    'success', jsonb_build_object('name', v_name, 'governance_unit_id', p_governance_unit_id)
  );
  return jsonb_build_object('ok', true, 'congregation_id', v_congregation_id,
    'tenant_id', p_tenant_id, 'audit_event_id', v_audit_id);
end
$$;

do $$
begin
  execute pg_catalog.format('grant novara_workflow_executor to %I', current_user);
end
$$;
grant create on schema public to novara_workflow_executor;
alter function public.novara_list_custodian_provisioning_options() owner to novara_workflow_executor;
alter function public.novara_list_custodian_congregations() owner to novara_workflow_executor;
alter function public.novara_create_congregation(uuid, text, uuid) owner to novara_workflow_executor;
revoke create on schema public from novara_workflow_executor;

revoke all on function public.novara_list_custodian_provisioning_options() from public, anon, authenticated, service_role;
revoke all on function public.novara_list_custodian_congregations() from public, anon, authenticated, service_role;
revoke all on function public.novara_create_congregation(uuid, text, uuid) from public, anon, authenticated, service_role;
grant execute on function public.novara_list_custodian_provisioning_options() to authenticated;
grant execute on function public.novara_list_custodian_congregations() to authenticated;
grant execute on function public.novara_create_congregation(uuid, text, uuid) to authenticated;

do $$
begin
  execute pg_catalog.format('revoke novara_workflow_executor from %I', current_user);
end
$$;

commit;
