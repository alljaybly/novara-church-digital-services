# NOVARA — Congregation Connect

**Status:** Working front-end pilot demonstration; not yet a production service.

NOVARA is an independent, subscription-based digital services platform for churches. This repository contains NOVARA-owned product code and its architecture, security and delivery decisions. It is not a rebranded copy of an upstream church platform.

## Current application

The Next.js application runs in GitHub Codespaces and provides a clickable demonstration with three perspectives:

- **Visitor:** public congregation information.
- **Member:** sample notices, events and resources.
- **Church administrator:** sample congregation administration and notice management.

The demonstration includes navigation, notice search and detail views, local-only notice creation, and accessibility display controls.

**Important:** all demonstration records are fictional and held in browser-side React state. A Supabase Auth email sign-in scaffold is present for synthetic development, but the demonstration has no complete account provisioning, NOVARA membership authorisation, database-backed application data, persistent notice storage, tenant isolation, email or push delivery, or production authorisation. Creating a notice in the demo does not save it to a server. Supabase Auth is selected for development only; production provider and data-residency approval remain outstanding.

## First product

**NOVARA Congregation Connect — Pilot Edition**

The intended initial pilot capabilities are:

1. Public congregation profile and website.
2. Member registration, verification and sign-in.
3. Member profiles and scoped role-based permissions.
4. Congregation noticeboard.
5. Events and opt-in reminders (no booking/RSVP in the initial release).
6. Digital service programmes.
7. Basic church resource library.
8. Essential congregation administration.

## Current technical setup

- Next.js 16 and React 19.
- Node.js 24 and Yarn 4.15.0.
- Yarn configured with the `node-modules` linker.
- GitHub Codespaces is the current development environment.
- The committed `yarn.lock` is the dependency reproducibility baseline.

The Codespaces preview is for development and demonstration only. It is not production hosting.

## Important boundaries

- No live personal, pastoral, financial or children's data belongs in development fixtures.
- No paid hosting, API, database, domain or vendor commitment is assumed.
- ChurchApps/B1 remains a candidate foundation pending the validation gates in `docs/FOUNDATION-DECISIONS.md`.
- No upstream repository is modified by this project.
- Do not deploy this demonstration as a production service.

## Project documents

- `docs/PRODUCT-SCOPE.md` — first pilot scope and exclusions.
- `docs/FOUNDATION-DECISIONS.md` — current decisions and validation gates.
- `docs/SECURITY-AND-PRIVACY.md` — security, privacy and safeguarding requirements.
- `docs/DELIVERY-ROADMAP.md` — practical build sequence.
- `docs/IMPLEMENTATION-READINESS.md` — current engineering status and next gates.
- `architecture/DOMAIN-MODEL.md` — initial conceptual domain model.
- `architecture/SYSTEM-BOUNDARIES.md` — proposed system boundaries.

## Next engineering gate

Design and test the persistent data foundation before connecting real users:

- choose a maintainable, affordable database and deployment approach;
- define platform, congregation and user ownership boundaries;
- implement server-side authorisation for every data operation;
- prove that one congregation cannot read or change another congregation's private data;
- define account verification, role assignment, audit and data export;
- test backup and restore;
- keep all test data synthetic.

Do not add live congregation or member data until the security, privacy, operational and legal gates have been reviewed.
