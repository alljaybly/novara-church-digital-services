import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const migration = await readFile(new URL("../supabase/migrations/202612290003_congregation_provisioning.sql", import.meta.url), "utf8");
const previousWorkflow = await readFile(new URL("../supabase/migrations/202612290002_membership_workflow.sql", import.meta.url), "utf8");
const page = await readFile(new URL("../src/app/account/custodian/congregations/page.tsx", import.meta.url), "utf8");
const actions = await readFile(new URL("../src/app/account/actions.ts", import.meta.url), "utf8");
const membershipTests = await readFile(new URL("../supabase/tests/membership_security.test.sql", import.meta.url), "utf8");
const workflow = await readFile(new URL("../.github/workflows/database-integration.yml", import.meta.url), "utf8");

function functionSql(name) {
  const start = migration.indexOf(`create function public.${name}(`);
  assert.notEqual(start, -1, `${name} is present`);
  const end = migration.indexOf("\n$$;", start);
  assert.notEqual(end, -1, `${name} is closed`);
  return migration.slice(start, end + 4);
}

test("congregation creation resolves a verified actor and requires active platform custodian authority", () => {
  const create = functionSql("novara_create_congregation");
  assert.match(create, /novara_private\.current_identity_id\(\)/i);
  assert.match(create, /authority_key = 'platform_custodian'/i);
  assert.match(create, /congregation_id is null and a\.status = 'active'/i);
  assert.match(create, /errcode = '42501', message = 'not_authorized'/i);
  assert.doesNotMatch(create, /p_actor|p_identity|auth\.uid\(\).*parameter/i);
});

test("tenant, name and governance scope validation fails closed and same-tenant duplicates serialize", () => {
  const create = functionSql("novara_create_congregation");
  assert.match(create, /length\(v_name\) not between 1 and 160/i);
  assert.match(create, /btrim\(coalesce\(p_name, ''\), E' \\t\\n\\r'\)/i);
  assert.match(create, /v_tenant_status not in \('pilot', 'active'\)/i);
  assert.match(create, /tenant_unavailable/i);
  assert.match(create, /g\.id = p_governance_unit_id and g\.platform_tenant_id = p_tenant_id/i);
  assert.match(create, /invalid_governance_scope/i);
  assert.match(create, /pg_advisory_xact_lock/i);
  assert.match(create, /lower\(btrim\(c\.name\)\) = lower\(v_name\)/i);
  assert.match(create, /congregation_name_conflict/i);
});

test("creation and its attributed audit event are one transaction and never appoint an administrator", () => {
  const create = functionSql("novara_create_congregation");
  assert.match(create, /insert into public\.novara_congregations[\s\S]*?insert into public\.novara_audit_events/i);
  assert.match(create, /v_actor[\s\S]*?'congregation\.create'[\s\S]*?v_congregation_id::text/i);
  assert.doesNotMatch(create, /(?:insert into|update|delete from) public\.novara_(?:authority_assignments|memberships|first_admin_appointments)/i);
});

test("provisioning RPCs use the existing executor role conventions and authenticated-only RPC execution", () => {
  for (const signature of [
    "novara_list_custodian_provisioning_options()",
    "novara_list_custodian_congregations()",
    "novara_create_congregation(uuid, text, uuid)",
  ]) {
    assert.match(migration, new RegExp(`alter function public\\.${signature.replace(/[()]/g, "\\$&")} owner to novara_workflow_executor`, "i"));
    assert.match(migration, new RegExp(`revoke all on function public\\.${signature.replace(/[()]/g, "\\$&")} from public, anon, authenticated, service_role`, "i"));
    assert.match(migration, new RegExp(`grant execute on function public\\.${signature.replace(/[()]/g, "\\$&")} to authenticated`, "i"));
  }
  assert.match(migration, /set search_path = pg_catalog/i);
  assert.match(migration, /revoke create on schema public from novara_workflow_executor/i);
  assert.match(migration, /revoke all privileges on table public\.novara_congregations from service_role/i);
  assert.doesNotMatch(migration, /grant\s+(insert|update|delete|all)\s+on\s+(table\s+)?public\.novara_congregations\s+to\s+(anon|authenticated)/i);
});

test("PostgreSQL tests assert each provisioning RPC ACL and effective congregation table privileges", () => {
  for (const signature of [
    "novara_create_congregation(uuid,text,uuid)",
    "novara_list_custodian_provisioning_options()",
    "novara_list_custodian_congregations()",
  ]) {
    assert.match(membershipTests, new RegExp(`has_function_privilege\\('anon', 'public\\.${signature.replace(/[()]/g, "\\$&")}'`));
    assert.match(membershipTests, new RegExp(`has_function_privilege\\('service_role', 'public\\.${signature.replace(/[()]/g, "\\$&")}'`));
    assert.match(membershipTests, new RegExp(`has_function_privilege\\('authenticated', 'public\\.${signature.replace(/[()]/g, "\\$&")}'`));
  }
  assert.match(membershipTests, /effective congregation table privileges are least-privilege/i);
  assert.match(membershipTests, /acl\.grantee = 0/);
});

test("workflow passes the RLS foundation pgTAP gate before applying migration 002", () => {
  const foundationReset = workflow.indexOf("--version 202612290001");
  const foundationTest = workflow.indexOf("supabase/tests/rls_security_foundation.test.sql");
  const fullReset = workflow.indexOf("supabase db reset --no-seed >");
  assert.ok(foundationReset >= 0 && foundationReset < foundationTest);
  assert.ok(foundationTest < fullReset);
});

test("custodian screen lists tenant associations and invokes only the guarded server RPC", () => {
  assert.match(page, /novara_list_custodian_provisioning_options/);
  assert.match(page, /novara_list_custodian_congregations/);
  assert.match(page, /action=\{createCongregation\}/);
  assert.match(actions, /rpc\("novara_create_congregation"/);
  assert.doesNotMatch(page, /SUPABASE_SERVICE_ROLE_KEY|service_role/i);
});

test("existing appointment, invitation, claim and verification governance remains in the prior migration", () => {
  for (const name of [
    "novara_appoint_first_congregation_admin",
    "novara_create_member_invitation",
    "novara_claim_member_invitation",
    "novara_verify_pending_membership",
  ]) assert.match(previousWorkflow, new RegExp(`create function public\\.${name}\\(`));
  assert.doesNotMatch(previousWorkflow, /novara_create_congregation/);
});
