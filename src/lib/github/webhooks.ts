/**
 * GitHub Webhooks — Setup and handling
 * 
 * Note: Webhooks are optional for MVP. The core flow works without them.
 * Webhooks are used to detect external pushes so the CMS stays in sync.
 * For MVP, we can poll or re-analyze on demand instead.
 */

import { createOctokit } from "./api";

const APP_URL = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";

/**
 * Create a webhook on a repository (requires repo admin permissions)
 * The webhook secret is auto-generated per-repo and stored in the database.
 */
export async function createWebhook(
  accessToken: string,
  owner: string,
  repo: string,
  secret: string
): Promise<number> {
  const octokit = createOctokit(accessToken);

  const { data } = await octokit.repos.createWebhook({
    owner,
    repo,
    config: {
      url: `${APP_URL}/api/github/webhooks`,
      content_type: "json",
      secret,
    },
    events: ["push"],
    active: true,
  });

  return data.id;
}

/**
 * Verify a webhook signature using the per-repo secret
 */
export function verifyWebhookSignature(
  payload: string,
  signature: string,
  secret: string
): boolean {
  const crypto = require("crypto");
  const hmac = crypto.createHmac("sha256", secret);
  const digest = `sha256=${hmac.update(payload).digest("hex")}`;

  try {
    return crypto.timingSafeEqual(Buffer.from(signature), Buffer.from(digest));
  } catch {
    return false;
  }
}

/**
 * Delete a webhook from a repository
 */
export async function deleteWebhook(
  accessToken: string,
  owner: string,
  repo: string,
  hookId: number
): Promise<void> {
  const octokit = createOctokit(accessToken);

  await octokit.repos.deleteWebhook({
    owner,
    repo,
    hook_id: hookId,
  });
}
