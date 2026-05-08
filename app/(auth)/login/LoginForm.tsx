"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { signIn, type SignInState } from "./actions";

const initialState: SignInState = { error: null };

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className="w-full h-10 rounded-full bg-accent text-bg text-sm font-medium hover:brightness-95 transition disabled:opacity-50 disabled:cursor-not-allowed"
    >
      {pending ? "Entrando…" : "Entrar"}
    </button>
  );
}

export function LoginForm() {
  const [state, formAction] = useActionState(signIn, initialState);

  return (
    <form action={formAction} className="space-y-4">
      <div>
        <label
          htmlFor="email"
          className="block font-mono text-[10px] uppercase tracking-[0.16em] text-fg-muted mb-1.5"
        >
          Email
        </label>
        <input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          required
          className="w-full h-10 rounded-md bg-card border border-border-soft px-3 text-sm placeholder:text-fg-muted focus:outline-none focus:border-border focus:bg-card-hover transition-colors"
          placeholder="tu@email.com"
        />
      </div>

      <div>
        <label
          htmlFor="password"
          className="block font-mono text-[10px] uppercase tracking-[0.16em] text-fg-muted mb-1.5"
        >
          Password
        </label>
        <input
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
          className="w-full h-10 rounded-md bg-card border border-border-soft px-3 text-sm placeholder:text-fg-muted focus:outline-none focus:border-border focus:bg-card-hover transition-colors"
        />
      </div>

      {state.error && (
        <p
          role="alert"
          className="font-mono text-[11px] text-danger bg-danger/10 border border-danger/30 rounded-md px-3 py-2"
        >
          {state.error}
        </p>
      )}

      <SubmitButton />
    </form>
  );
}
