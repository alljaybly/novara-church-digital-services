# Identity Data Model — Initial Relational Design

**Status:** Proposed schema. The identity migration was reported as applied to the hosted development database on 27 December 2026. Its current hosted migration history still requires independent verification.

## Design goals

- One verified sign-in identity may have several separately approved congregation memberships.
- A membership is always scoped to one congregation.
- Roles and permissions are scoped; a role in one congregation grants nothing in another.
- A platform customer may operate multiple congregations.
- A person's account identity is kept separate from their congregation membership and public profile.
- Sensitive records are not introduced in this first schema.
- Database access remains deny-by-default until row-level security policies are implemented and tested.

## Proposed entities

| Entity | Purpose | Key relationship |
|---|---|---|
| Authentication identity | Credentials, verification and sessions, delegated to the selected identity provider | Provider subject ID |
| Person profile | Minimal account-level display details | One-to-one with authentication identity |
| Platform tenant | NOVARA customer organisation and subscription boundary | Owns one or more congregations |
| Governance unit | Optional hierarchy such as sector, diocese, district or region | Parent/child within a platform tenant |
| Congregation | Local church and primary member-data boundary | Belongs to one platform tenant; optionally to a governance unit |
| Congregation membership | A person's approved relationship with one congregation | User + congregation; status and verification history |
| Role | Named permission template | Scoped assignment to a membership |
| Permission | Atomic capability such as `notices.read` | Granted through role-permission mapping |
| Membership role assignment | Connects one membership to one role | Must never cross congregation scope |
| Audit event | Records privileged and sensitive actions | Actor, action, target, scope, outcome and timestamp |

## Provider mapping

Supabase Auth is selected for synthetic development. If retained for a pilot, its Auth user UUID is the external identity key. This development selection does not approve a production provider or data-residency location. NOVARA-owned profile, tenant, congregation, membership and authorisation data remain in NOVARA tables. Do not duplicate passwords or authentication secrets.

Keep provider identifiers behind a small identity adapter so that a future provider change does not alter the domain model.

## Membership lifecycle

Allowed initial states:

- `pending`: invitation or membership request awaiting authorised verification.
- `active`: verified and currently authorised for assigned permissions.
- `suspended`: temporarily blocked; no ordinary member access.
- `revoked`: membership ended; retained only as required for audit and retention rules.

A person may have an active membership in congregation A and a pending or revoked membership in congregation B. Status is evaluated separately for each membership.

## Permission design

Use granular permission keys, for example:

- `notices.read`, `notices.create`, `notices.update`, `notices.delete`
- `events.read`, `events.create`, `events.update`
- `members.read_limited`, `members.verify`
- `roles.assign`, `audit.read`

Role names such as member, notice editor, congregation administrator or minister are templates only. The assigned role must be scoped to the membership's congregation. A minister title must not automatically confer technical access to every module or congregation.

## Database enforcement plan

Before any application route reads or writes these tables:

1. Enable row-level security on every exposed table.
2. Define narrowly scoped policies using the authenticated provider subject and active membership.
3. Ensure role assignment cannot grant a permission outside its congregation.
4. Keep privileged helper functions in a non-exposed schema, use a fixed search path, and minimise execution grants.
5. Test anonymous access, authenticated non-members, pending/suspended/revoked members, cross-congregation access, role escalation and administrative paths.
6. Test exports and background jobs separately; they must not bypass tenant scope.
7. Confirm migrations, backups, restore, deletion and data export procedures.

The initial database migration should create structure only and enable row-level security with no permissive policies. This intentionally blocks client access until policy migrations and automated PostgreSQL tests are ready.

## Deliberately excluded from the first identity schema

Do not add prayer requests, pastoral conversations, assistance cases, children's data, funeral/burial contributions, donations, financial ledgers, private messages or AI interaction content yet. These require separate data minimisation, permissions, retention and safeguarding design.

## Open decisions before production data use

- Confirm the pilot's actual governance hierarchy and who may verify membership.
- Confirm whether the first pilot requires one or multiple congregations under one customer.
- Select and review the identity/database provider and hosting region.
- Define the minimum profile fields and member visibility defaults.
- Agree the audit retention and account deletion/transfer process.
