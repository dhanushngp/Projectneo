import { NextResponse } from "next/server";
import { z } from "zod";
import { cookies } from "next/headers";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { serverEnv } from "@/lib/env/server";

const querySchema = z.object({
  code: z.string().min(1),
  state: z.string().min(1)
});

export async function GET(req: Request) {
  const url = new URL(req.url);
  const parsed = querySchema.safeParse({
    code: url.searchParams.get("code"),
    state: url.searchParams.get("state")
  });
  if (!parsed.success) return NextResponse.redirect(new URL("/dashboard/youtube?error=bad_callback", req.url));

  const supabase = createSupabaseServerClient();
  const { data: u } = await supabase.auth.getUser();
  if (!u.user) return NextResponse.redirect(new URL("/login", req.url));

  const expectedState = cookies().get("yt_oauth_state")?.value;
  const verifier = cookies().get("yt_oauth_verifier")?.value;
  if (!expectedState || !verifier || expectedState !== parsed.data.state) {
    return NextResponse.redirect(new URL("/dashboard/youtube?error=state_mismatch", req.url));
  }

  if (!serverEnv.YOUTUBE_CLIENT_ID || !serverEnv.YOUTUBE_CLIENT_SECRET || !serverEnv.YOUTUBE_REDIRECT_URL) {
    return NextResponse.redirect(new URL("/dashboard/youtube?error=missing_env", req.url));
  }

  const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: serverEnv.YOUTUBE_CLIENT_ID,
      client_secret: serverEnv.YOUTUBE_CLIENT_SECRET,
      redirect_uri: serverEnv.YOUTUBE_REDIRECT_URL,
      grant_type: "authorization_code",
      code: parsed.data.code,
      code_verifier: verifier
    }),
    cache: "no-store"
  });

  if (!tokenRes.ok) {
    return NextResponse.redirect(new URL("/dashboard/youtube?error=token_exchange_failed", req.url));
  }

  const tokenJson = (await tokenRes.json()) as {
    access_token: string;
    refresh_token?: string;
    expires_in?: number;
    scope?: string;
    token_type?: string;
  };

  const expiresAt = tokenJson.expires_in ? new Date(Date.now() + tokenJson.expires_in * 1000).toISOString() : null;

  // Fetch channel info
  const chRes = await fetch("https://www.googleapis.com/youtube/v3/channels?part=snippet&mine=true", {
    headers: { Authorization: `Bearer ${tokenJson.access_token}` },
    cache: "no-store"
  });
  const chJson = (await chRes.json().catch(() => null)) as any;
  const channelId = chJson?.items?.[0]?.id ?? null;
  const channelTitle = chJson?.items?.[0]?.snippet?.title ?? null;

  const admin = createSupabaseAdminClient();
  const { error } = await admin.from("youtube_accounts").upsert(
    {
      user_id: u.user.id,
      channel_id: channelId,
      channel_title: channelTitle,
      access_token: tokenJson.access_token,
      refresh_token: tokenJson.refresh_token ?? null,
      scope: tokenJson.scope ?? null,
      token_type: tokenJson.token_type ?? null,
      expires_at: expiresAt,
      updated_at: new Date().toISOString()
    },
    { onConflict: "user_id" }
  );

  const redirectUrl = new URL(error ? "/dashboard/youtube?error=db" : "/dashboard/youtube?connected=1", req.url);
  const res = NextResponse.redirect(redirectUrl);
  res.cookies.set("yt_oauth_state", "", { httpOnly: true, path: "/", maxAge: 0 });
  res.cookies.set("yt_oauth_verifier", "", { httpOnly: true, path: "/", maxAge: 0 });
  return res;
}
