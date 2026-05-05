/**
 * Auth Callback Route
 * 
 * After Supabase GitHub OAuth, this route:
 * 1. Exchanges the code for a session
 * 2. Captures the provider_token (GitHub access token) 
 * 3. Stores it in the github_tokens table for later use
 * 4. Redirects to dashboard
 */

import { createServerSupabaseClient, createServiceRoleClient } from "@/lib/supabase/server";
import { NextResponse } from "next/server";

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const next = searchParams.get("next") ?? "/dashboard";

  if (code) {
    const supabase = await createServerSupabaseClient();
    const { data, error } = await supabase.auth.exchangeCodeForSession(code);

    if (!error && data.session) {
      // Capture and store the GitHub provider_token
      const providerToken = data.session.provider_token;
      const providerRefreshToken = data.session.provider_refresh_token;
      const userId = data.session.user.id;

      if (providerToken) {
        try {
          const serviceClient = await createServiceRoleClient();

          // Upsert the GitHub token for this user
          await serviceClient
            .from("github_tokens")
            .upsert(
              {
                user_id: userId,
                access_token: providerToken,
                refresh_token: providerRefreshToken || null,
                updated_at: new Date().toISOString(),
              },
              { onConflict: "user_id" }
            );
        } catch (err) {
          // Don't block login if token storage fails
          console.error("Failed to store GitHub token:", err);
        }
      }

      return NextResponse.redirect(`${origin}${next}`);
    }
  }

  // Auth error — redirect to login with error
  return NextResponse.redirect(`${origin}/login?error=auth_failed`);
}
