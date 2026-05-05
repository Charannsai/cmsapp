/**
 * API Route: Get schemas for a repository
 * 
 * GET /api/repos/[repoId]/schema
 * Returns all content schemas for the given repo.
 */

import { createServerSupabaseClient } from "@/lib/supabase/server";
import { NextResponse } from "next/server";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ repoId: string }> }
) {
  try {
    const { repoId } = await params;
    const supabase = await createServerSupabaseClient();
    const { data: { session } } = await supabase.auth.getSession();

    if (!session) {
      return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
    }

    // Get repository info
    const { data: repo, error: repoError } = await supabase
      .from("repositories")
      .select("id, repo_name, repo_full_name, framework, status")
      .eq("id", repoId)
      .single();

    if (repoError || !repo) {
      return NextResponse.json({ error: "Repository not found" }, { status: 404 });
    }

    // Get schemas
    const { data: schemas, error: schemaError } = await supabase
      .from("content_schemas")
      .select("*")
      .eq("repository_id", repoId)
      .order("display_order", { ascending: true });

    if (schemaError) {
      return NextResponse.json({ error: "Failed to load schemas" }, { status: 500 });
    }

    // Get source mappings
    const { data: mappings } = await supabase
      .from("source_mappings")
      .select("*")
      .eq("repository_id", repoId);

    return NextResponse.json({
      data: {
        repository: repo,
        schemas: schemas || [],
        source_mappings: mappings || [],
      },
    });
  } catch (error) {
    console.error("Failed to load schemas:", error);
    return NextResponse.json(
      { error: "Failed to load schemas" },
      { status: 500 }
    );
  }
}
