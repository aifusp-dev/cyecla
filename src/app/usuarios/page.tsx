import Link from "next/link";
import { requireUser } from "@/lib/dal";
import { prisma } from "@/lib/db";
import { TeammateForm } from "./teammate-form";

export default async function UsuariosPage() {
  const currentUser = await requireUser();

  const users = await prisma.user.findMany({
    where: { companyId: currentUser.companyId },
    select: { id: true, name: true, email: true, createdAt: true },
    orderBy: { createdAt: "asc" },
  });

  return (
    <div className="max-w-2xl mx-auto px-4 py-10 space-y-8 w-full">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold tracking-tight">Usuarios de la empresa</h1>
        <Link href="/dashboard" className="text-sm text-neutral-400 hover:text-neutral-200">
          Volver
        </Link>
      </div>

      <ul className="divide-y divide-neutral-800 border border-neutral-800 rounded-lg overflow-hidden">
        {users.map((user) => (
          <li key={user.id} className="px-4 py-3 flex items-center justify-between">
            <div>
              <p className="text-sm font-medium">{user.name}</p>
              <p className="text-xs text-neutral-400">{user.email}</p>
            </div>
          </li>
        ))}
      </ul>

      <div className="space-y-3">
        <h2 className="text-sm font-semibold text-neutral-300">Añadir compañero</h2>
        <TeammateForm />
      </div>
    </div>
  );
}
