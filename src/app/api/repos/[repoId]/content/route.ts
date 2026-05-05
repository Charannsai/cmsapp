/**
 * API Route: Save content changes and commit to GitHub
 * 
 * PUT /api/repos/[repoId]/content
 * Body: { changes: { field_key: string, new_value: string }[] }
 * 
 * For each change, looks up the source mapping, patches the file, commits.
 */

import { createServerSupabaseClient, createServiceRoleClient } from "@/lib/supabase/server";
import { getFileContent, createOctokit } from "@/lib/github/api";
import { applyPatches, PatchOperation } from "@/lib/patcher/patch";
import { NextResponse } from "next/server";
import prettier from "prettier";

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ repoId: string }> }
) {
  try {
    const { repoId } = await params;
    const supabase = await createServerSupabaseClient();
    const { data: { session } } = await supabase.auth.getSession();

    if (!session) {
      return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
    }

    const body = await request.json();
    const { changes } = body as { changes: { field_key: string; new_value: string }[] };

    if (!changes || changes.length === 0) {
      return NextResponse.json({ error: "No changes provided" }, { status: 400 });
    }

    // Get repository info
    const { data: repo } = await supabase
      .from("repositories")
      .select("*")
      .eq("id", repoId)
      .single();

    if (!repo) {
      return NextResponse.json({ error: "Repository not found" }, { status: 404 });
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
      return NextResponse.json({ error: "No GitHub token" }, { status: 403 });
    }

    // Get source mappings for changed fields
    const { data: mappings } = await supabase
      .from("source_mappings")
      .select("*")
      .eq("repository_id", repoId)
      .in("field_key", changes.map((c) => c.field_key));

    if (!mappings || mappings.length === 0) {
      return NextResponse.json({ error: "No source mappings found for changed fields" }, { status: 404 });
    }

    // Group changes by file
    const [owner, repoName] = repo.repo_full_name.split("/");
    const fileChanges = new Map<string, { mapping: typeof mappings[0]; newValue: string }[]>();

    for (const change of changes) {
      const mapping = mappings.find((m) => m.field_key === change.field_key);
      if (!mapping) continue;

      if (!fileChanges.has(mapping.file_path)) {
        fileChanges.set(mapping.file_path, []);
      }
      fileChanges.get(mapping.file_path)!.push({ mapping, newValue: change.new_value });
    }

    // Apply changes per file and commit
    const octokit = createOctokit(githubToken);
    const committedFiles: string[] = [];

    for (const [filePath, fileChangeList] of fileChanges) {
      try {
        // Get current file content
        let content = await getFileContent(githubToken, owner, repoName, filePath, repo.default_branch);

        // Apply each change using coordinate-based patching
        const patches: PatchOperation[] = fileChangeList.map(({ mapping, newValue }) => ({
          fieldKey: mapping.field_key,
          newValue,
          astNodeType: mapping.ast_node_type,
          location: {
            line: mapping.line_number,
            column: mapping.column_number,
            endLine: mapping.end_line,
            endColumn: mapping.end_column,
          },
        }));

        let updatedContent = applyPatches(content, patches);
        
        // Format with prettier to ensure clean layout
        try {
          updatedContent = await prettier.format(updatedContent, {
            filepath: filePath,
            singleQuote: true,
            trailingComma: "es5",
          });
        } catch (e) {
          console.warn(`Prettier failed for ${filePath}, skipping formatting:`, e);
        }
        
        // If no changes were applied, skip this file
        if (updatedContent === content) {
          console.warn(`No changes applied to ${filePath}. Check if coordinates are still valid.`);
          continue;
        }

        // Get the current file SHA (needed for update)
        const { data: currentFile } = await octokit.repos.getContent({
          owner,
          repo: repoName,
          path: filePath,
          ref: repo.default_branch,
        });

        if (Array.isArray(currentFile) || currentFile.type !== "file") continue;

        // Commit the updated file
        await octokit.repos.createOrUpdateFileContents({
          owner,
          repo: repoName,
          path: filePath,
          message: `chore(cms): update content fields in ${filePath}`,
          content: Buffer.from(updatedContent).toString("base64"),
          sha: currentFile.sha,
          branch: repo.default_branch,
        });

        committedFiles.push(filePath);

        // Update source mappings with new values
        for (const { mapping, newValue } of fileChangeList) {
          await supabase
            .from("source_mappings")
            .update({ raw_value: newValue })
            .eq("id", mapping.id);
        }
      } catch (err) {
        console.error(`Failed to update ${filePath}:`, err);
      }
    }

    return NextResponse.json({
      data: {
        committed_files: committedFiles,
        changes_applied: committedFiles.length > 0 ? changes.length : 0,
      },
    });
  } catch (error) {
    console.error("Content save failed:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Save failed" },
      { status: 500 }
    );
  }
}
