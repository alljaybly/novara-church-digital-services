begin;
select no_plan();

-- All fixtures are fictional and confined to this pgTAP transaction. The
-- GitHub job runs on a fresh local Supabase stack with no linked project.
insert into auth.users (id, aud, role, email, email_confirmed_at, created_at, updated_at,
                        raw_app_meta_data, raw_user_meta_data)
select ('00000000-0000-4000-8000-' || lpad(n::text, 12, '0'))::uuid,
       'authenticated', 'authenticated',
       'fictional-' || n::text || '@example.test', now(), now(), now(),
       '{"provider":"supabase","providers":["supabase"]}'::jsonb, '{}'::jsonb
from generate_series(1, 10) as n;
update auth.users
set email = case id
  when '00000000-0000-4000-8000-000000000009'::uuid then 'wrong-email@example.test'
  when '00000000-0000-4000-8000-000000000010'::uuid then 'new-member@example.test'
end
where id in ('00000000-0000-4000-8000-000000000009', '00000000-0000-4000-8000-000000000010');

insert into public.novara_platform_tenants (id, name, status)
values ('10000000-0000-4000-8000-000000000001', 'Fictional Test Tenant', 'pilot');
insert into public.novara_congregations (id, platform_tenant_id, name, status)
values
  ('20000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001', 'Fictional Congregation A', 'pilot'),
  ('20000000-0000-4000-8000-000000000002', '10000000-0000-4000-8000-000000000001', 'Fictional Congregation B', 'pilot');
insert into public.novara_governance_units (id, platform_tenant_id, name, unit_type)
values ('60000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001', 'Fictional Regional Unit', 'region');

insert into public.novara_identities (id, provider, provider_subject, email, email_verified_at, status)
select ('30000000-0000-4000-8000-' || lpad(n::text, 12, '0'))::uuid,
       'supabase', ('00000000-0000-4000-8000-' || lpad(n::text, 12, '0')),
       'fictional-' || n::text || '@example.test', now(), 'active'
from generate_series(1, 10) as n;

insert into public.novara_profiles (identity_id, display_name)
select id, 'Fictional Person ' || right(provider_subject, 1)
from public.novara_identities;

insert into public.novara_memberships
  (id, identity_id, congregation_id, status, verified_by_identity_id, verified_at)
values
  ('40000000-0000-4000-8000-000000000001', '30000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-000000000001', 'active', '30000000-0000-4000-8000-000000000006', now()),
  ('40000000-0000-4000-8000-000000000002', '30000000-0000-4000-8000-000000000002', '20000000-0000-4000-8000-000000000002', 'active', '30000000-0000-4000-8000-000000000007', now()),
  ('40000000-0000-4000-8000-000000000003', '30000000-0000-4000-8000-000000000003', '20000000-0000-4000-8000-000000000001', 'pending', null, null),
  ('40000000-0000-4000-8000-000000000004', '30000000-0000-4000-8000-000000000004', '20000000-0000-4000-8000-000000000001', 'suspended', null, null),
  ('40000000-0000-4000-8000-000000000005', '30000000-0000-4000-8000-000000000005', '20000000-0000-4000-8000-000000000001', 'revoked', null, null),
  ('40000000-0000-4000-8000-000000000006', '30000000-0000-4000-8000-000000000006', '20000000-0000-4000-8000-000000000001', 'active', '30000000-0000-4000-8000-000000000008', now()),
  ('40000000-0000-4000-8000-000000000007', '30000000-0000-4000-8000-000000000007', '20000000-0000-4000-8000-000000000002', 'active', '30000000-0000-4000-8000-000000000006', now()),
  ('40000000-0000-4000-8000-000000000008', '30000000-0000-4000-8000-000000000008', '20000000-0000-4000-8000-000000000001', 'active', '30000000-0000-4000-8000-000000000006', now());

insert into public.novara_audit_events
  (id, platform_tenant_id, congregation_id, actor_identity_id, action, target_type, target_id, outcome)
