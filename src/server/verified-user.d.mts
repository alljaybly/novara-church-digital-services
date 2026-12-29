type VerifiedUser = {
  id: string;
  email?: string;
} | null;

type SupabaseAuthClient = {
  auth: {
    getUser(): Promise<{
      data: { user: VerifiedUser };
      error: unknown;
    }>;
  };
};

export function getVerifiedUser(supabase: SupabaseAuthClient): Promise<VerifiedUser>;
