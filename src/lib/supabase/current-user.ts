import "server-only";

import { getVerifiedUser } from "@/server/verified-user.mjs";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function getCurrentAuthenticatedUser() {
  try {
    const supabase = await createSupabaseServerClient();
    return await getVerifiedUser(supabase);
  } catch {
    return null;
  }
}
