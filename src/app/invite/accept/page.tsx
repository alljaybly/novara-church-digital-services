import Link from "next/link";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import { getCurrentAuthenticatedUser } from "@/lib/supabase/current-user";
import { invitationErrorMessage } from "@/lib/membership-messages";
import { acceptMemberInvitation } from "@/app/account/actions";

export default async function AcceptInvitationPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const user = await getCurrentAuthenticatedUser();
  if (!user) redirect("/sign-in");
  const { error } = await searchParams;
  const token = (await cookies()).get("novara_invitation_claim")?.value;

  return (
    <main className="novara-app membership-page">
      <header className="membership-header">
        <Link className="app-brand" href="/"><span className="app-brand-mark">N</span><span>NOVARA <small>MEMBERSHIP</small></span></Link>
        <span className="membership-signed-in">Signed in as {user.email || "verified NOVARA user"}</span>
      </header>
      <section className="membership-shell membership-narrow">
        <p className="membership-eyebrow">INVITATION ACCEPTANCE</p>
        <h1 className="membership-title">Join your congregation</h1>
        {error ? (
          <div className="membership-notice error" role="alert">{invitationErrorMessage(error)}</div>
        ) : token ? (
          <div className="membership-card">
            <p>This invitation is bound to the email address used for this verified magic-link session. Accepting it creates a pending membership; an independent authorised verifier must approve it before congregation access is granted.</p>
            <form action={acceptMemberInvitation}>
              <input type="hidden" name="acceptInvitation" value="true" />
              <button className="membership-button" type="submit">Accept invitation</button>
            </form>
          </div>
        ) : (
          <div className="membership-notice error" role="alert">The one-time invitation token is missing. Open the latest invitation email on this device, or ask the administrator to send a new invitation.</div>
        )}
      </section>
    </main>
  );
}
