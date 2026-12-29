import assert from "node:assert/strict";
import test from "node:test";

import {
  canAppointFirstAdministrator,
  canAssignOrdinaryCongregationRole,
  canAssignPrivilegedRole,
  canInviteOrdinaryMember,
  canManageApprovedActivity,
  canInvokeEmergencyAuthority,
  canVerifyPendingMembership
} from "../src/server/governance-policy.mjs";

const congregationA = "congregation-test-a";
const congregationB = "congregation-test-b";
const custodianId = "identity-platform-custodian";
const adminAId = "identity-admin-a";
const adminBId = "identity-admin-b";
const rowanId = "identity-rowan";
const verifierAId = "identity-verifier-a";

const custodian = {
  identityId: custodianId,
  role: "platform_custodian",
  scope: "platform",
  status: "active",
  capabilities: ["admin.appoint_first", "emergency.suspend", "emergency.recover"]
};
const adminA = {
  identityId: adminAId,
  role: "congregation_admin",
  scope: congregationA,
  status: "active",
  capabilities: ["members.invite_ordinary", "roles.assign_ordinary", "activities.manage"]
};
const adminB = { ...adminA, identityId: adminBId, scope: congregationB };
const verifierA = {
  identityId: verifierAId,
  role: "membership_verifier",
  scope: congregationA,
  status: "active",
  capabilities: ["members.verify"]
};
const rowanPendingA = { id: "membership-rowan-a", identityId: rowanId, congregationId: congregationA, status: "pending" };
const rowanActiveA = { ...rowanPendingA, status: "active" };
const adminActiveA = { id: "membership-admin-a", identityId: adminAId, congregationId: congregationA, status: "active" };
const verifierActiveA = { id: "membership-verifier-a", identityId: verifierAId, congregationId: congregationA, status: "active" };

const audit = (actorIdentityId, action, congregationId, targetType, targetId) => ({
  required: true, actorIdentityId, action, congregationId, targetType, targetId
});

test("the platform custodian may appoint the first admin for a congregation with a required audit intent", () => {
  assert.equal(canAppointFirstAdministrator({
    actorIdentityId: custodianId,
    authorityRecords: [custodian],
    congregationId: congregationA,
    targetMembership: rowanActiveA,
    existingAdministratorIdentityIds: [],
    auditIntent: audit(custodianId, "congregation.admin.appoint_first", congregationA, "membership", rowanActiveA.id)
  }), true);
});

test("ordinary admins cannot appoint the first admin or appoint an admin in another congregation", () => {
  const call = (congregationId, authorityRecords = [adminA]) => canAppointFirstAdministrator({
    actorIdentityId: adminAId, authorityRecords, congregationId,
    targetMembership: { ...rowanActiveA, congregationId }, existingAdministratorIdentityIds: [],
    auditIntent: audit(adminAId, "congregation.admin.appoint_first", congregationId, "membership", rowanActiveA.id)
  });
  assert.equal(call(congregationA), false);
  assert.equal(call(congregationB, [adminA, adminB]), false);
});

test("ordinary congregation admin may invite a member only into their own congregation", () => {
  assert.equal(canInviteOrdinaryMember({
    actorIdentityId: adminAId, authorityRecords: [adminA], congregationId: congregationA, inviteeIdentityId: rowanId,
    auditIntent: audit(adminAId, "members.invite_ordinary", congregationA, "identity", rowanId)
  }), true);
  assert.equal(canInviteOrdinaryMember({
    actorIdentityId: adminAId, authorityRecords: [adminA], congregationId: congregationB, inviteeIdentityId: rowanId,
    auditIntent: audit(adminAId, "members.invite_ordinary", congregationB, "identity", rowanId)
  }), false);
});

test("congregation admin may manage only approved activities in their own congregation", () => {
  const activity = { id: "activity-approved-a", congregationId: congregationA, status: "approved" };
  const input = {
    actorIdentityId: adminAId, authorityRecords: [adminA], activity,
    auditIntent: audit(adminAId, "activities.manage", congregationA, "activity", activity.id)
  };
  assert.equal(canManageApprovedActivity(input), true);
  assert.equal(canManageApprovedActivity({ ...input, activity: { ...activity, congregationId: congregationB } }), false);
  assert.equal(canManageApprovedActivity({ ...input, activity: { ...activity, status: "pending" } }), false);
  assert.equal(canManageApprovedActivity({ ...input, authorityRecords: [adminB] }), false);
});

test("independent authorised verifier may verify a pending same-congregation member, but nobody may self-verify", () => {
  const input = {
    actorIdentityId: verifierAId, authorityRecords: [verifierA], actorMembership: verifierActiveA,
    targetMembership: rowanPendingA,
    auditIntent: audit(verifierAId, "members.verify", congregationA, "membership", rowanPendingA.id)
  };
  assert.equal(canVerifyPendingMembership(input), true);
  assert.equal(canVerifyPendingMembership({ ...input, actorIdentityId: rowanId,
    actorMembership: { ...rowanActiveA }, authorityRecords: [{ ...verifierA, identityId: rowanId }] }), false);
  assert.equal(canVerifyPendingMembership({ ...input, targetMembership: { ...rowanPendingA, congregationId: congregationB } }), false);
});

