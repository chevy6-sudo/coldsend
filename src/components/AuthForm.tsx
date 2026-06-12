"use client";

import { useFormState, useFormStatus } from "react-dom";
import Link from "next/link";
import { signInWithPassword, signUpWithPassword, signInWithGoogle } from "@/lib/actions";
import type { FormState } from "@/lib/types";

function SubmitButton({ label }: { label: string }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" className="btn-primary w-full" disabled={pending}>
      {pending ? "Please wait…" : label}
    </button>
  );
}

export default function AuthForm({ mode }: { mode: "login" | "signup" }) {
  const action = mode === "login" ? signInWithPassword : signUpWithPassword;
  const [state, formAction] = useFormState<FormState, FormData>(action, null);

  return (
    <div className="min-h-screen flex items-center justify-center px-6">
      <div className="w-full max-w-sm">
        <div className="flex items-center gap-2 justify-center mb-8">
          <div className="h-8 w-8 rounded-md bg-accent flex items-center justify-center font-bold text-accent-fg">
            C
          </div>
          <span className="text-lg font-semibold tracking-tight">ColdSend</span>
        </div>

        <div className="card p-6">
          <h1 className="text-lg font-semibold mb-1">
            {mode === "login" ? "Welcome back" : "Create your account"}
          </h1>
          <p className="text-sm text-muted mb-5">
            {mode === "login"
              ? "Sign in to your ColdSend account."
              : "Start sending personalised cold email in minutes."}
          </p>

          <form action={signInWithGoogle} className="mb-4">
            <button type="submit" className="btn-ghost w-full">
              <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden>
                <path
                  fill="currentColor"
                  d="M21.35 11.1H12v2.92h5.35c-.23 1.4-1.62 4.1-5.35 4.1-3.22 0-5.85-2.66-5.85-5.94S8.78 6.24 12 6.24c1.83 0 3.06.78 3.76 1.45l2.56-2.47C16.73 3.6 14.6 2.7 12 2.7 6.98 2.7 2.9 6.78 2.9 11.8s4.08 9.1 9.1 9.1c5.25 0 8.73-3.69 8.73-8.89 0-.6-.06-1.05-.15-1.5Z"
                />
              </svg>
              Continue with Google
            </button>
          </form>

          <div className="flex items-center gap-3 my-4 text-xs text-muted">
            <div className="h-px flex-1 bg-border" />
            or
            <div className="h-px flex-1 bg-border" />
          </div>

          <form action={formAction} className="space-y-4">
            <div>
              <label className="label" htmlFor="email">
                Email
              </label>
              <input id="email" name="email" type="email" required className="input" placeholder="you@example.com" />
            </div>
            <div>
              <label className="label" htmlFor="password">
                Password
              </label>
              <input
                id="password"
                name="password"
                type="password"
                required
                minLength={6}
                className="input"
                placeholder="••••••••"
              />
            </div>

            {state?.error && <p className="text-sm text-red-400">{state.error}</p>}
            {state?.ok && state.message && (
              <p className="text-sm text-emerald-400">{state.message}</p>
            )}

            <SubmitButton label={mode === "login" ? "Sign in" : "Create account"} />
          </form>
        </div>

        <p className="text-center text-sm text-muted mt-5">
          {mode === "login" ? (
            <>
              No account?{" "}
              <Link href="/signup" className="text-foreground hover:underline">
                Sign up
              </Link>
            </>
          ) : (
            <>
              Already have an account?{" "}
              <Link href="/login" className="text-foreground hover:underline">
                Sign in
              </Link>
            </>
          )}
        </p>
      </div>
    </div>
  );
}
