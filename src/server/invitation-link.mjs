const TOKEN_PATTERN = /^[a-f0-9]{64}$/;

export function isInvitationToken(value) {
  return typeof value === "string" && TOKEN_PATTERN.test(value);
}

export function buildInvitationCallbackUrl(origin, token) {
  if (!isInvitationToken(token)) throw new Error("Invalid invitation token");
  const url = new URL(origin);
  if (url.origin !== origin || (url.protocol !== "https:" && url.hostname !== "localhost" && url.hostname !== "127.0.0.1")) {
    throw new Error("Invalid invitation origin");
  }
  url.pathname = "/auth/callback";
  url.search = "";
  url.hash = "";
  url.searchParams.set("invitation", token);
  return url.toString();
}

export function magicLinkOptions(callbackUrl) {
  return { emailRedirectTo: callbackUrl, shouldCreateUser: false };
}

export function invitationCookieOptions(secure) {
  return {
    httpOnly: true,
    secure: secure === true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60
  };
}
