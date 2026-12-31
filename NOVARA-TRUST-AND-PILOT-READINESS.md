# NOVARA — Trust and Pilot Readiness

**Document purpose:** A plain-language overview for prospective church partners.  
**Status:** Discussion document for an early-stage product; not a security certification, legal opinion, service-level agreement or promise that unfinished features are operational.  
**Public demonstration:** https://novara-church-digital-services.netlify.app/

## 1. What NOVARA is

NOVARA is being developed as a digital companion for churches and congregations. The initial product direction is to bring public congregation information, notices, events, service programmes, approved resources and member access into a more coherent, accessible experience.

NOVARA intends to maintain the technology platform. Each participating church should retain control of its congregation information, local policies, authorised people and day-to-day content decisions, within the agreed service arrangement and applicable law.

NOVARA is independent software. It should not be presented as an official product of any denomination or church unless a formal relationship is agreed.

## 2. What is available today

### Public demonstration — deployed

The public Netlify site is an early demonstration using fictional congregation and member information.

It lets a visitor explore sample congregation information, notices, events, programmes and resource descriptions; view a fictional member preview; and try administrator-preview controls.

Demonstration edits are stored in the current browser profile. They are not shared with a church or saved to a live NOVARA congregation database. The sample member identity and all sample records are fictional.

### Product and engineering foundations — in development

The repository contains a Next.js application, Supabase authentication and membership-workflow foundations, database migrations, and automated local security and database tests. Email-based sign-in and membership workflows have been exercised in the development environment.

These foundations are not the same as a live, operational church service. The public Netlify demonstration has not been established as a production member platform. Hosted migration state, production authorisation, end-to-end deployed membership workflows, operational support and the full privacy/security operating model still require verification before a real pilot.

### Not currently offered as live services

Do not assume that the public demonstration provides real member registration, verified membership, shared church records, operational messaging or reminders, document downloads, donations, accounting, pastoral AI, youth messaging or offline synchronisation.

The initial pilot scope is intended to be narrower: public congregation information, member access and verification, notices, events, service programmes, approved resources and essential administration. Each capability must pass its own test and readiness gate before it is offered.

## 3. Data ownership and control

NOVARA's intended operating principle is that a church controls its own congregation data and local policies, while NOVARA operates and maintains the underlying technology.

Before a pilot, the parties must document:

- which organisation is the responsible party and which party acts as operator or service provider for each processing activity;
- what data is collected, why it is needed, who can see it and how long it is retained;
- which church roles may view, create, change, export or remove records;
- how the church can obtain a usable export and how data is returned or securely deleted at the end of a service;
- how NOVARA support access is authorised, limited and recorded;
- how records and administrator access are handled when church leadership changes.

The precise legal roles, ownership wording and contractual terms must be agreed with the participating church and reviewed by a suitably qualified adviser. This document does not itself establish those terms.

## 4. Privacy and sensitive information

Church records can reveal religious affiliation and may include highly personal information. Prayer requests, pastoral conversations, assistance needs, children's information, financial records and funeral or burial information require especially careful handling.

NOVARA's design requirements are to:

- collect only information needed for a clearly explained purpose;
- make visibility and access understandable to members;
- apply stricter permissions to confidential and sensitive records;
- avoid exposing sensitive content in notification previews;
- avoid using confidential pastoral, child-protection or assistance information for advertising or general AI training;
- provide appropriate processes for access, correction, export, retention and deletion;
- use synthetic information for development and demonstration.

**Do not submit real church, member, pastoral, financial or children's information through the public demonstration.**

### South African privacy considerations

POPIA and its requirements for special personal information, children's personal information, operator arrangements, security safeguards and cross-border transfers need qualified review before a real pilot.

The current development Supabase project is recorded as hosted in São Paulo, Brazil. That is a development environment, not an approved production data-location decision. Any production use of a service outside South Africa requires a documented assessment of cross-border processing, safeguards, contracts and applicable legal requirements. No claim of POPIA compliance or legal approval is made here.

## 5. Security approach and current evidence

NOVARA's intended security model includes:

- invitation-led account access rather than unrestricted public self-registration for the controlled pilot;
- server-side authorisation for sensitive operations, not merely hiding interface controls;
- deny-by-default access and least-privilege permissions;
- separation between platform administration and congregation administration;
- verification by an authorised person other than the member being verified;
- prevention of congregation administrators granting themselves higher privileges;
- auditability for privileged actions and sensitive changes;
- protection against one congregation accessing another congregation's private records;
- secure handling of server-only credentials, backups, restoration and incident response.

The repository contains database migrations and automated local tests for access controls and membership workflows. Those tests provide useful development evidence, but they do not prove that the hosted project is correctly configured or that a deployed service has passed an independent security assessment.

**Not yet claimed:** independent penetration testing, external security certification, a production disaster-recovery exercise, a verified production backup/restore process, a completed POPIA assessment, or production tenant-isolation sign-off.

Before real users are admitted, NOVARA must verify the exact hosted migration state and privileges, deployed server-side access controls, cross-congregation isolation, authentication and invitation lifecycle, secret management, logging, backup/restore and incident procedures.

## 6. Safeguarding and church governance

