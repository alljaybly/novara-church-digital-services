const ID_PATTERN = /^[A-Za-z0-9][A-Za-z0-9:_-]{0,79}$/;
const ROLE_KEY_PATTERN = /^[a-z][a-z0-9_]{1,59}$/;
const ROLES = new Set(["platform_custodian", "congregation_admin", "membership_verifier"]);
const CAPABILITIES = new Set([
  "admin.appoint_first",
  "members.invite_ordinary",
  "members.verify",
  "roles.assign_ordinary",
  "activities.manage",
  "emergency.suspend",
  "emergency.recover"
]);
function validId(value) {
  return typeof value === "string" && ID_PATTERN.test(value);
}

function isRecord(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function normalizeAuthorities(authorityRecords) {
  if (!Array.isArray(authorityRecords)) return null;
  const seen = new Set();
  const normalized = [];

  for (const authority of authorityRecords) {
    if (!isRecord(authority) || !validId(authority.identityId) || !ROLES.has(authority.role) ||
        authority.status !== "active" || !Array.isArray(authority.capabilities) ||
        authority.capabilities.length === 0 || !authority.capabilities.every((item) => CAPABILITIES.has(item)) ||
        new Set(authority.capabilities).size !== authority.capabilities.length) return null;

    const isCustodian = authority.role === "platform_custodian";
    if ((isCustodian && authority.scope !== "platform") ||
        (!isCustodian && !validId(authority.scope)) ||
        (authority.role === "congregation_admin" && authority.capabilities.some((capability) =>
          ["admin.appoint_first", "emergency.suspend", "emergency.recover"].includes(capability))) ||
        (authority.role === "membership_verifier" && authority.capabilities.some((capability) =>
          capability !== "members.verify"))) return null;

    const key = `${authority.identityId}\u0000${authority.scope}\u0000${authority.role}`;
    if (seen.has(key)) return null;
    seen.add(key);
    normalized.push(authority);
  }
  return normalized;
}

function hasAuthority(actorIdentityId, authorityRecords, scope, capability, role) {
  const normalized = normalizeAuthorities(authorityRecords);
  if (!validId(actorIdentityId) || normalized === null) return false;
  return normalized.some((authority) => authority.identityId === actorIdentityId &&
    authority.scope === scope && authority.role === role && authority.capabilities.includes(capability));
}

function auditMatches(auditIntent, { actorIdentityId, action, congregationId, targetType, targetId }) {
  return isRecord(auditIntent) && auditIntent.required === true &&
    auditIntent.actorIdentityId === actorIdentityId && auditIntent.action === action &&
    auditIntent.congregationId === congregationId && auditIntent.targetType === targetType &&
    auditIntent.targetId === targetId;
}

/** Only the platform custodian may appoint an initial congregation administrator. */
export function canAppointFirstAdministrator({
  actorIdentityId, authorityRecords, congregationId, targetMembership,
  existingAdministratorIdentityIds, auditIntent
}) {
  if (!validId(congregationId) || !isRecord(targetMembership) || !validId(targetMembership.id) ||
      !validId(targetMembership.identityId) || targetMembership.congregationId !== congregationId ||
      targetMembership.status !== "active" || actorIdentityId === targetMembership.identityId ||
      !Array.isArray(existingAdministratorIdentityIds) || existingAdministratorIdentityIds.length !== 0 ||
      !hasAuthority(actorIdentityId, authorityRecords, "platform", "admin.appoint_first", "platform_custodian")) return false;
  return auditMatches(auditIntent, {
    actorIdentityId, action: "congregation.admin.appoint_first", congregationId,
    targetType: "membership", targetId: targetMembership.id
  });
}

/** Congregation administrators may invite ordinary members in their own congregation. */
export function canInviteOrdinaryMember({ actorIdentityId, authorityRecords, congregationId, inviteeIdentityId, auditIntent }) {
  if (!validId(congregationId) || !validId(inviteeIdentityId) ||
      !hasAuthority(actorIdentityId, authorityRecords, congregationId, "members.invite_ordinary", "congregation_admin")) return false;
  return auditMatches(auditIntent, {
    actorIdentityId, action: "members.invite_ordinary", congregationId,
    targetType: "identity", targetId: inviteeIdentityId
  });
}

/** Congregation admins may manage only approved activities in their own congregation. */
export function canManageApprovedActivity({ actorIdentityId, authorityRecords, activity, auditIntent }) {
  if (!isRecord(activity) || !validId(activity.id) || !validId(activity.congregationId) ||
      activity.status !== "approved" ||
      !hasAuthority(actorIdentityId, authorityRecords, activity.congregationId, "activities.manage", "congregation_admin")) return false;
  return auditMatches(auditIntent, {
    actorIdentityId, action: "activities.manage", congregationId: activity.congregationId,
    targetType: "activity", targetId: activity.id
  });
}

/** A separately authorised verifier may verify a pending member in the same congregation. */
export function canVerifyPendingMembership({
  actorIdentityId, authorityRecords, actorMembership, targetMembership, auditIntent
}) {
  if (!validId(actorIdentityId) || !isRecord(actorMembership) || !isRecord(targetMembership) ||
      !validId(actorMembership.id) || !validId(actorMembership.identityId) ||
      !validId(actorMembership.congregationId) || actorMembership.identityId !== actorIdentityId ||
      actorMembership.status !== "active" || !validId(targetMembership.id) ||
      !validId(targetMembership.identityId) || !validId(targetMembership.congregationId) ||
      targetMembership.status !== "pending" || actorIdentityId === targetMembership.identityId ||
      actorMembership.congregationId !== targetMembership.congregationId ||
      !hasAuthority(actorIdentityId, authorityRecords, targetMembership.congregationId, "members.verify", "membership_verifier")) return false;
  return auditMatches(auditIntent, {
    actorIdentityId, action: "members.verify", congregationId: targetMembership.congregationId,
    targetType: "membership", targetId: targetMembership.id
  });
}

/** Ordinary role assignment is scoped to an active member and never grants admin authority. */
export function canAssignOrdinaryCongregationRole({
  actorIdentityId, authorityRecords, targetMembership, role, auditIntent
}) {
  if (!validId(actorIdentityId) || !isRecord(targetMembership) || !isRecord(role) ||
      !validId(targetMembership.id) || !validId(targetMembership.identityId) ||
      !validId(targetMembership.congregationId) || targetMembership.status !== "active" ||
      !validId(role.id) || role.congregationId !== targetMembership.congregationId ||
      typeof role.roleKey !== "string" || !ROLE_KEY_PATTERN.test(role.roleKey) ||
      role.privileged !== false || role.grantsAdminAuthority !== false || role.grantsPlatformAuthority !== false ||
      actorIdentityId === targetMembership.identityId ||
      !hasAuthority(actorIdentityId, authorityRecords, targetMembership.congregationId, "roles.assign_ordinary", "congregation_admin")) return false;
  return auditMatches(auditIntent, {
    actorIdentityId, action: "roles.assign_ordinary", congregationId: targetMembership.congregationId,
    targetType: "membership_role", targetId: `${targetMembership.id}:${role.id}`
  });
}

/** Generic privileged role grants are prohibited; the first admin has its dedicated policy above. */
export function canAssignPrivilegedRole() {
  return false;
}

/** Emergency action authority belongs only to an active platform custodian. */
export function canInvokeEmergencyAuthority({
  actorIdentityId, authorityRecords, action, targetCongregation, auditIntent
}) {
  if (!isRecord(targetCongregation) || !validId(targetCongregation.id) ||
      !["suspend", "recover"].includes(action) ||
      !hasAuthority(actorIdentityId, authorityRecords, "platform", `emergency.${action}`, "platform_custodian")) return false;
  const expectedStatus = action === "suspend" ? ["active", "pilot"] : ["suspended"];
  if (!expectedStatus.includes(targetCongregation.status)) return false;
  const auditAction = `emergency.${action}`;
  return auditMatches(auditIntent, {
    actorIdentityId, action: auditAction, congregationId: targetCongregation.id,
    targetType: "congregation", targetId: targetCongregation.id
  });
}
