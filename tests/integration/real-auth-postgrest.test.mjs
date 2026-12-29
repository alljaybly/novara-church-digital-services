import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";

const LOCAL_ONLY = new Set(["localhost", "127.0.0.1", "::1"]);

function requireLoopback(value, field) {
  let url;
  try {
    url = new URL(value);
  } catch {
    throw new Error(`Local Supabase status is missing a valid ${field}.`);
  }
  if (!LOCAL_ONLY.has(url.hostname)) throw new Error(`${field} is not a loopback URL.`);
  return url;
}

function readLocalStatus() {
  const statusFile = process.env.SUPABASE_STATUS_FILE;
  if (!statusFile) throw new Error("SUPABASE_STATUS_FILE must point to local CLI status JSON.");
  const status = JSON.parse(requireStatusText(statusFile));
  const apiUrl = requireLoopback(status.API_URL, "API_URL");
  const mailpitUrl = requireLoopback(status.MAILPIT_URL, "MAILPIT_URL");
  if (!status.ANON_KEY || !status.SERVICE_ROLE_KEY) {
    throw new Error("Local Supabase status did not include API credentials.");
  }
  const workdir = process.env.SUPABASE_WORKDIR;
  if (!workdir || (!workdir.startsWith("/tmp/") && process.env.CI !== "true")) {
    throw new Error("Tests require an isolated local Supabase work directory.");
  }
  if (existsSync(join(workdir, "supabase", ".temp", "linked-project.json"))) {
    throw new Error("Tests refuse a Supabase work directory with linked hosted project state.");
  }
  return { apiUrl, mailpitUrl, anonKey: status.ANON_KEY, serviceKey: status.SERVICE_ROLE_KEY, workdir };
}

function requireStatusText(path) {
  // The generated local keys are read in memory and are never written to test
  // output, assertions, environment files, or repository files.
  return readFileSync(path, "utf8");
}

async function http(url, { method = "GET", headers = {}, body, redirect = "follow" } = {}) {
  try {
    return await fetch(url, {
      method,
      headers: { ...(body === undefined ? {} : { "content-type": "application/json" }), ...headers },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
      redirect,
      signal: AbortSignal.timeout(15000),
    });
  } catch {
    throw new Error("A request to the disposable local Supabase stack failed.");
  }
}

async function responseJson(response) {
  try {
    return await response.json();
  } catch {
    return null;
  }
}

function apiHeaders(anonKey, accessToken) {
  return {
    apikey: anonKey,
    ...(accessToken ? { authorization: `Bearer ${accessToken}` } : {}),
  };
}

function adminHeaders(serviceKey) {
  return { apikey: serviceKey, authorization: `Bearer ${serviceKey}` };
}

async function createConfirmedAuthUser(apiUrl, serviceKey, email) {
  const password = `Nv!${randomBytes(24).toString("base64url")}aA7`;
  const response = await http(new URL("/auth/v1/admin/users", apiUrl), {
    method: "POST",
    headers: adminHeaders(serviceKey),
    body: { email, password, email_confirm: true },
  });
  const user = await responseJson(response);
  assert.equal(response.status, 200, "local Auth Admin API should create a confirmed fictional test account");
  assert.equal(typeof user?.id, "string", "Auth Admin API should return a user ID");
  return { id: user.id, email, password };
}

async function signIn(apiUrl, anonKey, account) {
  const url = new URL("/auth/v1/token", apiUrl);
  url.searchParams.set("grant_type", "password");
  const response = await http(url, {
    method: "POST",
    headers: { apikey: anonKey },
    body: { email: account.email, password: account.password },
  });
  const session = await responseJson(response);
  assert.equal(response.status, 200, "fictional Auth account should sign in through GoTrue");
  assert.equal(typeof session?.access_token, "string", "GoTrue should issue an access token");
  return session.access_token;
}

function assertJwtSubject(token, userId, email) {
  const parts = token.split(".");
  assert.equal(parts.length, 3, "GoTrue access token should be a signed JWT");
  const claims = JSON.parse(Buffer.from(parts[1], "base64url").toString("utf8"));
  assert.equal(claims.sub, userId, "JWT subject should match the Auth user");
  assert.equal(claims.email, email, "JWT email should match the Auth user");
  assert.ok(Number(claims.exp) > Math.floor(Date.now() / 1000), "JWT should be currently valid");
}

function sqlLiteral(value) {
  return `'${String(value).replaceAll("'", "''")}'`;
}

