import type { ColumnTypeValue } from "@/lib/definitions";

export type CoerceResult =
  | { ok: true; value: string | number | boolean }
  | { ok: false; error: string };

/**
 * Único punto de coacción de un valor de celda al tipo declarado de su
 * columna. Usado tanto por updateCell (edición manual) como por el
 * importador de Excel, para que ambos caminos validen igual.
 */
export function coerceCellValue(type: ColumnTypeValue, rawValue: unknown): CoerceResult {
  if (rawValue === null || rawValue === undefined || rawValue === "") {
    return { ok: true, value: "" };
  }

  switch (type) {
    case "TEXT":
      return { ok: true, value: String(rawValue).slice(0, 2000) };

    case "NUMBER": {
      const n = Number(rawValue);
      if (Number.isNaN(n)) return { ok: false, error: "Debe ser un número." };
      return { ok: true, value: n };
    }

    case "CURRENCY": {
      const n = Number(rawValue);
      if (Number.isNaN(n)) return { ok: false, error: "Debe ser un importe numérico." };
      return { ok: true, value: Math.round(n * 100) / 100 };
    }

    case "DATE": {
      const date = rawValue instanceof Date ? rawValue : new Date(String(rawValue));
      if (Number.isNaN(date.getTime())) return { ok: false, error: "Debe ser una fecha válida." };
      return { ok: true, value: date.toISOString().slice(0, 10) };
    }

    case "BOOLEAN": {
      if (typeof rawValue === "boolean") return { ok: true, value: rawValue };
      const normalized = String(rawValue).trim().toLowerCase();
      if (["true", "sí", "si", "1", "on", "yes"].includes(normalized)) return { ok: true, value: true };
      if (["false", "no", "0", "off"].includes(normalized)) return { ok: true, value: false };
      return { ok: false, error: "Debe ser sí/no." };
    }
  }
}

export function formatCellValue(type: ColumnTypeValue, value: unknown): string {
  if (value === null || value === undefined || value === "") return "";

  switch (type) {
    case "CURRENCY":
      return new Intl.NumberFormat("es-ES", { style: "currency", currency: "EUR" }).format(
        Number(value)
      );
    case "BOOLEAN":
      return value ? "Sí" : "No";
    case "NUMBER":
      return String(value);
    case "DATE":
      return String(value);
    case "TEXT":
    default:
      return String(value);
  }
}
