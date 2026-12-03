import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const MessageSchema = z.object({
  body: z.string().trim().min(1).max(2000),
});

export async function GET(request: NextRequest) {
  const userId = (await getSession(request.headers))?.user.id;
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const markRead = request.nextUrl.searchParams.get("read") === "1";
  const [recent, unread] = await Promise.all([
    prisma.chatMessage.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      take: 100,
    }),
    prisma.chatMessage.count({
      where: { userId, sender: "admin", readAt: null },
    }),
  ]);

  if (markRead && unread > 0) {
    await prisma.chatMessage.updateMany({
      where: { userId, sender: "admin", readAt: null },
      data: { readAt: new Date() },
    });
  }

  return NextResponse.json({ messages: recent.reverse(), unread: markRead ? 0 : unread });
}

export async function POST(request: NextRequest) {
  const userId = (await getSession(request.headers))?.user.id;
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const recent = await prisma.chatMessage.count({
    where: { userId, sender: "user", createdAt: { gte: new Date(Date.now() - 60_000) } },
  });
  if (recent >= 20) {
    return NextResponse.json({ error: "Too many messages, please wait a minute" }, { status: 429 });
  }

  let json: unknown;
  try {
    json = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  const parsed = MessageSchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json({ error: "Message must be 1-2000 characters" }, { status: 400 });
  }

  const message = await prisma.chatMessage.create({
    data: {
      userId,
      sender: "user",
      body: parsed.data.body,
    },
  });

  return NextResponse.json(message, { status: 201 });
}
