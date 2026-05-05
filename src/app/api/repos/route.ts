import { createServerSupabaseClient } from "@/lib/supabase/server";
import { NextResponse } from "next/server";

export async function GET() {
  try {
    const supabase = await createServerSupabaseClient();
    const { data: { session } } = await supabase.auth.getSession();

    if (!session) {
      return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
    }

    // Get workspaces for the user
    const { data: workspaces, error: workspaceError } = await supabase
      .from("workspaces")
      .select("id")
      .eq("user_id", session.user.id);

    if (workspaceError || !workspaces || workspaces.length === 0) {
      return NextResponse.json({ data: [] }); // No workspace, no repos
    }

    const workspaceIds = workspaces.map((w) => w.id);

    const { data: repos, error: reposError } = await supabase
      .from("repositories")
      .select("*")
      .in("workspace_id", workspaceIds)
      .order("created_at", { ascending: false });

    if (reposError) {
      return NextResponse.json({ error: "Failed to fetch repositories" }, { status: 500 });
    }

    // Format the response to match what the frontend expects,
    // making sure we map DB fields to the expected format
    const formattedRepos = repos.map(repo => ({
      id: repo.id,
      name: repo.repo_name,
      full_name: repo.repo_full_name,
      language: repo.framework,
      private: false, // We don't store this right now
      default_branch: repo.default_branch,
      updated_at: repo.last_analyzed_at || repo.created_at,
      stargazers_count: 0,
      status: repo.status,
    }));

    return NextResponse.json({ data: formattedRepos });
  } catch (error) {
    console.error("Failed to load connected repositories:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
