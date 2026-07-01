"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { addColumn, deleteColumn, renameColumn } from "@/app/actions/tables";
import { createRow, deleteRow, updateCell } from "@/app/actions/rows";
import type { ColumnTypeValue } from "@/lib/definitions";

type Column = { id: string; name: string; type: ColumnTypeValue; required: boolean };
type Row = { id: string; data: Record<string, unknown> };

const COLUMN_TYPES: { value: ColumnTypeValue; label: string }[] = [
  { value: "TEXT", label: "Texto" },
  { value: "NUMBER", label: "Número" },
  { value: "CURRENCY", label: "Importe (€)" },
  { value: "DATE", label: "Fecha" },
  { value: "BOOLEAN", label: "Sí/No" },
];

export function TableGrid({
  tableId,
  columns,
  rows,
}: {
  tableId: string;
  columns: Column[];
  rows: Row[];
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [newColumnOpen, setNewColumnOpen] = useState(false);
  const [newColumnName, setNewColumnName] = useState("");
  const [newColumnType, setNewColumnType] = useState<ColumnTypeValue>("TEXT");

  function handleCellChange(rowId: string, columnId: string, rawValue: string | boolean) {
    startTransition(async () => {
      await updateCell(tableId, rowId, columnId, rawValue);
      router.refresh();
    });
  }

  function handleAddRow() {
    startTransition(async () => {
      await createRow(tableId);
      router.refresh();
    });
  }

  function handleDeleteRow(rowId: string) {
    startTransition(async () => {
      await deleteRow(tableId, rowId);
      router.refresh();
    });
  }

  function handleAddColumn() {
    if (!newColumnName.trim()) return;
    startTransition(async () => {
      await addColumn(tableId, { name: newColumnName.trim(), type: newColumnType });
      setNewColumnName("");
      setNewColumnType("TEXT");
      setNewColumnOpen(false);
      router.refresh();
    });
  }

  function handleRenameColumn(columnId: string, currentName: string) {
    const name = window.prompt("Nuevo nombre de columna", currentName);
    if (!name || name === currentName) return;
    startTransition(async () => {
      await renameColumn(tableId, columnId, name);
      router.refresh();
    });
  }

  function handleDeleteColumn(columnId: string) {
    if (!window.confirm("¿Eliminar esta columna? Los datos de esa columna se perderán.")) return;
    startTransition(async () => {
      await deleteColumn(tableId, columnId);
      router.refresh();
    });
  }

  return (
    <div className="space-y-3">
      <div className="overflow-x-auto border border-neutral-800 rounded-lg">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-neutral-900 sticky top-0">
              {columns.map((col) => (
                <th key={col.id} className="text-left px-3 py-2 font-medium border-b border-neutral-800">
                  <div className="flex items-center gap-2">
                    <span>{col.name}</span>
                    <span className="text-[10px] text-neutral-500 uppercase">{col.type}</span>
                    <button
                      type="button"
                      onClick={() => handleRenameColumn(col.id, col.name)}
                      className="text-neutral-500 hover:text-white ml-auto"
                      aria-label="Renombrar columna"
                    >
                      ✎
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteColumn(col.id)}
                      className="text-neutral-500 hover:text-red-400"
                      aria-label="Eliminar columna"
                    >
                      ✕
                    </button>
                  </div>
                </th>
              ))}
              <th className="px-3 py-2 border-b border-neutral-800 w-10">
                <button
                  type="button"
                  onClick={() => setNewColumnOpen((v) => !v)}
                  className="text-neutral-400 hover:text-white"
                  aria-label="Añadir columna"
                >
                  +
                </button>
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.id} className="border-b border-neutral-900 hover:bg-neutral-900/50">
                {columns.map((col) => (
                  <td key={col.id} className="px-3 py-1.5">
                    <Cell
                      type={col.type}
                      value={row.data[col.id]}
                      onChange={(value) => handleCellChange(row.id, col.id, value)}
                    />
                  </td>
                ))}
                <td className="px-3 py-1.5 text-right">
                  <button
                    type="button"
                    onClick={() => handleDeleteRow(row.id)}
                    className="text-neutral-600 hover:text-red-400 text-xs"
                  >
                    ✕
                  </button>
                </td>
              </tr>
            ))}
            {rows.length === 0 && (
              <tr>
                <td colSpan={columns.length + 1} className="px-3 py-6 text-center text-neutral-500">
                  Sin filas todavía.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {newColumnOpen && (
        <div className="flex items-center gap-2 border border-neutral-800 rounded-lg p-3">
          <input
            type="text"
            value={newColumnName}
            onChange={(e) => setNewColumnName(e.target.value)}
            placeholder="Nombre de la columna"
            className="flex-1 bg-neutral-900 border border-neutral-800 rounded-lg px-3 py-2 text-sm outline-none focus:border-neutral-500"
          />
          <select
            value={newColumnType}
            onChange={(e) => setNewColumnType(e.target.value as ColumnTypeValue)}
            className="bg-neutral-900 border border-neutral-800 rounded-lg px-2 py-2 text-sm outline-none focus:border-neutral-500"
          >
            {COLUMN_TYPES.map((t) => (
              <option key={t.value} value={t.value}>
                {t.label}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={handleAddColumn}
            className="bg-white text-black text-sm font-semibold rounded-lg px-3 py-2 hover:opacity-90"
          >
            Añadir
          </button>
        </div>
      )}

      <button
        type="button"
        onClick={handleAddRow}
        disabled={isPending}
        className="text-sm text-neutral-300 hover:text-white disabled:opacity-50"
      >
        + Añadir fila
      </button>
    </div>
  );
}

function Cell({
  type,
  value,
  onChange,
}: {
  type: ColumnTypeValue;
  value: unknown;
  onChange: (value: string | boolean) => void;
}) {
  const [draft, setDraft] = useState(value == null ? "" : String(value));

  if (type === "BOOLEAN") {
    return (
      <input
        type="checkbox"
        checked={Boolean(value)}
        onChange={(e) => onChange(e.target.checked)}
        className="h-4 w-4"
      />
    );
  }

  const inputType = type === "NUMBER" || type === "CURRENCY" ? "number" : type === "DATE" ? "date" : "text";

  return (
    <input
      type={inputType}
      value={draft}
      step={type === "CURRENCY" ? "0.01" : undefined}
      onChange={(e) => setDraft(e.target.value)}
      onBlur={() => {
        if (draft !== (value == null ? "" : String(value))) onChange(draft);
      }}
      className="w-full bg-transparent outline-none focus:bg-neutral-900 rounded px-1.5 py-1"
    />
  );
}
