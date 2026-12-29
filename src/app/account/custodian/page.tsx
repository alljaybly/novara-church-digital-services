import Link from "next/link";
import { redirect } from "next/navigation";

import { getCurrentAuthenticatedUser } from "@/lib/supabase/current-user";
import { custodianNotice } from "@/lib/membership-messages";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { appointFirstAdministrator } from "../actions";

type Candidate = {
  congregation_id: string;
  congregation_name: string;
  membership_id: string;
  candidate_email: string | null;
  candidate_name: string | null;
};

export default async function CustodianPage({ searchParams }: { searchParams: Promise<{ result?: string }> }) {
  const user = await getCurrentAuthenticatedUser();
  if (!user) redirect("/sign-in");
  const { result } = await searchParams;
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.rpc("novara_list_first_admin_options");
  const candidates = (data ?? []) as Candidate[];

  return (
    <main className="novara-app membership-page">
      <header className="membership-header">
        <Link className="app-brand" href="/account"><span className="app-brand-mark">N</span><span>NOVARA <small>MEMBERSHIP</small></span></Link>
        <Link className="membership-back" href="/account/custodian/congregations">Congregation provisioning</Link>
      </header>
      <section className="membership-shell">
        <p className="membership-eyebrow">PLATFORM GOVERNANCE</p>
        <h1 className="membership-title">First administrator appointment</h1>
        <p className="membership-copy">Only an authorised NOVARA platform custodian can appoint a congregation’s first administrator. The candidate must already have an active membership, and the appointment is recorded with an audit event.</p>
        {result && <p className={`membership-notice ${result === "appointed" ? "success" : "error"}`} role="status">{custodianNotice(result)}</p>}
        {error ? (
          <div className="membership-card"><h2>Access unavailable</h2><p role="status">This account is not authorised for the custodian appointment workflow, or the database workflow migration has not been applied in an isolated environment.</p></div>
        ) : candidates.length === 0 ? (
          <div className="membership-card"><h2>No eligible appointments</h2><p>There are no congregations awaiting a first administrator with an active member available as a candidate.</p></div>
        ) : (
          <div className="membership-candidate-list">
            {candidates.map((candidate) => (
              <article className="membership-card membership-candidate" key={`${candidate.congregation_id}:${candidate.membership_id}`}>
                <div><span className="membership-label">{candidate.congregation_name}</span><h2>{candidate.candidate_name || candidate.candidate_email || "Active member"}</h2><p>{candidate.candidate_email || "Email not available"}</p></div>
                <form action={appointFirstAdministrator}>
                  <input type="hidden" name="congregationId" value={candidate.congregation_id} />
                  <input type="hidden" name="membershipId" value={candidate.membership_id} />
                  <button className="membership-button" type="submit">Appoint first administrator</button>
                </form>
              </article>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
