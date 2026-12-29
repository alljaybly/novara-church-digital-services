import Link from "next/link";
import { redirect } from "next/navigation";

import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getCurrentAuthenticatedUser } from "@/lib/supabase/current-user";
import { createCongregation } from "../../actions";

type ProvisioningOption = {
  tenant_id: string;
  tenant_name: string;
  tenant_status: string;
  governance_unit_id: string | null;
  governance_unit_name: string | null;
};
type CongregationRow = {
  congregation_id: string;
  congregation_name: string;
  congregation_status: string;
  tenant_id: string;
  tenant_name: string;
};

function resultMessage(result?: string) {
  if (result === "created") return "Congregation created and the action was audited.";
  if (result === "duplicate") return "A congregation with that name already exists in this tenant.";
  if (result === "invalid") return "Enter a valid name, tenant and governance scope.";
  if (result === "denied") return "The congregation could not be created. Check custodian authority, tenant status and governance scope.";
  return "";
}

export default async function CustodianCongregationsPage({
  searchParams,
}: {
  searchParams: Promise<{ result?: string }>;
}) {
  const user = await getCurrentAuthenticatedUser();
  if (!user) redirect("/sign-in");
  const { result } = await searchParams;
  const supabase = await createSupabaseServerClient();
  const [optionsResult, congregationsResult] = await Promise.all([
    supabase.rpc("novara_list_custodian_provisioning_options"),
    supabase.rpc("novara_list_custodian_congregations"),
  ]);
  const options = (optionsResult.data ?? []) as ProvisioningOption[];
  const congregations = (congregationsResult.data ?? []) as CongregationRow[];
  const tenants = [...new Map(options.map((option) => [option.tenant_id, option])).values()];
  const governanceUnits = options.filter((option) => option.governance_unit_id);
  const unavailable = Boolean(optionsResult.error || congregationsResult.error);

  return (
    <main className="novara-app membership-page">
      <header className="membership-header">
        <Link className="app-brand" href="/account"><span className="app-brand-mark">N</span><span>NOVARA <small>MEMBERSHIP</small></span></Link>
        <Link className="membership-back" href="/account/custodian">Back to platform governance</Link>
      </header>
      <section className="membership-shell">
        <p className="membership-eyebrow">PLATFORM GOVERNANCE</p>
        <h1 className="membership-title">Congregation provisioning</h1>
        <p className="membership-copy">Create a congregation within an active or pilot platform tenant. Creation does not appoint an administrator; that remains a separate custodian action after membership is established.</p>
        {result && <p className={`membership-notice ${result === "created" ? "success" : "error"}`} role="status">{resultMessage(result)}</p>}
        {unavailable ? (
          <div className="membership-card"><h2>Provisioning unavailable</h2><p role="status">This account is not authorised for platform provisioning, or the provisioning migration is unavailable.</p></div>
        ) : (
          <>
            <section className="membership-workspace">
              <div className="membership-section-heading"><div><p className="membership-eyebrow">NEW CONGREGATION</p><h2>Provision within a tenant</h2></div></div>
              {tenants.length === 0 ? <p className="membership-card">No active or pilot tenants are available.</p> : (
                <form action={createCongregation} className="membership-card">
                  <label className="membership-label" htmlFor="congregation-name">Congregation name</label>
                  <input id="congregation-name" name="name" required maxLength={160} autoComplete="off" />
                  <label className="membership-label" htmlFor="congregation-tenant">Platform tenant</label>
                  <select id="congregation-tenant" name="tenantId" required defaultValue="">
                    <option value="" disabled>Select a tenant</option>
                    {tenants.map((tenant) => <option key={tenant.tenant_id} value={tenant.tenant_id}>{tenant.tenant_name} · {tenant.tenant_status}</option>)}
                  </select>
                  <label className="membership-label" htmlFor="governance-unit">Governance unit (optional)</label>
                  <select id="governance-unit" name="governanceUnitId" defaultValue="">
                    <option value="">No governance unit</option>
                    {governanceUnits.map((unit) => <option key={unit.governance_unit_id} value={unit.governance_unit_id!}>{unit.tenant_name} · {unit.governance_unit_name}</option>)}
                  </select>
                  <button className="membership-button" type="submit">Create congregation</button>
                </form>
              )}
            </section>
            <section className="membership-workspace">
              <div className="membership-section-heading"><div><p className="membership-eyebrow">EXISTING CONGREGATIONS</p><h2>Tenant associations</h2></div></div>
              {congregations.length === 0 ? <p className="membership-card">No congregations have been provisioned.</p> : (
                <ul className="membership-review-list membership-card">
                  {congregations.map((congregation) => <li key={congregation.congregation_id}>
                    <div><strong>{congregation.congregation_name}</strong><span>{congregation.tenant_name} · {congregation.congregation_status}</span></div>
                  </li>)}
                </ul>
              )}
            </section>
          </>
        )}
      </section>
    </main>
  );
}
