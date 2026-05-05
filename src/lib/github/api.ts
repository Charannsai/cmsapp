/**
 * GitHub API wrapper
 * Handles repository operations via GitHub REST API
 */

import { Octokit } from "@octokit/rest";

export interface GitHubRepo {
  id: number;
  name: string;
  full_name: string;
  description: string | null;
  private: boolean;
  html_url: string;
  default_branch: string;
  language: string | null;
  updated_at: string;
  stargazers_count: number;
}

export interface GitHubFileContent {
  name: string;
  path: string;
  sha: string;
  size: number;
  content: string; // base64 encoded
  encoding: string;
}

export interface GitHubTreeItem {
  path: string;
  mode: string;
  type: string;
  sha: string;
  size?: number;
}

/**
 * Create an authenticated Octokit instance
 */
export function createOctokit(accessToken: string): Octokit {
  return new Octokit({ auth: accessToken });
}

/**
 * List repositories for the authenticated user
 */
export async function listUserRepos(
  accessToken: string
): Promise<GitHubRepo[]> {
  const octokit = createOctokit(accessToken);

  const { data } = await octokit.repos.listForAuthenticatedUser({
    sort: "updated",
    per_page: 100,
    type: "owner",
  });

  return data.map((repo) => ({
    id: repo.id,
    name: repo.name,
    full_name: repo.full_name,
    description: repo.description,
    private: repo.private,
    html_url: repo.html_url,
    default_branch: repo.default_branch,
    language: repo.language,
    updated_at: repo.updated_at ?? new Date().toISOString(),
    stargazers_count: repo.stargazers_count,
  }));
}

/**
 * Get file content from a repository
 */
export async function getFileContent(
  accessToken: string,
  owner: string,
  repo: string,
  path: string,
  ref?: string
): Promise<string> {
  const octokit = createOctokit(accessToken);

  const { data } = await octokit.repos.getContent({
    owner,
    repo,
    path,
    ref,
  });

  if (Array.isArray(data) || data.type !== "file") {
    throw new Error(`Path ${path} is not a file`);
  }

  // Content is base64 encoded
  return Buffer.from(
    (data as unknown as GitHubFileContent).content,
    "base64"
  ).toString("utf-8");
}

/**
 * Get the full repository tree
 */
export async function getRepoTree(
  accessToken: string,
  owner: string,
  repo: string,
  branch: string = "main"
): Promise<GitHubTreeItem[]> {
  const octokit = createOctokit(accessToken);

  const { data } = await octokit.git.getTree({
    owner,
    repo,
    tree_sha: branch,
    recursive: "true",
  });

  return data.tree.map((item) => ({
    path: item.path!,
    mode: item.mode!,
    type: item.type!,
    sha: item.sha!,
    size: item.size,
  }));
}

/**
 * Get package.json content from a repo
 */
export async function getPackageJson(
  accessToken: string,
  owner: string,
  repo: string,
  branch?: string
): Promise<Record<string, unknown> | null> {
  try {
    const content = await getFileContent(
      accessToken,
      owner,
      repo,
      "package.json",
      branch
    );
    return JSON.parse(content);
  } catch {
    return null;
  }
}
