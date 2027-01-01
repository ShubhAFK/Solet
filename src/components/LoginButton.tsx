"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import type { User } from "@supabase/supabase-js";
import { AlertTriangle, LogIn, LogOut, ShieldCheck } from "lucide-react";
import { getSupabaseClientOrNull, isSupabaseConfigured } from "@/lib/supabase";
import { ChassisFrame } from "@/components/TelemetryVisuals";

const AUTH_ERROR_MESSAGES: Record<string, string> = {
  invalid_api_key:
    "Sign-in failed: the Supabase anon key configured on this server is invalid.",
  missing_verifier:
    "Sign-in session expired before returning from Google. Please try again.",
  missing_config:
    "Sign-in failed: Supabase environment variables are missing on this server.",
  provider_error: "Google sign-in was cancelled or returned an error.",
  missing_code: "Sign-in did not receive a login code from Google.",
  exchange_failed:
    "Could not finish saving your Google session. Please try signing in again.",
};

export default function LoginButton() {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [showMenu, setShowMenu] = useState(false);
  const [authNotice, setAuthNotice] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [isBusy, setIsBusy] = useState(false);
  const authReady = isSupabaseConfigured();

  useEffect(() => {
    let isMounted = true;

    const hydrateSession = async () => {
      const url = new URL(window.location.href);
      const errParam = url.searchParams.get("auth_error");
      const authOkParam = url.searchParams.get("auth");

      if (errParam) {
        url.searchParams.delete("auth_error");
        window.history.replaceState(null, "", url.pathname + url.search);
        if (isMounted) {
          setAuthError(
            AUTH_ERROR_MESSAGES[errParam] || AUTH_ERROR_MESSAGES.exchange_failed
          );
        }
      } else if (authOkParam === "ok") {
        url.searchParams.delete("auth");
        window.history.replaceState(null, "", url.pathname + url.search);
      }

      const supabase = getSupabaseClientOrNull();
      if (!supabase) return;

      try {
        // Fallback cleanup if an older implicit redirect left #access_token in the URL
        if (window.location.hash.includes("access_token=")) {
          const hashParams = new URLSearchParams(
            window.location.hash.slice(1)
          );
          const accessToken = hashParams.get("access_token");
          const refreshToken = hashParams.get("refresh_token");
          if (accessToken && refreshToken) {
            await supabase.auth.setSession({
              access_token: accessToken,
              refresh_token: refreshToken,
            });
          }
          window.history.replaceState(
            null,
            "",
            window.location.pathname + window.location.search
          );
        }

        const { data: sessionData } = await supabase.auth.getSession();
        if (isMounted && sessionData?.session?.user) {
          setUser(sessionData.session.user);
        }

        const { data: userData } = await supabase.auth.getUser();
        if (isMounted) {
          setUser(userData?.user ?? sessionData?.session?.user ?? null);
        }
      } catch (e) {
        console.warn("Supabase auth check unavailable:", e);
      }
    };

    void hydrateSession();

    const supabase = getSupabaseClientOrNull();
    if (!supabase) {
      return () => {
        isMounted = false;
      };
    }

    const { data: authListener } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        if (isMounted) {
          setUser(session?.user ?? null);
          if (session?.user) {
            setAuthError(null);
          }
        }
      }
    );

    return () => {
      isMounted = false;
      authListener?.subscription?.unsubscribe();
    };
  }, []);

  const handleLogin = async () => {
    setAuthError(null);
    const supabase = getSupabaseClientOrNull();
    if (!supabase) {
      setAuthNotice((prev) => !prev);
      return;
    }

    setIsBusy(true);
    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: `${window.location.origin}/auth/callback`,
          queryParams: {
            prompt: "select_account",
          },
        },
      });
      if (error) {
        setAuthError(AUTH_ERROR_MESSAGES.exchange_failed);
        setIsBusy(false);
      }
    } catch {
      setAuthError(AUTH_ERROR_MESSAGES.exchange_failed);
      setIsBusy(false);
    }
  };

  const handleLogout = async () => {
    const supabase = getSupabaseClientOrNull();
    if (!supabase) return;

    setIsBusy(true);
    try {
      await supabase.auth.signOut();
      setUser(null);
      setShowMenu(false);
      router.refresh();
    } finally {
      setIsBusy(false);
    }
  };

  const getInitials = (name: string): string => {
    const trimmed = name.trim();
    if (!trimmed) return "OP";
    return trimmed
      .split(/\s+/)
      .map((part) => part[0])
      .join("")
      .toUpperCase()
      .slice(0, 2);
  };

  const avatarUrl =
    typeof user?.user_metadata?.avatar_url === "string"
      ? user.user_metadata.avatar_url
      : undefined;
  const fullName =
    typeof user?.user_metadata?.full_name === "string"
      ? user.user_metadata.full_name
      : user?.email?.split("@")[0] || "Signed In";

  if (!user) {
    return (
      <div className="auth-menu-anchor">
        <button
          type="button"
          onClick={() => void handleLogin()}
          disabled={isBusy}
          className="tactile-ghost"
          title={authReady ? "Sign in with Google" : "Supabase OAuth status"}
        >
          <LogIn size={13} />
          <span>{isBusy ? "Redirecting..." : "Sign In"}</span>
        </button>

        {authError && (
          <>
            <div
              className="auth-backdrop"
              onClick={() => setAuthError(null)}
              aria-hidden="true"
            />
            <div className="auth-popover">
              <ChassisFrame code="AUTH" title="SIGN-IN ERROR" accent="crimson">
                <div
                  style={{
                    display: "flex",
                    alignItems: "flex-start",
                    gap: 8,
                    marginBottom: 12,
                  }}
                >
                  <AlertTriangle
                    size={15}
                    style={{ color: "#FF3358", flexShrink: 0, marginTop: 2 }}
                  />
                  <p style={{ fontSize: 12.5, color: "#FECDD3", lineHeight: 1.45 }}>
                    {authError}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setAuthError(null)}
                  className="tactile-ghost"
                  style={{ width: "100%" }}
                >
                  Dismiss
                </button>
              </ChassisFrame>
            </div>
          </>
        )}

        {authNotice && !authReady && (
          <>
            <div
              className="auth-backdrop"
              onClick={() => setAuthNotice(false)}
              aria-hidden="true"
            />
            <div className="auth-popover">
              <ChassisFrame code="AUTH" title="OAUTH STATUS" accent="amber">
                <p style={{ fontSize: 12.5, color: "#94A3B8", lineHeight: 1.5 }}>
                  Supabase OAuth is not configured in{" "}
                  <code className="mono" style={{ color: "#00E5FF" }}>
                    .env.local
                  </code>
                  . Decision Studio still works without signing in.
                </p>
              </ChassisFrame>
            </div>
          </>
        )}
      </div>
    );
  }

  return (
    <div className="auth-signed-in-group">
      <div className="auth-menu-anchor">
        <button
          type="button"
          onClick={() => setShowMenu((prev) => !prev)}
          className="user-pill-btn"
          title={user.email || fullName}
          aria-label="Signed-in account details"
        >
          <span className="user-avatar-chip">
            {avatarUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={avatarUrl} alt={fullName} className="user-avatar-img" />
            ) : (
              <span className="user-avatar-initials">
                {getInitials(fullName)}
              </span>
            )}
          </span>
          <span className="user-pill-name">{fullName}</span>
        </button>

        {showMenu && (
          <>
            <div
              className="auth-backdrop"
              onClick={() => setShowMenu(false)}
              aria-hidden="true"
            />
            <div className="auth-popover">
              <ChassisFrame code="AUTH" title="SIGNED-IN USER" accent="cyan">
                <div className="auth-popover-header">
                  <div className="auth-popover-avatar">
                    {avatarUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={avatarUrl}
                        alt={fullName}
                        className="user-avatar-img"
                      />
                    ) : (
                      <span>{getInitials(fullName)}</span>
                    )}
                  </div>
                  <div className="auth-popover-identity">
                    <span className="auth-popover-name">{fullName}</span>
                    <span className="auth-popover-email">{user.email}</span>
                  </div>
                </div>

                <div className="auth-status-chip">
                  <ShieldCheck size={13} />
                  <span>GOOGLE SESSION SAVED</span>
                </div>

                <button
                  type="button"
                  onClick={() => void handleLogout()}
                  disabled={isBusy}
                  className="tactile-ghost"
                  style={{ width: "100%" }}
                >
                  <LogOut size={13} />
                  <span>{isBusy ? "Signing out..." : "Sign Out"}</span>
                </button>
              </ChassisFrame>
            </div>
          </>
        )}
      </div>

      <button
        type="button"
        onClick={() => void handleLogout()}
        disabled={isBusy}
        className="tactile-ghost"
        title="Sign out of your account"
      >
        <LogOut size={13} />
        <span className="hide-mobile">{isBusy ? "..." : "Sign Out"}</span>
      </button>
    </div>
  );
}
