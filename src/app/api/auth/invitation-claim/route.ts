import { NextResponse, type NextRequest } from "next/server";

import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getVerifiedUser } from "@/server/verified-user.mjs";
import { invitationCookieOptions, isInvitationToken } from "@/server/invitation-link.mjs";

export async function POST(request: NextRequest) {
  const requestOrigin = request.headers.get("origin");
  const requestHost = request.headers.get("host");
  let parsedOrigin: URL | null = null;
  try {
    if (requestOrigin) parsedOrigin = new URL(requestOrigin);
  } catch {
    parsedOrigin = null;
  }
  const localHost = parsedOrigin?.hostname === "localhost" || parsedOrigin?.hostname === "127.0.0.1";
  if (!parsedOrigin || !requestHost || parsedOrigin.host !== requestHost
      || (parsedOrigin.protocol !== "https:" && !localHost)) {
    return NextResponse.json({ error: "same_origin_required" }, { status: 403, headers: { "Cache-Control": "no-store" } });
  }

  let invitation: unknown;
  try {
    invitation = (await request.json())?.invitation;
  } catch {
    return NextResponse.json({ error: "invalid_request" }, { status: 400, headers: { "Cache-Control": "no-store" } });
  }
  if (!isInvitationToken(invitation)) {
    return NextResponse.json({ error: "invalid_invitation" }, { status: 400, headers: { "Cache-Control": "no-store" } });
  }

  const supabase = await createSupabaseServerClient();
  const user = await getVerifiedUser(supabase);
  if (!user) {
    return NextResponse.json({ error: "authentication_required" }, { status: 401, headers: { "Cache-Control": "no-store" } });
  }

  const response = new NextResponse(null, { status: 204 });
  response.cookies.set("novara_invitation_claim", invitation, invitationCookieOptions(request.nextUrl.protocol === "https:"));
  response.headers.set("Cache-Control", "no-store");
  response.headers.set("Referrer-Policy", "no-referrer");
  return response;
}
