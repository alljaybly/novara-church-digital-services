import test from "node:test";
import assert from "node:assert/strict";
import { normalizeVerifiedProviderIdentity } from "../src/server/identity-contract.mjs";

const validClaims = {
  provider: "supabase",
  subject: "provider-subject-123",
  email: "member@example.org",
  emailVerified: true,
  authenticatedAt: 1_798_000_000,
  expiresAt: 1_798_003_600
};

test("normalizes a verified provider identity into a minimal frozen object", () => {
  const identity = normalizeVerifiedProviderIdentity(validClaims);

  assert.deepEqual(identity, validClaims);
  assert.equal(Object.isFrozen(identity), true);
});

test("rejects missing, null, array and non-object claims", () => {
  for (const claims of [null, undefined, [], "claims", 42]) {
    assert.equal(normalizeVerifiedProviderIdentity(claims), null);
  }
});

test("rejects missing or malformed provider and subject identifiers", () => {
  for (const claims of [
    { ...validClaims, provider: "" },
    { ...validClaims, provider: "Supabase" },
    { ...validClaims, provider: "x" },
    { ...validClaims, subject: "" },
    { ...validClaims, subject: "contains spaces" }
  ]) {
    assert.equal(normalizeVerifiedProviderIdentity(claims), null);
  }
});

test("requires an explicit boolean email verification claim", () => {
  for (const emailVerified of [undefined, null, "true", 1]) {
    assert.equal(
      normalizeVerifiedProviderIdentity({ ...validClaims, emailVerified }),
      null
    );
  }
});

test("rejects malformed email values but permits an absent email", () => {
  assert.equal(
    normalizeVerifiedProviderIdentity({ ...validClaims, email: "not-an-email" }),
    null
  );

  const identity = normalizeVerifiedProviderIdentity({
    provider: "supabase",
    subject: "provider-subject-123",
    emailVerified: false
  });

  assert.equal(identity.email, null);
  assert.equal(identity.emailVerified, false);
});

test("rejects invalid authentication and expiry timestamps", () => {
  for (const patch of [
    { authenticatedAt: 0 },
    { authenticatedAt: "1798000000" },
    { expiresAt: -1 },
    { expiresAt: 1.5 },
    { expiresAt: validClaims.authenticatedAt }
  ]) {
    assert.equal(
      normalizeVerifiedProviderIdentity({ ...validClaims, ...patch }),
      null
    );
  }
});

test("does not copy unexpected provider claims into the application identity", () => {
  const identity = normalizeVerifiedProviderIdentity({
    ...validClaims,
    access_token: "must-not-be-copied",
    refresh_token: "must-not-be-copied",
    admin: true,
    roles: ["platform_admin"]
  });

  assert.deepEqual(Object.keys(identity).sort(), [
    "authenticatedAt",
    "email",
    "emailVerified",
    "expiresAt",
    "provider",
    "subject"
  ]);
});