test("ordinary roles are assigned only by an authorised local admin, to another active local member", () => {
  const memberRole = {
    id: "role-reader-a", congregationId: congregationA, roleKey: "reader", privileged: false,
    grantsAdminAuthority: false, grantsPlatformAuthority: false
  };
  const input = {
    actorIdentityId: adminAId, authorityRecords: [adminA], targetMembership: rowanActiveA, role: memberRole,
    auditIntent: audit(adminAId, "roles.assign_ordinary", congregationA, "membership_role", `${rowanActiveA.id}:${memberRole.id}`)
  };
  assert.equal(canAssignOrdinaryCongregationRole(input), true);
  assert.equal(canAssignOrdinaryCongregationRole({ ...input, role: { ...memberRole, congregationId: congregationB } }), false);
  assert.equal(canAssignOrdinaryCongregationRole({ ...input, targetMembership: { ...rowanActiveA, status: "pending" } }), false);
  assert.equal(canAssignOrdinaryCongregationRole({ ...input, actorIdentityId: rowanId, authorityRecords: [adminA] }), false);
  assert.equal(canAssignOrdinaryCongregationRole({ ...input, role: { ...memberRole, roleKey: "" } }), false);
  assert.equal(canAssignOrdinaryCongregationRole({ ...input, role: { ...memberRole, grantsAdminAuthority: undefined } }), false);
});

test("admins cannot promote themselves, and generic privileged role grants are denied", () => {
  const privilegedRole = { id: "role-admin-a", congregationId: congregationA, roleKey: "administrator", privileged: true };
  assert.equal(canAssignPrivilegedRole({ actorIdentityId: adminAId, authorityRecords: [adminA], targetMembership: adminActiveA, role: privilegedRole }), false);
  assert.equal(canAssignOrdinaryCongregationRole({
    actorIdentityId: adminAId, authorityRecords: [adminA], targetMembership: adminActiveA,
    role: { ...privilegedRole, privileged: false, grantsAdminAuthority: false, grantsPlatformAuthority: true },
    auditIntent: audit(adminAId, "roles.assign_ordinary", congregationA, "membership_role", `${adminActiveA.id}:${privilegedRole.id}`)
  }), false);
});

test("only the platform custodian may invoke emergency suspension or recovery", () => {
  const suspendedAudit = audit(custodianId, "emergency.suspend", congregationA, "congregation", congregationA);
  assert.equal(canInvokeEmergencyAuthority({
    actorIdentityId: adminAId, authorityRecords: [adminA], action: "suspend",
    targetCongregation: { id: congregationA, status: "active" },
    auditIntent: { ...suspendedAudit, actorIdentityId: adminAId }
  }), false);
  assert.equal(canInvokeEmergencyAuthority({
    actorIdentityId: custodianId, authorityRecords: [custodian], action: "suspend",
    targetCongregation: { id: congregationA, status: "active" }, auditIntent: suspendedAudit
  }), true);
  assert.equal(canInvokeEmergencyAuthority({
    actorIdentityId: custodianId, authorityRecords: [custodian], action: "recover",
    targetCongregation: { id: congregationA, status: "suspended" },
    auditIntent: audit(custodianId, "emergency.recover", congregationA, "congregation", congregationA)
  }), true);
  assert.equal(canInvokeEmergencyAuthority({
    actorIdentityId: custodianId, authorityRecords: [custodian], action: "recover",
    targetCongregation: { id: congregationA, status: "active" },
    auditIntent: audit(custodianId, "emergency.recover", congregationA, "congregation", congregationA)
  }), false);
});

test("missing, malformed, duplicate, contradictory, or audit-mismatched authority fails closed", () => {
  const input = {
    actorIdentityId: adminAId, authorityRecords: [adminA], congregationId: congregationA, inviteeIdentityId: rowanId,
    auditIntent: audit(adminAId, "members.invite_ordinary", congregationA, "identity", rowanId)
  };
  assert.equal(canInviteOrdinaryMember({ ...input, authorityRecords: undefined }), false);
  assert.equal(canInviteOrdinaryMember({ ...input, authorityRecords: [{ ...adminA, scope: congregationB }] }), false);
  assert.equal(canInviteOrdinaryMember({ ...input, authorityRecords: [adminA, adminA] }), false);
  assert.equal(canInviteOrdinaryMember({ ...input, authorityRecords: [{ ...adminA, status: "revoked" }] }), false);
  assert.equal(canInviteOrdinaryMember({ ...input, authorityRecords: [{ ...adminA, role: "unknown" }] }), false);
  assert.equal(canInviteOrdinaryMember({ ...input, auditIntent: { ...input.auditIntent, actorIdentityId: adminBId } }), false);
  assert.equal(canInviteOrdinaryMember({ ...input, auditIntent: undefined }), false);
});
