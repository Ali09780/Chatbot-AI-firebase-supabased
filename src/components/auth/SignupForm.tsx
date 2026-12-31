"use client";
 
import { useRouter } from "next/navigation";
import { signIn } from "next-auth/react";
import { useState, type ComponentProps } from "react";
import { AlertCircle, CheckCircle2, Eye, EyeOff, Loader2, Lock, Mail, Sparkles, User } from "lucide-react";
 
import { GoogleButton } from "@/components/auth/GoogleButton";
 
type FormValues = {
  fullName: string;
  email: string;
  password: string;
  confirmPassword: string;
};
 
type FormErrors = Partial<Record<keyof FormValues, string>>;
 
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
 
function validate(values: FormValues): FormErrors {
  const errors: FormErrors = {};
 
  if (!values.fullName.trim()) {
    errors.fullName = "Please enter your full name.";
  } else if (values.fullName.trim().length < 2) {
    errors.fullName = "Your name looks a little short.";
  }
 
  if (!values.email.trim()) {
    errors.email = "Please enter your email address.";
  } else if (!EMAIL_REGEX.test(values.email.trim())) {
    errors.email = "Please enter a valid email address.";
  }
 
  if (!values.password) {
    errors.password = "Please create a password.";
  } else if (values.password.length < 8) {
    errors.password = "Password must be at least 8 characters long.";
  }
 
  if (!values.confirmPassword) {
    errors.confirmPassword = "Please confirm your password.";
  } else if (values.password !== values.confirmPassword) {
    errors.confirmPassword = "Passwords do not match.";
  }
 
  return errors;
}
 
