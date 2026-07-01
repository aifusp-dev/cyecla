import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/session";
import { prisma } from "@/lib/db";

export const verifySession = cache(async () => {
  const session = await getSession();
  if (!session?.userId) {
    redirect("/login");
  }
  return { userId: session.userId };
});

export const getCurrentUser = cache(async () => {
  const session = await getSession();
  if (!session?.userId) return null;

  return prisma.user.findUnique({
    where: { id: session.userId },
    select: { id: true, email: true, name: true, companyId: true, createdAt: true },
  });
});

/**
 * Como verifySession pero además redirige si el usuario de la sesión ya no
 * existe en la base de datos (ej. borrado manualmente), y devuelve companyId
 * listo para usar en cada acción/consulta scoped a la empresa.
 */
export const requireUser = cache(async () => {
  const { userId } = await verifySession();
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, email: true, name: true, companyId: true },
  });
  if (!user) redirect("/login");
  return user;
});
