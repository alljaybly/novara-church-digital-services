"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { isInvitationToken } from "@/server/invitation-link.mjs";

export function InvitationAuthCompletion() {
  const router = useRouter();
  const [message, setMessage] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function complete() {
      const currentUrl = new URL(window.location.href);
      const invitation = currentUrl.searchParams.get("invitation");
      const fragment = new URLSearchParams(currentUrl.hash.slice(1));
      const accessToken = fragment.get("access_token");
      const refreshToken = fragment.get("refresh_token");
      const authType = fragment.get("type");

      // Remove credentials from the address bar before making another request.
      window.history.replaceState(null, "", `${currentUrl.pathname}${currentUrl.search}`);

      if (!isInvitationToken(invitation) || !accessToken || !refreshToken || authType !== "invite") {
        router.replace("/invite/accept?error=invalid_invitation");
        return;
      }

      try {
        const supabase = createSupabaseBrowserClient();
        const { error } = await supabase.auth.setSession({
          access_token: accessToken,
          refresh_token: refreshToken,
        });
        if (error) throw error;

        const response = await fetch("/api/auth/invitation-claim", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ invitation }),
          cache: "no-store",
          credentials: "same-origin",
        });
        if (!response.ok) throw new Error("The invitation could not be attached to this session.");
        if (!cancelled) router.replace("/invite/accept");
      } catch {
        if (!cancelled) setMessage("NOVARA could not complete this invitation sign-in. Open the latest invitation email and try again.");
      }
    }

    void complete();
    return () => { cancelled = true; };
  }, [router]);

  return message ? <p className="membership-notice error" role="alert">{message}</p> : null;
}