function runSupabase(args, message) {
  const result = spawnSync("supabase", ["--workdir", process.env.SUPABASE_WORKDIR, ...args], {
    encoding: "utf8",
    maxBuffer: 4 * 1024 * 1024,
  });
  if (result.error || result.status !== 0) {
    const diagnostic = `${result.stderr ?? ""}\n${result.stdout ?? ""}`
      .replace(/https?:\/\/[^\s"']+/g, "[local URL]")
      .replace(/[A-Za-z0-9_-]{40,}/g, "[redacted]")
      .slice(0, 1200);
    throw new Error(`${message}${diagnostic.trim() ? ` ${diagnostic.trim()}` : ""}`);
  }
  return result.stdout;
}

async function bootstrapFixture(accounts) {
  const tenantId = "91000000-0000-4000-8000-000000000001";
  const foreignTenantId = "91000000-0000-4000-8000-000000000002";
  const governanceUnitId = "91500000-0000-4000-8000-000000000001";
  const foreignGovernanceUnitId = "91500000-0000-4000-8000-000000000002";
  const congregationA = "92000000-0000-4000-8000-000000000001";
  const congregationB = "92000000-0000-4000-8000-000000000002";
  const identityIds = Object.fromEntries(Object.keys(accounts).map((name, index) => [
    name,
    `93000000-0000-4000-8000-${String(index + 1).padStart(12, "0")}`,
  ]));
  const membershipIds = {
    custodian: "94000000-0000-4000-8000-000000000001",
    adminA: "94000000-0000-4000-8000-000000000002",
    verifierA: "94000000-0000-4000-8000-000000000003",
    verifierB: "94000000-0000-4000-8000-000000000004",
    pending: "94000000-0000-4000-8000-000000000005",
    suspended: "94000000-0000-4000-8000-000000000006",
    revoked: "94000000-0000-4000-8000-000000000007",
    ordinaryMember: "94000000-0000-4000-8000-000000000008",
  };

  const identityRows = Object.entries(accounts).map(([name, account]) =>
    `(${sqlLiteral(identityIds[name])}, 'supabase', ${sqlLiteral(account.id)}, ${sqlLiteral(account.email)}, now(), 'active')`).join(",\n");
  const profileRows = Object.entries(accounts).map(([name]) =>
    `(${sqlLiteral(identityIds[name])}, ${sqlLiteral(`Fictional ${name}`)})`).join(",\n");
  const membershipRows = [
    ["custodian", "congregationA", "active", "verifierA"],
    ["adminA", "congregationA", "active", "verifierA"],
    ["verifierA", "congregationA", "active", "custodian"],
    ["verifierB", "congregationB", "active", "custodian"],
    ["pending", "congregationA", "pending", null],
    ["suspended", "congregationA", "suspended", null],
    ["revoked", "congregationA", "revoked", null],
    ["ordinaryMember", "congregationA", "active", "verifierA"],
  ].map(([name, congregation, status, verifier]) => {
    const verifiedBy = verifier ? sqlLiteral(identityIds[verifier]) : "null";
    const verifiedAt = verifier ? "now()" : "null";
    return `(${sqlLiteral(membershipIds[name])}, ${sqlLiteral(identityIds[name])}, ${sqlLiteral(congregation === "congregationA" ? congregationA : congregationB)}, '${status}', ${verifiedBy}, ${verifiedAt})`;
  }).join(",\n");
  const auditRows = [
    ["95000000-0000-4000-8000-000000000001", null, "custodian"],
    ["95000000-0000-4000-8000-000000000002", congregationA, "custodian"],
    ["95000000-0000-4000-8000-000000000003", congregationB, "custodian"],
  ].map(([id, congregationId, actor]) =>
    `(${sqlLiteral(id)}, ${sqlLiteral(tenantId)}, ${congregationId ? sqlLiteral(congregationId) : "null"}, ${sqlLiteral(identityIds[actor])}, 'test.authority.bootstrap', 'identity', ${sqlLiteral(identityIds[actor])}, 'success')`).join(",\n");
  const authorityRows = [
    ["custodian", "platform_custodian", null, "95000000-0000-4000-8000-000000000001"],
    ["verifierA", "membership_verifier", congregationA, "95000000-0000-4000-8000-000000000002"],
    ["verifierB", "membership_verifier", congregationB, "95000000-0000-4000-8000-000000000003"],
  ].map(([name, authority, congregation, auditId]) =>
    `(${sqlLiteral(identityIds[name])}, '${authority}', ${congregation ? sqlLiteral(congregation) : "null"}, ${sqlLiteral(identityIds.custodian)}, ${sqlLiteral(auditId)})`).join(",\n");

  const sql = `
    insert into public.novara_platform_tenants (id, name, status)
    values (${sqlLiteral(tenantId)}, 'Fictional HTTP Test Tenant', 'pilot'),
           (${sqlLiteral(foreignTenantId)}, 'Fictional Foreign Test Tenant', 'pilot');
    insert into public.novara_governance_units (id, platform_tenant_id, name, unit_type)
    values (${sqlLiteral(governanceUnitId)}, ${sqlLiteral(tenantId)}, 'Fictional HTTP Unit', 'region'),
           (${sqlLiteral(foreignGovernanceUnitId)}, ${sqlLiteral(foreignTenantId)}, 'Fictional Foreign Unit', 'region');
    insert into public.novara_congregations (id, platform_tenant_id, name, status)
    values (${sqlLiteral(congregationA)}, ${sqlLiteral(tenantId)}, 'Fictional HTTP Congregation A', 'pilot'),
           (${sqlLiteral(congregationB)}, ${sqlLiteral(tenantId)}, 'Fictional HTTP Congregation B', 'pilot');
    insert into public.novara_identities (id, provider, provider_subject, email, email_verified_at, status)
    values ${identityRows};
    insert into public.novara_profiles (identity_id, display_name) values ${profileRows};
    insert into public.novara_audit_events
      (id, platform_tenant_id, congregation_id, actor_identity_id, action, target_type, target_id, outcome)
    values ${auditRows};
    insert into public.novara_memberships
      (id, identity_id, congregation_id, status, verified_by_identity_id, verified_at)
    values ${membershipRows};
    insert into public.novara_authority_assignments
      (identity_id, authority_key, congregation_id, granted_by_identity_id, grant_audit_event_id)
    values ${authorityRows};
  `;
  // The CLI sends one prepared statement per `db query`, so execute each
  // fixture INSERT separately. The stack is reset before this test in CI.
  for (const statement of sql.split(";").map((part) => part.trim()).filter(Boolean)) {
    runSupabase(["db", "query", statement], "Fictional local Auth fixture bootstrap SQL failed.");
  }
  return { tenantId, governanceUnitId, foreignGovernanceUnitId, congregationA, congregationB, identityIds, membershipIds };
}

async function inviteViaAuthAdmin(apiUrl, serviceKey, email, redirectTo) {
  const inviteUrl = new URL("/auth/v1/invite", apiUrl);
  inviteUrl.searchParams.set("redirect_to", redirectTo);
  const response = await http(inviteUrl, {
    method: "POST",
    headers: adminHeaders(serviceKey),
    body: { email },
  });
  const user = await responseJson(response);
  assert.equal(response.status, 200, "local Auth Admin invite endpoint should accept the fictional invite");
  assert.equal(typeof user?.id, "string", "Auth Admin invite should return a user ID");
  return user.id;
}

async function findInvitationLink(mailpitUrl, email) {
  const deadline = Date.now() + 20000;
  while (Date.now() < deadline) {
    const listResponse = await http(new URL("/api/v1/messages?limit=100", mailpitUrl));
    const list = await responseJson(listResponse);
    const messages = list?.messages ?? [];
    const message = messages.find((entry) => (entry.To ?? []).some((recipient) =>
      String(recipient.Address ?? recipient.address ?? "").toLowerCase() === email.toLowerCase()));
    if (message) {
      const id = message.ID ?? message.id;
      const fullResponse = await http(new URL(`/api/v1/message/${encodeURIComponent(id)}`, mailpitUrl));
      const full = await responseJson(fullResponse);
      const content = `${full?.HTML ?? ""}\n${full?.Text ?? ""}`
        .replaceAll("&amp;", "&").replaceAll("&#x3D;", "=").replaceAll("&#x2F;", "/");
      const links = [...content.matchAll(/https?:\/\/[^\s"'<>]+/g)].map((match) => match[0].replace(/[),.;]+$/, ""));
      const actionLink = links.find((link) => link.includes("/auth/v1/verify?"));
      if (actionLink) return actionLink;
    }
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  throw new Error("No local Auth invitation email link arrived in Mailpit within 20 seconds.");
}

async function followAuthLink(actionLink) {
  const response = await http(actionLink, { redirect: "manual" });
  const location = response.headers.get("location");
  if (!location) return { accepted: false, accessToken: null, redirectUrl: null };
  const redirectUrl = new URL(location);
  const hash = new URLSearchParams(redirectUrl.hash.replace(/^#/, ""));
  const accessToken = hash.get("access_token") ?? redirectUrl.searchParams.get("access_token");
  const hasError = redirectUrl.searchParams.has("error") || hash.has("error") || response.status >= 400;
  return { accepted: Boolean(accessToken) && !hasError, accessToken, redirectUrl };
}

async function restRequest(apiUrl, anonKey, path, { token, method = "GET", body } = {}) {
  return http(new URL(path, apiUrl), {
    method,
    headers: apiHeaders(anonKey, token),
    ...(body === undefined ? {} : { body }),
  });
}

async function dbRows(sql) {
  const output = runSupabase(["db", "query", "--output", "json", sql], "Local verification query failed.");
  const start = output.indexOf("{");
  if (start < 0) throw new Error("Supabase CLI did not return the expected local query result.");
  try {
    return JSON.parse(output.slice(start)).rows ?? [];
  } catch {
    throw new Error("Supabase CLI returned an unreadable local query result.");
  }
}

test("real local Auth email and PostgREST JWT onboarding flow", async (t) => {
  const { apiUrl, mailpitUrl, anonKey, serviceKey, workdir } = readLocalStatus();
  assert.equal(process.env.SUPABASE_WORKDIR, workdir);
  const prefix = `novara-${Date.now().toString(36)}-${randomBytes(3).toString("hex")}`;
  const emails = Object.fromEntries([
    "custodian", "adminA", "verifierA", "verifierB", "pending", "suspended", "revoked", "ordinaryMember", "wrongEmail", "invitee", "expiredInvite", "publicSignup",
  ].map((name) => [name, `${prefix}-${name.toLowerCase()}@example.test`]));

  const accounts = {};
  for (const name of ["custodian", "adminA", "verifierA", "verifierB", "pending", "suspended", "revoked", "ordinaryMember", "wrongEmail"]) {
    accounts[name] = await createConfirmedAuthUser(apiUrl, serviceKey, emails[name]);
  }
  const fixture = await bootstrapFixture(accounts);
  const sessions = {};
  for (const name of Object.keys(accounts)) sessions[name] = await signIn(apiUrl, anonKey, accounts[name]);

  await t.test("public signup remains disabled while Auth Admin can create invited users", async () => {
    const denied = await http(new URL("/auth/v1/signup", apiUrl), {
      method: "POST",
      headers: { apikey: anonKey },
      body: { email: emails.publicSignup, password: `Nv!${randomBytes(24).toString("base64url")}aA7` },
    });
    assert.ok(denied.status >= 400, "unauthenticated public signup should be rejected");
    assert.equal((await http(new URL("/auth/v1/health", apiUrl))).status, 200, "local GoTrue should be reachable");
  });

  await t.test("fixture users sign in through GoTrue and receive actual signed JWTs", async () => {
    assertJwtSubject(sessions.custodian, accounts.custodian.id, accounts.custodian.email);
    assertJwtSubject(sessions.adminA, accounts.adminA.id, accounts.adminA.email);
    const whoami = await http(new URL("/auth/v1/user", apiUrl), {
      headers: { ...apiHeaders(anonKey, sessions.adminA) },
    });
    const user = await responseJson(whoami);
    assert.equal(whoami.status, 200);
    assert.equal(user?.id, accounts.adminA.id);
    assert.equal(user?.email, accounts.adminA.email);
  });

  await t.test("PostgREST enforces anonymous, tenant and membership-state RLS with actual JWTs", async () => {
    const anon = await restRequest(apiUrl, anonKey, "/rest/v1/novara_congregations?select=id,name");
    if (anon.ok) assert.deepEqual(await responseJson(anon), [], "anonymous caller sees no protected congregations");
    else assert.ok(anon.status === 401 || anon.status === 403, "anonymous protected read is denied");

    const adminARead = await restRequest(apiUrl, anonKey,
      `/rest/v1/novara_congregations?select=id,name&id=eq.${fixture.congregationA}`, { token: sessions.adminA });
    assert.equal(adminARead.status, 200);
    assert.equal((await responseJson(adminARead)).length, 1, "active A member sees Congregation A");
    const adminAMemberships = await restRequest(apiUrl, anonKey,
      "/rest/v1/novara_memberships?select=id,congregation_id", { token: sessions.adminA });
    assert.equal(adminAMemberships.status, 200);
    const adminAMembershipRows = await responseJson(adminAMemberships);
    assert.equal(adminAMembershipRows.length, 1, "member can read their own membership row");
    assert.equal(adminAMembershipRows[0].congregation_id, fixture.congregationA);
    const adminBCrossRead = await restRequest(apiUrl, anonKey,
      `/rest/v1/novara_congregations?select=id&id=eq.${fixture.congregationB}`, { token: sessions.adminA });
    assert.equal(adminBCrossRead.status, 200);
    assert.deepEqual(await responseJson(adminBCrossRead), [], "Congregation A member cannot read B");
    const verifierBRead = await restRequest(apiUrl, anonKey,
      `/rest/v1/novara_congregations?select=id&id=eq.${fixture.congregationB}`, { token: sessions.verifierB });
    assert.equal((await responseJson(verifierBRead)).length, 1, "active B member sees Congregation B");
    const verifierACrossRead = await restRequest(apiUrl, anonKey,
      `/rest/v1/novara_congregations?select=id&id=eq.${fixture.congregationA}`, { token: sessions.verifierB });
    assert.deepEqual(await responseJson(verifierACrossRead), [], "Congregation B member cannot read A");

    for (const name of ["pending", "suspended", "revoked"]) {
      const result = await restRequest(apiUrl, anonKey,
        `/rest/v1/novara_congregations?select=id&id=eq.${fixture.congregationA}`, { token: sessions[name] });
      assert.equal(result.status, 200);
      assert.deepEqual(await responseJson(result), [], `${name} membership does not grant active access`);
    }

    const directMembershipWrite = await restRequest(apiUrl, anonKey, "/rest/v1/novara_memberships", {
      token: sessions.adminA,
      method: "POST",
      body: { identity_id: fixture.identityIds.adminA, congregation_id: fixture.congregationB, status: "active" },
    });
    assert.ok(directMembershipWrite.status >= 400, "browser JWT cannot write memberships directly");
    const directInvitationWrite = await restRequest(apiUrl, anonKey, "/rest/v1/novara_invitations", {
      token: sessions.adminA,
      method: "POST",
      body: { congregation_id: fixture.congregationA, email: "direct@example.test", token_hash: "00".repeat(32), invited_by_identity_id: fixture.identityIds.adminA },
    });
    assert.ok(directInvitationWrite.status >= 400, "browser JWT cannot write invitations directly");
  });

  await t.test("only the platform custodian can appoint the first administrator", async () => {
    const selfPromotion = await restRequest(apiUrl, anonKey, "/rest/v1/rpc/novara_appoint_first_congregation_admin", {
      token: sessions.adminA,
      method: "POST",
      body: { p_congregation_id: fixture.congregationA, p_membership_id: fixture.membershipIds.adminA },
    });
    assert.ok(selfPromotion.status >= 400, "ordinary member cannot appoint the first administrator");
    const appointment = await restRequest(apiUrl, anonKey, "/rest/v1/rpc/novara_appoint_first_congregation_admin", {
      token: sessions.custodian,
      method: "POST",
      body: { p_congregation_id: fixture.congregationA, p_membership_id: fixture.membershipIds.adminA },
    });
    assert.equal(appointment.status, 200);
    assert.equal((await responseJson(appointment)).ok, true);
  });

  await t.test("congregation provisioning RPC requires an authenticated active custodian and audits creation", async () => {
    const rpc = "/rest/v1/rpc/novara_create_congregation";
    const createdName = `${prefix}-provisioned`;
    const createBody = {
      p_tenant_id: fixture.tenantId,
      p_name: createdName,
      p_governance_unit_id: fixture.governanceUnitId,
    };
    const createAs = (token, body = createBody) => restRequest(apiUrl, anonKey, rpc, {
      ...(token ? { token } : {}),
      method: "POST",
      body,
    });

    const unauthenticated = await createAs(null, { ...createBody, p_name: `${prefix}-unauthenticated` });
    assert.ok(unauthenticated.status >= 400, "anonymous request cannot invoke the provisioning RPC");

    const administrator = await createAs(sessions.adminA, { ...createBody, p_name: `${prefix}-administrator` });
    assert.ok(administrator.status >= 400, "appointed congregation administrator cannot provision a congregation");

    const ordinaryMember = await createAs(sessions.ordinaryMember, { ...createBody, p_name: `${prefix}-ordinary-member` });
    assert.ok(ordinaryMember.status >= 400, "ordinary congregation member cannot provision a congregation");

    const created = await createAs(sessions.custodian);
    assert.equal(created.status, 200, "active platform custodian can provision through PostgREST");
    const result = await responseJson(created);
    assert.equal(result?.ok, true);
    assert.equal(typeof result?.congregation_id, "string");
    assert.equal(typeof result?.audit_event_id, "string");

    const createdRows = await dbRows(`select
      (select count(*)::integer from public.novara_congregations
        where id = ${sqlLiteral(result.congregation_id)} and name = ${sqlLiteral(createdName)}) as congregations,
      (select count(*)::integer from public.novara_audit_events
        where id = ${sqlLiteral(result.audit_event_id)}
          and action = 'congregation.create'
          and actor_identity_id = ${sqlLiteral(fixture.identityIds.custodian)}
          and target_id = ${sqlLiteral(result.congregation_id)}) as audit_events`);
    assert.equal(createdRows[0]?.congregations, 1);
    assert.equal(createdRows[0]?.audit_events, 1, "creation has a matching attributable audit event");

    const duplicate = await createAs(sessions.custodian);
    assert.ok(duplicate.status >= 400, "custodian cannot create a duplicate name in the tenant");
    assert.equal((await responseJson(duplicate))?.code, "23505");

    const invalidScope = await createAs(sessions.custodian, {
      ...createBody,
      p_name: `${prefix}-invalid-scope`,
      p_governance_unit_id: fixture.foreignGovernanceUnitId,
    });
    assert.ok(invalidScope.status >= 400, "custodian cannot associate a governance unit from another tenant");
    assert.equal((await responseJson(invalidScope))?.code, "22023");

    const rejectedRows = await dbRows(`select
      (select count(*)::integer from public.novara_congregations
        where name in (${sqlLiteral(`${prefix}-unauthenticated`)}, ${sqlLiteral(`${prefix}-administrator`)},
          ${sqlLiteral(`${prefix}-ordinary-member`)}, ${sqlLiteral(`${prefix}-invalid-scope`)})) as congregations,
      (select count(*)::integer from public.novara_audit_events
        where action = 'congregation.create' and actor_identity_id = ${sqlLiteral(fixture.identityIds.custodian)}) as create_audits`);
    assert.equal(rejectedRows[0]?.congregations, 0, "rejected requests create no congregation rows");
    assert.equal(rejectedRows[0]?.create_audits, 1, "only the successful request records a create audit");
  });

  let invitationToken;
  let invitationId;
  let inviteeAuthUserId;
  await t.test("administrator cannot invite across congregations; authorised A administrator creates invitation", async () => {
    const crossCongregation = await restRequest(apiUrl, anonKey, "/rest/v1/rpc/novara_create_member_invitation", {
      token: sessions.adminA,
      method: "POST",
      body: { p_congregation_id: fixture.congregationB, p_email: emails.invitee },
    });
    assert.ok(crossCongregation.status >= 400, "A administrator cannot create a Congregation B invitation");
    const created = await restRequest(apiUrl, anonKey, "/rest/v1/rpc/novara_create_member_invitation", {
      token: sessions.adminA,
      method: "POST",
      body: { p_congregation_id: fixture.congregationA, p_email: emails.invitee },
    });
    assert.equal(created.status, 200);
    const result = await responseJson(created);
    assert.equal(result?.ok, true);
    invitationToken = result.token;
    invitationId = result.invitation_id;
    assert.equal(typeof invitationToken, "string");
    const redirectTo = `http://127.0.0.1:3000/auth/callback?invitation=${encodeURIComponent(invitationToken)}`;
    inviteeAuthUserId = await inviteViaAuthAdmin(apiUrl, serviceKey, emails.invitee, redirectTo);
    assert.equal(typeof inviteeAuthUserId, "string");
    const actionLink = await findInvitationLink(mailpitUrl, emails.invitee);
    const parsed = new URL(actionLink);
    assert.equal(parsed.origin, apiUrl.origin, "captured email link points only to local Auth");
    assert.equal(parsed.pathname, "/auth/v1/verify");
    globalThis.__novaraInviteActionLink = actionLink;
  });

  await t.test("invalid, expired and reused Auth invitation links are rejected", async () => {
    const actionLink = globalThis.__novaraInviteActionLink;
    assert.ok(actionLink, "invitation link was captured from Mailpit");
    const invalid = new URL(actionLink);
    const tokenParam = invalid.searchParams.has("token") ? "token" : "token_hash";
    invalid.searchParams.set(tokenParam, randomBytes(32).toString("hex"));
    const invalidResult = await followAuthLink(invalid.toString());
    assert.equal(invalidResult.accepted, false, "invalid Auth invitation token is rejected");

    const accepted = await followAuthLink(actionLink);
    assert.equal(accepted.accepted, true, "captured Auth invitation link issues a session");
    assertJwtSubject(accepted.accessToken, inviteeAuthUserId, emails.invitee);
    const callbackUrl = accepted.redirectUrl;
    const callbackInvitation = callbackUrl.searchParams.get("invitation")
      ?? new URLSearchParams(callbackUrl.hash.replace(/^#/, "")).get("invitation");
    assert.equal(callbackInvitation, invitationToken,
      `callback retains the NOVARA invitation claim (path=${callbackUrl.pathname}; query keys=${[...callbackUrl.searchParams.keys()].join(",")}; fragment keys=${[...new URLSearchParams(callbackUrl.hash.replace(/^#/, "")).keys()].join(",")})`);
    globalThis.__novaraInviteAccessToken = accepted.accessToken;

    const reused = await followAuthLink(actionLink);
    assert.equal(reused.accepted, false, "used Auth invitation link cannot be reused");

    const expiredEmail = await inviteViaAuthAdmin(apiUrl, serviceKey, emails.expiredInvite,
      `http://127.0.0.1:3000/auth/callback?invitation=${encodeURIComponent(invitationToken)}`);
    const expiredLink = await findInvitationLink(mailpitUrl, emails.expiredInvite);
    const expireSql = `update auth.one_time_tokens set expires_at = now() - interval '1 minute' where user_id = ${sqlLiteral(expiredEmail)} and token_type = 'confirmation_token'`;
    runSupabase(["db", "query", expireSql], "Could not expire the fictional local Auth invite token.");
    const expiredRows = await dbRows(`select count(*)::integer as count from auth.one_time_tokens where user_id = ${sqlLiteral(expiredEmail)} and token_type = 'confirmation_token' and expires_at < now()`);
    assert.equal(expiredRows[0]?.count, 1, "local Auth one-time invite token was expired in PostgreSQL");
    runSupabase(["db", "query", `update auth.users set confirmation_sent_at = now() - interval '30 days', created_at = now() - interval '30 days' where id = ${sqlLiteral(expiredEmail)}`],
      "Could not age the fictional local Auth confirmation timestamp.");
    const expired = await followAuthLink(expiredLink);
    assert.equal(expired.accepted, false, "expired Auth invitation link is rejected");
  });

  await t.test("invitee verifies email, sets a password and signs in with a real JWT", async () => {
    const token = globalThis.__novaraInviteAccessToken;
    assert.ok(token, "accepted invitation produced an access token");
    const userResponse = await http(new URL("/auth/v1/user", apiUrl), {
      headers: apiHeaders(anonKey, token),
    });
    const user = await responseJson(userResponse);
    assert.equal(userResponse.status, 200);
    assert.ok(user?.email_confirmed_at || user?.confirmed_at, "invite acceptance verifies the email address");

    const password = `Nv!${randomBytes(24).toString("base64url")}aA7`;
    const update = await http(new URL("/auth/v1/user", apiUrl), {
      method: "PUT",
      headers: apiHeaders(anonKey, token),
      body: { password },
    });
    assert.equal(update.status, 200, "verified invitee can establish a password");
    const signedIn = await signIn(apiUrl, anonKey, { email: emails.invitee, password });
    assertJwtSubject(signedIn, user.id, emails.invitee);
    globalThis.__novaraInviteAccessToken = signedIn;
  });

  let claimedMembershipId;
  await t.test("real authenticated invite claim binds email and leaves membership pending", async () => {
    const wrong = await restRequest(apiUrl, anonKey, "/rest/v1/rpc/novara_claim_member_invitation", {
      token: sessions.wrongEmail,
      method: "POST",
      body: { p_token: invitationToken },
    });
    assert.equal(wrong.status, 200);
    assert.equal((await responseJson(wrong)).reason, "email_mismatch");

    const accepted = await restRequest(apiUrl, anonKey, "/rest/v1/rpc/novara_claim_member_invitation", {
      token: globalThis.__novaraInviteAccessToken,
      method: "POST",
      body: { p_token: invitationToken },
    });
    assert.equal(accepted.status, 200);
    const result = await responseJson(accepted);
    assert.equal(result?.ok, true);
    claimedMembershipId = result.membership_id;

    const reused = await restRequest(apiUrl, anonKey, "/rest/v1/rpc/novara_claim_member_invitation", {
      token: globalThis.__novaraInviteAccessToken,
      method: "POST",
      body: { p_token: invitationToken },
    });
    assert.equal((await responseJson(reused)).reason, "invitation_already_used");

    const memberRows = await restRequest(apiUrl, anonKey,
      "/rest/v1/novara_memberships?select=id,status,congregation_id", { token: globalThis.__novaraInviteAccessToken });
    assert.equal(memberRows.status, 200);
    const rows = await responseJson(memberRows);
    assert.equal(rows.length, 1);
    assert.equal(rows[0].status, "pending");
    const pendingCongregation = await restRequest(apiUrl, anonKey,
      `/rest/v1/novara_congregations?select=id&id=eq.${fixture.congregationA}`, { token: globalThis.__novaraInviteAccessToken });
    assert.deepEqual(await responseJson(pendingCongregation), [], "pending invitee cannot access congregation data");
  });

  await t.test("self and cross-congregation approvals fail; independent verifier activates membership", async () => {
    const self = await restRequest(apiUrl, anonKey, "/rest/v1/rpc/novara_verify_pending_membership", {
      token: globalThis.__novaraInviteAccessToken,
      method: "POST",
      body: { p_membership_id: claimedMembershipId },
    });
    assert.ok(self.status >= 400, "invitee cannot approve their own membership");
    const verifierB = await restRequest(apiUrl, anonKey, "/rest/v1/rpc/novara_verify_pending_membership", {
      token: sessions.verifierB,
      method: "POST",
      body: { p_membership_id: claimedMembershipId },
    });
    assert.ok(verifierB.status >= 400, "Congregation B verifier cannot approve Congregation A membership");
    const verifierA = await restRequest(apiUrl, anonKey, "/rest/v1/rpc/novara_verify_pending_membership", {
      token: sessions.verifierA,
      method: "POST",
      body: { p_membership_id: claimedMembershipId },
    });
    assert.equal(verifierA.status, 200);
    assert.equal((await responseJson(verifierA)).status, "active");

    const activeA = await restRequest(apiUrl, anonKey,
      `/rest/v1/novara_congregations?select=id&id=eq.${fixture.congregationA}`, { token: globalThis.__novaraInviteAccessToken });
    assert.equal((await responseJson(activeA)).length, 1, "approved member can access Congregation A");
    const crossB = await restRequest(apiUrl, anonKey,
      `/rest/v1/novara_congregations?select=id&id=eq.${fixture.congregationB}`, { token: globalThis.__novaraInviteAccessToken });
    assert.deepEqual(await responseJson(crossB), [], "approved Congregation A member cannot access B");
  });

  await t.test("privileged onboarding operations leave attributable audit and transition records", async () => {
    const rows = await dbRows(`select
      (select count(*)::integer from public.novara_first_admin_appointments where congregation_id = ${sqlLiteral(fixture.congregationA)}) as appointments,
      (select count(*)::integer from public.novara_audit_events where action = 'congregation.admin.appoint_first' and actor_identity_id = ${sqlLiteral(fixture.identityIds.custodian)} and target_id = ${sqlLiteral(fixture.membershipIds.adminA)}) as appointment_audits,
      (select count(*)::integer from public.novara_audit_events where action = 'members.invite_ordinary' and target_id = ${sqlLiteral(invitationId)} and actor_identity_id = ${sqlLiteral(fixture.identityIds.adminA)}) as invitation_audits,
      (select count(*)::integer from public.novara_audit_events where action = 'members.invitation.claim' and target_id = ${sqlLiteral(claimedMembershipId)} and actor_identity_id = (select id from public.novara_identities where provider = 'supabase' and provider_subject = ${sqlLiteral(inviteeAuthUserId)})) as claim_audits,
      (select count(*)::integer from public.novara_audit_events where action = 'members.verify' and target_id = ${sqlLiteral(claimedMembershipId)} and actor_identity_id = ${sqlLiteral(fixture.identityIds.verifierA)}) as verify_audits,
      (select count(*)::integer from public.novara_membership_transitions where membership_id = ${sqlLiteral(claimedMembershipId)} and from_status = 'pending' and to_status = 'active' and actor_identity_id = ${sqlLiteral(fixture.identityIds.verifierA)}) as transitions`);
    assert.equal(rows.length, 1);
    assert.equal(rows[0].appointments, 1);
    assert.equal(rows[0].appointment_audits, 1);
    assert.equal(rows[0].invitation_audits, 1);
    assert.equal(rows[0].claim_audits, 1);
    assert.equal(rows[0].verify_audits, 1);
    assert.equal(rows[0].transitions, 1);
  });
});
