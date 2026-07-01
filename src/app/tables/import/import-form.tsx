"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  previewExcelImportAction,
  confirmExcelImportAction,
  type PreviewResult,
} from "@/app/actions/excelImport";
import type { ColumnTypeValue } from "@/lib/definitions";

const COLUMN_TYPES: { value: ColumnTypeValue; label: string }[] = [
  { value: "TEXT", label: "Texto" },
  { value: "NUMBER", label: "Número" },
  { value: "CURRENCY", label: "Importe (€)" },
  { value: "DATE", label: "Fecha" },
  { value: "BOOLEAN", label: "Sí/No" },
];

type DraftColumn = { name: string; type: ColumnTypeValue };

export function ImportForm() {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [file, setFile] = useState<File | null>(null);
  const [headerRowIndex, setHeaderRowIndex] = useState(1);
  const [preview, setPreview] = useState<Extract<PreviewResult, { ok: true }>["preview"] | null>(null);
  const [columns, setColumns] = useState<DraftColumn[]>([]);
  const [tableName, setTableName] = useState("");
  const [error, setError] = useState<string | null>(null);

  function runPreview(sheetName?: string, headerRow?: number) {
    if (!file) {
      setError("Selecciona un archivo .xlsx primero.");
      return;
    }
    setError(null);
    startTransition(async () => {
      const formData = new FormData();
      formData.set("file", file);
      formData.set("headerRowIndex", String(headerRow ?? headerRowIndex));
      if (sheetName) formData.set("sheetName", sheetName);

      const result = await previewExcelImportAction(formData);
      if (!result.ok) {
        setError(result.error);
        setPreview(null);
        return;
      }
      setPreview(result.preview);
      setColumns(result.preview.columns);
      if (!tableName) setTableName(file.name.replace(/\.[^.]+$/, ""));
    });
  }

  function handleConfirm() {
    if (!file || !preview) return;
    setError(null);
    startTransition(async () => {
      const formData = new FormData();
      formData.set("file", file);
      formData.set("tableName", tableName);
      formData.set("sheetName", preview.chosenSheet);
      formData.set("headerRowIndex", String(preview.headerRowIndex));
      formData.set("columns", JSON.stringify(columns));

      const result = await confirmExcelImportAction(formData);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      router.push(`/tables/${result.tableId}`);
    });
  }

  return (
    <div className="space-y-6">
      <div className="space-y-3 border border-neutral-800 rounded-lg p-4">
        <div className="space-y-1.5">
          <label className="text-xs font-medium text-neutral-400 uppercase tracking-wide">
            Archivo Excel (.xlsx)
          </label>
          <input
            type="file"
            accept=".xlsx"
            onChange={(e) => {
              setFile(e.target.files?.[0] ?? null);
              setPreview(null);
            }}
            className="block w-full text-sm text-neutral-300 file:mr-3 file:rounded-lg file:border-0 file:bg-neutral-800 file:px-3 file:py-2 file:text-sm file:text-neutral-200"
          />
        </div>

        <div className="flex items-center gap-3">
          <label className="text-xs text-neutral-400">Fila de cabecera</label>
          <input
            type="number"
            min={1}
            value={headerRowIndex}
            onChange={(e) => setHeaderRowIndex(Number(e.target.value) || 1)}
            className="w-20 bg-neutral-900 border border-neutral-800 rounded-lg px-2 py-1 text-sm outline-none focus:border-neutral-500"
          />
          <button
            type="button"
            onClick={() => runPreview()}
            disabled={isPending || !file}
            className="ml-auto bg-white text-black text-sm font-semibold rounded-lg px-4 py-2 hover:opacity-90 disabled:opacity-50"
          >
            {isPending ? "Analizando..." : "Previsualizar"}
          </button>
        </div>

        {error && <p className="text-sm text-red-400">{error}</p>}
      </div>

      {preview && (
        <div className="space-y-4">
          {preview.sheetNames.length > 1 && (
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-neutral-400 uppercase tracking-wide">Hoja</label>
              <select
                value={preview.chosenSheet}
                onChange={(e) => runPreview(e.target.value)}
                className="bg-neutral-900 border border-neutral-800 rounded-lg px-2 py-2 text-sm outline-none focus:border-neutral-500"
              >
                {preview.sheetNames.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-neutral-400 uppercase tracking-wide">
              Nombre de la tabla
            </label>
            <input
              type="text"
              value={tableName}
              onChange={(e) => setTableName(e.target.value)}
              className="w-full bg-neutral-900 border border-neutral-800 rounded-lg px-4 py-2.5 text-sm outline-none focus:border-neutral-500"
            />
          </div>

          <div className="space-y-2">
            <p className="text-xs font-medium text-neutral-400 uppercase tracking-wide">
              Columnas detectadas (ajusta nombre/tipo si hace falta)
            </p>
            {columns.map((col, index) => (
              <div key={index} className="flex items-center gap-2">
                <input
                  type="text"
                  value={col.name}
                  onChange={(e) =>
                    setColumns((prev) =>
                      prev.map((c, i) => (i === index ? { ...c, name: e.target.value } : c))
                    )
                  }
                  className="flex-1 bg-neutral-900 border border-neutral-800 rounded-lg px-3 py-2 text-sm outline-none focus:border-neutral-500"
                />
                <select
                  value={col.type}
                  onChange={(e) =>
                    setColumns((prev) =>
                      prev.map((c, i) =>
                        i === index ? { ...c, type: e.target.value as ColumnTypeValue } : c
                      )
                    )
                  }
                  className="bg-neutral-900 border border-neutral-800 rounded-lg px-2 py-2 text-sm outline-none focus:border-neutral-500"
                >
                  {COLUMN_TYPES.map((t) => (
                    <option key={t.value} value={t.value}>
                      {t.label}
                    </option>
                  ))}
                </select>
              </div>
            ))}
          </div>

          {preview.sampleRows.length > 0 && (
            <div className="space-y-1.5">
              <p className="text-xs font-medium text-neutral-400 uppercase tracking-wide">
                Vista previa de datos
              </p>
              <div className="overflow-x-auto border border-neutral-800 rounded-lg">
                <table className="w-full text-xs">
                  <tbody>
                    {preview.sampleRows.map((row, i) => (
                      <tr key={i} className="border-b border-neutral-900 last:border-0">
                        {row.map((cell, j) => (
                          <td key={j} className="px-3 py-1.5 text-neutral-400">
                            {cell}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          <button
            type="button"
            onClick={handleConfirm}
            disabled={isPending || !tableName}
            className="w-full bg-white text-black font-semibold rounded-lg px-4 py-2.5 text-sm hover:opacity-90 transition-opacity disabled:opacity-50"
          >
            {isPending ? "Importando..." : "Confirmar e importar"}
          </button>
        </div>
      )}
    </div>
  );
}
