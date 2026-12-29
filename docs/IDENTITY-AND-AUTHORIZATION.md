# Identity and Authorisation Foundation

**Status:** Design contract plus isolated policy prototype. Not production authentication.

## Responsibilities

NOVARA separates three questions:

1. **Authentication:** Who signed in? A trusted identity provider verifies credentials and issues a session.
2. **Membership:** Which congregation relationships are active for that identity? NOVARA loads these records server-side.
3. **Authorisation:** What may this identity do in the selected congregation? NOVARA resolves scoped roles and permissions server-side.

A browser-provided user ID, tenant ID, role, permission list or membership object is never proof of access.

## Initial identity lifecycle

- An account is created through a verified identity provider.
- A congregation administrator or authorised verifier invites or verifies a person's membership.
- The application stores a membership record with its own status and audit history.
- A person may hold memberships in more than one congregation; each membership is separately approved and scoped.
- Membership suspension or removal revokes access without deleting the person's other valid memberships.
- Role changes, leadership succession and privileged access are audited.
- Account recovery is handled by the identity provider; NOVARA must not expose account recovery secrets to congregation administrators.

## Scoped permission model

Roles are templates, not global powers. A role assignment is scoped to a congregation or explicitly defined governance unit. Permissions are granular, such as:

- `notices.read`
- `notices.create`
- `notices.update`
- `events.read`
- `members.verify`
- `roles.assign`

The server checks the verified session, active membership, requested resource scope and required permission for every operation. Default is deny. Hiding a user-interface control is not authorisation.

## Prototype delivered

`src/server/access-control.mjs` contains a pure policy function that denies missing or unauthenticated sessions, mismatched users, inactive memberships, cross-tenant resource requests, malformed permissions and missing permissions.

The function accepts session and membership data as inputs for testing. Production callers must obtain both from trusted server-side sources. The function does not authenticate users, query a database, issue sessions, or prove that a caller supplied trustworthy objects.

Automated tests cover these deny-by-default cases. They are policy unit tests, not an end-to-end security certification.

## Provider decision and environment boundary

Supabase Auth is selected and configured for the synthetic development project. This selection does not approve a production identity provider, production database/hosting provider, or data-residency location. The checked-in Supabase configuration describes local development; hosted project settings must be reviewed separately and are not changed by this documentation. Before production selection or real-data use, verify plan limits, region availability, operator terms, backups, recovery, export, cross-border transfer safeguards and total cost. Keep identity-provider IDs abstracted so NOVARA can migrate providers without changing membership semantics.

## Prohibited until further review

- No real member accounts or sensitive church data in this prototype.
- No public API route may accept a client-supplied tenant ID as authority.
- No client-side role or membership claim is trusted.
- No cross-congregation data access without a separately authorised workflow and audit event.
- No production deployment or paid provider commitment is authorised by this design.
