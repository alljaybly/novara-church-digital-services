import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

import {
  buildInvitationCallbackUrl,
  invitationCookieOptions,
  isInvitationToken,
  magicLinkOptions
} from "../src/server/invitation-link.mjs";

const migration = await readFile(new URL("../supabase/migrations/202612290002_membership_workflow.sql", import.meta.url), "utf8");
const adminInvitation = await readFile(new URL("../src/server/supabase-admin-invitations.ts", import.meta.url), "utf8");
const accountActions = await readFile(new URL("../src/app/account/actions.ts", import.meta.url), "utf8");

function functionSql(name) {
  const start = migration.indexOf(`create function public.${name}(`);
  assert.notEqual(start, -1, `${name} is present`);
  const end = migration.indexOf("\n$$;", start);
  assert.notEqual(end, -1, `${name} has a closed body`);
  return migration.slice(start, end + 4);
}

test("invitation token callback validates the token and only builds a same-origin callback", () => {
  const token = "ab".repeat(32);
  assert.equal(isInvitationToken(token), true);
  assert.equal(isInvitationToken(`${token}0`), false);
  assert.equal(isInvitationToken(token.toUpperCase()), false);
  assert.equal(buildInvitationCallbackUrl("https://novara.example", token),
    `https://novara.example/auth/callback?invitation=${token}`);
  assert.equal(buildInvitationCallbackUrl("http://localhost:3000", token),
    `http://localhost:3000/auth/callback?invitation=${token}`);
  assert.throws(() => buildInvitationCallbackUrl("http://novara.example", token));
  assert.throws(() => buildInvitationCallbackUrl("https://novara.example/path", token));
  assert.deepEqual(magicLinkOptions(`https://novara.example/auth/callback?invitation=${token}`), {
    emailRedirectTo: `https://novara.example/auth/callback?invitation=${token}`,
    shouldCreateUser: false
  });
  assert.deepEqual(invitationCookieOptions(true), {
    httpOnly: true, secure: true, sameSite: "lax", path: "/", maxAge: 3600
  });
  assert.deepEqual(invitationCookieOptions(false), {
    httpOnly: true, secure: false, sameSite: "lax", path: "/", maxAge: 3600
  });
});

test("all exposed RPCs are narrow SECURITY DEFINER functions with fixed search_path and explicit ACLs", () => {
  const names = [
    "novara_my_admin_congregations",
    "novara_my_verifier_congregations",
    "novara_list_pending_memberships",
    "novara_list_issued_invitations",
    "novara_list_first_admin_options",
    "novara_appoint_first_congregation_admin",
    "novara_create_member_invitation",
    "novara_cancel_member_invitation",
    "novara_claim_member_invitation",
    "novara_verify_pending_membership"
  ];
  for (const name of names) {
    assert.match(functionSql(name), /language\s+(plpgsql|sql)\s+security\s+definer\s+set\s+search_path\s*=\s*pg_catalog/i, `${name} uses a fixed SECURITY DEFINER context`);
    assert.match(migration, new RegExp(`alter function public\\.${name}\\([^\\n]*\\) owner to novara_workflow_executor;`, "i"));
    assert.match(migration, new RegExp(`revoke all on function public\\.${name}\\([^\\n]*\\) from public, anon, authenticated, service_role;`, "i"));
    assert.match(migration, new RegExp(`grant execute on function public\\.${name}\\([^\\n]*\\) to authenticated;`, "i"));
  }
  assert.match(migration, /create role novara_workflow_executor nologin noinherit nobypassrls/i);
  assert.doesNotMatch(migration, /grant usage on schema auth to novara_workflow_executor/i);
  assert.match(migration, /revoke create on schema public from novara_workflow_executor/i);
  assert.doesNotMatch(migration, /grant novara_workflow_executor to (anon|authenticated|service_role)/i);
  assert.doesNotMatch(migration, /security\s+invoker/i);
});

test("first administrator appointment is custodian-only, scoped, active-member-only and one-time", () => {
  const body = functionSql("novara_appoint_first_congregation_admin");
  assert.match(body, /authority_key\s*=\s*'platform_custodian'/i);
  assert.match(body, /congregation_id\s+is\s+null/i);
  assert.match(body, /a\.status\s*=\s*'active'/i);
  assert.match(body, /m\.id\s*=\s*p_membership_id\s+and\s+m\.congregation_id\s*=\s*p_congregation_id\s+and\s+m\.status\s*=\s*'active'/i);
  assert.match(body, /v_target_identity\s*=\s*v_actor/i);
  assert.match(body, /for update/i);
  assert.match(migration, /congregation_id uuid primary key references public\.novara_congregations/i);
  assert.match(body, /insert into public\.novara_audit_events/i);
  assert.match(body, /insert into public\.novara_authority_assignments/i);
});

