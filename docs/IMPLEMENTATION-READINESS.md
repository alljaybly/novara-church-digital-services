# Implementation Readiness — Technical Gate

**Status:** Working Next.js front-end demonstration verified in GitHub Codespaces. Production architecture and deployment are not yet approved.

## Current NOVARA application

The `pilot-readiness` branch contains a running Next.js 16 / React 19 application. The visitor, member and church-administrator demonstration views have been exercised in the Codespaces preview. The production build and TypeScript checks completed successfully in the development environment.

The current demonstration is intentionally front-end only:

- sample data is fictional and held in client-side React state;
- a Supabase Auth email sign-in scaffold is present for synthetic development, but a complete verified authentication, account-provisioning and authorisation flow is not implemented;
- there is no database or server-side persistence;
- there is no production tenant isolation or server-side role enforcement;
- notice creation is local to the current browser session;
- no email, push notification or reminder is actually delivered.

The app must not be treated as production-ready or used with real member information.

## Current runtime and repository setup

- Node.js 24.
- Yarn 4.15.0 via Corepack.
- Next.js 16.4.6 and React 19.2.6.
- Yarn `nodeLinker: node-modules`.
- `yarn.lock` committed to make dependency resolution reproducible.
- GitHub Codespaces is the current remote development and build environment.
- The available 32-bit Windows desktop with 2 GB RAM is not a suitable primary environment for this stack.

The Codespaces preview is a development environment, not production hosting. Avoid paid services, API keys, hosting, domains or payment commitments without explicit approval.

## Reusable foundation review

ChurchApps/B1 remains a candidate for selective reuse, not an approved dependency. The API and B1App runtime observations are recorded in `docs/FOUNDATION-DECISIONS.md`. Dependency licences, upstream adaptation requirements, tenant boundaries, export/restore, security and deployment costs still require focused validation.

Do not modify upstream ChurchApps repositories. Keep NOVARA product code in this repository and preserve upstream notices for any reuse approved later.

## Immediate engineering gates

1. **Data architecture:** compare a small, maintainable database and hosting approach against the no/low-budget constraint. Include backup, restore, export and ongoing cost.
2. **Tenant model:** define platform customer, denomination/governance scope, congregation, account, membership and role relationships. Do not assume a person belonging to one congregation can access another congregation's private records.
3. **Authorisation:** design server-side, deny-by-default checks for every read, write, export and background task. Hiding a menu item is not security.
4. **Isolation tests:** create synthetic test tenants and prove that cross-congregation reads and writes are denied, including guessed identifiers and administrative paths.
5. **Identity lifecycle:** define registration, verification, invitation, role assignment, account recovery, session handling and leadership succession.
6. **Operational readiness:** cost the pilot deployment, backups, restoration tests, monitoring and data export before choosing a production provider.
7. **Pilot validation:** identify a willing congregation and authorised contacts before any live rollout.

## Security and data guardrails

- Use synthetic fixtures only; never put real personal, pastoral, financial or children's data into development.
- Religious affiliation, pastoral conversations, prayer requests, assistance needs, children's information and funeral/burial records require heightened protection.
- Enforce access on the server for every data operation.
- Keep sensitive domains separately permissioned and audited.
- Obtain qualified review of POPIA, special personal information, children's information, operator agreements and cross-border processing before live deployment.

## Current decision

**Proceed with the application foundation, but do not yet connect real users or sensitive data.** The next implementation increment should be a documented data/tenant design and automated isolation tests, followed by the smallest viable persistent data layer. Select a provider only after cost, privacy, portability and operational requirements are compared.
