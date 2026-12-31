# NOVARA Customer Demonstration — Implementation Report

## Summary

Updated the existing NOVARA home-page demonstration into a cohesive fictional congregation companion for a leader-led product walkthrough. The visitor, sample member and administrator-preview journeys are labelled separately, and the screen explains which data is browser-only versus handled by the existing authenticated account routes.

All congregation names, people, notices, events, membership examples and illustrative counts shown in the demo are fictional. No hosted Supabase connection, migration, deployment, account creation or real-member data was used.

## Implemented journeys

### Visitor

- Explore the Central Congregation welcome page and community highlights.
- Browse, search and open congregation notices.
- Review upcoming worship, study and community events.
- Browse sample service programmes, music notes and study resources.
- See helpful empty states when a list has no entries or a search has no match.

### Sample member

- Switch to a clearly labelled, fictional Alex Morgan member preview.
- Browse the same congregation notices, events and sample resources.
- View the fictional sample membership profile.
- Follow links to the separate secure sign-in and membership-account routes.
- The preview itself does not sign anyone in or reveal real membership information.

### Administrator preview

- Review the fictional congregation overview and illustrative people/activity counts.
- Add and remove sample notices, events and resource listings.
- Restore the original sample content.
- See explicit status for successful local saves and storage failures.
- Administrator-preview controls are available for demonstration only and do not grant permissions or change server data.

## Data and persistence boundaries

- Demo content is fictional and stored in the current browser's `localStorage`; it is not database-backed and is not sent to a server. It remains in that browser profile until removed or browser storage is cleared.
- If browser storage is unavailable or unreadable, the UI reports that edits are only in the current page and will not be persisted.
- Demo resources are descriptive sample listings only; no downloadable files are attached.
- The existing `/sign-in` route uses invite-only Supabase Auth when the local Supabase configuration and service are available. `/account` uses the authenticated server-side membership workflow. Those routes are distinct from the demo preview and require an appropriately configured local backend and invited account. No live sign-in, email delivery or database operation was tested as part of this work.
- No authentication, membership, role or database security controls were removed or replaced.

## Responsive and usability improvements

- Retained NOVARA's existing visual language and responsive layouts.
- Made visitor/member/admin-preview navigation explicit and added direct secure sign-in/account links.
- Added accessible labels, focus styling, required form fields, disabled loading-state controls and live save-status feedback.
- Added contextual empty states and clear local-only/error messaging.

## Verification performed

- `yarn typecheck` — passed.
- `yarn build` — passed; the home page was statically generated.
- Started the production build locally with `yarn start --hostname 127.0.0.1` and requested `http://127.0.0.1:3000/`. The response contained the visitor, sample member and administrator-preview labels and sample event content.
- No hosted service, database migration, authentication email or end-to-end browser automation was used.

## Start the demonstration

From the repository root, run:

```sh
yarn dev
```

Open `http://localhost:3000/`. Use **Explore preview** to switch between Visitor, Sample member and Administrator preview. Secure sign-in and membership routes are available separately at `/sign-in` and `/account` when local Supabase configuration is present.