test("invitation creation and cancellation require a same-congregation active administrator", () => {
  const createBody = functionSql("novara_create_member_invitation");
  const cancelBody = functionSql("novara_cancel_member_invitation");
  for (const body of [createBody, cancelBody]) {
    assert.match(body, /authority_key\s*=\s*'congregation_admin'/i);
    assert.match(body, /a\.congregation_id\s*=\s*p_congregation_id|a\.congregation_id\s*=\s*v_inv\.congregation_id/i);
    assert.match(body, /m\.congregation_id\s*=\s*a\.congregation_id/i);
    assert.match(body, /a\.status\s*=\s*'active'/i);
    assert.match(body, /m\.status\s*=\s*'active'/i);
    assert.match(body, /insert into public\.novara_audit_events/i);
  }
  assert.match(createBody, /pg_catalog\.sha256\(convert_to\(v_token, 'UTF8'\)\)/i);
  assert.match(createBody, /v_expires_at timestamptz := now\(\) \+ interval '7 days'/i);
  assert.match(cancelBody, /v_inv\.status <> 'issued'/i);
  assert.match(cancelBody, /for update/i);
});

test("invitation claim is token-, email-, expiry- and one-use-bound and only creates pending membership", () => {
  const body = functionSql("novara_claim_member_invitation");
  assert.match(body, /current_setting\('request\.jwt\.claims', true\)[\s\S]*?->>\s*'sub'/i);
  assert.match(body, /current_setting\('request\.jwt\.claims', true\)[\s\S]*?->>\s*'email'/i);
  assert.match(body, /token_hash\s*=\s*pg_catalog\.sha256\(convert_to\(p_token, 'UTF8'\)\)/i);
  assert.match(body, /for update/i);
  assert.match(body, /v_inv\.expires_at\s*<=\s*clock_timestamp\(\)/i);
  assert.match(body, /v_email\s*<>\s*v_inv\.email/i);
  assert.match(body, /v_inv\.status\s*<>\s*'issued'/i);
  assert.match(body, /insert into public\.novara_memberships[\s\S]*?'pending'/i);
  assert.match(body, /insert into public\.novara_membership_transitions/i);
  assert.match(body, /insert into public\.novara_invitation_claims/i);
  assert.match(body, /update public\.novara_invitations[\s\S]*?status = 'claimed'/i);
  assert.match(body, /insert into public\.novara_audit_events/i);
});

test("verification requires another active same-congregation verifier and a pending target", () => {
  const body = functionSql("novara_verify_pending_membership");
  assert.match(body, /m\.status\s*=\s*'pending'/i);
  assert.match(body, /v_target_identity\s*=\s*v_actor/i);
  assert.match(body, /authority_key\s*=\s*'membership_verifier'/i);
  assert.match(body, /a\.congregation_id\s*=\s*v_congregation_id/i);
  assert.match(body, /verifier_membership\.congregation_id\s*=\s*a\.congregation_id/i);
  assert.match(body, /verifier_membership\.status\s*=\s*'active'/i);
  assert.match(body, /insert into public\.novara_audit_events/i);
  assert.match(body, /set status = 'active', verified_by_identity_id = v_actor/i);
  assert.match(body, /insert into public\.novara_membership_transitions/i);
});

test("workflow relations stay unavailable to browser roles outside the RPCs", () => {
  assert.match(migration, /revoke all privileges on table[\s\S]*?from public, anon, authenticated;/i);
  assert.match(migration, /grant insert on public\.novara_audit_events to novara_workflow_executor/i);
  assert.doesNotMatch(migration, /grant\s+(insert|update|delete|all)\s+on\s+(table\s+)?public\.novara_(authority_assignments|invitations|invitation_claims|membership_transitions|first_admin_appointments)\s+to\s+(anon|authenticated)/i);
});

test("invalid, expired and reused invitation tokens fail closed; email is bound to the verified Auth JWT", () => {
  const claim = functionSql("novara_claim_member_invitation");
  const token = "cd".repeat(32);
  assert.equal(isInvitationToken("bad-token"), false);
  assert.equal(isInvitationToken(token), true);
  assert.match(claim, /p_token !~ '\^\[0-9a-f\]\{64\}\$'/i);
  assert.match(claim, /v_inv\.expires_at\s*<=\s*clock_timestamp\(\)/i);
  assert.match(claim, /v_email\s*<>\s*v_inv\.email/i);
  assert.match(claim, /if v_inv\.status = 'claimed' then\s+return jsonb_build_object\('ok', false, 'reason', 'invitation_already_used'\);/i);
  assert.doesNotMatch(claim, /'already_accepted'/i);
});

