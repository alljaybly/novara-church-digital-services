# Security, Privacy and Safeguarding Baseline

This is a product requirements document, not a legal compliance certificate.

## Data separation and access
- Every congregation-owned record must have a clear tenant boundary.
- Server-side authorisation is mandatory for every read, write, export and background job.
- Default access is deny; grant only the minimum permissions needed.
- Cross-congregation sharing requires an explicit purpose, authorised sender, recipient scope and audit record.
- NOVARA support access must be limited, time-bound where possible, justified and logged.
- Leadership succession must preserve records while safely revoking former access.

## Sensitive information
Treat religious affiliation, pastoral conversations, prayer requests, assistance needs, children's data, financial information and funeral/burial records as sensitive.
- Collect only what is necessary.
- Explain purpose and visibility before collection.
- Give members controls over profile visibility.
- Restrict confidential requests to specifically authorised workers.
- Do not expose sensitive content in notification previews or lock screens.
- Do not use sensitive records for advertising or general AI training.

## Children and youth
Before enabling youth features:
- Define age-appropriate experiences.
- Establish parental/guardian consent and visibility rules where required.
- Restrict adult-to-child private messaging.
- Provide reporting and escalation routes.
- Require authorised adult oversight.
- Apply stricter permissions to photos, contact details and location information.

## AI controls
- Use permission-aware retrieval.
- Exclude confidential pastoral, child-protection and assistance records by default.
- Cite or identify approved source material where possible.
- Distinguish official church policy from scripture, theological commentary and model-generated explanation.
- Do not represent AI output as pastoral authority or an official church ruling.
- Provide human escalation for sensitive or high-impact requests.

## Operational controls
- Secure authentication and session management.
- Encryption in transit and appropriate encryption at rest.
- Audit logs for privileged access and sensitive changes.
- Tested backups and restoration.
- Retention, correction, export and deletion workflows.
- Incident response and breach notification procedures.
- Secure development and dependency update process.

## South African review
Obtain qualified review of POPIA obligations, special personal information, children's information, operator agreements, cross-border processing and any applicable sector-specific requirements before live deployment.
