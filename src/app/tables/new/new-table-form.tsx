"use client";

import { useActionState, useState } from "react";
import { createTable } from "@/app/actions/tables";
import type { ColumnTypeValue } from "@/lib/definitions";

const COLUMN_TYPES: { value: ColumnTypeValue; label: string }[] = [
  { value: "TEXT", label: "Texto" },
  { value: "NUMBER", label: "Número" },
  { value: "CURRENCY", label: "Importe (€)" },
  { value: "DATE", label: "Fecha" },
  { value: "BOOLEAN", label: "Sí/No" },
];

type DraftColumn = { name: string; type: ColumnTypeValue; required: boolean };

export function NewTableForm() {
  const [state, action, pending] = useActionState(createTable, undefined);
  const [columns, setColumns] = useState<DraftColumn[]>([
    { name: "", type: "TEXT", required: false },
  ]);

  function updateColumn(index: number, patch: Partial<DraftColumn>) {
    setColumns((prev) => prev.map((c, i) => (i === index ? { ...c, ...patch } : c)));
  }

  function addColumn() {
    setColumns((prev) => [...prev, { name: "", type: "TEXT", required: false }]);
  }

  function removeColumn(index: number) {
    setColumns((prev) => prev.filter((_, i) => i !== index));
  }

  return (
    <form action={action} className="space-y-6">
      <input type="hidden" name="columns" value={JSON.stringify(columns)} />

      <div className="space-y-1.5">
        <label htmlFor="name" className="text-xs font-medium text-neutral-400 uppercase tracking-wide">
          Nombre de la tabla
        </label>
        <input
          id="name"
          name="name"
          type="text"
          required
          placeholder="Ej. Facturas Proveedores"
          className="w-full bg-neutral-900 border border-neutral-800 rounded-lg px-4 py-2.5 text-sm outline-none focus:border-neutral-500 transition-colors"
        />
        {state?.errors?.name && <p className="text-xs text-red-400">{state.errors.name[0]}</p>}
      </div>

      <div className="space-y-1.5">
        <label htmlFor="description" className="text-xs font-medium text-neutral-400 uppercase tracking-wide">
          Descripción (opcional)
        </label>
        <input
          id="description"
          name="description"
          type="text"
          className="w-full bg-neutral-900 border border-neutral-800 rounded-lg px-4 py-2.5 text-sm outline-none focus:border-neutral-500 transition-colors"
        />
      </div>

      <div className="space-y-3">
        <p className="text-xs font-medium text-neutral-400 uppercase tracking-wide">Columnas</p>
        <div className="space-y-2">
          {columns.map((col, index) => (
            <div key={index} className="flex items-center gap-2">
              <input
                type="text"
                value={col.name}
                onChange={(e) => updateColumn(index, { name: e.target.value })}
                placeholder="Nombre columna"
                className="flex-1 bg-neutral-900 border border-neutral-800 rounded-lg px-3 py-2 text-sm outline-none focus:border-neutral-500 transition-colors"
              />
              <select
                value={col.type}
                onChange={(e) => updateColumn(index, { type: e.target.value as ColumnTypeValue })}
                className="bg-neutral-900 border border-neutral-800 rounded-lg px-2 py-2 text-sm outline-none focus:border-neutral-500 transition-colors"
              >
                {COLUMN_TYPES.map((t) => (
                  <option key={t.value} value={t.value}>
                    {t.label}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => removeColumn(index)}
                disabled={columns.length === 1}
                className="text-neutral-500 hover:text-red-400 disabled:opacity-30 px-2"
                aria-label="Eliminar columna"
              >
                ✕
              </button>
            </div>
          ))}
        </div>
        <button
          type="button"
          onClick={addColumn}
          className="text-sm text-neutral-300 hover:text-white"
        >
          + Añadir columna
        </button>
        {state?.errors?.columns && (
          <p className="text-xs text-red-400">{state.errors.columns[0]}</p>
        )}
      </div>

      {state?.message && <p className="text-sm text-red-400">{state.message}</p>}

      <button
        type="submit"
        disabled={pending}
        className="w-full bg-white text-black font-semibold rounded-lg px-4 py-2.5 text-sm hover:opacity-90 transition-opacity disabled:opacity-50"
      >
        {pending ? "Creando..." : "Crear tabla"}
      </button>
    </form>
  );
}
