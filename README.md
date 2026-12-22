# NOVARA — Foundation Starter

**Status:** Foundation planning scaffold — not a running application.

NOVARA is an independent, subscription-based digital services platform for churches. This starter keeps NOVARA's product identity, architecture decisions, requirements and delivery plan separate from any upstream foundation such as ChurchApps/B1.

## First product
**NOVARA Congregation Connect — Pilot Edition**

Initial pilot capabilities:
1. Public congregation profile and website.
2. Member registration, verification and sign-in.
3. Member profiles and role-based permissions.
4. Congregation noticeboard.
5. Events and opt-in reminders (no booking/RSVP in the initial release).
6. Digital service programmes.
7. Basic church resource library.
8. Essential congregation administration.

## Important boundaries
- This is not a rebranded copy of ChurchApps.
- No upstream repository is modified by this scaffold.
- ChurchApps/B1 remains a candidate foundation pending the validation gates in `docs/FOUNDATION-DECISIONS.md`.
- No live personal, pastoral, financial or children's data belongs in development fixtures.
- No paid hosting, API, or vendor commitment is assumed.

## Documents
- `docs/PRODUCT-SCOPE.md` — first pilot scope and exclusions.
- `docs/FOUNDATION-DECISIONS.md` — current decisions and validation gates.
- `docs/SECURITY-AND-PRIVACY.md` — security, privacy and safeguarding requirements.
- `docs/DELIVERY-ROADMAP.md` — practical build sequence.
- `architecture/DOMAIN-MODEL.md` — initial domain model.
- `architecture/SYSTEM-BOUNDARIES.md` — proposed system boundaries.

## Proposed repository strategy
Keep NOVARA-owned work in its own repository. Integrate reusable upstream components only after licence, dependency, security and operational checks. Preserve upstream copyright and licence notices. Track all adaptations and upstream versions.

## Next engineering gate
Create a minimal NOVARA-owned application shell only after the foundation checks are satisfied:
- supported runtime and build pipeline verified;
- tenant isolation tests designed;
- authentication and permission boundaries defined;
- deployment, backup and restore plan costed;
- first pilot congregation and its authorised contacts identified.

Do not deploy this scaffold as a production service.
