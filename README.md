# NOVARA — Church Digital Services

**Status:** Public customer demonstration deployed; product remains in controlled development and is not a production church-management service.

NOVARA is an independent digital-services platform being developed to help churches communicate with members and visitors, organise congregation information, and make useful services more accessible. The intended model is that NOVARA maintains the technology while each church retains control of its own information, policies and authorised users.

## Public demonstration

**Explore NOVARA:** https://novara-church-digital-services.netlify.app/

The public site is an early, fictional-data demonstration. It is intended to help prospective church partners understand the direction of the product and explore sample visitor, member and administrator experiences.

For instructions, see [NOVARA Demo Quick Start](NOVARA-DEMO-QUICK-START.md).

### What can be explored

- **Visitor experience:** a sample congregation welcome page, community information, notices, events, programmes and resource descriptions.
- **Member preview:** a fictional sample member profile and member-facing content. This is a preview, not a real member account or sign-in.
- **Administrator preview:** illustrative sample congregation information and local sample notice/event management controls.

### Important demonstration boundaries

- All people, congregation details, notices, events and counts shown in the demo are fictional examples.
- Demo changes are stored in the current browser profile using browser-local storage. They are not sent to a NOVARA server or shared with a church.
- The administrator preview does not grant administrative permissions and does not change a database.
- Resource entries are sample descriptions; they do not provide real church documents or downloads.
- Do not enter real personal information, member records, pastoral information, children's information, financial information or confidential church material.
- The public demo does not provide production account registration, verified congregation membership, live church administration, server-backed congregation records, real email/push notifications or an operational multi-church service.
- Sign-in and account routes are not part of the fictional public demo promise; do not rely on them as an available customer service.

The public Netlify deployment is a demonstration deployment only. It must not be represented as a production service or used to manage a real congregation.

## Intended first product

**NOVARA Congregation Connect — Pilot Edition** is intended to develop in stages, with scope validated with church partners. The initial direction includes:

1. Public congregation information and welcome experience.
2. Member identity, invitation, verification and sign-in.
3. Member profiles and scoped role-based permissions.
4. Congregation notices and announcements.
5. Events and opt-in reminders.
6. Digital service programmes.
7. A basic church resource library.
8. Essential congregation administration.

These are product goals, not a claim that every capability is currently available in the public demonstration or ready for pilot use.

## Current technical setup

- Next.js 16.4.6 and React 19.2.6.
- Node.js 24 or newer.
- Yarn 4.15.0.
- GitHub repository: `alljaybly/novara-church-digital-services`.
- Current working branch: `pilot-readiness`.
- Netlify hosts the public demonstration; GitHub is the source repository.
- Supabase is used for development foundations. The public fictional-data demo is not a live church data service.

## Run locally

Use Node.js 24 or newer and Corepack/Yarn.

```bash
corepack yarn install
corepack yarn dev
```

Then open http://localhost:3000.

For a production build check:

```bash
corepack yarn build
```

## Project boundaries and safety

- Keep all development and demonstration fixtures synthetic.
- Never place secrets, service-role keys, credentials or private church data in source control or client-side code.
- Do not add live personal, pastoral, financial or children's data until the relevant security, privacy, safeguarding, legal and operational controls have been reviewed and tested.
- Do not assume paid hosting, APIs, domains or vendor commitments without explicit approval.
- A successful build or public demo deployment does not, by itself, establish production security, operational readiness or pilot readiness.

## Project documents

- [NOVARA Demo Quick Start](NOVARA-DEMO-QUICK-START.md) — how to explore the public demonstration safely.
- [NOVARA Trust and Pilot Readiness](NOVARA-TRUST-AND-PILOT-READINESS.md) — data control, privacy, security, safeguarding and pilot gates.
- `docs/PRODUCT-SCOPE.md` — first pilot scope and exclusions.
- `docs/FOUNDATION-DECISIONS.md` — current decisions and validation gates.
- `docs/SECURITY-AND-PRIVACY.md` — security, privacy and safeguarding requirements.
- `docs/DELIVERY-ROADMAP.md` — practical build sequence.
- `docs/IMPLEMENTATION-READINESS.md` — engineering status and next gates.
- `architecture/DOMAIN-MODEL.md` — initial conceptual domain model.
- `architecture/SYSTEM-BOUNDARIES.md` — proposed system boundaries.

## Before inviting a church to pilot

A public demonstration is suitable for an introductory discussion, not for handling real church operations. Before a real pilot, NOVARA must establish and verify the required hosting and environment configuration, authentication and membership workflows, tenant isolation, permissions, auditability, backups and restore, privacy/data handling, safeguarding, support and incident procedures. Each capability must be clearly distinguished as built, tested and deployed before it is described as ready.
