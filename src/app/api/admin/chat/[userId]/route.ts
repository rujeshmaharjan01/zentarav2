import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAdmin } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";

const MessageSchema = z.object({
  body: z.string().trim().min(1).max(2000),
});

export async function GET(request: Request, { params }: { params: Promise<{ userId: string }> }) {
  const { error } = await requireAdmin(request);
  if (error) return error;

  const { userId } = await params;
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, name: true, email: true, image: true },
  });
  if (!user) {
    return NextResponse.json({ error: "User not found" }, { status: 404 });
  }

  const recent = await prisma.chatMessage.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
    take: 200,
  });

  await prisma.chatMessage.updateMany({
    where: { userId, sender: "user", readAt: null },
    data: { readAt: new Date() },
  });

  return NextResponse.json({ user, messages: recent.reverse() });
}

export async function POST(request: Request, { params }: { params: Promise<{ userId: string }> }) {
  const { error } = await requireAdmin(request);
  if (error) return error;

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

  const { userId } = await params;
  const user = await prisma.user.findUnique({ where: { id: userId }, select: { id: true } });
  if (!user) {
    return NextResponse.json({ error: "User not found" }, { status: 404 });
  }

  const message = await prisma.chatMessage.create({
    data: {
      userId,
      sender: "admin",
      body: parsed.data.body,
    },
  });

  return NextResponse.json(message, { status: 201 });
}
