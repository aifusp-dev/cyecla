import { prisma } from "@/lib/db";
import type { Column } from "@/generated/prisma/client";

export type FilterOperator =
  | "equals"
  | "contains"
  | "greaterThan"
  | "lessThan"
  | "greaterThanOrEqual"
  | "lessThanOrEqual"
  | "between";

export type Filter = {
  column: string;
  operator: FilterOperator;
  value: string;
  value2?: string;
};

export type Aggregate = {
  op: "sum" | "avg" | "count" | "min" | "max";
  column?: string;
};

export type QueryTableArgs = {
  table: string;
  filters?: Filter[];
  aggregate?: Aggregate;
  groupBy?: string;
  limit?: number;
};

function toComparable(type: Column["type"], raw: unknown): number | string | null {
  if (raw === null || raw === undefined || raw === "") return null;
  if (type === "NUMBER" || type === "CURRENCY") {
    const n = Number(raw);
    return Number.isNaN(n) ? null : n;
  }
  if (type === "DATE") {
    const t = new Date(String(raw)).getTime();
    return Number.isNaN(t) ? null : t;
  }
  if (type === "BOOLEAN") {
    if (typeof raw === "string") return raw.trim().toLowerCase() === "true" ? "true" : "false";
    return raw ? "true" : "false";
  }
  return String(raw).toLowerCase();
}

function applyFilter(
  data: Record<string, unknown>,
  column: Column,
  filter: Filter
): boolean {
  const raw = data[column.id];
  const actual = toComparable(column.type, raw);
  if (actual === null) return false;

  const target = toComparable(column.type, filter.value);
  if (filter.operator === "contains") {
    return String(raw ?? "").toLowerCase().includes(filter.value.toLowerCase());
  }
  if (target === null) return false;

  switch (filter.operator) {
    case "equals":
      return actual === target;
    case "greaterThan":
      return actual > target;
    case "lessThan":
      return actual < target;
    case "greaterThanOrEqual":
      return actual >= target;
    case "lessThanOrEqual":
      return actual <= target;
    case "between": {
      const target2 = toComparable(column.type, filter.value2 ?? filter.value);
      if (target2 === null) return false;
      const [lo, hi] = actual < target2 ? [target, target2] : [target2, target];
      return actual >= lo && actual <= hi;
    }
    default:
      return false;
  }
}

function computeAggregate(op: Aggregate["op"], values: number[]): number {
  if (op === "count") return values.length;
  if (values.length === 0) return 0;
  switch (op) {
    case "sum":
      return values.reduce((a, b) => a + b, 0);
    case "avg":
      return values.reduce((a, b) => a + b, 0) / values.length;
    case "min":
      return Math.min(...values);
    case "max":
      return Math.max(...values);
  }
}

export async function queryTable(companyId: string, args: QueryTableArgs) {
  const table = await prisma.table.findFirst({
    where: { companyId, name: { equals: args.table, mode: "insensitive" } },
    include: { columns: true },
  });

  if (!table) {
    const tables = await prisma.table.findMany({ where: { companyId }, select: { name: true } });
    return {
      error: `No existe una tabla llamada "${args.table}".`,
      availableTables: tables.map((t) => t.name),
    };
  }

  const colByName = new Map(table.columns.map((c) => [c.name.toLowerCase(), c]));
  const availableColumns = table.columns.map((c) => c.name);

  for (const filter of args.filters ?? []) {
    if (!colByName.has(filter.column.toLowerCase())) {
      return { error: `La columna "${filter.column}" no existe en "${table.name}".`, availableColumns };
    }
  }
  if (args.aggregate?.column && !colByName.has(args.aggregate.column.toLowerCase())) {
    return { error: `La columna "${args.aggregate.column}" no existe en "${table.name}".`, availableColumns };
  }
  if (args.groupBy && !colByName.has(args.groupBy.toLowerCase())) {
    return { error: `La columna "${args.groupBy}" no existe en "${table.name}".`, availableColumns };
  }

  const rows = await prisma.row.findMany({ where: { tableId: table.id }, take: 5000 });
  const matched = rows.filter((r) => {
    const data = r.data as Record<string, unknown>;
    return (args.filters ?? []).every((f) => applyFilter(data, colByName.get(f.column.toLowerCase())!, f));
  });

  function denormalize(data: Record<string, unknown>) {
    const out: Record<string, unknown> = {};
    for (const col of table!.columns) out[col.name] = data[col.id] ?? null;
    return out;
  }

  if (args.groupBy) {
    const groupCol = colByName.get(args.groupBy.toLowerCase())!;
    const aggCol = args.aggregate?.column ? colByName.get(args.aggregate.column.toLowerCase()) : null;
    const groups = new Map<string, number[]>();
    for (const row of matched) {
      const data = row.data as Record<string, unknown>;
      const key = String(data[groupCol.id] ?? "(sin valor)");
      const value = aggCol ? Number(data[aggCol.id] ?? 0) : 1;
      const arr = groups.get(key) ?? [];
      arr.push(Number.isNaN(value) ? 0 : value);
      groups.set(key, arr);
    }
    const op = args.aggregate?.op ?? "count";
    return {
      groups: [...groups.entries()].map(([group, values]) => ({
        group,
        result: computeAggregate(op, values),
      })),
      matchedRowCount: matched.length,
    };
  }

  if (args.aggregate) {
    const aggCol = args.aggregate.column ? colByName.get(args.aggregate.column.toLowerCase()) : null;
    const values = matched
      .map((r) => Number((r.data as Record<string, unknown>)[aggCol?.id ?? ""]))
      .filter((v) => !Number.isNaN(v));
    return {
      aggregate: { op: args.aggregate.op, column: args.aggregate.column ?? null, result: computeAggregate(args.aggregate.op, values) },
      matchedRowCount: matched.length,
    };
  }

  const limit = Math.min(args.limit ?? 50, 200);
  return {
    rows: matched.slice(0, limit).map((r) => denormalize(r.data as Record<string, unknown>)),
    matchedRowCount: matched.length,
    truncated: matched.length > limit,
  };
}

export async function buildSchemaSummary(companyId: string): Promise<string> {
  const tables = await prisma.table.findMany({
    where: { companyId },
    include: { columns: { orderBy: { order: "asc" } } },
  });

  if (tables.length === 0) return "No hay tablas creadas todavía.";

  return tables
    .map((t) => {
      const cols = t.columns.map((c) => `${c.name} (${c.type.toLowerCase()})`).join(", ");
      return `- "${t.name}": ${cols}`;
    })
    .join("\n");
}
