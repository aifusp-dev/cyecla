"use client";

import { useActionState } from "react";
import { bootstrap } from "@/app/actions/auth";

export function SetupForm() {
  const [state, action, pending] = useActionState(bootstrap, undefined);

  return (
    <form action={action} className="space-y-4">
      <div className="space-y-1.5">
        <label htmlFor="companyName" className="text-xs font-medium text-neutral-400 uppercase tracking-wide">
          Nombre de la empresa
        </label>
        <input
          id="companyName"
          name="companyName"
          type="text"
          required
          defaultValue="Carrocerias Yecla"
          className="w-full bg-neutral-900 border border-neutral-800 rounded-lg px-4 py-2.5 text-sm outline-none focus:border-neutral-500 transition-colors"
        />
        {state?.errors?.companyName && (
          <p className="text-xs text-red-400">{state.errors.companyName[0]}</p>
        )}
      </div>

      <div className="space-y-1.5">
        <label htmlFor="name" className="text-xs font-medium text-neutral-400 uppercase tracking-wide">
          Tu nombre
        </label>
        <input
          id="name"
          name="name"
          type="text"
          required
          className="w-full bg-neutral-900 border border-neutral-800 rounded-lg px-4 py-2.5 text-sm outline-none focus:border-neutral-500 transition-colors"
        />
        {state?.errors?.name && <p className="text-xs text-red-400">{state.errors.name[0]}</p>}
      </div>

      <div className="space-y-1.5">
        <label htmlFor="email" className="text-xs font-medium text-neutral-400 uppercase tracking-wide">
          Email
        </label>
        <input
          id="email"
          name="email"
          type="email"
          required
          className="w-full bg-neutral-900 border border-neutral-800 rounded-lg px-4 py-2.5 text-sm outline-none focus:border-neutral-500 transition-colors"
        />
        {state?.errors?.email && <p className="text-xs text-red-400">{state.errors.email[0]}</p>}
      </div>

      <div className="space-y-1.5">
        <label htmlFor="password" className="text-xs font-medium text-neutral-400 uppercase tracking-wide">
          Contraseña
        </label>
        <input
          id="password"
          name="password"
          type="password"
          required
          className="w-full bg-neutral-900 border border-neutral-800 rounded-lg px-4 py-2.5 text-sm outline-none focus:border-neutral-500 transition-colors"
        />
        {state?.errors?.password && (
          <p className="text-xs text-red-400">{state.errors.password[0]}</p>
        )}
      </div>

      {state?.message && <p className="text-sm text-red-400">{state.message}</p>}

      <button
        type="submit"
        disabled={pending}
        className="w-full bg-white text-black font-semibold rounded-lg px-4 py-2.5 text-sm hover:opacity-90 transition-opacity disabled:opacity-50"
      >
        {pending ? "Creando..." : "Crear empresa y cuenta"}
      </button>
    </form>
  );
}
