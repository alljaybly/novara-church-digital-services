const PROVIDER_PATTERN = /^[a-z][a-z0-9_-]{1,39}$/;
const SUBJECT_PATTERN = /^[A-Za-z0-9._:@/-]{1,200}$/;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Normalize claims returned by a trusted, server-side provider adapter.
 *
 * This function does NOT verify a cookie, JWT, OAuth callback or provider
 * signature. Call it only after the provider SDK has verified the session.
 * Never pass browser-supplied claims here.
 */
export function normalizeVerifiedProviderIdentity(claims) {
  if (!claims || typeof claims !== "object" || Array.isArray(claims)) {
    return null;
  }

  const { provider, subject, email, emailVerified, authenticatedAt, expiresAt } = claims;

  if (typeof provider !== "string" || !PROVIDER_PATTERN.test(provider)) {
    return null;
  }

  if (typeof subject !== "string" || !SUBJECT_PATTERN.test(subject)) {
    return null;
  }

  if (typeof emailVerified !== "boolean") {
    return null;
  }

  if (email !== undefined && email !== null &&
      (typeof email !== "string" || email.length > 254 || !EMAIL_PATTERN.test(email))) {
    return null;
  }

  if (authenticatedAt !== undefined &&
      (!Number.isSafeInteger(authenticatedAt) || authenticatedAt <= 0)) {
    return null;
  }

  if (expiresAt !== undefined &&
      (!Number.isSafeInteger(expiresAt) || expiresAt <= 0)) {
    return null;
  }

  if (authenticatedAt !== undefined && expiresAt !== undefined &&
      expiresAt <= authenticatedAt) {
    return null;
  }

  return Object.freeze({
    provider,
    subject,
    email: email ?? null,
    emailVerified,
    authenticatedAt: authenticatedAt ?? null,
    expiresAt: expiresAt ?? null
  });
}
