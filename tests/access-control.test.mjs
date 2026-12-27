import assert from "node:assert/strict";
import test from "node:test";

import { authorizeTenantRequest } from "../src/server/access-control.mjs";

const session = Object.freeze({
  authenticated: true,
  userId: "user-alex"
});

const activeMembership = Object.freeze({
  id: "membership-alex-central",
  userId: "user-alex",
  tenantId: "congregation-central",
  status: "active",
  roles: ["member"],
  permissions: ["notices.read", "events.read"]
});

const request = {
  session,
  membership: activeMembership,
  resourceTenantId: "congregation-central",
  permission: "notices.read"
};

test("an active member with the required permission is authorised", () => {
  const context = authorizeTenantRequest(request);
  assert.equal(context.userId, "user-alex");
  assert.equal(context.tenantId, "congregation-central");
  assert.equal(context.permission, "notices.read");
  assert.deepEqual(context.roles, ["member"]);
  assert.equal(Object.isFrozen(context), true);
});

test("an unauthenticated or missing session is denied", () => {
  assert.equal(authorizeTenantRequest({ ...request, session: null }), null);
  assert.equal(
    authorizeTenantRequest({
      ...request,
      session: { authenticated: false, userId: "user-alex" }
    }),
    null
  );
});

test("a membership belonging to a different user is denied", () => {
  assert.equal(
    authorizeTenantRequest({
      ...request,
      membership: { ...activeMembership, userId: "user-other" }
    }),
    null
  );
});

test("an inactive membership is denied", () => {
  assert.equal(
    authorizeTenantRequest({
      ...request,
      membership: { ...activeMembership, status: "suspended" }
    }),
    null
  );
});

test("a request for another congregation is denied even with a valid membership", () => {
  assert.equal(
    authorizeTenantRequest({
      ...request,
      resourceTenantId: "congregation-north"
    }),
    null
  );
});

test("a missing permission is denied", () => {
  assert.equal(
    authorizeTenantRequest({
      ...request,
      permission: "notices.delete"
    }),
    null
  );
});

test("malformed tenant identifiers and permissions are denied", () => {
  assert.equal(
    authorizeTenantRequest({
      ...request,
      resourceTenantId: "central' OR 1=1 --"
    }),
    null
  );
  assert.equal(
    authorizeTenantRequest({
      ...request,
      permission: "notices.read OR true"
    }),
    null
  );
});

test("missing or malformed server-resolved permissions are denied", () => {
  assert.equal(
    authorizeTenantRequest({
      ...request,
      membership: { ...activeMembership, permissions: undefined }
    }),
    null
  );
  assert.equal(
    authorizeTenantRequest({
      ...request,
      membership: { ...activeMembership, permissions: ["*"] }
    }),
    null
  );
});
