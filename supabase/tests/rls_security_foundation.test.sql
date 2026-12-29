begin;
select no_plan();

insert into public.novara_platform_tenants (id, name, status)
values
  ('71000000-0000-4000-8000-000000000001', 'Foundation Tenant A', 'pilot'),
  ('71000000-0000-4000-8000-000000000002', 'Foundation Tenant B', 'active');

insert into public.novara_governance_units (id, platform_tenant_id, name, unit_type)
values ('72000000-0000-4000-8000-000000000001',
        '71000000-0000-4000-8000-000000000001',
        'Foundation Unit A', 'region');

insert into public.novara_congregations
  (id, platform_tenant_id, governance_unit_id, name, status)
values
  ('73000000-0000-4000-8000-000000000001',
   '71000000-0000-4000-8000-000000000001',
   '72000000-0000-4000-8000-000000000001', 'Foundation Congregation A', 'pilot'),
  ('73000000-0000-4000-8000-000000000002',
   '71000000-0000-4000-8000-000000000002',
   null, 'Foundation Congregation B', 'active');

insert into public.novara_identities
  (id, provider, provider_subject, email, email_verified_at, status)
values
  ('74000000-0000-4000-8000-000000000001', 'supabase',
   '00000000-0000-4000-8000-000000000001', 'foundation-a@example.test', now(), 'active'),
  ('74000000-0000-4000-8000-000000000002', 'supabase',
   '00000000-0000-4000-8000-000000000002', 'foundation-b@example.test', now(), 'active'),
  ('74000000-0000-4000-8000-000000000003', 'supabase',
   '00000000-0000-4000-8000-000000000003', 'foundation-verifier@example.test', now(), 'active'),
  ('74000000-0000-4000-8000-000000000004', 'supabase',
   '00000000-0000-4000-8000-000000000004', 'foundation-pending@example.test', now(), 'active');

insert into public.novara_profiles (identity_id, display_name)
values
  ('74000000-0000-4000-8000-000000000001', 'Foundation Member A'),
  ('74000000-0000-4000-8000-000000000002', 'Foundation Member B'),
  ('74000000-0000-4000-8000-000000000003', 'Foundation Verifier'),
  ('74000000-0000-4000-8000-000000000004', 'Foundation Pending Member');

insert into public.novara_memberships
  (id, identity_id, congregation_id, status, verified_by_identity_id, verified_at)
values
  ('75000000-0000-4000-8000-000000000001',
   '74000000-0000-4000-8000-000000000001',
   '73000000-0000-4000-8000-000000000001', 'active',
   '74000000-0000-4000-8000-000000000003', now()),
  ('75000000-0000-4000-8000-000000000002',
   '74000000-0000-4000-8000-000000000002',
   '73000000-0000-4000-8000-000000000002', 'active',
   '74000000-0000-4000-8000-000000000003', now()),
  ('75000000-0000-4000-8000-000000000003',
   '74000000-0000-4000-8000-000000000004',
   '73000000-0000-4000-8000-000000000001', 'pending', null, null);

select ok(
  not exists (
    select 1
    from pg_catalog.pg_class as c
    join pg_catalog.pg_namespace as n on n.oid = c.relnamespace
    where n.nspname = 'public'
      and c.relname = any (array[
        'novara_identities', 'novara_profiles', 'novara_platform_tenants',
        'novara_governance_units', 'novara_congregations', 'novara_memberships',
        'novara_roles', 'novara_permissions', 'novara_role_permissions',
        'novara_membership_roles', 'novara_audit_events'
      ]::text[])
      and not c.relrowsecurity
  ),
  'RLS is enabled on every identity foundation table'
);

select ok(
  not has_table_privilege('anon', 'public.novara_identities', 'SELECT')
  and not has_table_privilege('anon', 'public.novara_congregations', 'SELECT')
  and not has_table_privilege('authenticated', 'public.novara_identities', 'INSERT')
  and not has_table_privilege('authenticated', 'public.novara_congregations', 'INSERT')
  and not has_table_privilege('authenticated', 'public.novara_congregations', 'UPDATE')
  and not has_table_privilege('authenticated', 'public.novara_congregations', 'DELETE'),
  'foundation grants no anonymous reads or browser writes'
);

set local role anon;
select throws_ok(
  $$select * from public.novara_identities$$,
  '42501', 'permission denied for table novara_identities',
  'anonymous callers cannot read identity records'
);
reset role;

set local role authenticated;
select set_config(
  'request.jwt.claims',
  '{"sub":"00000000-0000-4000-8000-000000000001","role":"authenticated","email":"foundation-a@example.test"}',
  true
);
select is(auth.uid()::text, '00000000-0000-4000-8000-000000000001',
          'authenticated policy context resolves the subject claim');
select is((select count(*)::integer from public.novara_identities), 1,
          'authenticated identity sees only its own identity');
select is((select count(*)::integer from public.novara_profiles), 1,
          'authenticated identity sees only its own profile');
select is((select count(*)::integer from public.novara_memberships), 1,
          'authenticated identity sees only its own membership');
select is((select count(*)::integer from public.novara_congregations), 1,
          'active membership grants access only to its congregation');
select is((select count(*)::integer from public.novara_platform_tenants), 1,
          'active membership grants access only to its related tenant');
select is((select count(*)::integer from public.novara_governance_units), 1,
          'active membership grants access only to its related governance unit');
select throws_ok(
  $$insert into public.novara_congregations (platform_tenant_id, name)
    values ('71000000-0000-4000-8000-000000000001', 'Browser Write')$$,
  '42501', 'permission denied for table novara_congregations',
  'authenticated callers cannot insert congregations directly'
);
reset role;

set local role authenticated;
select set_config(
  'request.jwt.claims',
  '{"sub":"00000000-0000-4000-8000-000000000004","role":"authenticated","email":"foundation-pending@example.test"}',
  true
);
select is((select count(*)::integer from public.novara_congregations), 0,
          'pending membership grants no congregation access');
select is((select count(*)::integer from public.novara_platform_tenants), 0,
          'pending membership grants no tenant access');
reset role;

select * from finish();
rollback;
