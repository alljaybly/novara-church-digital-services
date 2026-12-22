# Initial Domain Model

This is a conceptual model, not a final database schema.

## Platform and governance
- **PlatformTenant:** NOVARA customer account and subscription relationship.
- **Denomination:** configurable church tradition or organisational family.
- **GovernanceUnit:** configurable region, diocese, district, sector or equivalent.
- **Congregation:** local church community and data boundary.
- **CongregationLocation:** one congregation's physical locations or meeting places.

## People and access
- **Person:** a human identity, with minimal shared identity attributes.
- **Account:** authentication identity and sign-in status.
- **CongregationMembership:** relationship between a person and congregation.
- **Role:** named role within a defined scope.
- **Permission:** an action allowed on a resource.
- **VerificationRecord:** authorised confirmation of membership.
- **ConsentRecord:** purpose-specific consent and withdrawal history.

A person may have relationships with more than one congregation, but that must not automatically grant access to the other congregation's private records.

## Content and communication
- **PublicPage**
- **Notice**
- **Event**
- **ServiceProgramme**
- **Resource**
- **MediaAsset**
- **NotificationPreference**
- **DeliveryAttempt**

## Governance and audit
- **PolicySet:** denomination or congregation-specific policy configuration.
- **AuditEvent:** actor, action, resource, scope, timestamp and outcome.
- **SupportCase:** NOVARA service support, separated from pastoral care records.

## Future domains
- VisitingLetter and TransferRequest.
- AssistanceRequest.
- YouthGroup and SafeguardingReport.
- OutreachCampaign and FollowUp.
- BusinessListing and EmploymentProfile.
- DonationInstruction and PaymentProviderReference.
- BurialSociety, Contribution, EligibilityRule and BenefitCase.
- AIKnowledgeSource, SourceApproval and AIInteractionAudit.

## Design rules
- Every record has an owner and scope.
- Scope and permission checks are enforced server-side.
- Financial transactions use immutable ledger-style records or provider references; do not rely on editable totals.
- Sensitive domains have separate permissions and audit requirements.
- Cross-congregation operations are explicit workflows, not unrestricted database joins.