function TextField({
  id,
  label,
  icon: Icon,
  error,
  ...props
}: ComponentProps<"input"> & {
  id: string;
  label: string;
  icon: typeof Mail;
  error?: string;
}) {
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-slate-700">
        {label}
      </label>
      <div className="relative">
        <Icon
          aria-hidden
          className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400"
        />
        <input
          id={id}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${id}-error` : undefined}
          className={`h-11 w-full rounded-xl border bg-white pl-10 pr-3.5 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:ring-4 ${
            error
              ? "border-rose-300 focus:border-rose-400 focus:ring-rose-100"
              : "border-slate-200 focus:border-indigo-400 focus:ring-indigo-100"
          }`}
          {...props}
        />
      </div>
      {error ? (
        <p id={`${id}-error`} role="alert" className="mt-1.5 flex items-start gap-1.5 text-xs font-medium text-rose-600">
          <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          {error}
        </p>
      ) : null}
    </div>
  );
}
 
function AuthDivider() {
  return (
    <div className="relative my-1">
      <div className="absolute inset-0 flex items-center">
        <span className="w-full border-t border-slate-200" />
      </div>
      <span className="relative mx-auto block w-fit bg-white px-3 text-xs font-medium text-slate-400">
        or continue with
      </span>
    </div>
  );
}
 
export function SignupForm() {
  const router = useRouter();
  const [values, setValues] = useState<FormValues>({
    fullName: "",
    email: "",
    password: "",
    confirmPassword: "",
  });
  const [errors, setErrors] = useState<FormErrors>({});
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
 
  const [apiMessage, setApiMessage] = useState("");
  const [apiStatus, setApiStatus] = useState<"success" | "error" | null>(null);
 
  function update<K extends keyof FormValues>(key: K, value: string) {
    setValues((prev) => ({ ...prev, [key]: value }));
    if (submitted) {
      setErrors(validate({ ...values, [key]: value }));
    }
  }
 
  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
 
    setSubmitted(true);
    setApiMessage("");
    setApiStatus(null);
 
    const nextErrors = validate(values);
    setErrors(nextErrors);
 
    if (Object.keys(nextErrors).length > 0) return;
 
    let accountCreated = false;
    try {
      setSubmitting(true);
      const email = values.email.trim();
      const password = values.password;
 
      // Send registration data to Next.js API
      const response = await fetch("/api/auth/register", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          fullName: values.fullName.trim(),
          email,
          password,
        }),
      });
 
      // A crashed or missing route may return HTML instead of JSON
      const data = await response.json().catch(() => null);
 
      if (!response.ok) {
        throw new Error(data?.message || `Registration failed (${response.status})`);
      }
 
      accountCreated = true;
 
      setValues({
        fullName: "",
        email: "",
        password: "",
        confirmPassword: "",
      });
 
      setErrors({});
      setSubmitted(false);

      const result = await signIn("credentials", {
        email,
        password,
        redirect: false,
      });

      if (!result || !result.ok || result.error) {
        setApiStatus("error");
        setApiMessage(
          "Your account was created, but automatic sign-in failed. Please sign in with your new account."
        );
        return;
      }

      setApiStatus("success");
      setApiMessage("Account created successfully! Redirecting…");
      router.replace("/dashboard");
      router.refresh();
    } catch (error) {
      setApiStatus("error");
      setApiMessage(accountCreated
        ? "Your account was created, but automatic sign-in failed. Please sign in with your new account."
        : error instanceof Error
          ? error.message
          : "Something went wrong. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }
 
  const isInvalid =
    Boolean(errors.fullName || errors.email || errors.password || errors.confirmPassword);
 
  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
      <TextField
        id="fullName"
        name="fullName"
        label="Full name"
        icon={User}
        placeholder="Jane Doe"
        autoComplete="name"
        value={values.fullName}
        error={errors.fullName}
        onChange={(event) => update("fullName", event.target.value)}
      />
 
      <TextField
        id="email"
        name="email"
        label="Email address"
        icon={Mail}
        type="email"
        placeholder="you@example.com"
        autoComplete="email"
        value={values.email}
        error={errors.email}
        onChange={(event) => update("email", event.target.value)}
      />
 
      <div>
        <label htmlFor="password" className="mb-1.5 block text-sm font-medium text-slate-700">
          Password
        </label>
        <div className="relative">
          <Lock
            aria-hidden
            className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400"
          />
          <input
            id="password"
            name="password"
            type={showPassword ? "text" : "password"}
            aria-invalid={Boolean(errors.password)}
            aria-describedby={errors.password ? "password-error" : undefined}
            autoComplete="new-password"
            placeholder="At least 8 characters"
            value={values.password}
            onChange={(event) => update("password", event.target.value)}
            className={`h-11 w-full rounded-xl border bg-white pl-10 pr-11 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:ring-4 ${
              errors.password
                ? "border-rose-300 focus:border-rose-400 focus:ring-rose-100"
                : "border-slate-200 focus:border-indigo-400 focus:ring-indigo-100"
            }`}
          />
          <button
            type="button"
            onClick={() => setShowPassword((prev) => !prev)}
            aria-label={showPassword ? "Hide password" : "Show password"}
            aria-pressed={showPassword}
            className="absolute top-1/2 right-3 -translate-y-1/2 rounded-lg p-1 text-slate-400 transition hover:text-slate-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400"
          >
            {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>
        </div>
        {errors.password ? (
          <p id="password-error" role="alert" className="mt-1.5 flex items-start gap-1.5 text-xs font-medium text-rose-600">
            <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            {errors.password}
          </p>
        ) : (
          <p className="mt-1.5 text-xs text-slate-500">Use at least 8 characters.</p>
        )}
      </div>
 
      <div>
        <label htmlFor="confirmPassword" className="mb-1.5 block text-sm font-medium text-slate-700">
          Confirm password
        </label>
        <div className="relative">
          <Lock
            aria-hidden
            className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400"
          />
          <input
            id="confirmPassword"
            name="confirmPassword"
            type={showConfirm ? "text" : "password"}
            aria-invalid={Boolean(errors.confirmPassword)}
            aria-describedby={errors.confirmPassword ? "confirmPassword-error" : undefined}
            autoComplete="new-password"
            placeholder="Re-enter your password"
            value={values.confirmPassword}
            onChange={(event) => update("confirmPassword", event.target.value)}
            className={`h-11 w-full rounded-xl border bg-white pl-10 pr-11 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:ring-4 ${
              errors.confirmPassword
                ? "border-rose-300 focus:border-rose-400 focus:ring-rose-100"
                : "border-slate-200 focus:border-indigo-400 focus:ring-indigo-100"
            }`}
          />
          <button
            type="button"
            onClick={() => setShowConfirm((prev) => !prev)}
            aria-label={showConfirm ? "Hide confirm password" : "Show confirm password"}
            aria-pressed={showConfirm}
            className="absolute top-1/2 right-3 -translate-y-1/2 rounded-lg p-1 text-slate-400 transition hover:text-slate-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400"
          >
            {showConfirm ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>
        </div>
        {errors.confirmPassword ? (
          <p id="confirmPassword-error" role="alert" className="mt-1.5 flex items-start gap-1.5 text-xs font-medium text-rose-600">
            <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            {errors.confirmPassword}
          </p>
        ) : null}
      </div>
 
      {isInvalid && submitted ? (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700"
        >
          <Sparkles className="mt-0.5 h-4 w-4 shrink-0" />
          Please fix the highlighted fields before continuing.
        </div>
      ) : null}
 
      {apiMessage ? (
        <div
          role={apiStatus === "error" ? "alert" : "status"}
          className={`flex items-start gap-2 rounded-xl border px-3.5 py-2.5 text-xs font-medium ${
            apiStatus === "success"
              ? "border-emerald-200 bg-emerald-50 text-emerald-700"
              : "border-rose-200 bg-rose-50 text-rose-700"
          }`}
        >
          {apiStatus === "success" ? (
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
          ) : (
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          )}
          {apiMessage}
        </div>
      ) : null}
 
      <button
        type="submit"
        disabled={submitting}
        className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 text-sm font-semibold text-white shadow-lg shadow-indigo-600/25 transition hover:bg-indigo-500 focus-visible:ring-4 focus-visible:ring-indigo-200 disabled:cursor-not-allowed disabled:opacity-70"
      >
        {submitting ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" />
            Creating account…
          </>
        ) : (
          "Create Account"
        )}
      </button>
 
      <AuthDivider />
 
      <GoogleButton />
 
      <p className="pt-1 text-center text-sm text-slate-500">
        Already have an account?{" "}
        <a
          href="/login"
          className="font-semibold text-indigo-600 underline-offset-4 transition hover:text-indigo-500 hover:underline"
        >
          Sign In
        </a>
      </p>
    </form>
  );
}
 