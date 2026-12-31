# NOVARA — Netlify Deployment Preparation

## Prepared result

This repository has been prepared for deployment to Netlify as a server-capable Next.js application. No deployment, GitHub connection, hosted Supabase change, migration, commit, or push was performed.

## Current configuration

- Next.js: 16.4.6
- React: 19.2.6
- Package manager: Yarn 4.15.0
- Node engine: 24 or newer
- Existing build script: `yarn build`
- Existing start script: `yarn start`
- Existing Next configuration: `poweredByHeader: false`
- Package linker: Yarn node-modules

The project uses the Next.js App Router, server components, route handlers, server actions, cookies, and proxy middleware-style request handling. It is therefore not a static-only export and must use Netlify's server-capable Next.js support rather than `output: "export"`.

## Netlify configuration added

The repository root now contains `netlify.toml` with:

- Build command: `corepack yarn build`
- Publish directory: `.next`
- Node.js version: 24

Netlify's supported modern Next.js deployment method uses the OpenNext-based Netlify Next.js adapter, automatically provisioned from its native Next.js integration. The configuration intentionally does not pin or vendor the adapter package. It also does not add a custom redirect file or rewrite rules, because Netlify's Next.js adapter handles App Router routes and server capabilities.

No static export setting was added to `next.config.mjs`, preserving server-side routes and authentication behavior.

## Environment variables

Configure these values in the Netlify site environment settings for each Netlify deployment context as appropriate. Do not commit values.

### Public Supabase configuration

- `NEXT_PUBLIC_SUPABASE_URL`
  - The Supabase project URL.
  - Required for browser authentication, server authentication, proxy cookie handling, and the Supabase health route.
- `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
  - The Supabase publishable/anon key for the intended hosted project.
  - Required for browser and server authentication.
  - This value is public and must still be restricted through Supabase policies and server-side authorization.

### Server-only Supabase configuration

- `SUPABASE_SERVICE_ROLE_KEY`
  - Server-only credential for invited-account administration and server-side feature-suggestion persistence.
  - It must remain a Netlify secret environment variable.
  - It must never be placed in a `NEXT_PUBLIC_*` variable or committed to a repository.
  - It is optional for the public demonstration to build and run, but authenticated invitation actions and the persisted roadmap-suggestion route will remain unavailable or fail closed where it is absent.

The repository now includes `.env.example` containing variable names only, with no secret or project values.

## Supabase and authentication follow-up

Before enabling real hosted sign-in or invitations, configure the intended hosted Supabase project outside this repository and then:

1. Set the three Netlify environment variables above.
2. Add the final Netlify site origin and its `/auth/callback` URL to the hosted Supabase Auth redirect allowlist.
3. Confirm the deployed callback URL uses HTTPS.
4. Use the existing invitation-only and server-side authorization flows.

No hosted Supabase configuration or redirect setting was changed during this preparation.

The authenticated code paths are preserved. `/sign-in` uses Supabase magic links with `/auth/callback`, the callback route exchanges the code server-side, and server actions continue to verify the authenticated user before authorization-sensitive RPC calls. The existing cookie handling and proxy behavior remain intact.

## Demonstration boundaries preserved

- The visitor, sample member, and administrator-preview journeys remain browser demos.
- Administrator-preview edits continue to use browser `localStorage`, with the existing fallback behavior.
- These demo journeys do not grant administrator permissions and do not represent database-backed notices, events, or resources.
- The public roadmap form has an existing server-side Supabase submission route, but it depends on hosted configuration and migration state.
- The repository's Supabase migrations are not being applied and no hosted database is being modified.
- No live personal, pastoral, financial, safeguarding, or children's data should be added to the hosted environment.

## Security and server-side behavior preserved

- No authentication check, middleware/proxy behavior, authorization RPC, RLS policy, or server-action verification was removed or weakened.
- The Supabase service-role key remains server-only and is not referenced by browser code.
- Public routes and the authenticated account routes remain separate.
- Server routes continue to validate origin, content type, body limits, and request constraints where implemented.
- The service-role credential must not be exposed in build logs, client bundles, example files, or documentation values.

## Deployment checklist for user approval

1. Review `netlify.toml` and `.env.example`.
2. Create or open the Netlify site without connecting it to GitHub yet.
3. Set `NEXT_PUBLIC_SUPABASE_URL`.
4. Set `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`.
5. Set `SUPABASE_SERVICE_ROLE_KEY` only if the server-side invitation and roadmap persistence features are intentionally enabled.
6. Configure hosted Supabase Auth redirect URLs for the approved Netlify origin.
7. Connect or deploy only after the user approves the repository and hosted-service changes.

This preparation does not connect Netlify to GitHub and does not deploy a site.

## Verification

The configured build command was run locally with `corepack yarn build`. Next.js compiled successfully, TypeScript completed, and static and dynamic App Router routes were generated. The build used the existing local `.env.local` configuration and did not contact or modify a hosted database.
