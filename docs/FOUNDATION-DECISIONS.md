# Foundation Decisions and Validation Gates

**Decision status:** Proposed baseline for the NOVARA pilot. These decisions can be revised deliberately; they must not be silently assumed to be implemented.

## Confirmed product/business direction
- NOVARA is an independent technology business.
- Churches subscribe to use the service.
- NOVARA maintains the technology; each church controls its own data and local policies.
- Churches must be able to export their data when leaving.
- Start with one congregation, prove value, then expand.
- Initial denomination focus: New Apostolic and Catholic churches; architecture must support other denominations.
- Build mobile-friendly web/PWA first; consider native mobile apps later.
- Prefer open-source and low-cost components; avoid unnecessary paid APIs and services.

## Candidate foundation
ChurchApps/B1 is the preferred candidate for reuse, not yet an unconditional adoption.

Inspected repositories:
- ChurchApps/Api
- ChurchApps/B1Admin
- ChurchApps/B1App
- ChurchApps/Packages
- ChurchApps/B1Mobile

The five main repositories inspected were MIT-licensed. This does not settle the licensing of every dependency, content item, hosted service or integration.

The current API README describes a modular monolith, Node 24+, Yarn 4.15 and SQLite storage, with a separate church database file and a shared directory. Older architecture descriptions may be out of date.

## Required validation before production
1. **Licence:** preserve MIT notices; inventory dependency licences and content rights.
2. **Runtime:** verify exact Node/Yarn requirements from package manifests and CI workflows.
3. **Tenant isolation:** test all API routes, jobs, exports, media, logs and administrative paths for cross-church leakage.
4. **Identity:** understand shared identity and church assignment behaviour; define NOVARA account lifecycle.
5. **Permissions:** test least privilege, role changes, administrator succession and support access.
6. **Data portability:** prove export of records, attachments, media, relationships and metadata in a documented format.
7. **Backup/recovery:** test restore, integrity checks, off-host copies and recovery objectives.
8. **Offline:** define which approved resources can be cached, for how long, and how revocation/deletion works.
9. **Hosting:** compare realistic monthly cost, backup cost, bandwidth, storage, domain and support.
10. **Legal/safeguarding:** obtain appropriate South African POPIA, children's privacy, copyright, payments and burial-society review before enabling relevant modules.

## Architecture decisions
- Keep NOVARA's product-specific code and configuration in a NOVARA-owned repository.
- Do not modify upstream repositories directly.
- Track upstream versions and changes.
- Keep church-specific data separated and enforce authorisation on the server.
- Treat cross-congregation sharing as explicit, permissioned data exchange, never implicit access.
- Do not place confidential pastoral, child or assistance records in general-purpose AI retrieval.
- AI must identify whether an answer comes from approved church material, scripture, a named theological source or generated synthesis.

## Deployment constraint
The currently available 32-bit, 2GB desktop is not a suitable primary build or production host for the modern stack. Use it for lightweight review, administration and backups. Do not require Docker or a full modern development environment on it.
