import Link from "next/link";
import { redirect } from "next/navigation";

import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getCurrentAuthenticatedUser } from "@/lib/supabase/current-user";
import { verificationError, workflowNotice } from "@/lib/membership-messages";
import { cancelMemberInvitation, verifyPendingMembership } from "./actions";
import { InvitationForm } from "./invitation-form";

type MembershipRow = {
  id: string;
  status: "pending" | "active" | "suspended" | "revoked";
  congregation_id: string;
  verified_at: string | null;
  novara_congregations: { name: string; status: string } | null;
};
type CongregationScope = { congregation_id: string; congregation_name: string };
type PendingMember = { membership_id: string; member_email: string | null; display_name: string | null; created_at: string };
type IssuedInvitation = { invitation_id: string; congregation_id: string; email: string; created_at: string; expires_at: string };

function statusLabel(status: MembershipRow["status"]) {
  if (status === "active") return "Active";
  if (status === "pending") return "Awaiting verification";
  if (status === "suspended") return "Suspended";
  return "Revoked";
}

export default async function AccountPage({ searchParams }: { searchParams: Promise<{ notice?: string; verify?: string; invitation?: string }> }) {
  const user = await getCurrentAuthenticatedUser();
  if (!user) redirect("/sign-in");

  const { notice, verify, invitation } = await searchParams;
  const supabase = await createSupabaseServerClient();
  const { data: identity, error: identityError } = await supabase
    .from("novara_identities")
    .select("id, email")
    .maybeSingle();

  if (identityError) {
    return <main className="novara-app membership-page"><section className="membership-shell"><p className="membership-eyebrow">YOUR NOVARA ACCOUNT</p><h1 className="membership-title">Account information unavailable</h1><p role="status">NOVARA could not load your membership information. The database workflow requires isolated setup and verification before use.</p></section></main>;
  }

  let memberships: MembershipRow[] = [];
  let adminScopes: CongregationScope[] = [];
  let verifierScopes: CongregationScope[] = [];
  let membershipLoadError = false;
  let workflowLoadError = false;
  if (identity) {
    const [membershipsResult, adminResult, verifierResult] = await Promise.all([
      supabase.from("novara_memberships")
        .select("id, status, congregation_id, verified_at, novara_congregations(name, status)")
        .order("created_at", { ascending: false }),
      supabase.rpc("novara_my_admin_congregations"),
      supabase.rpc("novara_my_verifier_congregations"),
    ]);
    memberships = (membershipsResult.data ?? []) as unknown as MembershipRow[];
    adminScopes = (adminResult.data ?? []) as unknown as CongregationScope[];
    verifierScopes = (verifierResult.data ?? []) as unknown as CongregationScope[];
    membershipLoadError = Boolean(membershipsResult.error);
    workflowLoadError = Boolean(adminResult.error || verifierResult.error);
  }

  const pendingByScope = await Promise.all(verifierScopes.map(async (scope) => {
    const { data, error } = await supabase.rpc("novara_list_pending_memberships", {
      p_congregation_id: scope.congregation_id,
    });
    return { scope, members: (data ?? []) as unknown as PendingMember[], error };
  }));

  const invitationsByScope = await Promise.all(adminScopes.map(async (scope) => {
    const { data, error } = await supabase.rpc("novara_list_issued_invitations", {
      p_congregation_id: scope.congregation_id,
    });
    return { scope, invitations: (data ?? []) as unknown as IssuedInvitation[], error };
  }));

  const custodianCheck = identity ? await supabase.rpc("novara_list_first_admin_options") : { data: null, error: null };
  const canUseCustodianTools = identity && !custodianCheck.error;

  return (
    <main className="novara-app membership-page">
      <header className="membership-header">
        <Link className="app-brand" href="/"><span className="app-brand-mark">N</span><span>NOVARA <small>MEMBERSHIP</small></span></Link>
        <span className="membership-signed-in">Signed in as {user.email || "verified NOVARA user"}</span>
      </header>
      <section className="membership-shell">
        <p className="membership-eyebrow">YOUR NOVARA ACCOUNT</p>
        <h1 className="membership-title">Memberships and invitations</h1>
        {notice && <p className="membership-notice success" role="status">{workflowNotice(notice)}</p>}
        {verify && <p className={`membership-notice ${verify === "approved" ? "success" : "error"}`} role="status">{verificationError(verify) || workflowNotice(verify)}</p>}
        {invitation && <p className={`membership-notice ${invitation === "cancelled" ? "success" : "error"}`} role="status">{workflowNotice(invitation, "invitation")}</p>}

        {!identity ? (
          <div className="membership-card">
            <span className="membership-label">AUTHENTICATED · NOT YET PROVISIONED</span>
            <h2>Your sign-in is verified</h2>
            <p>This Auth account has no active NOVARA identity mapping. Accept a valid invitation to establish a pending membership. Signing in alone does not grant congregation access.</p>
            <Link className="membership-button link-button" href="/invite/accept">Accept an invitation</Link>
          </div>
        ) : (
          <div className="membership-card-grid">
            <section className="membership-card">
              <span className="membership-label">VERIFIED IDENTITY</span>
              <h2>{identity.email || user.email || "NOVARA member"}</h2>
              <p>Your congregation access is resolved separately for each membership.</p>
            </section>
            <section className="membership-card">
              <span className="membership-label">CONGREGATION MEMBERSHIPS</span>
              {membershipLoadError ? <p role="status">Membership information could not be loaded. Try again later.</p> : memberships.length === 0 ? <p>You do not have a congregation membership yet.</p> : (
                <ul className="membership-list">
                  {memberships.map((membership) => (
                    <li key={membership.id}>
                      <strong>{membership.novara_congregations?.name || "Congregation membership"}</strong>
                      <span className={`membership-status ${membership.status}`}>{statusLabel(membership.status)}</span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>
        )}

        {workflowLoadError && <p className="membership-notice error" role="status">Membership operations are unavailable. The workflow migration must be installed and verified in an isolated Supabase/PostgreSQL environment before these operations can be used.</p>}

        {adminScopes.length > 0 && (
          <section className="membership-workspace">
            <div className="membership-section-heading"><div><p className="membership-eyebrow">CONGREGATION ADMINISTRATION</p><h2>Invite an ordinary member</h2></div></div>
            <p className="membership-copy">Invitations are limited to your congregation. A new account can be created only through the server-authorized invitation flow; an existing account receives a sign-in link. The invitation is one-time and expires after seven days.</p>
            <div className="membership-card-grid">
            {adminScopes.map((scope) => <InvitationForm key={scope.congregation_id} congregationId={scope.congregation_id} congregationName={scope.congregation_name} />)}
            {invitationsByScope.map(({ scope, invitations, error }) => (
              <section className="membership-card" key={`issued:${scope.congregation_id}`}>
                <span className="membership-label">OPEN INVITATIONS</span>
                <h2>{scope.congregation_name}</h2>
                {error ? <p role="status">Open invitations could not be loaded.</p> : invitations.length === 0 ? <p>There are no open invitations.</p> : (
                  <ul className="membership-review-list">
                    {invitations.map((item) => (
                      <li key={item.invitation_id}>
                        <div><strong>{item.email}</strong><span>Expires {new Date(item.expires_at).toLocaleDateString()}</span></div>
                        <form action={cancelMemberInvitation}>
                          <input type="hidden" name="invitationId" value={item.invitation_id} />
                          <button className="membership-button" type="submit">Cancel invitation</button>
                        </form>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            ))}
            </div>
          </section>
        )}

        {verifierScopes.length > 0 && (
          <section className="membership-workspace">
            <div className="membership-section-heading"><div><p className="membership-eyebrow">INDEPENDENT VERIFICATION</p><h2>Pending memberships</h2></div></div>
            {pendingByScope.map(({ scope, members, error }) => (
              <section className="membership-review-group" key={scope.congregation_id}>
                <h3>{scope.congregation_name}</h3>
                {error ? <p role="status">Pending memberships could not be loaded.</p> : members.length === 0 ? <p>No memberships are awaiting verification.</p> : (
                  <ul className="membership-review-list">
                    {members.map((member) => (
                      <li key={member.membership_id}>
                        <div><strong>{member.display_name || member.member_email || "Invited member"}</strong><span>{member.member_email || "Email unavailable"}</span></div>
                        <form action={verifyPendingMembership}>
                          <input type="hidden" name="membershipId" value={member.membership_id} />
                          <button className="membership-button" type="submit">Approve membership</button>
                        </form>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            ))}
          </section>
        )}

        {canUseCustodianTools && <p className="membership-custodian-link"><Link href="/account/custodian">Platform custodian · first administrator appointments</Link><br /><Link href="/account/custodian/congregations">Platform custodian · congregation provisioning</Link></p>}
      </section>
    </main>
  );
}
