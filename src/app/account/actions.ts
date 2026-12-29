"use server";

import { createClient } from "@supabase/supabase-js";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";

import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getVerifiedUser } from "@/server/verified-user.mjs";
import { buildInvitationCallbackUrl, isInvitationToken, magicLinkOptions } from "@/server/invitation-link.mjs";
import { sendSupabaseAdminInvitation } from "@/server/supabase-admin-invitations";

export type WorkflowActionState = {
  kind: "idle" | "success" | "error";
  message: string;
};

const idleState: WorkflowActionState = { kind: "idle", message: "" };

async function verifiedClient() {
  const supabase = await createSupabaseServerClient();
  const user = await getVerifiedUser(supabase);
  return user ? { supabase, user } : null;
}

async function sameOrigin() {
  const requestHeaders = await headers();
  const origin = requestHeaders.get("origin");
  const host = requestHeaders.get("host");
  if (!origin || !host) throw new Error("Unable to establish a safe invitation link.");
  const parsed = new URL(origin);
  const localHost = parsed.hostname === "localhost" || parsed.hostname === "127.0.0.1";
  if (parsed.host !== host || (parsed.protocol !== "https:" && !localHost)) {
    throw new Error("Unable to establish a safe invitation link.");
  }
  return parsed.origin;
}

export async function inviteOrdinaryMember(
  _previous: WorkflowActionState,
  formData: FormData
): Promise<WorkflowActionState> {
  const congregationId = String(formData.get("congregationId") ?? "");
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  if (!congregationId || email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { kind: "error", message: "Enter a valid email address." };
  }

  let cancelCreatedInvitation: (() => Promise<void>) | null = null;
  try {
    const session = await verifiedClient();
    if (!session) return { kind: "error", message: "Sign in again before inviting a member." };
    const { data, error } = await session.supabase.rpc("novara_create_member_invitation", {
      p_congregation_id: congregationId,
      p_email: email,
    });
    if (error) {
      return { kind: "error", message: "You are not authorised to invite members to this congregation, or the congregation is unavailable." };
    }
    const invitation = data as { ok?: boolean; invitation_id?: string; token?: string } | null;
    if (!invitation?.ok || !invitation.invitation_id || !invitation.token) {
      return { kind: "error", message: "NOVARA could not create the invitation. Try again or contact support." };
    }
    cancelCreatedInvitation = async () => {
      await session.supabase.rpc("novara_cancel_member_invitation", { p_invitation_id: invitation.invitation_id! });
    };

    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
    if (!url || !key) {
      await cancelCreatedInvitation();
      cancelCreatedInvitation = null;
      return { kind: "error", message: "Invitation email is unavailable because authentication is not configured." };
    }

    const callbackUrl = buildInvitationCallbackUrl(await sameOrigin(), invitation.token);
    const adminInvite = await sendSupabaseAdminInvitation(email, callbackUrl);
    if (adminInvite.sent) {
      return { kind: "success", message: `A NOVARA invitation and account setup link were requested for ${email}. The invitation expires in seven days; membership still requires independent verification.` };
    }

    const mailClient = createClient(url, key, {
      auth: { autoRefreshToken: false, persistSession: false, detectSessionInUrl: false },
    });
    const { error: mailError } = await mailClient.auth.signInWithOtp({
      email,
      options: magicLinkOptions(callbackUrl),
    });
    if (mailError) {
      await cancelCreatedInvitation();
      cancelCreatedInvitation = null;
      return {
        kind: "error",
        message: adminInvite.configured
          ? "NOVARA could not send the invitation. The invitation was cancelled; check Auth email delivery and try again."
          : "NOVARA could not send a sign-in link to an existing account. New account invitations require the server-only SUPABASE_SERVICE_ROLE_KEY configuration; the invitation was cancelled.",
      };
    }

    return { kind: "success", message: `A NOVARA invitation and sign-in link were requested for ${email}. The invitation expires in seven days; membership still requires independent verification.` };
  } catch {
    if (cancelCreatedInvitation) {
      try { await cancelCreatedInvitation(); } catch { /* the database keeps the action denied */ }
    }
    return { kind: "error", message: "NOVARA could not send the invitation. Check the connection and try again." };
  }
}

