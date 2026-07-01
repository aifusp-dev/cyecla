"use server";

import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/dal";
import { parseWorkbookPreview, buildRowsFromSheet, type ImportPreview } from "@/lib/excel";
import { coerceCellValue } from "@/lib/cellValue";
import { ColumnTypeSchema, type ColumnTypeValue } from "@/lib/definitions";
import type { Prisma } from "@/generated/prisma/client";

export type PreviewResult = { ok: true; preview: ImportPreview } | { ok: false; error: string };

export async function previewExcelImportAction(formData: FormData): Promise<PreviewResult> {
  await requireUser();

  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) {
    return { ok: false, error: "Selecciona un archivo .xlsx." };
  }

  const sheetName = String(formData.get("sheetName") || "") || undefined;
  const headerRowIndex = Number(formData.get("headerRowIndex")) || 1;

  try {
    const buffer = Buffer.from(await file.arrayBuffer());
    const preview = await parseWorkbookPreview(buffer, sheetName, headerRowIndex);
    return { ok: true, preview };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "No se pudo leer el archivo." };
  }
}

export type ConfirmResult = { ok: true; tableId: string } | { ok: false; error: string };

export async function confirmExcelImportAction(formData: FormData): Promise<ConfirmResult> {
  const currentUser = await requireUser();

  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) {
    return { ok: false, error: "Selecciona un archivo .xlsx." };
  }

  const tableName = String(formData.get("tableName") || "").trim();
  if (!tableName) return { ok: false, error: "El nombre de la tabla es obligatorio." };

  const sheetName = String(formData.get("sheetName") || "");
  const headerRowIndex = Number(formData.get("headerRowIndex")) || 1;

  let columnDefs: { name: string; type: ColumnTypeValue }[];
  try {
    const raw = JSON.parse(String(formData.get("columns") || "[]")) as unknown[];
    columnDefs = raw.map((c) => {
      const obj = c as { name: string; type: string };
      return { name: String(obj.name).trim(), type: ColumnTypeSchema.parse(obj.type) };
    });
  } catch {
    return { ok: false, error: "Formato de columnas inválido." };
  }
  if (columnDefs.length === 0) return { ok: false, error: "No hay columnas para importar." };

  const existing = await prisma.table.findUnique({
    where: { companyId_name: { companyId: currentUser.companyId, name: tableName } },
  });
  if (existing) return { ok: false, error: "Ya existe una tabla con ese nombre." };

  try {
    const buffer = Buffer.from(await file.arrayBuffer());
    const sheetRows = await buildRowsFromSheet(buffer, sheetName, headerRowIndex, columnDefs);

    const tableId = await prisma.$transaction(async (tx) => {
      const table = await tx.table.create({
        data: {
          companyId: currentUser.companyId,
          name: tableName,
          createdById: currentUser.id,
          columns: {
            create: columnDefs.map((col, index) => ({ name: col.name, type: col.type, order: index })),
          },
        },
        include: { columns: true },
      });

      const rowsData = sheetRows.map((record) => {
        const data: Record<string, unknown> = {};
        for (const column of table.columns) {
          const coerced = coerceCellValue(column.type, record[column.name]);
          data[column.id] = coerced.ok ? coerced.value : "";
        }
        return { tableId: table.id, data: data as Prisma.InputJsonValue, createdById: currentUser.id };
      });

      if (rowsData.length > 0) {
        await tx.row.createMany({ data: rowsData });
      }

      return table.id;
    });

    return { ok: true, tableId };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "No se pudo importar el archivo." };
  }
}
