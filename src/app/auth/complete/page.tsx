import { InvitationAuthCompletion } from "./invitation-auth-completion";

export const dynamic = "force-dynamic";
export const metadata = { referrer: "no-referrer" };

export default function CompleteInvitationAuthPage() {
  return (
    <main className="novara-app membership-page">
      <section className="membership-shell membership-narrow">
        <p className="membership-eyebrow">SECURE INVITATION</p>
        <h1 className="membership-title">Completing your sign-in</h1>
        <p className="membership-copy" role="status">NOVARA is verifying your invitation and preparing your account session.</p>
        <InvitationAuthCompletion />
      </section>
    </main>
  );
}
