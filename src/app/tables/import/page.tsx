import Link from "next/link";
import { requireUser } from "@/lib/dal";
import { ImportForm } from "./import-form";

export default async function ImportPage() {
  await requireUser();

  return (
    <div className="max-w-3xl mx-auto px-4 py-10 space-y-8 w-full">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold tracking-tight">Importar Excel</h1>
        <Link href="/dashboard" className="text-sm text-neutral-400 hover:text-neutral-200">
          Cancelar
        </Link>
      </div>
      <ImportForm />
    </div>
  );
}
