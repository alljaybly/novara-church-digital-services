import assert from "node:assert/strict";
import { randomBytes, randomUUID } from "node:crypto";
import { spawn, spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { createServerClient } from "@supabase/ssr";
import test from "node:test";

const APP_ORIGIN = "http://127.0.0.1:3000";
const LOCAL_HOSTS = new Set(["127.0.0.1", "localhost", "::1"]);

function loopback(value, field) {
  const url = new URL(value);
  if (!LOCAL_HOSTS.has(url.hostname)) throw new Error(`${field} must be a loopback URL.`);
  return url;
}

function localConfig() {
  const workdir = process.env.SUPABASE_WORKDIR;
  const statusPath = process.env.SUPABASE_STATUS_FILE;
  if (!workdir || !statusPath || (!workdir.startsWith("/tmp/") && process.env.CI !== "true")) throw new Error("Application integration requires an isolated local Supabase work directory.");
  if (existsSync(join(workdir, "supabase", ".temp", "linked-project.json"))) throw new Error("Application integration refuses linked Supabase state.");
  const status = JSON.parse(readFileSync(statusPath, "utf8"));
  const apiUrl = loopback(status.API_URL, "local Auth/PostgREST URL");
  const mailpitUrl = loopback(status.MAILPIT_URL, "local Mailpit URL");
  const publicKey = status.PUBLISHABLE_KEY || status.ANON_KEY;
  if (!publicKey || !status.SERVICE_ROLE_KEY) throw new Error("Local CLI status lacks local API keys.");
  return { workdir, apiUrl, mailpitUrl, publicKey, serviceKey: status.SERVICE_ROLE_KEY };
}

function adminHeaders(key) { return { apikey: key, authorization: `Bearer ${key}` }; }
function userHeaders(key, token) { return { apikey: key, authorization: `Bearer ${token}` }; }

async function request(url, options = {}) {
  return fetch(url, { ...options, signal: AbortSignal.timeout(20000) });
}
async function json(response) { try { return await response.json(); } catch { return null; } }

function cli(config, args, message) {
  const result = spawnSync("supabase", ["--workdir", config.workdir, ...args], { encoding: "utf8", maxBuffer: 4 * 1024 * 1024 });
  if (result.error || result.status !== 0) throw new Error(message);
  return result.stdout;
}
function sqlText(value) { return `'${String(value).replaceAll("'", "''")}'`; }

async function createAccount(config, email) {
  const password = `Nv!${randomBytes(24).toString("base64url")}xR8`;
  const response = await request(new URL("/auth/v1/admin/users", config.apiUrl), {
    method: "POST", headers: { ...adminHeaders(config.serviceKey), "content-type": "application/json" },
    body: JSON.stringify({ email, password, email_confirm: true }),
  });
  const user = await json(response);
  assert.equal(response.status, 200, "local Auth Admin API creates a fictional account");
  return { id: user.id, email, password };
}

async function signIn(config, account) {
  const url = new URL("/auth/v1/token", config.apiUrl);
  url.searchParams.set("grant_type", "password");
  const response = await request(url, {
    method: "POST", headers: { apikey: config.publicKey, "content-type": "application/json" },
    body: JSON.stringify({ email: account.email, password: account.password }),
  });
  const session = await json(response);
  assert.equal(response.status, 200, "local Auth issues a real test JWT");
  return session;
}

async function appCookies(config, session) {
  const stored = new Map();
  const client = createServerClient(config.apiUrl.toString(), config.publicKey, {
    cookies: {
      getAll: () => [...stored].map(([name, value]) => ({ name, value })),
      setAll: (values) => values.forEach(({ name, value }) => stored.set(name, value)),
    },
  });
  const { error } = await client.auth.setSession({ access_token: session.access_token, refresh_token: session.refresh_token });
  assert.equal(error, null, "SSR cookie adapter accepts a GoTrue-issued local session");
  return [...stored].map(([name, value]) => `${name}=${value}`).join("; ");
}

async function seedGovernance(config, users) {
  const tenant = randomUUID();
  const governanceUnit = randomUUID();
  const congregationA = randomUUID();
  const congregationB = randomUUID();
  const identities = Object.fromEntries(Object.keys(users).map((name) => [name, randomUUID()]));
  const memberships = { candidate: randomUUID(), verifierA: randomUUID(), verifierB: randomUUID() };
  const audits = { platform: randomUUID(), verifyA: randomUUID(), verifyB: randomUUID() };
  const statements = [
    `insert into public.novara_platform_tenants (id,name,status) values (${sqlText(tenant)},'Fictional App Test Tenant','pilot')`,
    `insert into public.novara_governance_units (id,platform_tenant_id,name,unit_type) values (${sqlText(governanceUnit)},${sqlText(tenant)},'Fictional App Governance Unit','region')`,
    `insert into public.novara_congregations (id,platform_tenant_id,name,status) values (${sqlText(congregationA)},${sqlText(tenant)},'Fictional App Congregation A','pilot'),(${sqlText(congregationB)},${sqlText(tenant)},'Fictional App Congregation B','pilot')`,
    `insert into public.novara_identities (id,provider,provider_subject,email,email_verified_at,status) values ${Object.entries(users).map(([name,user]) => `(${sqlText(identities[name])},'supabase',${sqlText(user.id)},${sqlText(user.email)},now(),'active')`).join(",")}`,
    `insert into public.novara_profiles (identity_id,display_name) values ${Object.entries(users).map(([name]) => `(${sqlText(identities[name])},${sqlText(`Fictional ${name}`)})`).join(",")}`,
    `insert into public.novara_audit_events (id,platform_tenant_id,congregation_id,actor_identity_id,action,target_type,target_id,outcome) values (${sqlText(audits.platform)},${sqlText(tenant)},null,${sqlText(identities.custodian)},'test.bootstrap','identity',${sqlText(identities.custodian)},'success'),(${sqlText(audits.verifyA)},${sqlText(tenant)},${sqlText(congregationA)},${sqlText(identities.custodian)},'test.bootstrap','identity',${sqlText(identities.verifierA)},'success'),(${sqlText(audits.verifyB)},${sqlText(tenant)},${sqlText(congregationB)},${sqlText(identities.custodian)},'test.bootstrap','identity',${sqlText(identities.verifierB)},'success')`,
    `insert into public.novara_memberships (id,identity_id,congregation_id,status,verified_by_identity_id,verified_at) values (${sqlText(memberships.candidate)},${sqlText(identities.candidate)},${sqlText(congregationA)},'active',${sqlText(identities.verifierA)},now()),(${sqlText(memberships.verifierA)},${sqlText(identities.verifierA)},${sqlText(congregationA)},'active',${sqlText(identities.custodian)},now()),(${sqlText(memberships.verifierB)},${sqlText(identities.verifierB)},${sqlText(congregationB)},'active',${sqlText(identities.custodian)},now())`,
    `insert into public.novara_authority_assignments (identity_id,authority_key,congregation_id,granted_by_identity_id,grant_audit_event_id) values (${sqlText(identities.custodian)},'platform_custodian',null,${sqlText(identities.custodian)},${sqlText(audits.platform)}),(${sqlText(identities.verifierA)},'membership_verifier',${sqlText(congregationA)},${sqlText(identities.custodian)},${sqlText(audits.verifyA)}),(${sqlText(identities.verifierB)},'membership_verifier',${sqlText(congregationB)},${sqlText(identities.custodian)},${sqlText(audits.verifyB)})`,
  ];
  for (const statement of statements) cli(config, ["db", "query", statement], "Fictional local governance fixture setup failed.");
  return { tenant, governanceUnit, congregationA, congregationB, identities, memberships };
}

function extractForm(html, containsName) {
  const forms = [...html.matchAll(/<form\b[^>]*>[\s\S]*?<\/form>/g)].map((match) => match[0]);
  const form = forms.find((candidate) => candidate.includes(`name="${containsName}"`));
  assert.ok(form, `rendered application contains a form with ${containsName}`);
  const values = new Map();
  for (const input of form.matchAll(/<input\b[^>]*>/g)) {
    const tag = input[0];
    const name = tag.match(/\bname="([^"]+)"/)?.[1];
    const value = tag.match(/\bvalue="([^"]*)"/)?.[1] ?? "";
    if (name) values.set(name, decodeHtml(value));
  }
  return values;
}
function decodeHtml(value) {
  return value.replaceAll("&amp;", "&").replaceAll("&quot;", '"').replaceAll("&#x27;", "'").replaceAll("&lt;", "<").replaceAll("&gt;", ">");
}

