# Implementation Readiness — Technical Gate

**Status:** Initial repository and runtime inspection completed. No application framework has been selected and no production deployment is authorised.

## NOVARA repository status
The default branch currently contains the seven foundation documents and no application package manifest or CI workflow. It is a planning scaffold, not a running application.

## Reusable foundation runtime findings
The current public manifests inspected for the ChurchApps candidate report:

- API: Node.js `>=24.0.0`, Yarn `4.15.0`; package scripts require Yarn Berry.
- B1App: Node.js `>=24.0.0`, Yarn `4.15.0`; Next.js `^16.4.6` and React `^19.2.6`.
- The API README's current local-development instructions use Node 24, `corepack enable`, `yarn install --immutable` and `yarn dev`.
- The B1App is a plausible member-facing web/PWA starting point, but it is not yet approved as NOVARA's application foundation.

These are repository observations, not a completed dependency, security or operational audit. Dependency licences, upstream adaptation requirements, tenant boundaries, export/restore and deployment costs remain open gates.

## Local build constraint
The currently available recovery desktop is 32-bit Windows with 2 GB RAM and is not a suitable primary build environment for this modern Node/Next.js stack. Do not make local installation of the full stack a prerequisite. A remote build/test route must be checked before implementation.

## Immediate next gates
1. Verify a no-cost or explicitly approved remote build/test route for a private repository.
2. Complete a focused review of the B1App integration seams and API authentication/tenant model.
3. Define synthetic-only tenant-isolation tests before any member-facing feature work.
4. Compare the cost and operational requirements of a small pilot deployment, including backups and domain.
5. Record a go/no-go decision on reuse before importing or adapting upstream code.

## Guardrails
- Do not modify upstream ChurchApps repositories.
- Do not add live personal, pastoral, financial or children's data to development fixtures.
- Do not add paid services, API keys, hosting or payment commitments without explicit approval.
- Keep NOVARA product code in this repository and preserve upstream notices for any approved reuse.
