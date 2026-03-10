"use client";

import { useFormState, useFormStatus } from "react-dom";
import Link from "next/link";
import { NeoButton } from "@/components/neo/button";
import { NeoInput } from "@/components/neo/input";
import { NeoLabel } from "@/components/neo/label";
import { signUpAction, type AuthState } from "@/app/(auth)/actions";

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <NeoButton className="w-full" type="submit" disabled={pending}>
      {pending ? "Creating..." : "Create & continue"}
    </NeoButton>
  );
}

export function SignupForm() {
  const [state, formAction] = useFormState<AuthState, FormData>(signUpAction, {});

  return (
    <div className="mx-auto max-w-md rounded-2xl border border-white/10 bg-neo-panel p-6">
      <div className="text-lg font-semibold">Create account</div>
      <div className="mt-1 text-sm text-neo-muted">Start tracking learning and earning certificates.</div>

      {state.error ? <div className="mt-4 text-sm text-neo-danger">{state.error}</div> : null}

      <form action={formAction} className="mt-6 space-y-4">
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
            autoComplete="new-password"
            minLength={8}
            required
          />
          <div className="text-xs text-neo-muted">Use at least 8 characters.</div>
        </div>
        <SubmitButton />
      </form>

      <div className="mt-4 text-sm text-neo-muted">
        Already have an account?{" "}
        <Link className="text-neo-text underline underline-offset-4" href="/login">
          Log in
        </Link>
      </div>
    </div>
  );
}

