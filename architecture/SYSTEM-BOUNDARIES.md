# Proposed System Boundaries

## 1. NOVARA product layer
Owns:
- Brand and product experience.
- Subscription/customer lifecycle.
- Tenant provisioning and configuration.
- Support workflows.
- NOVARA-specific modules.
- Integration governance and product analytics with privacy controls.

## 2. Church governance configuration
Owns:
- Denomination profiles.
- Hierarchy and organisational terminology.
- Doctrine and policy references.
- Congregation-specific rules.
- Delegated administrative scopes.

This layer configures different church structures; it must not assume every denomination uses the same hierarchy or terminology.

## 3. Congregation data boundary
Owns:
- Local members and membership relationships.
- Local roles and permissions.
- Notices, events and programmes.
- Approved resources.
- Local administrative records.

A congregation controls its own data and local policies, subject to applicable law and agreed platform operations.

## 4. Reusable application foundation
Potentially supplied by validated ChurchApps/B1 components:
- API modules.
- Administration UI.
- Member-facing web/PWA.
- Shared packages.

NOVARA must maintain an adaptation register and keep upstream notices and licences intact.

## 5. External services
Possible providers:
- Hosting and object storage.
- Email and push notifications.
- Payment providers.
- Monitoring and error reporting.
- AI inference and retrieval services.

Every provider requires a cost, privacy, security, portability and exit review. No provider is assumed selected.

## 6. Trust boundaries
- Browser/mobile client to API.
- One congregation to another.
- Congregation to denomination-level administration.
- NOVARA support staff to customer data.
- AI retrieval to source repositories.
- Platform to payment and messaging providers.

Every boundary requires explicit authentication, authorisation, logging and data-minimisation rules.
