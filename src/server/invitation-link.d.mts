export function isInvitationToken(value: unknown): value is string;
export function buildInvitationCallbackUrl(origin: string, token: string): string;
export function magicLinkOptions(callbackUrl: string): {
  emailRedirectTo: string;
  shouldCreateUser: false;
};
export function invitationCookieOptions(secure: boolean): {
  httpOnly: true;
  secure: boolean;
  sameSite: "lax";
  path: "/";
  maxAge: number;
};
