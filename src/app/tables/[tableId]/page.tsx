import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/dal";
import { prisma } from "@/lib/db";
import { TableGrid } from "@/components/table-grid";

export default async function TableDetailPage({
  params,
}: {
  params: Promise<{ tableId: string }>;
}) {
  const currentUser = await requireUser();
  const { tableId } = await params;

  const table = await prisma.table.findFirst({
    where: { id: tableId, companyId: currentUser.companyId },
    include: {
      columns: { orderBy: { order: "asc" } },
      rows: { orderBy: { createdAt: "asc" } },
    },
  });

  if (!table) notFound();

  return (
    <div className="max-w-5xl mx-auto px-4 py-10 space-y-6 w-full">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold tracking-tight">{table.name}</h1>
          {table.description && <p className="text-sm text-neutral-400">{table.description}</p>}
        </div>
        <Link href="/dashboard" className="text-sm text-neutral-400 hover:text-neutral-200">
          Volver
        </Link>
      </div>

      <TableGrid
        tableId={table.id}
        columns={table.columns.map((c) => ({
          id: c.id,
          name: c.name,
          type: c.type,
          required: c.required,
        }))}
        rows={table.rows.map((r) => ({
          id: r.id,
          data: r.data as Record<string, unknown>,
        }))}
      />
    </div>
  );
}
