import Link from "next/link";
import { requireUser } from "@/lib/dal";
import { prisma } from "@/lib/db";
import { ChatPanel } from "./chat-panel";

export default async function ChatPage() {
  const currentUser = await requireUser();

  const messages = await prisma.chatMessage.findMany({
    where: { companyId: currentUser.companyId },
    orderBy: { createdAt: "asc" },
    take: 50,
  });

  return (
    <div className="max-w-2xl mx-auto px-4 py-10 space-y-6 w-full flex flex-col flex-1">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold tracking-tight">Chat IA</h1>
        <Link href="/dashboard" className="text-sm text-neutral-400 hover:text-neutral-200">
          Volver
        </Link>
      </div>

      <ChatPanel
        initialMessages={messages.map((m) => ({
          id: m.id,
          role: m.role as "user" | "model",
          content: m.content,
        }))}
      />
    </div>
  );
}
