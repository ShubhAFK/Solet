import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

function sanitizeRedirectPath(rawNext: string | null): string {
  if (!rawNext || !rawNext.startsWith("/") || rawNext.startsWith("//")) {
    return "/lab";
  }
  return rawNext;
}

function getRedirectOrigin(request: Request): string {
  const { origin } = new URL(request.url);
  const rawForwardedHost = request.headers.get("x-forwarded-host");
  const rawForwardedProto = request.headers.get("x-forwarded-proto");

  const forwardedHost = rawForwardedHost?.split(",")[0]?.trim();
  const forwardedProto = rawForwardedProto?.split(",")[0]?.trim() || "https";

  if (
    process.env.NODE_ENV !== "development" &&
    forwardedHost &&
    /^[a-zA-Z0-9.-]+(:\d+)?$/.test(forwardedHost)
  ) {
    return `${forwardedProto}://${forwardedHost}`;
  }
  return origin;
}

function classifyExchangeError(error: {
  message?: string;
  code?: string;
  status?: number;
}): string {
  const msg = (error.message || "").toLowerCase();
  const code = (error.code || "").toLowerCase();

  if (msg.includes("code verifier") || code.includes("pkce")) {
    return "missing_verifier";
  }
  if (
    msg.includes("api key") ||
    msg.includes("apikey") ||
    error.status === 401
  ) {
    return "invalid_api_key";
  }
  return "exchange_failed";
}

function buildErrorRedirect(
  redirectOrigin: string,
  next: string,
  errorCode: string
): NextResponse {
  const errUrl = new URL(next, redirectOrigin);
  errUrl.searchParams.set("auth_error", errorCode);
  const res = NextResponse.redirect(errUrl);
  res.headers.set("Cache-Control", "no-store, max-age=0");
  return res;
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const code = searchParams.get("code");
  const providerError = searchParams.get("error");
  const next = sanitizeRedirectPath(searchParams.get("next"));
  const redirectOrigin = getRedirectOrigin(request);

  if (providerError) {
    console.error("SOLET Auth Provider Error:", providerError);
    return buildErrorRedirect(redirectOrigin, next, "provider_error");
  }

  if (!code) {
    return buildErrorRedirect(redirectOrigin, next, "missing_code");
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();

  if (!supabaseUrl || !supabaseAnonKey) {
    console.error("SOLET Auth Error: Missing Supabase environment variables.");
    return buildErrorRedirect(redirectOrigin, next, "missing_config");
  }

  // Include a clean marker query param so Netlify's proxy does not re-append
  // the incoming ?code=... parameter onto the redirect Location URL.
  const successUrl = new URL(next, redirectOrigin);
  successUrl.searchParams.set("auth", "ok");

  const response = NextResponse.redirect(successUrl);
  response.headers.set("Cache-Control", "no-store, max-age=0");

  const cookieStore = await cookies();
  const supabase = createServerClient(supabaseUrl, supabaseAnonKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value, options }) => {
          response.cookies.set(name, value, options);
        });
      },
    },
  });

  const { error } = await supabase.auth.exchangeCodeForSession(code);
  if (error) {
    const safeReason = classifyExchangeError(error);
    console.error(
      `SOLET Auth Exchange Error: reason=${safeReason} status=${error.status ?? "unknown"} code=${error.code ?? "none"}`
    );
    return buildErrorRedirect(redirectOrigin, next, safeReason);
  }

  return response;
}
