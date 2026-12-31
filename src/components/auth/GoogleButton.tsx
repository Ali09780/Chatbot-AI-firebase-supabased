"use client";

import { useState, useSyncExternalStore } from "react";
import { Loader2 } from "lucide-react";
import { signIn } from "next-auth/react";

function subscribeToLocation(callback: () => void) {
  window.addEventListener("popstate", callback);
  return () => window.removeEventListener("popstate", callback);
}

function getGoogleAuthError() {
  return new URLSearchParams(window.location.search).get("error");
}

function getServerGoogleAuthError() {
  return null;
}

function getGoogleErrorMessage(errorCode: string | null) {
  if (!errorCode) return "";
  return errorCode === "AccessDenied"
    ? "Google sign-in was denied. Check that your account is active and try again."
    : "Google sign-in failed. Check your Google and Firebase provider settings, then try again.";
}

export function GoogleButton({
  label = "Continue with Google",
}: {
  label?: string;
}) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const authError = useSyncExternalStore(
    subscribeToLocation,
    getGoogleAuthError,
    getServerGoogleAuthError
  );
  const visibleError = error || getGoogleErrorMessage(authError);

  async function handleClick() {
    setError("");
    setLoading(true);
    try {
      await signIn("google", { callbackUrl: "/dashboard" });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Google sign-in failed");
      setLoading(false);
    }
  }

  return (
    <div className="space-y-1.5">
      <button
        type="button"
        onClick={handleClick}
        disabled={loading}
        className="flex h-11 w-full items-center justify-center gap-2.5 rounded-xl border border-slate-200 bg-white px-5 text-sm font-semibold text-slate-700 shadow-sm transition hover:border-slate-300 hover:bg-slate-50 focus-visible:ring-4 focus-visible:ring-indigo-100 disabled:cursor-not-allowed disabled:opacity-70"
      >
        {loading ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : (
          <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden>
            <path
              fill="#4285F4"
              d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.51h6.47a5.53 5.53 0 0 1-2.4 3.63v3.78h3.86c2.26-2.09 3.56-5.17 3.56-8.85z"
            />
            <path
              fill="#34A853"
              d="M12 24c3.24 0 5.97-1.08 7.94-2.89l-3.86-3.78c-1.08.72-2.45 1.16-4.08 1.16-3.13 0-5.77-2.11-6.68-4.96H1.29v3.9A12 12 0 0 0 12 24z"
            />
            <path
              fill="#FBBC05"
              d="M5.32 14.29a7.2 7.2 0 0 1 0-4.58V5.81H1.29a12 12 0 0 0 0 10.87l4.03-2.39z"
            />
            <path
              fill="#EA4335"
              d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.43-3.43C17.95 1.19 15.24 0 12 0 7.31 0 3.24 2.69 1.29 5.81l4.03 2.39C6.23 6.86 8.87 4.75 12 4.75z"
            />
          </svg>
        )}
        {label}
      </button>
      {visibleError ? (
        <p role="alert" className="text-xs font-medium text-rose-600">
          {visibleError}
        </p>
      ) : null}
    </div>
  );
}