values
  ('50000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001', null, '30000000-0000-4000-8000-000000000008', 'test.authority.bootstrap', 'identity', '30000000-0000-4000-8000-000000000008', 'success'),
  ('50000000-0000-4000-8000-000000000002', '10000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-000000000001', '30000000-0000-4000-8000-000000000008', 'test.authority.bootstrap', 'identity', '30000000-0000-4000-8000-000000000006', 'success'),
  ('50000000-0000-4000-8000-000000000003', '10000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-000000000002', '30000000-0000-4000-8000-000000000008', 'test.authority.bootstrap', 'identity', '30000000-0000-4000-8000-000000000007', 'success');

insert into public.novara_authority_assignments
  (identity_id, authority_key, congregation_id, granted_by_identity_id, grant_audit_event_id)
values
  ('30000000-0000-4000-8000-000000000008', 'platform_custodian', null, '30000000-0000-4000-8000-000000000008', '50000000-0000-4000-8000-000000000001'),
  ('30000000-0000-4000-8000-000000000006', 'membership_verifier', '20000000-0000-4000-8000-000000000001', '30000000-0000-4000-8000-000000000008', '50000000-0000-4000-8000-000000000002'),
  ('30000000-0000-4000-8000-000000000007', 'membership_verifier', '20000000-0000-4000-8000-000000000002', '30000000-0000-4000-8000-000000000008', '50000000-0000-4000-8000-000000000003'),
  -- Deliberately malformed authority fixture: self-approval must still fail
  -- even when an authority row exists without an active verifier membership.
  ('30000000-0000-4000-8000-000000000003', 'membership_verifier', '20000000-0000-4000-8000-000000000001', '30000000-0000-4000-8000-000000000008', '50000000-0000-4000-8000-000000000002');

create temporary table novara_test_invites (invitation_id uuid, email text, token text);
create temporary table novara_test_claims (membership_id uuid);
grant select, insert on novara_test_invites, novara_test_claims to authenticated;

select ok((select relrowsecurity from pg_class where oid = 'public.novara_memberships'::regclass),
          'membership RLS is enabled');
select ok(current_setting('server_version_num')::integer >= 170000
          and current_setting('server_version_num')::integer < 180000,
          'integration database is PostgreSQL 17');

set local role anon;
select throws_ok($$select * from public.novara_identities$$, '42501', 'permission denied for table novara_identities', 'anon cannot read protected identities');
select throws_ok($$select * from public.novara_memberships$$, '42501', 'permission denied for table novara_memberships', 'anon cannot read protected memberships');
select throws_ok($$insert into public.novara_memberships (identity_id, congregation_id, status) values ('30000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-000000000001', 'pending')$$,
                 '42501', 'permission denied for table novara_memberships', 'anon cannot write memberships');
reset role;

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000000001","role":"authenticated","email":"fictional-1@example.test"}', true);
select is(auth.uid()::text, '00000000-0000-4000-8000-000000000001', 'Supabase auth.uid resolves the synthetic authenticated subject');
select is(auth.jwt()->>'email', 'fictional-1@example.test', 'Supabase auth.jwt exposes the signed test email claim');
select is((select count(*)::integer from public.novara_identities), 1, 'authenticated user sees only own identity');
select is((select count(*)::integer from public.novara_profiles), 1, 'authenticated user sees only own profile');
select is((select count(*)::integer from public.novara_memberships), 1, 'authenticated user sees only own membership rows');
select is((select count(*)::integer from public.novara_congregations where id = '20000000-0000-4000-8000-000000000001'), 1, 'active member sees own congregation');
select is((select count(*)::integer from public.novara_congregations where id = '20000000-0000-4000-8000-000000000002'), 0, 'Congregation A member cannot see Congregation B');
select is((select count(*)::integer from public.novara_memberships where identity_id = '30000000-0000-4000-8000-000000000002'), 0, 'Congregation A member cannot see Congregation B membership');
select throws_ok($$update public.novara_memberships set status = 'suspended' where id = '40000000-0000-4000-8000-000000000001'$$,
                 '42501', 'permission denied for table novara_memberships', 'authenticated users cannot directly update memberships');
