"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/dal";
import { coerceCellValue } from "@/lib/cellValue";
import type { Prisma } from "@/generated/prisma/client";

async function requireOwnedTableWithColumns(tableId: string, companyId: string) {
  const table = await prisma.table.findFirst({
    where: { id: tableId, companyId },
    include: { columns: true },
  });
  if (!table) throw new Error("Tabla no encontrada.");
  return table;
}

export async function createRow(tableId: string) {
  const currentUser = await requireUser();
  await requireOwnedTableWithColumns(tableId, currentUser.companyId);

  const row = await prisma.row.create({
    data: { tableId, data: {}, createdById: currentUser.id },
  });

  revalidatePath(`/tables/${tableId}`);
  return { id: row.id };
}

export async function updateCell(tableId: string, rowId: string, columnId: string, rawValue: unknown) {
  const currentUser = await requireUser();
  const table = await requireOwnedTableWithColumns(tableId, currentUser.companyId);

  const column = table.columns.find((c) => c.id === columnId);
  if (!column) return { message: "Columna no encontrada." };

  const coerced = coerceCellValue(column.type, rawValue);
  if (!coerced.ok) return { message: coerced.error };

  const row = await prisma.row.findFirst({ where: { id: rowId, tableId } });
  if (!row) return { message: "Fila no encontrada." };

  const currentData = (row.data as Record<string, unknown>) ?? {};
  await prisma.row.update({
    where: { id: rowId },
    data: { data: { ...currentData, [columnId]: coerced.value } as Prisma.InputJsonValue },
  });

  revalidatePath(`/tables/${tableId}`);
  return { ok: true as const };
}

export async function deleteRow(tableId: string, rowId: string) {
  const currentUser = await requireUser();
  await requireOwnedTableWithColumns(tableId, currentUser.companyId);

  await prisma.row.delete({ where: { id: rowId, tableId } });

  revalidatePath(`/tables/${tableId}`);
}
