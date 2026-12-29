# Authentication Implementation Contract

**Status:** Supabase Auth is selected and configured for the synthetic development project. This contract governs the application integration; authentication and authorisation are not yet complete.
**Scope:** Synthetic development and pilot preparation only. Do not use real member data.

The checked-in `supabase/config.jsonc` defines local development settings. It does not by itself establish the effective settings of a hosted Supabase project. Hosted development settings must be reviewed separately; no hosted change is implied by this document. Production identity-provider selection, hosting/data residency, and related privacy and operator approvals remain outstanding.

## 1. Security boundary

Authentication answers who has signed in. NOVARA membership and permissions answer what that identity may do.

Only a server-verified provider session may establish an identity. The browser must never be trusted to supply:
- a provider subject or NOVARA identity ID as proof of identity;
- a congregation or tenant ID as proof of membership;
- membership status, role names or permission lists;
- an email-verification claim that has not been verified by the provider adapter.

The application must fail closed when a session is missing, expired, malformed, revoked or cannot be verified.

## 2. Provider adapter contract

Keep provider-specific SDK calls inside a server-only adapter. The application-facing contract should expose these operations:

- `getVerifiedIdentity(request)`: verify the provider session from the request's supported secure session mechanism and return a minimal identity object, or `null`.
- `beginSignIn(request, returnPath)`: start the provider's supported sign-in flow using state, nonce and PKCE where applicable.
- `completeSignIn(request)`: validate the callback and exchange the one-time code; never accept an arbitrary callback URL.
- `signOut(request)`: revoke/end the provider session and clear the application session.
- `requestAccountRecovery(request)`: delegate recovery to the identity provider; NOVARA administrators must never see passwords or recovery secrets.

The verified identity object contains only:
- provider key;
- provider subject (stable, provider-issued identifier);
- email only if needed by the pilot;
- an explicit provider-verified email flag;
- authentication time and session expiry where the provider supports them.

Do not copy provider access tokens, refresh tokens, passwords or recovery secrets into NOVARA profile or membership tables. Do not log tokens or full authentication callback URLs.

## 3. Session and browser protections

The selected implementation must:
- use the provider's supported server-side session verification approach;
- use Secure, HttpOnly and appropriate SameSite cookie settings in production;
- protect state-changing operations against CSRF;
- validate OAuth/OIDC state, nonce and PKCE where applicable;
- allow only approved relative return paths or an explicit redirect allowlist;
- avoid placing access tokens in localStorage or URLs;
- provide sign-out and session-expiry handling;
- rate-limit sign-in and recovery entry points where supported;
- return generic authentication errors that do not reveal whether an account exists.

Local development may use localhost cookie settings, but production settings must be explicit and tested over HTTPS.

## 4. Mapping provider identity to NOVARA

After the adapter verifies a session:
1. Find `novara_identities` by the exact provider key and provider subject.
2. If no mapping exists, follow an explicit account-provisioning flow; do not silently create an active congregation membership.
3. Load the person's NOVARA profile and memberships on the server.
4. Show only memberships that belong to the signed-in identity.
5. Require a separately authorised membership verification before membership becomes active.
6. Resolve roles and permissions from database records on the server for the selected congregation.
7. Call the tenant authorisation policy for each protected operation.

A valid login does not automatically mean a person is a member of a congregation. An active membership in one congregation grants no access to another.

## 5. Database and RLS requirements

The identity-provider choice determines the trusted database identity claim and therefore the exact PostgreSQL RLS policies. Do not write permissive policies before that choice.

Before any browser-accessible database access is enabled:
- derive the authenticated subject from the provider's verified database claim, never a client-supplied UUID;
- ensure every membership, role and role-permission join is constrained to the same congregation;
- deny anonymous users, non-members, pending, suspended and revoked memberships;
- prevent members from assigning themselves roles or changing their own verification status;
- keep privileged service credentials server-only and out of browser bundles;
- test both row visibility and attempted insert/update/delete operations;
- separately test server jobs, exports and administrative operations.

The initial migration deliberately enables RLS with no client policies. Keep that deny-all state until a provider-specific policy migration and PostgreSQL tests are ready.

## 6. Required automated tests

### Provider adapter tests
- missing, expired, invalid and revoked sessions return no identity;
- callback state/nonce/PKCE failures are rejected;
- unapproved redirect destinations are rejected;
- provider subject and provider key are required;
- email is treated as verified only when the provider's verified claim is trusted;
- sign-out invalidates the session;
- tokens and secrets never appear in returned profile data or logs.

### NOVARA integration tests
- a valid identity with no membership sees no private congregation data;
- pending, suspended and revoked memberships are denied;
- an active membership grants only its own congregation's permissions;
- a person with two memberships receives only the permissions for the currently selected, server-verified membership;
- a client cannot change identity, congregation, membership, role or permission claims;
- a congregation administrator cannot grant platform-wide or cross-congregation privileges;
- account deletion, identity unlinking and membership retention follow an approved policy.

## 7. Provider selection gate

Supabase Auth is selected for the development project. This does not approve Supabase or any other provider for production, and it does not approve a production hosting region or data residency. Before any production selection or real-data use, confirm:
- current free-plan limits and inactivity behaviour;
- supported hosting region and cross-border processing implications;
- POPIA operator terms, subprocessors and data-processing terms;
- backup, restore, export and account recovery arrangements;
- whether the chosen server-side session approach works with the current Next.js version;
- the total cost if the pilot grows beyond free limits.

Do not create a paid project, add a payment method, deploy production data or promise a hosting region without the user's explicit approval.

## 8. Release gate

Authentication is not ready for real members until provider adapter tests, NOVARA integration tests, PostgreSQL RLS tests, session security review, privacy review and recovery/export tests all pass. A successful demo login alone is not sufficient.
