const IDENTIFIER_PATTERN = /^[A-Za-z0-9][A-Za-z0-9:_-]{0,79}$/;
const PERMISSION_PATTERN = /^[a-z][a-z0-9]*(?:[.:][a-z][a-z0-9]*){1,3}$/;

/**
 * Apply a deny-by-default tenant access policy.
 *
 * SECURITY CONTRACT:
 * - session must come from a server-verified authentication provider;
 * - membership must be loaded server-side for that session user;
 * - permissions must be resolved server-side from trusted role assignments.
 * Never pass browser-supplied session or membership objects to this function.
 */
export function authorizeTenantRequest({
  session,
  membership,
  resourceTenantId,
  permission
}) {
  if (!session || session.authenticated !== true || !isIdentifier(session.userId)) {
    return null;
  }

  if (!membership || membership.status !== "active") {
    return null;
  }

  if (!isIdentifier(membership.userId) || membership.userId !== session.userId) {
    return null;
  }

  if (!isIdentifier(membership.tenantId) || membership.tenantId !== resourceTenantId) {
    return null;
  }

  if (typeof permission !== "string" || !PERMISSION_PATTERN.test(permission)) {
    return null;
  }

  if (!Array.isArray(membership.permissions) ||
      !membership.permissions.every((item) =>
        typeof item === "string" && PERMISSION_PATTERN.test(item)
      ) ||
      !membership.permissions.includes(permission)) {
    return null;
  }

  const roles = Array.isArray(membership.roles)
    ? membership.roles.filter((role) => typeof role === "string" && role.length <= 80)
    : [];

  return Object.freeze({
    userId: session.userId,
    tenantId: membership.tenantId,
    membershipId: membership.id,
    roles: Object.freeze([...roles]),
    permission
  });
}

function isIdentifier(value) {
  return typeof value === "string" && IDENTIFIER_PATTERN.test(value);
}
