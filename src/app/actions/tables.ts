"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/dal";
import { CreateTableFormSchema, NewColumnSchema, type TableFormState } from "@/lib/definitions";

export async function createTable(
  _state: TableFormState,
  formData: FormData
): Promise<TableFormState> {
  const currentUser = await requireUser();

  let columns: unknown;
  try {
    columns = JSON.parse(String(formData.get("columns") || "[]"));
  } catch {
    return { errors: { columns: ["Formato de columnas inválido."] } };
  }

  const validatedFields = CreateTableFormSchema.safeParse({
    name: formData.get("name"),
    description: formData.get("description"),
    columns,
  });

  if (!validatedFields.success) {
    return { errors: validatedFields.error.flatten().fieldErrors };
  }

  const { name, description, columns: validColumns } = validatedFields.data;

  const existing = await prisma.table.findUnique({
    where: { companyId_name: { companyId: currentUser.companyId, name } },
  });
  if (existing) {
    return { message: "Ya existe una tabla con ese nombre." };
  }

  const table = await prisma.table.create({
    data: {
      companyId: currentUser.companyId,
      name,
      description: description || null,
      createdById: currentUser.id,
      columns: {
        create: validColumns.map((col, index) => ({
          name: col.name,
          type: col.type,
          required: col.required,
          order: index,
        })),
      },
    },
  });

  revalidatePath("/dashboard");
  redirect(`/tables/${table.id}`);
}

export async function renameTable(tableId: string, name: string) {
  const currentUser = await requireUser();
  const trimmed = name.trim();
  if (!trimmed) return { message: "El nombre no puede estar vacío." };

  await prisma.table.update({
    where: { id: tableId, companyId: currentUser.companyId },
    data: { name: trimmed },
  });

  revalidatePath(`/tables/${tableId}`);
  revalidatePath("/dashboard");
}

export async function deleteTable(tableId: string) {
  const currentUser = await requireUser();

  await prisma.table.delete({
    where: { id: tableId, companyId: currentUser.companyId },
  });

  revalidatePath("/dashboard");
  redirect("/dashboard");
}

export async function addColumn(
  tableId: string,
  input: { name: string; type: string; required?: boolean }
) {
  const currentUser = await requireUser();
  const parsed = NewColumnSchema.safeParse(input);
  if (!parsed.success) {
    return { message: parsed.error.issues[0]?.message ?? "Columna inválida." };
  }

  const table = await prisma.table.findFirst({
    where: { id: tableId, companyId: currentUser.companyId },
    select: { id: true },
  });
  if (!table) return { message: "Tabla no encontrada." };

  const maxOrder = await prisma.column.aggregate({
    where: { tableId },
    _max: { order: true },
  });

  await prisma.column.create({
    data: {
      tableId,
      name: parsed.data.name,
      type: parsed.data.type,
      required: parsed.data.required,
      order: (maxOrder._max.order ?? -1) + 1,
    },
  });

  revalidatePath(`/tables/${tableId}`);
}

async function requireOwnedTable(tableId: string, companyId: string) {
  const table = await prisma.table.findFirst({ where: { id: tableId, companyId }, select: { id: true } });
  if (!table) throw new Error("Tabla no encontrada.");
}

export async function renameColumn(tableId: string, columnId: string, name: string) {
  const currentUser = await requireUser();
  await requireOwnedTable(tableId, currentUser.companyId);
  const trimmed = name.trim();
  if (!trimmed) return { message: "El nombre no puede estar vacío." };

  await prisma.column.update({
    where: { id: columnId, tableId },
    data: { name: trimmed },
  });

  revalidatePath(`/tables/${tableId}`);
}

export async function deleteColumn(tableId: string, columnId: string) {
  const currentUser = await requireUser();
  await requireOwnedTable(tableId, currentUser.companyId);

  await prisma.column.delete({
    where: { id: columnId, tableId },
  });

  revalidatePath(`/tables/${tableId}`);
}

export async function reorderColumns(tableId: string, orderedColumnIds: string[]) {
  const currentUser = await requireUser();

  const table = await prisma.table.findFirst({
    where: { id: tableId, companyId: currentUser.companyId },
    select: { id: true },
  });
  if (!table) return;

  await prisma.$transaction(
    orderedColumnIds.map((columnId, index) =>
      prisma.column.update({ where: { id: columnId, tableId }, data: { order: index } })
    )
  );

  revalidatePath(`/tables/${tableId}`);
}