export async function acceptMemberInvitation() {
  const cookieStore = await cookies();
  const token = cookieStore.get("novara_invitation_claim")?.value;
  if (!isInvitationToken(token)) {
    redirect("/invite/accept?error=missing");
  }

  try {
    const session = await verifiedClient();
    if (!session) redirect("/sign-in");
    const { data, error } = await session.supabase.rpc("novara_claim_member_invitation", { p_token: token });
    if (error) redirect("/invite/accept?error=unavailable");
    const result = data as { ok?: boolean; reason?: string } | null;
    if (!result?.ok) {
      const safeReason = ["expired_invitation", "email_mismatch", "invitation_already_used", "membership_already_exists", "identity_unavailable", "congregation_unavailable"].includes(result?.reason ?? "")
        ? result?.reason
        : "invalid_invitation";
      redirect(`/invite/accept?error=${safeReason}`);
    }
    cookieStore.delete("novara_invitation_claim");
    redirect("/account?notice=invitation_accepted");
  } catch (error) {
    if (error && typeof error === "object" && "digest" in error) throw error;
    redirect("/invite/accept?error=unavailable");
  }
}

export async function verifyPendingMembership(formData: FormData) {
  const membershipId = String(formData.get("membershipId") ?? "");
  if (!/^[0-9a-f-]{36}$/i.test(membershipId)) redirect("/account?verify=invalid");
  const session = await verifiedClient();
  if (!session) redirect("/sign-in");
  const { error } = await session.supabase.rpc("novara_verify_pending_membership", {
    p_membership_id: membershipId,
  });
  if (error) redirect("/account?verify=denied");
  redirect("/account?verify=approved");
}

export async function cancelMemberInvitation(formData: FormData) {
  const invitationId = String(formData.get("invitationId") ?? "");
  if (!/^[0-9a-f-]{36}$/i.test(invitationId)) redirect("/account?invitation=invalid");
  const session = await verifiedClient();
  if (!session) redirect("/sign-in");
  const { error } = await session.supabase.rpc("novara_cancel_member_invitation", {
    p_invitation_id: invitationId,
  });
  if (error) redirect("/account?invitation=denied");
  redirect("/account?invitation=cancelled");
}

export async function appointFirstAdministrator(formData: FormData) {
  const membershipId = String(formData.get("membershipId") ?? "");
  const congregationId = String(formData.get("congregationId") ?? "");
  if (!/^[0-9a-f-]{36}$/i.test(membershipId) || !/^[0-9a-f-]{36}$/i.test(congregationId)) {
    redirect("/account/custodian?result=invalid");
  }
  const session = await verifiedClient();
  if (!session) redirect("/sign-in");
  const { error } = await session.supabase.rpc("novara_appoint_first_congregation_admin", {
    p_congregation_id: congregationId,
    p_membership_id: membershipId,
  });
  if (error) redirect("/account/custodian?result=denied");
  redirect("/account/custodian?result=appointed");
}

export async function createCongregation(formData: FormData) {
  const tenantId = String(formData.get("tenantId") ?? "");
  const governanceUnitId = String(formData.get("governanceUnitId") ?? "");
  const name = String(formData.get("name") ?? "").trim();
  if (!/^[0-9a-f-]{36}$/i.test(tenantId)
      || (governanceUnitId && !/^[0-9a-f-]{36}$/i.test(governanceUnitId))
      || name.length < 1 || name.length > 160) {
    redirect("/account/custodian/congregations?result=invalid");
  }
  const session = await verifiedClient();
  if (!session) redirect("/sign-in");
  const { error } = await session.supabase.rpc("novara_create_congregation", {
    p_tenant_id: tenantId,
    p_name: name,
    p_governance_unit_id: governanceUnitId || null,
  });
  if (error) {
    const result = error.code === "23505" ? "duplicate" : "denied";
    redirect(`/account/custodian/congregations?result=${result}`);
  }
  redirect("/account/custodian/congregations?result=created");
}