test("creation and cancellation are scoped, one-time state changes with audit records", () => {
  const create = functionSql("novara_create_member_invitation");
  const cancel = functionSql("novara_cancel_member_invitation");
  assert.match(create, /authority_key = 'congregation_admin'/i);
  assert.match(create, /a\.congregation_id = p_congregation_id/i);
  assert.match(create, /insert into public\.novara_audit_events[\s\S]*?insert into public\.novara_invitations/i);
  assert.match(create, /pg_catalog\.sha256\(convert_to\(v_token, 'UTF8'\)\)/i);
  assert.match(cancel, /v_inv\.status <> 'issued'/i);
  assert.match(cancel, /a\.congregation_id = v_inv\.congregation_id/i);
  assert.match(cancel, /insert into public\.novara_audit_events[\s\S]*?update public\.novara_invitations/i);
  assert.match(cancel, /status = 'cancelled'[\s\S]*?cancellation_audit_event_id = v_audit_id/i);
});

test("membership verification denies self-approval, unauthorised actors and cross-congregation access", () => {
  const verify = functionSql("novara_verify_pending_membership");
  const pending = functionSql("novara_list_pending_memberships");
  assert.match(verify, /v_target_identity = v_actor/i);
  assert.match(verify, /a\.congregation_id = v_congregation_id/i);
  assert.match(verify, /a\.authority_key = 'membership_verifier'/i);
  assert.match(verify, /verifier_membership\.congregation_id = a\.congregation_id/i);
  assert.match(verify, /where id = p_membership_id and congregation_id = v_congregation_id and status = 'pending'/i);
  assert.match(pending, /p_congregation_id is null/i);
  assert.match(pending, /a\.congregation_id = p_congregation_id/i);
  assert.match(pending, /m\.congregation_id = p_congregation_id and m\.status = 'pending'/i);
});

test("first administrator appointment is custodian-only, one-time, scoped and audited", () => {
  const appointment = functionSql("novara_appoint_first_congregation_admin");
  const options = functionSql("novara_list_first_admin_options");
  assert.match(appointment, /authority_key = 'platform_custodian'/i);
  assert.match(appointment, /congregation_id is null/i);
  assert.match(appointment, /where m\.id = p_membership_id and m\.congregation_id = p_congregation_id and m\.status = 'active'/i);
  assert.match(appointment, /first_administrator_already_appointed/i);
  assert.match(appointment, /insert into public\.novara_audit_events[\s\S]*?insert into public\.novara_authority_assignments[\s\S]*?insert into public\.novara_first_admin_appointments/i);
  assert.match(options, /authority_key = 'platform_custodian'/i);
  assert.match(options, /not exists \([\s\S]*?novara_first_admin_appointments/i);
});

test("every state-changing workflow RPC writes its audit event in the same function transaction", () => {
  for (const name of [
    "novara_appoint_first_congregation_admin",
    "novara_create_member_invitation",
    "novara_cancel_member_invitation",
    "novara_claim_member_invitation",
    "novara_verify_pending_membership"
  ]) {
    assert.match(functionSql(name), /insert into public\.novara_audit_events/i, `${name} writes an audit event`);
  }
  assert.match(functionSql("novara_claim_member_invitation"), /insert into public\.novara_audit_events[\s\S]*?insert into public\.novara_memberships[\s\S]*?update public\.novara_invitations/i);
  assert.match(functionSql("novara_verify_pending_membership"), /insert into public\.novara_audit_events[\s\S]*?update public\.novara_memberships[\s\S]*?insert into public\.novara_membership_transitions/i);
});

test("new Auth accounts are invited only through a server-only Admin API operation and signup stays disabled", async () => {
  assert.match(adminInvitation, /^import "server-only";/);
  assert.match(adminInvitation, /process\.env\.SUPABASE_SERVICE_ROLE_KEY/);
  assert.match(adminInvitation, /admin\.inviteUserByEmail\(email, \{ redirectTo \}\)/);
  assert.doesNotMatch(adminInvitation, /NEXT_PUBLIC_SUPABASE_SERVICE_ROLE_KEY/);
  assert.match(accountActions, /novara_create_member_invitation/);
  assert.match(accountActions, /sendSupabaseAdminInvitation\(email, callbackUrl\)/);
  assert.match(accountActions, /magicLinkOptions\(callbackUrl\)/);
  assert.match(migration, /where token_hash = pg_catalog\.sha256\(convert_to\(p_token, 'UTF8'\)\) for update/i);
  const config = await readFile(new URL("../supabase/config.jsonc", import.meta.url), "utf8");
  assert.match(config, /"enable_signup"\s*:\s*false/i);
});
