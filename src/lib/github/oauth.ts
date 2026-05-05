/**
 * GitHub Token Helper
 * 
 * Gets the GitHub access token from Supabase's OAuth session.
 * When a user signs in via "Continue with GitHub" through Supabase,
 * Supabase stores the GitHub provider_token in the session.
 * We use this token for all GitHub API calls (repo access, commits, etc.)
 * 
 * No separate GitHub App or OAuth flow needed.
 */

import { createClient } from "@/lib/supabase/client";

/**
 * Get the GitHub access token from the current Supabase session (client-side)
 */
export async function getGitHubToken(): Promise<string | null> {
  const supabase = createClient();
  const { data: { session } } = await supabase.auth.getSession();

  return session?.provider_token ?? null;
}

/**
 * Get the GitHub access token from the current Supabase session (server-side)
 */
export async function getGitHubTokenServer(): Promise<string | null> {
  const { createServerSupabaseClient } = await import("@/lib/supabase/server");
  const supabase = await createServerSupabaseClient();
  const { data: { session } } = await supabase.auth.getSession();

  return session?.provider_token ?? null;
}

/**
 * Check if the user has a valid GitHub connection
 */
export async function hasGitHubConnection(): Promise<boolean> {
  const token = await getGitHubToken();
  return token !== null;
}
