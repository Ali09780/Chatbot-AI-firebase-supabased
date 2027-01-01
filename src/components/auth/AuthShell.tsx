import Link from "next/link";

import { Sparkles } from "lucide-react";

function BrandMark() {
  return (
    <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-500 to-violet-600 shadow-lg shadow-indigo-500/30">
      <svg viewBox="0 0 24 24" fill="none" className="h-5 w-5 text-white">
        <path
          d="M12 3.5l1.9 5.1 5.6.4-4.3 3.6 1.3 5.5-4.9-3.4-4.9 3.4 1.3-5.5L4.5 9l5.6-.4L12 3.5z"
          fill="currentColor"
        />
      </svg>
    </span>
  );
}

export function AuthShell({
  children,
  variant = "login",
}: {
  children: React.ReactNode;
  variant?: "login" | "signup";
}) {
  const isSignup = variant === "signup";

  return (
    <div className="relative flex min-h-screen w-full items-center justify-center overflow-hidden bg-slate-50 px-4 py-10 sm:px-6 lg:px-8">
      <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -top-32 -left-32 h-96 w-96 rounded-full bg-indigo-200/40 blur-3xl" />
        <div className="absolute -bottom-40 -right-24 h-[28rem] w-[28rem] rounded-full bg-violet-200/40 blur-3xl" />
        <div className="absolute top-1/2 left-1/2 h-72 w-72 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white opacity-70 blur-2xl" />
        <div
          className="absolute inset-0 opacity-[0.35]"
          style={{
            backgroundImage:
              "radial-gradient(circle at 1px 1px, rgb(99 102 241 / 0.18) 1px, transparent 0)",
            backgroundSize: "24px 24px",
          }}
        />
      </div>

      <div className="relative z-10 flex w-full max-w-5xl items-center justify-center gap-10 lg:gap-16">
        <div className="hidden w-1/2 max-w-md flex-col items-start gap-8 lg:flex">
          <Link
            href="/"
            className="group flex items-center gap-2.5"
            aria-label="AI Role Chatbot home"
          >
            <BrandMark />
            <span className="text-lg font-semibold tracking-tight text-slate-900">
              AI Role <span className="text-indigo-600">Chatbot</span>
            </span>
          </Link>

          <div className="max-w-sm space-y-4">
            <h1 className="text-4xl font-semibold leading-tight tracking-tight text-slate-900">
              {isSignup
                ? "Your AI workspace, ready to roll."
                : "Welcome back to your AI workspace."}
            </h1>
            <p className="text-base leading-relaxed text-slate-500">
              Chat with an intelligent assistant that adapts to your role, from quick
              questions to deeper technical workflows.
            </p>
            <ul className="space-y-3 pt-2">
              {[
                "Role-aware conversations for users, admins and superadmins",
                "Instant responses with a clean, focused interface",
                "Secure, privacy-first by design",
              ].map((item) => (
                <li key={item} className="flex items-start gap-2.5 text-sm text-slate-600">
                  <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-indigo-100 text-indigo-600">
                    <Sparkles className="h-3 w-3" />
                  </span>
                  {item}
                </li>
              ))}
            </ul>
          </div>

          <div className="flex items-center gap-3 rounded-2xl border border-slate-200/80 bg-white/70 px-4 py-3 backdrop-blur">
            <div className="flex -space-x-2">
              {["JD", "AM", "RK"].map((initials, index) => (
                <span
                  key={initials}
                  className={`flex h-8 w-8 items-center justify-center rounded-full border-2 border-white text-[10px] font-semibold text-white ${
                    ["bg-indigo-500", "bg-violet-500", "bg-sky-500"][index]
                  }`}
                >
                  {initials}
                </span>
              ))}
            </div>
            <p className="text-xs text-slate-500">
              Trusted by <span className="font-semibold text-slate-700">12,000+</span> teams
            </p>
          </div>
        </div>

        <div className="w-full max-w-md">
          <div className="rounded-3xl border border-slate-200/80 bg-white/90 p-8 shadow-xl shadow-slate-200/60 backdrop-blur sm:p-10">
            <div className="mb-7 flex flex-col items-center text-center lg:items-start lg:text-left">
              <div className="mb-4 lg:hidden">
                <BrandMark />
              </div>
              <h2 className="text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl">
                {isSignup ? "Create your account." : "Welcome Back."}
              </h2>
              <p className="mt-2 text-sm text-slate-500">
                {isSignup
                  ? "Start your AI-powered experience."
                  : "Sign in to continue to your AI workspace."}
              </p>
            </div>
            {children}
          </div>
          <p className="mt-6 text-center text-xs text-slate-400">
            By continuing you agree to the Terms of Service and Privacy Policy.
          </p>
        </div>
      </div>
    </div>
  );
}