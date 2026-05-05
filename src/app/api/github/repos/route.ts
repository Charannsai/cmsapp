/**
 * API Route: List GitHub repos for the authenticated user
 * 
 * Tries to get the GitHub token from:
 * 1. Supabase session provider_token (available right after OAuth)
 * 2. Stored github_tokens table (persisted for later use)
 */

import { createServerSupabaseClient, createServiceRoleClient } from "@/lib/supabase/server";
import { listUserRepos } from "@/lib/github/api";
import { NextResponse } from "next/server";

async function getGitHubToken(userId: string, sessionToken: string | null | undefined): Promise<string | null> {
  // 1. Try session provider_token first (freshest)
  if (sessionToken) return sessionToken;

  // 2. Fall back to stored token
  try {
    const serviceClient = await createServiceRoleClient();
    const { data } = await serviceClient
      .from("github_tokens")
      .select("access_token")
      .eq("user_id", userId)
      .single();

    return data?.access_token || null;
  } catch {
    return null;
  }
}

export async function GET() {
  try {
    const supabase = await createServerSupabaseClient();
    const { data: { session } } = await supabase.auth.getSession();

    if (!session) {
      return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
    }

    const githubToken = await getGitHubToken(session.user.id, session.provider_token);

    if (!githubToken) {
      return NextResponse.json(
        { error: "No GitHub connection. Please sign out and sign back in with GitHub." },
        { status: 403 }
      );
    }

    const repos = await listUserRepos(githubToken);

    return NextResponse.json({ data: repos });
  } catch (error) {
    console.error("Failed to fetch repos:", error);
    return NextResponse.json(
      { error: "Failed to fetch repositories" },
      { status: 500 }
    );
  }
}