Churches retain responsibility for their pastoral policies, safeguarding rules, authorised leaders and decisions. NOVARA must provide technology controls that support those policies; software cannot replace safeguarding practice or pastoral judgement.

The initial governance model requires:

- an authorised NOVARA platform custodian to appoint the first congregation administrator;
- congregation administrators to invite ordinary members and manage approved congregation activities;
- membership verification by an authorised person other than the person being verified;
- administrators not to grant themselves elevated privileges;
- NOVARA to retain narrowly controlled emergency suspension and recovery authority.

Before any youth or children's functionality is enabled, the pilot must have age-appropriate access, parental/guardian arrangements where required, authorised adult oversight, reporting and escalation routes, and restrictions on adult-to-child private communication. Youth private messaging is not part of the initial pilot.

## 7. What a controlled pilot would require

A pilot should begin only after a church has expressed interest, appointed an authorised contact and agreed the scope. The following gates must be satisfied:

1. **Scope and governance:** document the participating congregation, named decision-makers, administrator roles, intended use and excluded use cases.
2. **Privacy and legal review:** agree data responsibilities, notices/consents where required, operator terms, retention, export/deletion, children's safeguards and cross-border arrangements.
3. **Production environment:** approve hosting and data location, configure production secrets securely, and document costs, support and service dependencies.
4. **Security verification:** apply and verify migrations in the intended hosted project; test authentication, invitation and account recovery; test permissions and cross-congregation isolation using synthetic accounts; review logs and privileged access.
5. **Operational readiness:** test backups and restoration, monitoring, incident response, support contacts, data export and service exit.
6. **User acceptance:** test mobile and desktop journeys with synthetic data and authorised church representatives; resolve accessibility and usability issues.
7. **Go/no-go approval:** record the church's approval and NOVARA's readiness decision before importing or entering any real member data.

A small pilot should use the minimum necessary data, a limited group of trained users, a defined evaluation period and a clear rollback/exit plan. No particular duration, price or free-trial offer is promised in this document.

## 8. Suggested pilot success measures

A pilot should demonstrate that:

- visitors can find accurate, approved congregation information;
- authorised administrators can publish and update notices and events;
- invited members can access only the information they are entitled to see;
- unauthorised users cannot access administration or another congregation's private records;
- members can find current programmes and approved resources;
- the church can obtain and understand its data export;
- the system is usable on the mobile devices and assistive technologies used by the congregation;
- the church confirms a practical improvement over its existing communication process.

## 8A. Readiness snapshot — 31 December 2026

| Capability | Status | Evidence / limitation |
|---|---|---|
| Public fictional-data demo | **DEPLOYED** | Netlify public URL is available for exploration. |
| Visitor, member and administrator preview journeys | **BUILT** | The member and administrator screens are previews, not real authenticated roles. |
| Sample notice/event editing | **BUILT** | Changes persist in browser-local storage only; no church database is changed. |
| Next.js build and TypeScript checks | **TESTED** | Reported passing in development; this does not certify the deployed service. |
| Supabase schema, RLS and membership workflow foundations | **BUILT / LOCALLY TESTED** | Repository migrations and automated tests exist; hosted migration state and effective privileges still require verification. |
| Netlify-to-Supabase live connection | **NOT ENABLED / NOT VERIFIED** | Not required for the current fictional-data demonstration. |
| Deployed invitation, sign-in and membership lifecycle | **NOT PILOT-VERIFIED** | Development flows exist; deployed end-to-end behaviour and email delivery are not established. |
| Production cross-congregation isolation | **NOT VERIFIED** | Must pass tests against the intended hosted environment before real data is accepted. |
| Independent security assessment | **NOT COMPLETED / NOT CLAIMED** | No external penetration test or certification is claimed. |
| POPIA legal assessment and customer agreements | **NOT COMPLETED** | Qualified review and written terms are required before live processing. |
| Safeguarding operational procedures | **NOT PILOT-READY** | Church-specific responsibilities, reporting and escalation must be agreed. |
| Mobile device testing | **NOT VERIFIED** | Responsive layouts exist; actual Android/iOS device results have not been recorded. |
| Backup restoration and incident rehearsal | **NOT VERIFIED FOR PILOT** | Evidence and practical exercises are required. |
| Real congregation pilot | **NOT READY** | Do not use the public demo for real operations or member data. |

## 9. What NOVARA will not promise prematurely

NOVARA will not describe a feature as ready simply because it appears in a demonstration or exists in source code. Status will be distinguished as **planned, built, locally tested, deployed, production-verified or pilot-ready**.

The public demonstration is suitable for an introductory discussion. It is not suitable for real church operations, real member records or confidential information.

## 10. Questions for an introductory church conversation

A first discussion can establish:

- How does the church currently share notices, events, service programmes and visitor information?
- Which tasks are difficult because information is spread across messaging groups, spreadsheets, paper or separate tools?
- Who should control congregation information and approve access?
- What privacy, safeguarding, language, accessibility and governance requirements are essential?
- What small, low-risk outcome would make a future pilot worthwhile?

**NOVARA's position:** listen first, agree a realistic scope, demonstrate only what exists, and invite a pilot only when the relevant technical, privacy, safeguarding and operational gates have been met.
