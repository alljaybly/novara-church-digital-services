# Data Foundation — Tenant-Scoped Prototype

**Status:** Development prototype and automated tests only. Not approved for live congregation data or production deployment.

## Why this increment exists

The current web demonstration stores changes in browser-side React state. This prototype introduces a small server-side data module and tests the most important boundary before any UI or authentication integration: a congregation must not be able to read, update or delete another congregation's notices.

## Current implementation

- Uses Node.js 24's built-in `node:sqlite` module; no additional package or hosted database is required.
- Defines a `tenants` table and a `notices` table with a foreign-key owner relationship.
- Requires a tenant identifier for every notice list, update and delete operation.
- Scopes reads, updates and deletes in SQL with both the record identifier and tenant identifier.
- Uses prepared statements and bound values.
- Includes tests for cross-tenant list, update and delete attempts, malformed tenant context, SQL-injection-shaped identifiers, and persistence after closing/reopening a file-backed database.

## Critical security limitation

The tenant identifier passed to these functions is **not authentication**. In a real application it must be derived on the server from a verified session and an authorised membership/role assignment. Never accept a tenant identifier from a browser request as proof of access.

No API route currently exposes this prototype. Do not connect it to the demonstration UI or use real member, pastoral, financial, children's or other sensitive information.

## Why SQLite is provisional

Node's built-in SQLite API is at release-candidate stability in the Node 24 line. This prototype is useful for low-cost development and testing, but it is not a permanent production database decision.

Before production selection, compare:
- operational cost and persistent storage;
- backup, restore and disaster recovery;
- concurrency and expected pilot scale;
- encryption and access controls;
- migration and export portability;
- hosting region, POPIA/operator terms and cross-border processing;
- a clear exit path that avoids provider lock-in.

Supabase Auth is selected for the synthetic development project only. A production database and hosting provider, production identity-provider use, and data-residency location remain unapproved until this review is complete. No paid plan or live-data migration is authorised by this prototype.

## Run the tests

```bash
corepack yarn@4.15.0 test:tenant-isolation
```

The tests use temporary local databases and synthetic data only.
