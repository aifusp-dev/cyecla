import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { SetupForm } from "./setup-form";

export const dynamic = "force-dynamic";

export default async function SetupPage() {
  const userCount = await prisma.user.count();
  if (userCount > 0) {
    redirect("/login");
  }

  return (
    <div className="min-h-screen flex items-center justify-center px-4">
      <div className="w-full max-w-sm space-y-8">
        <div className="text-center space-y-2">
          <h1 className="text-2xl font-bold tracking-tight">Carrocerias Yecla</h1>
          <p className="text-sm text-neutral-400">
            Configura la cuenta de tu empresa (solo se puede hacer una vez)
          </p>
        </div>
        <SetupForm />
      </div>
    </div>
  );
}
