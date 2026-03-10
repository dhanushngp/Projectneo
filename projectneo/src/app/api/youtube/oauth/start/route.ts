import crypto from "crypto";
import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { serverEnv } from "@/lib/env/server";

function base64url(input: Buffer) {
  return input.toString("base64").replaceAll("+", "-").replaceAll("/", "_").replaceAll("=", "");
}

function sha256(input: string) {
  return crypto.createHash("sha256").update(input).digest();
}

export async function GET(req: Request) {
  const supabase = createSupabaseServerClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user) return NextResponse.redirect(new URL("/login", req.url));

  if (!serverEnv.YOUTUBE_CLIENT_ID || !serverEnv.YOUTUBE_REDIRECT_URL) {
    return NextResponse.json(
      { error: "YouTube OAuth not configured. Set YOUTUBE_CLIENT_ID and YOUTUBE_REDIRECT_URL." },
      { status: 500 }
    );
  }

  const state = base64url(crypto.randomBytes(16));
  const verifier = base64url(crypto.randomBytes(32));
  const challenge = base64url(sha256(verifier));

  const authUrl = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  authUrl.searchParams.set("client_id", serverEnv.YOUTUBE_CLIENT_ID);
  authUrl.searchParams.set("redirect_uri", serverEnv.YOUTUBE_REDIRECT_URL);
  authUrl.searchParams.set("response_type", "code");
  authUrl.searchParams.set("scope", "https://www.googleapis.com/auth/youtube.readonly");
  authUrl.searchParams.set("access_type", "offline");
  authUrl.searchParams.set("prompt", "consent");
  authUrl.searchParams.set("include_granted_scopes", "true");
  authUrl.searchParams.set("state", state);
  authUrl.searchParams.set("code_challenge", challenge);
  authUrl.searchParams.set("code_challenge_method", "S256");

  const res = NextResponse.redirect(authUrl);
  const secure = process.env.NODE_ENV === "production";
  res.cookies.set("yt_oauth_state", state, { httpOnly: true, sameSite: "lax", path: "/", secure });
  res.cookies.set("yt_oauth_verifier", verifier, { httpOnly: true, sameSite: "lax", path: "/", secure });
  return res;
}
