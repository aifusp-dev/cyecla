import Link from "next/link";
import { requireUser } from "@/lib/dal";
import { prisma } from "@/lib/db";
import { logout } from "@/app/actions/auth";
import { InstallAppButton } from "@/components/install-app-button";

export default async function DashboardPage() {
  const currentUser = await requireUser();

  const tables = await prisma.table.findMany({
    where: { companyId: currentUser.companyId },
    select: { id: true, name: true, description: true, _count: { select: { rows: true } } },
    orderBy: { createdAt: "asc" },
  });

  return (
    <div className="max-w-2xl mx-auto px-4 py-10 space-y-8 w-full">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold tracking-tight">Carrocerias Yecla</h1>
          <p className="text-sm text-neutral-400">Hola, {currentUser.name}</p>
        </div>
        <div className="flex items-center gap-4 text-sm">
          <InstallAppButton />
          <Link href="/chat" className="text-neutral-300 hover:text-white">
            Chat IA
          </Link>
          <Link href="/usuarios" className="text-neutral-300 hover:text-white">
            Usuarios
          </Link>
          <form action={logout}>
            <button type="submit" className="text-neutral-400 hover:text-white">
              Cerrar sesión
            </button>
          </form>
        </div>
      </div>

      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold text-neutral-300">Tablas</h2>
        <div className="flex gap-3 text-sm">
          <Link href="/tables/import" className="text-neutral-300 hover:text-white">
            Importar Excel
          </Link>
          <Link href="/tables/new" className="text-neutral-300 hover:text-white">
            + Nueva tabla
          </Link>
        </div>
      </div>

      <ul className="divide-y divide-neutral-800 border border-neutral-800 rounded-lg overflow-hidden">
        {tables.length === 0 && (
          <li className="px-4 py-6 text-sm text-neutral-500 text-center">
            Todavía no hay tablas. Crea una o importa un Excel.
          </li>
        )}
        {tables.map((table) => (
          <li key={table.id}>
            <Link
              href={`/tables/${table.id}`}
              className="px-4 py-3 flex items-center justify-between hover:bg-neutral-900 transition-colors"
            >
              <div>
                <p className="text-sm font-medium">{table.name}</p>
                {table.description && (
                  <p className="text-xs text-neutral-400">{table.description}</p>
                )}
              </div>
              <span className="text-xs text-neutral-500">{table._count.rows} filas</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
