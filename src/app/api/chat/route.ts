import { NextResponse } from "next/server";
import { requireUser } from "@/lib/dal";
import { prisma } from "@/lib/db";
import { answerDataQuestion, type ChatTurn } from "@/lib/gemini";

export async function POST(request: Request) {
  const currentUser = await requireUser();

  const body = await request.json().catch(() => null);
  const question = typeof body?.question === "string" ? body.question.trim() : "";
  if (!question) {
    return NextResponse.json({ error: "Falta la pregunta." }, { status: 400 });
  }

  const recentMessages = await prisma.chatMessage.findMany({
    where: { companyId: currentUser.companyId },
    orderBy: { createdAt: "desc" },
    take: 10,
  });
  const history: ChatTurn[] = recentMessages
    .reverse()
    .map((m) => ({ role: m.role as "user" | "model", content: m.content }));

  await prisma.chatMessage.create({
    data: { companyId: currentUser.companyId, userId: currentUser.id, role: "user", content: question },
  });

  let answer: string;
  try {
    answer = await answerDataQuestion(currentUser.companyId, question, history);
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Error al consultar la IA." },
      { status: 500 }
    );
  }

  await prisma.chatMessage.create({
    data: { companyId: currentUser.companyId, userId: currentUser.id, role: "model", content: answer },
  });

  return NextResponse.json({ answer });
}
