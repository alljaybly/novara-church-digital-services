import "server-only";

import { createClient } from "@supabase/supabase-js";

/**
 * Create an Auth account only as part of an already-authorized NOVARA
 * invitation action. This client is deliberately limited to Auth invite API
 * calls and must never be imported by browser code.
 */
export async function sendSupabaseAdminInvitation(email: string, redirectTo: string) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceRoleKey) return { configured: false, sent: false };

  try {
    const admin = createClient(url, serviceRoleKey, {
      auth: { autoRefreshToken: false, persistSession: false, detectSessionInUrl: false },
    });
    const { error } = await admin.auth.admin.inviteUserByEmail(email, { redirectTo });
    return { configured: true, sent: !error };
  } catch {
    return { configured: true, sent: false };
  }
}