select throws_ok($$insert into public.novara_memberships (identity_id, congregation_id, status) values ('30000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-000000000002', 'pending')$$,
                 '42501', 'permission denied for table novara_memberships', 'authenticated users cannot directly insert memberships');
select throws_ok($$insert into public.novara_invitations (congregation_id, email, token_hash, invited_by_identity_id, created_audit_event_id, expires_at) values ('20000000-0000-4000-8000-000000000001', 'direct@example.test', decode(repeat('00', 32), 'hex'), '30000000-0000-4000-8000-000000000001', '50000000-0000-4000-8000-000000000001', now() + interval '1 day')$$,
                 '42501', 'permission denied for table novara_invitations', 'authenticated users cannot directly insert invitations');
reset role;

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000000003","role":"authenticated","email":"fictional-3@example.test"}', true);
select is((select count(*)::integer from public.novara_memberships where status = 'pending'), 1, 'pending member can see own pending membership status');
select is((select count(*)::integer from public.novara_congregations), 0, 'pending membership grants no congregation access');
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000000004","role":"authenticated","email":"fictional-4@example.test"}', true);
select is((select count(*)::integer from public.novara_congregations), 0, 'suspended membership grants no congregation access');
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000000005","role":"authenticated","email":"fictional-5@example.test"}', true);
select is((select count(*)::integer from public.novara_congregations), 0, 'revoked membership grants no congregation access');
reset role;

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000000006","role":"authenticated","email":"fictional-6@example.test"}', true);
select throws_ok($$select public.novara_appoint_first_congregation_admin('20000000-0000-4000-8000-000000000001', '40000000-0000-4000-8000-000000000001')$$,
                 '42501', 'not_authorized', 'ordinary verifier cannot appoint the first administrator');
select throws_ok($$select public.novara_list_first_admin_options()$$,
                 '42501', 'not_authorized', 'ordinary verifier cannot inspect custodian appointment options');
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000000008","role":"authenticated","email":"fictional-8@example.test"}', true);
select throws_ok($$select public.novara_appoint_first_congregation_admin('20000000-0000-4000-8000-000000000001', '40000000-0000-4000-8000-000000000008')$$,
                 '42501', 'invalid_first_administrator_target', 'platform custodian cannot appoint themself');
reset role;
select is((select count(*)::integer from public.novara_audit_events where action = 'congregation.admin.appoint_first'), 0,
          'failed administrator appointments leave no audit records');
select is((select count(*)::integer from public.novara_authority_assignments where authority_key = 'congregation_admin'), 0,
          'failed administrator appointments leave no authority assignment');
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000000008","role":"authenticated","email":"fictional-8@example.test"}', true);
select is((select public.novara_appoint_first_congregation_admin('20000000-0000-4000-8000-000000000001', '40000000-0000-4000-8000-000000000001')->>'ok'), 'true',
          'authorised custodian can appoint the first administrator');
reset role;
select is((select count(*)::integer from public.novara_first_admin_appointments where congregation_id = '20000000-0000-4000-8000-000000000001'), 1,
          'first administrator appointment is recorded once');
select is((select count(*)::integer from public.novara_audit_events where action = 'congregation.admin.appoint_first' and actor_identity_id = '30000000-0000-4000-8000-000000000008'), 1,
          'successful first administrator appointment is attributable in audit history');

-- Congregation provisioning is a distinct custodian-only operation. It does
-- not create an administrator assignment or alter membership workflows.
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000000008","role":"authenticated","email":"fictional-8@example.test"}', true);
select is((select public.novara_create_congregation(
  '10000000-0000-4000-8000-000000000001', 'Fictional Provisioned Congregation',
  '60000000-0000-4000-8000-000000000001')->>'ok'), 'true',
  'active platform custodian can create a congregation');
reset role;
select is((select platform_tenant_id::text from public.novara_congregations
  where name = 'Fictional Provisioned Congregation'), '10000000-0000-4000-8000-000000000001',
  'new congregation is associated with the selected tenant');
