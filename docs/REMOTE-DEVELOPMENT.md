# Remote Development — GitHub Codespaces

## Purpose

Use a browser-based Linux development environment because the available local desktop is not suitable for building the modern Node.js application stack.

## Current setup

- Codespace branch: `pilot-readiness`
- Development runtime: Node.js 24 (matches the currently inspected B1App/API runtime requirement)
- Corepack: enabled after container creation
- No application framework, production service, paid API, or hosting provider is configured by this setup.

## Before creating a Codespace

1. Sign in to the GitHub account that owns this private repository.
2. Open the repository and select branch `pilot-readiness`.
3. Open **Settings → Billing and licensing → Usage** (the exact menu wording may vary).
4. Check the Codespaces allowance, current usage, payment method status, and spending limit.
5. Do not add a payment method or raise a spending limit just to continue this project. If the included allowance is exhausted, stop and wait for the next reset or choose another no-cost route.

GitHub currently documents 120 core-hours and 15 GB-month of Codespaces storage for personal Free accounts. These are quotas, not a promise of unlimited use. A running Codespace consumes compute; storage can continue to count while it exists. Stop or delete the Codespace when finished.

## Create the development environment

1. Open the repository: https://github.com/alljaybly/novara-church-digital-services
2. Switch to `pilot-readiness`.
3. Select **Code → Codespaces → Create codespace on pilot-readiness**.
4. If GitHub offers machine choices, choose the smallest suitable machine.
5. Wait for the browser editor to finish starting.
6. In its terminal, run:

   ```bash
   node --version
   corepack --version
   ```

   Node should report version 24.x. Corepack should respond with its version.

7. When finished, use **Codespaces → Stop codespace**. Do not leave it running.

## Important boundaries

- This is a development shell only. It does not deploy NOVARA or make the app publicly available.
- Do not put real member details, pastoral requests, children's information, passwords, API keys, or financial records into the Codespace.
- Do not enable paid services, add billing details, or approve unexpected charges.
- Do not import upstream ChurchApps code until the reuse decision and required checks are complete.

## Next technical gate

Once the environment starts successfully, inspect the candidate B1App integration points and create a small synthetic-only proof of concept. No live congregation data is required.
