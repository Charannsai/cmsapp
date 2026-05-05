/**
 * API Route: Analyze a repository
 * 
 * POST /api/repos/analyze
 * Body: { owner, repo, branch?, github_repo_id }
 * 
 * Runs the full analysis pipeline and saves results to Supabase.
 */

import { createServerSupabaseClient, createServiceRoleClient } from "@/lib/supabase/server";
import { analyzeRepository } from "@/lib/analysis/pipeline";
import { NextResponse } from "next/server";

export async function POST(request: Request) {
  try {
    const supabase = await createServerSupabaseClient();
    const { data: { session } } = await supabase.auth.getSession();

    if (!session) {
      return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
    }

    const body = await request.json();
    const { owner, repo, branch = "main", github_repo_id, repo_full_name } = body;

    if (!owner || !repo) {
      return NextResponse.json({ error: "owner and repo are required" }, { status: 400 });
    }

    // Get GitHub token
    let githubToken = session.provider_token;
    if (!githubToken) {
      const serviceClient = await createServiceRoleClient();
      const { data } = await serviceClient
        .from("github_tokens")
        .select("access_token")
        .eq("user_id", session.user.id)
        .single();
      githubToken = data?.access_token;
    }

    if (!githubToken) {
      return NextResponse.json(
        { error: "No GitHub token. Please re-login with GitHub." },
        { status: 403 }
      );
    }

    // Run the analysis pipeline
    const result = await analyzeRepository(githubToken, owner, repo, branch);

    // Save results to Supabase
    const serviceClient = await createServiceRoleClient();

    // Upsert the repository record
    const { data: repoRecord, error: repoError } = await serviceClient
      .from("repositories")
      .upsert(
        {
          workspace_id: await getOrCreateWorkspace(serviceClient, session.user.id),
          github_repo_id: String(github_repo_id),
          repo_name: repo,
          repo_full_name: repo_full_name || `${owner}/${repo}`,
          default_branch: branch,
          framework: result.framework,
          status: "ready",
          last_analyzed_at: new Date().toISOString(),
        },
        { onConflict: "workspace_id,github_repo_id" }
      )
      .select("id")
      .single();

    if (repoError || !repoRecord) {
      console.error("Failed to save repository:", repoError);
      return NextResponse.json({ error: "Failed to save repository record" }, { status: 500 });
    }

    const repoId = repoRecord.id;

    // Delete old schemas and mappings for this repo (fresh analysis)
    await serviceClient.from("source_mappings").delete().eq("repository_id", repoId);
    await serviceClient.from("content_schemas").delete().eq("repository_id", repoId);

    // Save new schemas
    for (const schema of result.schemas) {
      const { data: schemaRecord } = await serviceClient
        .from("content_schemas")
        .insert({
          repository_id: repoId,
          page_name: schema.page_name,
          section_name: schema.section_name,
          schema_json: schema.schema_json,
          display_order: schema.display_order,
        })
        .select("id")
        .single();

      // Save source mappings
      if (schemaRecord) {
        const mappings = schema.source_mappings.map((m) => ({
          repository_id: repoId,
          file_path: m.file_path,
          line_number: m.line_number,
          column_number: m.column_number,
          end_line: m.end_line,
          end_column: m.end_column,
          field_key: m.field_key,
          field_type: schema.schema_json.fields.find((f) => f.key === m.field_key)?.type || "text",
          raw_value: m.raw_value,
          ast_node_type: m.ast_node_type,
          parent_component: m.parent_component,
        }));

        if (mappings.length > 0) {
          await serviceClient.from("source_mappings").insert(mappings);
        }
      }
    }

    return NextResponse.json({
      data: {
        repository_id: repoId,
        framework: result.framework,
        pages_analyzed: result.pages_analyzed,
        total_sections: result.total_sections,
        total_fields: result.total_fields,
      },
    });
  } catch (error) {
    console.error("Analysis failed:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Analysis failed" },
      { status: 500 }
    );
  }
}

/**
 * Get or create a default workspace for the user
 */
async function getOrCreateWorkspace(
  serviceClient: Awaited<ReturnType<typeof createServiceRoleClient>>,
  userId: string
): Promise<string> {
  // Check for existing workspace
  const { data: existing } = await serviceClient
    .from("workspaces")
    .select("id")
    .eq("user_id", userId)
    .limit(1)
    .single();

  if (existing) return existing.id;

  // Create default workspace
  const { data: created } = await serviceClient
    .from("workspaces")
    .insert({
      user_id: userId,
      name: "My Workspace",
      slug: `workspace-${userId.slice(0, 8)}`,
    })
    .select("id")
    .single();

  if (!created) throw new Error("Failed to create workspace");
  return created.id;
}