async function postServerAction(path, cookie, values) {
  const form = new FormData();
  for (const [name, value] of values) form.append(name, value);
  const response = await request(new URL(path, APP_ORIGIN), {
    method: "POST", headers: { cookie, origin: APP_ORIGIN, accept: "text/html, */*" }, body: form, redirect: "manual",
  });
  return response;
}

async function waitForApp() {
  const deadline = Date.now() + 90000;
  while (Date.now() < deadline) {
    try {
      const response = await request(new URL("/sign-in", APP_ORIGIN));
      if (response.status === 200) return;
    } catch {}
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
  throw new Error("Next.js app did not become ready on loopback.");
}

async function findEmailLink(config, email) {
  const deadline = Date.now() + 30000;
  while (Date.now() < deadline) {
    const list = await json(await request(new URL("/api/v1/messages?limit=100", config.mailpitUrl)));
    const message = (list?.messages ?? []).find((row) => (row.To ?? []).some((to) => String(to.Address ?? "").toLowerCase() === email.toLowerCase()));
    if (message) {
      const detail = await json(await request(new URL(`/api/v1/message/${encodeURIComponent(message.ID)}`, config.mailpitUrl)));
      const source = `${detail?.HTML ?? ""}\n${detail?.Text ?? ""}`.replaceAll("&amp;", "&");
      const link = [...source.matchAll(/https?:\/\/[^\s"'<>]+/g)].map((x) => x[0]).find((x) => x.includes("/auth/v1/verify?"));
      if (link) return link;
    }
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  throw new Error("Local invitation email did not arrive in Mailpit.");
}

test("actual Next.js member onboarding over local HTTP", async (t) => {
  const config = localConfig();
  const suffix = `${Date.now().toString(36)}-${randomBytes(3).toString("hex")}`;
  const emails = Object.fromEntries(["custodian", "candidate", "verifierA", "verifierB", "newMember"].map((name) => [name, `novara-app-${suffix}-${name.toLowerCase()}@example.test`]));
  const users = {};
  for (const name of ["custodian", "candidate", "verifierA", "verifierB"]) users[name] = await createAccount(config, emails[name]);
  const fixture = await seedGovernance(config, users);
  const sessions = {};
  const cookies = {};
  for (const name of Object.keys(users)) {
    sessions[name] = await signIn(config, users[name]);
    cookies[name] = await appCookies(config, sessions[name]);
  }

  const child = spawn("corepack", ["yarn", "dev", "--hostname", "127.0.0.1", "--port", "3000"], {
    cwd: process.cwd(),
    env: {
      ...process.env,
      NEXT_PUBLIC_SUPABASE_URL: config.apiUrl.toString().replace(/\/$/, ""),
      NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: config.publicKey,
      SUPABASE_SERVICE_ROLE_KEY: config.serviceKey,
      NODE_ENV: "development",
      NEXT_TELEMETRY_DISABLED: "1",
    },
    stdio: "ignore",
  });
  t.after(() => { child.kill("SIGTERM"); });
  await waitForApp();

  await t.test("unauthenticated visitors are redirected from account and custodian routes", async () => {
    for (const path of ["/account", "/account/custodian", "/account/custodian/congregations"]) {
      const response = await request(new URL(path, APP_ORIGIN), { redirect: "manual" });
      assert.equal(response.status, 307, `${path} redirects unauthenticated visitors`);
      assert.match(response.headers.get("location") ?? "", /\/sign-in/);
    }
  });

  let custodianPage = "";
  await t.test("custodian signs in and sees the first administrator appointment form", async () => {
    const response = await request(new URL("/account/custodian", APP_ORIGIN), { headers: { cookie: cookies.custodian } });
    assert.equal(response.status, 200);
    custodianPage = await response.text();
    assert.match(custodianPage, /Fictional candidate/);
    assert.match(custodianPage, /Appoint first administrator/);
  });

  let provisioningValues;
  await t.test("custodian creates a congregation through the rendered provisioning server action", async () => {
    const response = await request(new URL("/account/custodian/congregations", APP_ORIGIN), {
      headers: { cookie: cookies.custodian },
    });
    assert.equal(response.status, 200);
    const page = await response.text();
    assert.match(page, /Congregation provisioning/);
    provisioningValues = extractForm(page, "name");
    const createdName = `Fictional App Provisioned ${suffix}`;
    provisioningValues.set("name", createdName);
    provisioningValues.set("tenantId", fixture.tenant);
    provisioningValues.set("governanceUnitId", fixture.governanceUnit);
    const submitted = await postServerAction(
      "/account/custodian/congregations",
      cookies.custodian,
      provisioningValues
    );
    assert.match(submitted.headers.get("location") ?? "", /result=created/);

    const refreshed = await request(new URL(submitted.headers.get("location"), APP_ORIGIN), {
      headers: { cookie: cookies.custodian },
    });
    assert.equal(refreshed.status, 200);
    assert.match(await refreshed.text(), new RegExp(createdName));
  });

  await t.test("custodian appoints the first administrator through the rendered server action", async () => {
    const values = extractForm(custodianPage, "membershipId");
    assert.equal(values.get("membershipId"), fixture.memberships.candidate);
    const unprivileged = await postServerAction("/account/custodian", cookies.candidate, values);
    assert.match(unprivileged.headers.get("location") ?? "", /result=denied/, "an ordinary member cannot call the appointment action");
    const response = await postServerAction("/account/custodian", cookies.custodian, values);
    assert.ok(response.status >= 200 && response.status < 400, `first-admin action returned ${response.status}`);
    const location = response.headers.get("location");
    if (location) assert.match(location, /result=appointed/);
  });

  await t.test("appointed administrator sees the invitation form", async () => {
    const response = await request(new URL("/account", APP_ORIGIN), { headers: { cookie: cookies.candidate } });
    assert.equal(response.status, 200);
    const page = await response.text();
    assert.match(page, /Invite an ordinary member/);
    assert.match(page, /Fictional App Congregation A/);

    const provisioningResponse = await request(
      new URL("/account/custodian/congregations", APP_ORIGIN),
      { headers: { cookie: cookies.candidate } }
    );
    assert.equal(provisioningResponse.status, 200);
    const provisioningPage = await provisioningResponse.text();
    assert.match(provisioningPage, /Provisioning unavailable/);
    assert.doesNotMatch(provisioningPage, /Create congregation/);
    const adminAttempt = new Map(provisioningValues);
    adminAttempt.set("name", `Fictional App Admin Attempt ${suffix}`);
    const denied = await postServerAction(
      "/account/custodian/congregations",
      cookies.candidate,
      adminAttempt
    );
    assert.match(denied.headers.get("location") ?? "", /result=denied/);
  });

  let inviteResponse;
  await t.test("administrator invitation action runs its server-only Auth Admin orchestration", async () => {
    const response = await request(new URL("/account", APP_ORIGIN), { headers: { cookie: cookies.candidate } });
    const page = await response.text();
    assert.equal(page.includes(config.serviceKey), false, "generated local service credential is absent from rendered HTML");
    const values = extractForm(page, "congregationId");
    assert.equal(values.get("congregationId"), fixture.congregationA);
    values.set("email", emails.newMember);
    inviteResponse = await postServerAction("/account", cookies.candidate, values);
    assert.ok(inviteResponse.status >= 200 && inviteResponse.status < 400, `invitation action returned ${inviteResponse.status}`);
  });

  let inviteLink;
  let authRedirect;
  let invitationToken;
  await t.test("local invitation email is captured and Auth redirects to the NOVARA callback", async () => {
    inviteLink = await findEmailLink(config, emails.newMember);
    const action = new URL(inviteLink);
    assert.equal(action.origin, config.apiUrl.origin, "Auth action link is local");
    const verified = await request(inviteLink, { redirect: "manual" });
    assert.ok(verified.status >= 300 && verified.status < 400);
    authRedirect = new URL(verified.headers.get("location"));
    invitationToken = authRedirect.searchParams.get("invitation");
    assert.equal(authRedirect.pathname, "/auth/callback");
    assert.match(invitationToken ?? "", /^[a-f0-9]{64}$/);
    assert.ok(authRedirect.hash.includes("access_token="));
  });

  let memberCookie;
  await t.test("callback preserves the Auth fragment for the app completion page and establishes a session", async () => {
    const callback = new URL(authRedirect);
    callback.hash = ""; // browsers omit fragments from the HTTP request
    const response = await request(callback, { redirect: "manual" });
    assert.equal(response.status, 307);
    const location = new URL(response.headers.get("location"));
    assert.equal(location.pathname, "/auth/complete");
    assert.equal(location.searchParams.get("invitation"), invitationToken);
    assert.equal(response.headers.get("referrer-policy"), "no-referrer");
    assert.equal(response.headers.get("cache-control"), "no-store");

    const completion = await request(location);
    assert.equal(completion.status, 200);
    assert.ok((await completion.text()).includes("Completing your sign-in"));

    const fragment = new URLSearchParams(authRedirect.hash.slice(1));
    assert.equal(fragment.get("type"), "invite");
    const inviteSession = { access_token: fragment.get("access_token"), refresh_token: fragment.get("refresh_token") };
    memberCookie = await appCookies(config, inviteSession);
    const unauthenticatedCookie = await request(new URL("/api/auth/invitation-claim", APP_ORIGIN), {
      method: "POST", headers: { origin: APP_ORIGIN, "content-type": "application/json" },
      body: JSON.stringify({ invitation: invitationToken }),
    });
    assert.equal(unauthenticatedCookie.status, 401, "unauthenticated clients cannot attach an invitation token");
    const crossOriginCookie = await request(new URL("/api/auth/invitation-claim", APP_ORIGIN), {
      method: "POST", headers: { cookie: memberCookie, origin: "http://attacker.example", "content-type": "application/json" },
      body: JSON.stringify({ invitation: invitationToken }),
    });
    assert.equal(crossOriginCookie.status, 403, "cross-origin clients cannot attach an invitation token");
    const cookieResponse = await request(new URL("/api/auth/invitation-claim", APP_ORIGIN), {
      method: "POST",
      headers: { cookie: memberCookie, origin: APP_ORIGIN, "content-type": "application/json" },
      body: JSON.stringify({ invitation: invitationToken }),
    });
    assert.equal(cookieResponse.status, 204, `verified app session receives the HttpOnly invitation cookie (${JSON.stringify(await json(cookieResponse))})`);
    const cookiePair = cookieResponse.headers.get("set-cookie")?.split(";", 1)[0];
    assert.ok(cookiePair?.startsWith("novara_invitation_claim="));
    memberCookie = `${memberCookie}; ${cookiePair}`;
  });

  let memberMembershipId;
  await t.test("invited user accepts through the app, sees pending state and cannot self-approve", async () => {
    const acceptPage = await request(new URL("/invite/accept", APP_ORIGIN), { headers: { cookie: memberCookie } });
    assert.equal(acceptPage.status, 200);
    const acceptHtml = await acceptPage.text();
    assert.ok(acceptHtml.includes("Accept invitation"), "verified invitee sees the accept action");
    const acceptValues = extractForm(acceptHtml, "acceptInvitation");
    const accepted = await postServerAction("/invite/accept", memberCookie, acceptValues);
    assert.ok(accepted.status >= 300 && accepted.status < 400);
    assert.match(accepted.headers.get("location") ?? "", /notice=invitation_accepted/);

    const pendingPage = await request(new URL("/account", APP_ORIGIN), { headers: { cookie: memberCookie } });
    assert.equal(pendingPage.status, 200);
    const pendingHtml = await pendingPage.text();
    assert.match(pendingHtml, /Awaiting verification/);
    assert.doesNotMatch(pendingHtml, /Invite an ordinary member/);
    assert.doesNotMatch(pendingHtml, /Platform custodian · first administrator appointments/);

    const verifierPage = await request(new URL("/account", APP_ORIGIN), { headers: { cookie: cookies.verifierA } });
    const verifyValues = extractForm(await verifierPage.text(), "membershipId");
    memberMembershipId = verifyValues.get("membershipId");
    assert.match(memberMembershipId ?? "", /^[0-9a-f-]{36}$/i);
    const selfApproval = await postServerAction("/account", memberCookie, verifyValues);
    assert.match(selfApproval.headers.get("location") ?? "", /verify=denied/);
  });

  await t.test("independent verifier approves through the app and member sees only active A access after refresh", async () => {
    const verifierPage = await request(new URL("/account", APP_ORIGIN), { headers: { cookie: cookies.verifierA } });
    const verifyValues = extractForm(await verifierPage.text(), "membershipId");
    assert.equal(verifyValues.get("membershipId"), memberMembershipId);
    const approved = await postServerAction("/account", cookies.verifierA, verifyValues);
    assert.match(approved.headers.get("location") ?? "", /verify=approved/);

    const tokenUrl = new URL("/auth/v1/token", config.apiUrl);
    tokenUrl.searchParams.set("grant_type", "refresh_token");
    const fragment = new URLSearchParams(authRedirect.hash.slice(1));
    const refreshedResponse = await request(tokenUrl, {
      method: "POST", headers: { apikey: config.publicKey, "content-type": "application/json" },
      body: JSON.stringify({ refresh_token: fragment.get("refresh_token") }),
    });
    assert.equal(refreshedResponse.status, 200, "invitee can refresh the real local Auth session");
    const refreshed = await json(refreshedResponse);
    const refreshedCookie = await appCookies(config, refreshed);
    const activePage = await request(new URL("/account", APP_ORIGIN), { headers: { cookie: refreshedCookie } });
    assert.equal(activePage.status, 200);
    const activeHtml = await activePage.text();
    assert.match(activeHtml, /Active/);
    assert.match(activeHtml, /Fictional App Congregation A/);
    assert.doesNotMatch(activeHtml, /Fictional App Congregation B/);
    assert.doesNotMatch(activeHtml, /Approve membership/);

    const forbiddenTools = await request(new URL("/account/custodian", APP_ORIGIN), { headers: { cookie: refreshedCookie } });
    assert.equal(forbiddenTools.status, 200);
    assert.match(await forbiddenTools.text(), /not authorised for the custodian appointment workflow/);
  });
});
