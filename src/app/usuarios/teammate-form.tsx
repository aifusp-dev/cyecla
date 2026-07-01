"use client";

import { useActionState } from "react";
import { createTeammate } from "@/app/actions/auth";

export function TeammateForm() {
  const [state, action, pending] = useActionState(createTeammate, undefined);

  return (
    <form action={action} className="space-y-3 border border-neutral-800 rounded-lg p-4">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="space-y-1">
          <input
            name="name"
            type="text"
            placeholder="Nombre"
            required
            className="w-full bg-neutral-900 border border-neutral-800 rounded-lg px-3 py-2 text-sm outline-none focus:border-neutral-500 transition-colors"
          />
          {state?.errors?.name && <p className="text-xs text-red-400">{state.errors.name[0]}</p>}
        </div>
        <div className="space-y-1">
          <input
            name="email"
            type="email"
            placeholder="Email"
            required
            className="w-full bg-neutral-900 border border-neutral-800 rounded-lg px-3 py-2 text-sm outline-none focus:border-neutral-500 transition-colors"
          />
          {state?.errors?.email && <p className="text-xs text-red-400">{state.errors.email[0]}</p>}
        </div>
        <div className="space-y-1">
          <input
            name="password"
            type="password"
            placeholder="Contraseña"
            required
            className="w-full bg-neutral-900 border border-neutral-800 rounded-lg px-3 py-2 text-sm outline-none focus:border-neutral-500 transition-colors"
          />
          {state?.errors?.password && (
            <p className="text-xs text-red-400">{state.errors.password[0]}</p>
          )}
        </div>
      </div>

      {state?.message && (
        <p className={`text-sm ${state.message.startsWith("Cuenta creada") ? "text-emerald-400" : "text-red-400"}`}>
          {state.message}
        </p>
      )}

      <button
        type="submit"
        disabled={pending}
        className="bg-white text-black font-semibold rounded-lg px-4 py-2 text-sm hover:opacity-90 transition-opacity disabled:opacity-50"
      >
        {pending ? "Creando..." : "Crear cuenta"}
      </button>
    </form>
  );
}
