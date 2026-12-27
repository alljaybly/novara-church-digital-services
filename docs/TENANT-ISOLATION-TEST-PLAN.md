# Tenant Isolation Test Plan

**Status:** Initial automated prototype tests added. This is not a complete security assessment.

## Test identities

Use synthetic tenants only:
- `congregation-a`
- `congregation-b`

Each tenant owns a separate sample notice. No real church or member information is permitted in these tests.

## Required checks

| Check | Expected result |
|---|---|
| Tenant A lists notices | Only Tenant A records returned |
| Tenant B lists notices | Only Tenant B records returned |
| Tenant A updates Tenant B notice | No row changed |
| Tenant A deletes Tenant B notice | No row deleted |
| Unknown or malformed tenant context | Rejected or returns no data |
| SQL-injection-shaped tenant identifier | Treated as a literal value |
| File-backed database is reopened | Previously committed sample record remains |

## Further tests required before real users

- Every API read, write, export and background job must derive tenant scope from trusted server-side identity.
- Test guessed record IDs, altered URL parameters, request bodies and headers.
- Test role changes, revoked membership, disabled accounts and administrator succession.
- Test all administrative, media, search, notification and export paths.
- Test concurrent requests and transaction boundaries.
- Test backup restoration and tenant-level data export/deletion.
- Verify cross-congregation workflows require explicit sender, recipient, purpose, authorisation and audit.
- Perform independent security review before handling sensitive or children's information.

Passing the current unit tests proves only that the prototype's scoped SQL operations behave as expected. It does not prove that an application with authentication, APIs and multiple roles is secure.
