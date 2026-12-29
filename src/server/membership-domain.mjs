const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const ID_PATTERN = /^[A-Za-z0-9][A-Za-z0-9:_-]{0,79}$/;
const PERMISSION_PATTERN = /^[a-z][a-z0-9]*(?:\.[a-z][a-z0-9_]*){1,3}$/;
const MEMBERSHIP_STATES = new Set(["pending", "active", "suspended", "revoked"]);

function validId(value) {
  return typeof value === "string" && ID_PATTERN.test(value);
}

function record(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

/** Resolve a UUID obtained from a server-verified Supabase Auth user. */
export function resolveSupabaseIdentity(authSubject, identities) {
  if (typeof authSubject !== "string" || !UUID_PATTERN.test(authSubject) || !Array.isArray(identities)) {
    return Object.freeze({ status: "denied" });
  }

  const subject = authSubject.toLowerCase();
  const matches = identities.filter((identity) => record(identity) &&
    identity.provider === "supabase" && typeof identity.providerSubject === "string" &&
    identity.providerSubject.toLowerCase() === subject);

  if (matches.length === 0) return Object.freeze({ status: "authenticated-unprovisioned" });
  if (matches.length !== 1) return Object.freeze({ status: "denied" });
  const identity = matches[0];
  if (!validId(identity.id) || identity.status !== "active") return Object.freeze({ status: "denied" });
  return Object.freeze({ status: "provisioned", identityId: identity.id });
}

/** Resolve permission only through the requested identity and congregation's active membership. */
export function resolveCongregationPermission({ identityId, congregationId, permission, memberships, membershipRoles, roles, rolePermissions }) {
  if (!validId(identityId) || !validId(congregationId) ||
      typeof permission !== "string" || !PERMISSION_PATTERN.test(permission) ||
      !Array.isArray(memberships) || !Array.isArray(membershipRoles) ||
      !Array.isArray(roles) || !Array.isArray(rolePermissions)) return null;

  const matchingMemberships = memberships.filter((item) => record(item) &&
    item.identityId === identityId && item.congregationId === congregationId);
  if (matchingMemberships.length !== 1) return null;
  const membership = matchingMemberships[0];
  if (!validId(membership.id) || !MEMBERSHIP_STATES.has(membership.status) || membership.status !== "active") return null;

  const assignments = membershipRoles.filter((item) => record(item) && item.membershipId === membership.id);
  const roleIds = new Set();
  for (const assignment of assignments) {
    if (assignment.congregationId !== congregationId || !validId(assignment.roleId) || roleIds.has(assignment.roleId)) return null;
    roleIds.add(assignment.roleId);
  }

  for (const roleId of roleIds) {
    const candidates = roles.filter((item) => record(item) && item.id === roleId);
    if (candidates.length !== 1 || candidates[0].congregationId !== congregationId || !validId(candidates[0].id)) return null;
  }

  const grants = rolePermissions.filter((item) => record(item) && roleIds.has(item.roleId));
  for (const grant of grants) {
    if (grant.congregationId !== congregationId || !PERMISSION_PATTERN.test(grant.permission)) return null;
  }
  if (!grants.some((grant) => grant.permission === permission)) return null;

  return Object.freeze({ identityId, congregationId, membershipId: membership.id, permission,
    roleIds: Object.freeze([...roleIds]) });
}

export function canApproveMembership({ actorIdentityId, actorMembership, actorHasVerifyPermission, targetMembership }) {
  if (!validId(actorIdentityId) || !record(targetMembership) || !validId(targetMembership.id) ||
      !validId(targetMembership.identityId) || !validId(targetMembership.congregationId) ||
      !MEMBERSHIP_STATES.has(targetMembership.status) || !record(actorMembership) ||
      actorMembership.identityId !== actorIdentityId || actorMembership.congregationId !== targetMembership.congregationId ||
      actorMembership.status !== "active" || actorHasVerifyPermission !== true) return false;
  return actorIdentityId !== targetMembership.identityId && targetMembership.status === "pending";
}

export function canAssignRole({ actorIdentityId, targetMembership, role }) {
  if (!validId(actorIdentityId) || !record(targetMembership) || !record(role) ||
      !validId(targetMembership.id) || !validId(targetMembership.identityId) ||
      !validId(targetMembership.congregationId) || !validId(role.id) ||
      !validId(role.congregationId) || targetMembership.congregationId !== role.congregationId ||
      targetMembership.status !== "active" || typeof role.roleKey !== "string") return false;
  if (actorIdentityId === targetMembership.identityId &&
      (role.privileged === true || /admin|owner|platform/i.test(role.roleKey))) return false;
  return true;
}
