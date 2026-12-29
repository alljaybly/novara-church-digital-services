export function invitationErrorMessage(reason: string | undefined) {
  if (reason === "missing") return "The invitation link is missing or expired. Ask the administrator to send a new one.";
  if (reason === "unavailable") return "NOVARA could not verify this invitation right now. Please try again.";
  if (reason === "expired_invitation") return "This invitation has expired. Ask the congregation administrator to send a new one.";
  if (reason === "email_mismatch") return "Sign in with the email address that received this invitation.";
  if (reason === "invitation_already_used") return "This invitation has already been accepted.";
  if (reason === "membership_already_exists") return "A membership already exists for this congregation. Contact its administrator if you need help.";
  if (reason === "identity_unavailable") return "This NOVARA identity cannot accept the invitation. Contact support.";
  if (reason === "congregation_unavailable") return "This congregation is not currently accepting memberships.";
  return "This invitation is invalid or has been cancelled. Ask the administrator for a new invitation.";
}

export function workflowNotice(kind: string | undefined, context: "membership" | "invitation" = "membership") {
  if (kind === "invitation_accepted") return "Invitation accepted. Your membership is pending approval by an authorised verifier.";
  if (kind === "approved") return "Membership approved. The member can now access their congregation membership information.";
  if (kind === "denied" && context === "invitation") return "The invitation could not be cancelled. It may already be claimed, expired or outside your authority.";
  if (kind === "denied") return "That membership could not be approved. It may have changed or you may not be authorised.";
  if (kind === "cancelled") return "The invitation was cancelled. Its link can no longer be accepted.";
  if (kind === "invalid") return "The invitation identifier was invalid.";
  return "";
}

export function custodianNotice(result: string | undefined) {
  if (result === "appointed") return "The first congregation administrator has been appointed and the action was audited.";
  if (result === "denied") return "The appointment was denied. Check custodian authority, target membership and congregation state.";
  if (result === "invalid") return "The selected appointment details were invalid.";
  return "";
}
export function verificationError(error: string | undefined) {
  if (error === "denied") return "You are not authorised to verify that membership, or it is no longer pending.";
  if (error === "invalid") return "The selected membership identifier was invalid.";
  return "";
}