select is((select governance_unit_id::text from public.novara_congregations
  where name = 'Fictional Provisioned Congregation'), '60000000-0000-4000-8000-000000000001',
  'new congregation retains the selected governance unit');
select is((select count(*)::integer from public.novara_audit_events
  where action = 'congregation.create' and actor_identity_id = '30000000-0000-4000-8000-000000000008'
    and target_id = (select id::text from public.novara_congregations where name = 'Fictional Provisioned Congregation')), 1,
  'congregation creation has an attributable audit event');
select is((select count(*)::integer from public.novara_authority_assignments
  where authority_key = 'congregation_admin' and congregation_id =
    (select id from public.novara_congregations where name = 'Fictional Provisioned Congregation')), 0,
  'congregation creation does not appoint or grant administrator authority');

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000000008","role":"authenticated","email":"fictional-8@example.test"}', true);
select throws_ok($$select public.novara_create_congregation('10000000-0000-4000-8000-000000000009', 'Invalid Tenant Congregation', null)$$,
  'P0001', 'tenant_unavailable', 'custodian cannot create under a missing or ineligible tenant');
select throws_ok($$select public.novara_create_congregation('10000000-0000-4000-8000-000000000001', 'Fictional Provisioned Congregation', null)$$,
  '23505', 'congregation_name_conflict', 'duplicate congregation name in a tenant is rejected');
select throws_ok($$select public.novara_create_congregation('10000000-0000-4000-8000-000000000001', E' \t\n', null)$$,
  '22023', 'invalid_congregation', 'blank whitespace-only congregation name is rejected');
select throws_ok($$select public.novara_create_congregation('10000000-0000-4000-8000-000000000001', 'Wrong Governance Unit', '60000000-0000-4000-8000-000000000002')$$,
  '22023', 'invalid_governance_scope', 'governance unit from another or missing tenant scope is rejected');
reset role;
select is((select count(*)::integer from public.novara_congregations where name in
  ('Invalid Tenant Congregation', 'Wrong Governance Unit')), 0,
  'invalid tenant and governance scope leave no congregation rows');
select is((select count(*)::integer from public.novara_audit_events where action = 'congregation.create'), 1,
  'failed tenant, duplicate and governance scope requests leave no audit rows');

create function pg_temp.novara_test_reject_provisioning_audit()
returns trigger language plpgsql as $$
begin
  if new.action = 'congregation.create' then
    raise exception using errcode = 'P0001', message = 'test_audit_failure';
  end if;
  return new;
end
$$;
create trigger novara_test_reject_provisioning_audit
before insert on public.novara_audit_events
for each row execute function pg_temp.novara_test_reject_provisioning_audit();
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000000008","role":"authenticated","email":"fictional-8@example.test"}', true);
select throws_ok($$select public.novara_create_congregation('10000000-0000-4000-8000-000000000001', 'Audit Rollback Congregation', null)$$,
  'P0001', 'test_audit_failure', 'audit failure aborts the congregation creation RPC');
reset role;
drop trigger novara_test_reject_provisioning_audit on public.novara_audit_events;
select is((select count(*)::integer from public.novara_congregations where name = 'Audit Rollback Congregation'), 0,
  'audit failure rolls back the congregation row atomically');
select is((select count(*)::integer from public.novara_audit_events where action = 'congregation.create'), 1,
  'audit failure leaves no partial audit row');

set local role anon;
select throws_ok($$insert into public.novara_congregations (platform_tenant_id, name) values ('10000000-0000-4000-8000-000000000001', 'Anonymous Direct Write')$$,
  '42501', 'permission denied for table novara_congregations', 'anonymous clients cannot directly create congregations');
reset role;
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000000008","role":"authenticated","email":"fictional-8@example.test"}', true);
select throws_ok($$insert into public.novara_congregations (platform_tenant_id, name) values ('10000000-0000-4000-8000-000000000001', 'Authenticated Direct Write')$$,
  '42501', 'permission denied for table novara_congregations', 'authenticated clients cannot directly create congregations');
