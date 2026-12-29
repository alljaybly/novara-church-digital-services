import assert from "node:assert/strict";
import test from "node:test";

import {
  canApproveMembership,
  canAssignRole,
  resolveCongregationPermission,
  resolveSupabaseIdentity
} from "../src/server/membership-domain.mjs";

const congregationA = "congregation-test-a";
const congregationB = "congregation-test-b";
const rowanAuthId = "00000000-0000-4000-8000-000000000001";
const rowan = { id: "identity-rowan", provider: "supabase", providerSubject: rowanAuthId, status: "active" };
const verifierA = { id: "identity-verifier-a", provider: "supabase", providerSubject: "00000000-0000-4000-8000-000000000002", status: "active" };
const verifierB = { id: "identity-verifier-b", provider: "supabase", providerSubject: "00000000-0000-4000-8000-000000000003", status: "active" };
const membershipA = { id: "membership-rowan-a", identityId: rowan.id, congregationId: congregationA, status: "active" };
const memberRoleA = { id: "role-member-a", congregationId: congregationA, roleKey: "member", privileged: false };
const fixture = {
  identityId: rowan.id,
  congregationId: congregationA,
  permission: "notices.read",
  memberships: [membershipA],
  membershipRoles: [{ membershipId: membershipA.id, roleId: memberRoleA.id, congregationId: congregationA }],
  roles: [memberRoleA],
  rolePermissions: [{ roleId: memberRoleA.id, permission: "notices.read", congregationId: congregationA }]
};

test("maps verified Supabase UUIDs and distinguishes unprovisioned identities", () => {
  assert.deepEqual(resolveSupabaseIdentity(rowanAuthId, [rowan, verifierA, verifierB]), { status: "provisioned", identityId: rowan.id });
  assert.deepEqual(resolveSupabaseIdentity("00000000-0000-4000-8000-000000000099", [rowan]), { status: "authenticated-unprovisioned" });
  assert.deepEqual(resolveSupabaseIdentity("not-a-uuid", [rowan]), { status: "denied" });
  assert.deepEqual(resolveSupabaseIdentity(rowanAuthId, [{ ...rowan, status: "disabled" }]), { status: "denied" });
});

test("Rowan can read A notices and cannot transfer that permission to B", () => {
  assert.equal(resolveCongregationPermission(fixture).congregationId, congregationA);
  assert.equal(resolveCongregationPermission({ ...fixture, congregationId: congregationB }), null);
});

test("missing membership and every non-active membership state deny access", () => {
  assert.equal(resolveCongregationPermission({ ...fixture, memberships: [] }), null);
  for (const status of ["pending", "suspended", "revoked"]) {
    assert.equal(resolveCongregationPermission({ ...fixture, memberships: [{ ...membershipA, status }] }), null);
  }
});

test("membership, role assignment, role, and permission congregation IDs must agree", () => {
  assert.equal(resolveCongregationPermission({ ...fixture, membershipRoles: [{ membershipId: membershipA.id, roleId: memberRoleA.id, congregationId: congregationB }] }), null);
  assert.equal(resolveCongregationPermission({ ...fixture, roles: [{ ...memberRoleA, congregationId: congregationB }] }), null);
  assert.equal(resolveCongregationPermission({ ...fixture, rolePermissions: [{ ...fixture.rolePermissions[0], congregationId: congregationB }] }), null);
  assert.equal(resolveCongregationPermission({ ...fixture, rolePermissions: [] }), null);
});

test("Verifier A cannot approve a B membership and no member can approve themselves", () => {
  const membershipB = { id: "membership-rowan-b", identityId: rowan.id, congregationId: congregationB, status: "pending" };
  const verifierMembershipA = { id: "membership-verifier-a", identityId: verifierA.id, congregationId: congregationA, status: "active" };
  const verifierMembershipB = { id: "membership-verifier-b", identityId: verifierB.id, congregationId: congregationB, status: "active" };
  assert.equal(canApproveMembership({ actorIdentityId: verifierA.id, actorMembership: verifierMembershipA, actorHasVerifyPermission: true, targetMembership: membershipB }), false);
  assert.equal(canApproveMembership({ actorIdentityId: verifierB.id, actorMembership: verifierMembershipB, actorHasVerifyPermission: true, targetMembership: membershipB }), true);
  assert.equal(canApproveMembership({ actorIdentityId: rowan.id, actorMembership: { ...verifierMembershipB, identityId: rowan.id }, actorHasVerifyPermission: true, targetMembership: membershipB }), false);
  assert.equal(canApproveMembership({ actorIdentityId: verifierB.id, actorMembership: verifierMembershipB, actorHasVerifyPermission: false, targetMembership: membershipB }), false);
});

test("self-assignment of administrator roles and cross-congregation role assignment are denied", () => {
  const activeRowanB = { ...membershipA, congregationId: congregationB };
  assert.equal(canAssignRole({ actorIdentityId: rowan.id, targetMembership: membershipA, role: { ...memberRoleA, roleKey: "administrator", privileged: true } }), false);
  assert.equal(canAssignRole({ actorIdentityId: rowan.id, targetMembership: activeRowanB, role: memberRoleA }), false);
  assert.equal(canAssignRole({ actorIdentityId: verifierA.id, targetMembership: membershipA, role: memberRoleA }), true);
});
