"use client";

import { useActionState } from "react";
import { inviteOrdinaryMember, type WorkflowActionState } from "./actions";

const initialState: WorkflowActionState = { kind: "idle", message: "" };

export function InvitationForm({ congregationId, congregationName }: { congregationId: string; congregationName: string }) {
  const [state, action, pending] = useActionState(inviteOrdinaryMember, initialState);
  return (
    <form action={action} className="membership-invite-form">
      <input type="hidden" name="congregationId" value={congregationId} />
      <label htmlFor={`invite-${congregationId}`}>Invite an ordinary member to {congregationName}</label>
      <div className="membership-form-row">
        <input id={`invite-${congregationId}`} name="email" type="email" autoComplete="email" required maxLength={254} placeholder="member@example.org" />
        <button className="membership-button" type="submit" disabled={pending}>{pending ? "Sending…" : "Send invitation"}</button>
      </div>
      {state.message && <p className={`membership-message ${state.kind}`} role="status">{state.message}</p>}
    </form>
  );
}