reset role;
select is((select count(*)::integer from public.novara_congregations where name in
  ('Anonymous Direct Write', 'Authenticated Direct Write')), 0,
  'direct browser writes leave no congregation rows');

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000000006","role":"authenticated","email":"fictional-6@example.test"}', true);
select throws_ok($$select public.novara_create_congregation('10000000-0000-4000-8000-000000000001', 'Verifier Denied Congregation', null)$$,
  '42501', 'not_authorized', 'membership verifier without platform authority cannot create a congregation');
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000000001","role":"authenticated","email":"fictional-1@example.test"}', true);
select throws_ok($$select public.novara_create_congregation('10000000-0000-4000-8000-000000000001', 'Administrator Denied Congregation', null)$$,
  '42501', 'not_authorized', 'congregation administrator cannot create another congregation');
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000000003","role":"authenticated","email":"fictional-3@example.test"}', true);
select throws_ok($$select public.novara_create_congregation('10000000-0000-4000-8000-000000000001', 'Ordinary Member Denied Congregation', null)$$,
  '42501', 'not_authorized', 'ordinary member cannot create a congregation');
reset role;
select is((select count(*)::integer from public.novara_congregations where name in
  ('Verifier Denied Congregation', 'Administrator Denied Congregation', 'Ordinary Member Denied Congregation')), 0,
  'all non-custodian denials leave no congregation rows');
select is((select count(*)::integer from public.novara_audit_events where action = 'congregation.create'), 1,
  'non-custodian denials leave no congregation audit rows');

select ok(
  not has_table_privilege('anon', 'public.novara_congregations', 'SELECT')
  and not has_table_privilege('anon', 'public.novara_congregations', 'INSERT')
  and not has_table_privilege('anon', 'public.novara_congregations', 'UPDATE')
  and not has_table_privilege('anon', 'public.novara_congregations', 'DELETE')
  and has_table_privilege('authenticated', 'public.novara_congregations', 'SELECT')
  and not has_table_privilege('authenticated', 'public.novara_congregations', 'INSERT')
  and not has_table_privilege('authenticated', 'public.novara_congregations', 'UPDATE')
  and not has_table_privilege('authenticated', 'public.novara_congregations', 'DELETE')
  and not has_table_privilege('authenticated', 'public.novara_congregations', 'TRUNCATE')
  and not has_table_privilege('service_role', 'public.novara_congregations', 'SELECT')
  and not has_table_privilege('service_role', 'public.novara_congregations', 'INSERT')
  and not has_table_privilege('service_role', 'public.novara_congregations', 'UPDATE')
  and not has_table_privilege('service_role', 'public.novara_congregations', 'DELETE')
  and not has_table_privilege('service_role', 'public.novara_congregations', 'TRUNCATE')
  and has_table_privilege('novara_workflow_executor', 'public.novara_congregations', 'SELECT')
  and has_table_privilege('novara_workflow_executor', 'public.novara_congregations', 'INSERT')
  and not has_table_privilege('novara_workflow_executor', 'public.novara_congregations', 'UPDATE')
  and not has_table_privilege('novara_workflow_executor', 'public.novara_congregations', 'DELETE')
  and not has_table_privilege('novara_workflow_executor', 'public.novara_congregations', 'TRUNCATE'),
  'effective congregation table privileges are least-privilege for browser, service and executor roles'
);

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000000001","role":"authenticated","email":"fictional-1@example.test"}', true);
select throws_ok($$select public.novara_appoint_first_congregation_admin('20000000-0000-4000-8000-000000000001', '40000000-0000-4000-8000-000000000001')$$,
                 '42501', 'not_authorized', 'appointed congregation admin cannot promote themself to platform custodian');
