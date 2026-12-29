/**
 * Return the user only when the Supabase client has successfully verified the
 * current session with the Auth server.
 */
export async function getVerifiedUser(supabase) {
  try {
    const { data, error } = await supabase.auth.getUser();
    return error ? null : data.user;
  } catch {
    return null;
  }
}
