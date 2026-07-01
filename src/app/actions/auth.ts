"use server";

import bcrypt from "bcryptjs";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { createSession, deleteSession } from "@/lib/session";
import { requireUser } from "@/lib/dal";
import {
  BootstrapFormSchema,
  LoginFormSchema,
  TeammateFormSchema,
  type AuthFormState,
} from "@/lib/definitions";

/**
 * Solo funciona mientras no exista ningún usuario en la base de datos.
 * Crea la empresa y el primer usuario; a partir de ahí las cuentas se dan
 * de alta desde /usuarios por cualquier usuario ya logueado.
 */
export async function bootstrap(
  _state: AuthFormState,
  formData: FormData
): Promise<AuthFormState> {
  const existingUsers = await prisma.user.count();
  if (existingUsers > 0) {
    redirect("/login");
  }

  const validatedFields = BootstrapFormSchema.safeParse({
    companyName: formData.get("companyName"),
    name: formData.get("name"),
    email: formData.get("email"),
    password: formData.get("password"),
  });

  if (!validatedFields.success) {
    return { errors: validatedFields.error.flatten().fieldErrors };
  }

  const { companyName, name, email, password } = validatedFields.data;
  const hashedPassword = await bcrypt.hash(password, 10);

  const user = await prisma.$transaction(async (tx) => {
    const company = await tx.company.create({ data: { name: companyName } });
    return tx.user.create({
      data: { companyId: company.id, name, email, password: hashedPassword },
      select: { id: true },
    });
  });

  await createSession(user.id);
  redirect("/dashboard");
}

export async function login(
  _state: AuthFormState,
  formData: FormData
): Promise<AuthFormState> {
  const validatedFields = LoginFormSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });

  if (!validatedFields.success) {
    return { errors: validatedFields.error.flatten().fieldErrors };
  }

  const { email, password } = validatedFields.data;

  const user = await prisma.user.findUnique({ where: { email } });
  if (!user || !(await bcrypt.compare(password, user.password))) {
    return { message: "Email o contraseña incorrectos." };
  }

  await createSession(user.id);
  redirect("/dashboard");
}

export async function logout() {
  await deleteSession();
  redirect("/login");
}

/**
 * Cualquier usuario logueado puede dar de alta a un compañero de su misma
 * empresa. Sin roles: el nuevo usuario tiene el mismo nivel de acceso.
 */
export async function createTeammate(
  _state: AuthFormState,
  formData: FormData
): Promise<AuthFormState> {
  const currentUser = await requireUser();

  const validatedFields = TeammateFormSchema.safeParse({
    name: formData.get("name"),
    email: formData.get("email"),
    password: formData.get("password"),
  });

  if (!validatedFields.success) {
    return { errors: validatedFields.error.flatten().fieldErrors };
  }

  const { name, email, password } = validatedFields.data;

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    return { message: "Ya existe una cuenta con ese email." };
  }

  const hashedPassword = await bcrypt.hash(password, 10);
  await prisma.user.create({
    data: { companyId: currentUser.companyId, name, email, password: hashedPassword },
  });

  return { message: "Cuenta creada correctamente." };
}