reset role;
select is((select count(*)::integer from public.novara_audit_events where action = 'congregation.admin.appoint_first' and actor_identity_id = '30000000-0000-4000-8000-000000000001'), 0,
          'self-promotion attempt leaves no audit record');

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000000001","role":"authenticated","email":"fictional-1@example.test"}', true);
insert into novara_test_invites
select (result->>'invitation_id')::uuid, 'new-member@example.test', result->>'token'
from (select public.novara_create_member_invitation('20000000-0000-4000-8000-000000000001', 'new-member@example.test') as result) as created;
insert into novara_test_invites
select (result->>'invitation_id')::uuid, 'expired-member@example.test', result->>'token'
from (select public.novara_create_member_invitation('20000000-0000-4000-8000-000000000001', 'expired-member@example.test') as result) as created;
insert into novara_test_invites
select (result->>'invitation_id')::uuid, 'cancelled-member@example.test', result->>'token'
from (select public.novara_create_member_invitation('20000000-0000-4000-8000-000000000001', 'cancelled-member@example.test') as result) as created;
select is((select count(*)::integer from novara_test_invites), 3, 'active administrator can create invitations in their congregation');
select throws_ok($$select public.novara_create_member_invitation('20000000-0000-4000-8000-000000000002', 'cross-scope@example.test')$$,
                 '42501', 'not_authorized_or_invalid_email', 'administrator cannot invite into another congregation');
reset role;
select is((select count(*)::integer from public.novara_invitations where congregation_id = '20000000-0000-4000-8000-000000000002'), 0,
          'cross-congregation invitation failure leaves no invitation');
select is((select count(*)::integer from public.novara_audit_events where action = 'members.invite_ordinary' and congregation_id = '20000000-0000-4000-8000-000000000002'), 0,
          'cross-congregation invitation failure leaves no audit record');
select is((select count(*)::integer from public.novara_audit_events where action = 'members.invite_ordinary' and congregation_id = '20000000-0000-4000-8000-000000000001' and actor_identity_id = '30000000-0000-4000-8000-000000000001'), 3,
          'successful invitations have attributable administrator audit records');

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000000001","role":"authenticated","email":"fictional-1@example.test"}', true);
select is((select public.novara_cancel_member_invitation((select invitation_id from novara_test_invites where email = 'cancelled-member@example.test'))->>'ok'), 'true',
          'administrator can cancel an issued invitation in their congregation');
reset role;
select is((select status from public.novara_invitations where email = 'cancelled-member@example.test'), 'cancelled',
          'cancellation changes the invitation state');
select is((select count(*)::integer from public.novara_audit_events where action = 'members.invitation.cancel' and actor_identity_id = '30000000-0000-4000-8000-000000000001'), 1,
          'successful cancellation is attributed in audit history');

update public.novara_invitations
set created_at = clock_timestamp() - interval '2 days', expires_at = clock_timestamp() - interval '1 second'
where id = (select invitation_id from novara_test_invites where email = 'expired-member@example.test');

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000000009","role":"authenticated","email":"wrong-email@example.test"}', true);
select is((select (public.novara_claim_member_invitation((select token from novara_test_invites where email = 'cancelled-member@example.test'))->>'reason')), 'invalid_invitation',
          'cancelled invitation token cannot be claimed');
select is((select (public.novara_claim_member_invitation((select token from novara_test_invites where email = 'new-member@example.test'))->>'reason')), 'email_mismatch',
          'invitation claim rejects a JWT email that differs from invited address');
reset role;
select is((select count(*)::integer from public.novara_audit_events where action = 'members.invitation.claim'), 0,
          'email mismatch leaves no claim audit record');
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000000010","role":"authenticated","email":"new-member@example.test"}', true);
insert into novara_test_claims
select (result->>'membership_id')::uuid
from (select public.novara_claim_member_invitation((select token from novara_test_invites where email = 'new-member@example.test')) as result) as claimed;
select is((select count(*)::integer from novara_test_claims), 1, 'matching invitee can claim a valid invitation');
select is((select status from public.novara_memberships where id = (select membership_id from novara_test_claims)), 'pending',
          'invitation claim creates a pending membership only');
