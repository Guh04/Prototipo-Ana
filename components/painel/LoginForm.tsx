"use client";

import { useActionState } from "react";
import { login, type LoginState } from "@/app/painel/actions";

export function LoginForm() {
  const [state, action, pending] = useActionState<LoginState, FormData>(login, {});
  return (
    <form action={action} className="mt-8 space-y-3 text-left">
      <label htmlFor="password" className="text-xs text-taupe">
        Senha
      </label>
      <input
        id="password"
        name="password"
        type="password"
        required
        autoFocus
        autoComplete="current-password"
        className="w-full rounded-2xl border border-line bg-white px-4 py-3.5 outline-none transition focus:border-champagne focus:ring-4 focus:ring-champagne/15"
      />
      {state.error && (
        <p role="alert" className="text-center text-sm text-[#a2543f]">
          {state.error}
        </p>
      )}
      <button
        type="submit"
        disabled={pending}
        className="w-full rounded-2xl bg-ink py-3.5 text-sm tracking-wide text-ivory transition hover:bg-champagne-dark disabled:opacity-70"
      >
        {pending ? "Entrando…" : "Entrar"}
      </button>
    </form>
  );
}
