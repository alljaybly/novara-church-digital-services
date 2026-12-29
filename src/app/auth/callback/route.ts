import { NextResponse, type NextRequest } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { invitationCookieOptions, isInvitationToken } from "@/server/invitation-link.mjs";

export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const code = searchParams.get("code");

  if (!code) {
    const invitationToken = searchParams.get("invitation");
    if (isInvitationToken(invitationToken)) {
      // Admin invitation links use GoTrue's implicit response, where the
      // access and refresh tokens arrive in the browser URL fragment. Keep
      // that fragment through a redirect to the client completion page; the
      // fragment is never sent in this request to the server.
      const response = NextResponse.redirect(new URL(
        `/auth/complete?invitation=${encodeURIComponent(invitationToken)}`,
        origin,
      ));
      response.headers.set("Referrer-Policy", "no-referrer");
      response.headers.set("Cache-Control", "no-store");
      return response;
    }
    return NextResponse.redirect(new URL("/sign-in?error=missing_code", origin));
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.auth.exchangeCodeForSession(code);

  if (error) {
    return NextResponse.redirect(new URL("/sign-in?error=verification_failed", origin));
  }

  const invitationToken = searchParams.get("invitation");
  if (invitationToken) {
    if (!isInvitationToken(invitationToken)) {
      return NextResponse.redirect(new URL("/invite/accept?error=invalid_invitation", origin));
    }
    const response = NextResponse.redirect(new URL("/invite/accept", origin));
    response.cookies.set("novara_invitation_claim", invitationToken,
      invitationCookieOptions(request.nextUrl.protocol === "https:"));
    response.headers.set("Referrer-Policy", "no-referrer");
    return response;
  }

  return NextResponse.redirect(new URL("/", origin));
}
