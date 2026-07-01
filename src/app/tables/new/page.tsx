import Link from "next/link";
import { requireUser } from "@/lib/dal";
import { NewTableForm } from "./new-table-form";

export default async function NewTablePage() {
  await requireUser();

  return (
    <div className="max-w-2xl mx-auto px-4 py-10 space-y-8 w-full">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold tracking-tight">Nueva tabla</h1>
        <Link href="/dashboard" className="text-sm text-neutral-400 hover:text-neutral-200">
          Cancelar
        </Link>
      </div>
      <NewTableForm />
    </div>
  );
}
