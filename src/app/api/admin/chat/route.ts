import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";

export async function GET(request: Request) {
  const { error } = await requireAdmin(request);
  if (error) return error;

  const [users, unread] = await Promise.all([
    prisma.user.findMany({
      where: { chatMessages: { some: {} } },
      // shortcut: newest 200 users; add pagination if the inbox outgrows one screen.
      take: 200,
      select: {
        id: true,
        name: true,
        email: true,
        image: true,
        chatMessages: {
          orderBy: { createdAt: "desc" },
          take: 1,
          select: { id: true, sender: true, body: true, createdAt: true },
        },
      },
    }),
    prisma.chatMessage.groupBy({
      by: ["userId"],
      where: { sender: "user", readAt: null },
      _count: true,
    }),
  ]);

  const unreadByUser = new Map(unread.map((row) => [row.userId, row._count]));
  const threads = users.flatMap((user) => {
    const lastMessage = user.chatMessages[0];
    if (!lastMessage) return [];
    return [{
      id: user.id,
      name: user.name,
      email: user.email,
      image: user.image,
      unread: unreadByUser.get(user.id) ?? 0,
      lastMessage,
    }];
  });

  threads.sort((a, b) => new Date(b.lastMessage.createdAt).getTime() - new Date(a.lastMessage.createdAt).getTime());

  return NextResponse.json(threads);
}