select is((select (public.novara_claim_member_invitation((select token from novara_test_invites where email = 'new-member@example.test'))->>'reason')), 'invitation_already_used',
          'claimed invitation token cannot be reused by the same Auth user');
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000000009","role":"authenticated","email":"wrong-email@example.test"}', true);
select is((select (public.novara_claim_member_invitation((select token from novara_test_invites where email = 'new-member@example.test'))->>'reason')), 'invitation_already_used',
          'claimed invitation token cannot be reused by a different Auth user');
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000000009","role":"authenticated","email":"wrong-email@example.test"}', true);
select is((select (public.novara_claim_member_invitation((select token from novara_test_invites where email = 'expired-member@example.test'))->>'reason')), 'expired_invitation',
          'expired invitation token is rejected');
reset role;
select is((select count(*)::integer from public.novara_audit_events where action = 'members.invitation.claim'), 1,
          'only the successful claim wrote an audit event; mismatch, expiry and reuse wrote none');

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000000003","role":"authenticated","email":"fictional-3@example.test"}', true);
select throws_ok(format('select public.novara_verify_pending_membership(%L)', '40000000-0000-4000-8000-000000000003'),
                 '42501', 'membership_verification_denied', 'a pending member cannot approve their own membership');
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000000007","role":"authenticated","email":"fictional-7@example.test"}', true);
select throws_ok(format('select public.novara_verify_pending_membership(%L)', (select membership_id from novara_test_claims)),
                 '42501', 'membership_verification_denied', 'verifier for Congregation B cannot approve Congregation A membership');
reset role;
select is((select count(*)::integer from public.novara_audit_events where action = 'members.verify' and target_id = (select membership_id::text from novara_test_claims)), 0,
          'failed verification leaves no audit record');
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000000006","role":"authenticated","email":"fictional-6@example.test"}', true);
select is((select (public.novara_verify_pending_membership((select membership_id from novara_test_claims))->>'status')), 'active',
          'separate authorised verifier can approve the pending membership');
reset role;
select is((select status from public.novara_memberships where id = (select membership_id from novara_test_claims)), 'active',
          'successful verification activates the membership');
select is((select count(*)::integer from public.novara_membership_transitions where membership_id = (select membership_id from novara_test_claims) and from_status = 'pending' and to_status = 'active' and actor_identity_id = '30000000-0000-4000-8000-000000000006'), 1,
          'approval creates an attributable membership transition');
select is((select count(*)::integer from public.novara_audit_events where action = 'members.verify' and actor_identity_id = '30000000-0000-4000-8000-000000000006' and target_id = (select membership_id::text from novara_test_claims)), 1,
          'successful verification creates one attributable audit event');
reset role;

select ok((select rolcanlogin = false and rolinherit = false and rolbypassrls = false
           from pg_roles where rolname = 'novara_workflow_executor'),
          'workflow executor cannot log in, inherit roles, or bypass RLS');
select ok(not pg_has_role('authenticated', 'novara_workflow_executor', 'MEMBER'),
          'authenticated users are not members of the workflow executor role');
select ok(has_table_privilege('novara_workflow_executor', 'public.novara_invitations', 'SELECT')
          and has_table_privilege('novara_workflow_executor', 'public.novara_invitations', 'INSERT')
          and has_table_privilege('novara_workflow_executor', 'public.novara_invitations', 'UPDATE')
          and not has_table_privilege('novara_workflow_executor', 'public.novara_invitations', 'DELETE'),
          'workflow executor has only required invitation table operations');
select ok(has_table_privilege('novara_workflow_executor', 'public.novara_authority_assignments', 'SELECT')
          and has_table_privilege('novara_workflow_executor', 'public.novara_authority_assignments', 'INSERT')
          and not has_table_privilege('novara_workflow_executor', 'public.novara_authority_assignments', 'UPDATE')
          and not has_table_privilege('novara_workflow_executor', 'public.novara_authority_assignments', 'DELETE'),
          'workflow executor cannot mutate or delete authority grants');
select ok(has_column_privilege('novara_workflow_executor', 'public.novara_memberships', 'status', 'UPDATE')
          and not has_column_privilege('novara_workflow_executor', 'public.novara_memberships', 'identity_id', 'UPDATE'),
          'workflow executor may update membership state but not ownership');
