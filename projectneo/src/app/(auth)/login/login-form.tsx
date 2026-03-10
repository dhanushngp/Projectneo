"use client";

import { useFormState, useFormStatus } from "react-dom";
import Link from "next/link";
import { NeoButton } from "@/components/neo/button";
import { NeoInput } from "@/components/neo/input";
import { NeoLabel } from "@/components/neo/label";
import { signInAction, type AuthState } from "@/app/(auth)/actions";

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <NeoButton className="w-full" type="submit" disabled={pending}>
      {pending ? "Signing in..." : "Continue"}
    </NeoButton>
  );
}

export function LoginForm({ next, message }: { next: string; message?: string | null }) {
  const [state, formAction] = useFormState<AuthState, FormData>(signInAction, {});

  return (
    <div className="mx-auto max-w-md rounded-2xl border border-white/10 bg-neo-panel p-6">
      <div className="text-lg font-semibold">Log in</div>
      <div className="mt-1 text-sm text-neo-muted">Access your courses and certificates.</div>

      {message ? (
        <div className="mt-4 rounded-xl border border-white/10 bg-black/20 p-3 text-sm text-neo-muted">
          {message === "check_email"
            ? "Check your email to confirm your account, then log in."
            : message}
        </div>
      ) : null}

      {state.error ? <div className="mt-4 text-sm text-neo-danger">{state.error}</div> : null}

      <form action={formAction} className="mt-6 space-y-4">
        <input type="hidden" name="next" value={next} />
        <div className="space-y-1">
          <NeoLabel htmlFor="email">Email</NeoLabel>
          <NeoInput id="email" name="email" type="email" autoComplete="email" required />
        </div>
        <div className="space-y-1">
          <NeoLabel htmlFor="password">Password</NeoLabel>
          <NeoInput
            id="password"
            name="password"
            type="password"
            autoComplete="current-password"
            required
          />
        </div>
        <SubmitButton />
      </form>

      <div className="mt-4 text-sm text-neo-muted">
        New here?{" "}
        <Link className="text-neo-text underline underline-offset-4" href="/signup">
          Create an account
        </Link>
      </div>
    </div>
  );
}