select ok(has_table_privilege('novara_workflow_executor', 'public.novara_audit_events', 'INSERT')
          and not has_table_privilege('novara_workflow_executor', 'public.novara_audit_events', 'SELECT')
          and not has_table_privilege('novara_workflow_executor', 'public.novara_audit_events', 'UPDATE')
          and not has_table_privilege('novara_workflow_executor', 'public.novara_audit_events', 'DELETE'),
          'workflow executor can append audit events but cannot read or alter history');
select ok(not has_table_privilege('novara_workflow_executor', 'public.novara_roles', 'SELECT')
          and not has_table_privilege('novara_workflow_executor', 'public.novara_permissions', 'SELECT')
          and not has_table_privilege('novara_workflow_executor', 'public.novara_membership_roles', 'SELECT')
          and not has_table_privilege('novara_workflow_executor', 'public.novara_invitation_claims', 'SELECT'),
          'workflow executor has no unrelated role or permission table access');
select ok(not has_schema_privilege('novara_workflow_executor', 'public', 'CREATE'),
          'temporary schema CREATE privilege was revoked after function ownership transfer');
select ok(not has_function_privilege('anon', 'public.novara_create_member_invitation(uuid,text)', 'EXECUTE')
          and not has_function_privilege('service_role', 'public.novara_create_member_invitation(uuid,text)', 'EXECUTE')
          and has_function_privilege('authenticated', 'public.novara_create_member_invitation(uuid,text)', 'EXECUTE'),
          'invitation RPC is executable by authenticated but not anonymous role');
select ok(not has_function_privilege('anon', 'public.novara_verify_pending_membership(uuid)', 'EXECUTE')
          and not has_function_privilege('service_role', 'public.novara_verify_pending_membership(uuid)', 'EXECUTE')
          and has_function_privilege('authenticated', 'public.novara_verify_pending_membership(uuid)', 'EXECUTE'),
          'verification RPC is executable by authenticated but not anonymous role');
select ok(not has_function_privilege('anon', 'public.novara_create_congregation(uuid,text,uuid)', 'EXECUTE')
          and not has_function_privilege('service_role', 'public.novara_create_congregation(uuid,text,uuid)', 'EXECUTE')
          and has_function_privilege('authenticated', 'public.novara_create_congregation(uuid,text,uuid)', 'EXECUTE'),
          'congregation creation RPC is executable only by authenticated callers');
select ok(not has_function_privilege('anon', 'public.novara_list_custodian_provisioning_options()', 'EXECUTE')
          and not has_function_privilege('service_role', 'public.novara_list_custodian_provisioning_options()', 'EXECUTE')
          and has_function_privilege('authenticated', 'public.novara_list_custodian_provisioning_options()', 'EXECUTE'),
          'provisioning options RPC is executable only by authenticated callers');
select ok(not has_function_privilege('anon', 'public.novara_list_custodian_congregations()', 'EXECUTE')
          and not has_function_privilege('service_role', 'public.novara_list_custodian_congregations()', 'EXECUTE')
          and has_function_privilege('authenticated', 'public.novara_list_custodian_congregations()', 'EXECUTE'),
          'custodian congregation list RPC is executable only by authenticated callers');
select ok(not exists (
  select 1
  from pg_proc p join pg_namespace n on n.oid = p.pronamespace
  cross join lateral aclexplode(coalesce(p.proacl, acldefault('f', p.proowner))) as acl
  where n.nspname = 'public' and p.proname like 'novara_%'
    and acl.privilege_type = 'EXECUTE'
    and acl.grantee = 0
), 'no workflow RPC retains a PUBLIC execute grant');
select ok(not exists (
  select 1 from pg_proc p join pg_namespace n on n.oid = p.pronamespace
  where n.nspname = 'public' and p.proname like 'novara_%'
    and (pg_get_userbyid(p.proowner) <> 'novara_workflow_executor'
      or not p.prosecdef
      or not coalesce(p.proconfig @> array['search_path=pg_catalog'], false))
), 'every workflow RPC has the dedicated owner, SECURITY DEFINER and fixed search_path');

select * from finish();
rollback;
