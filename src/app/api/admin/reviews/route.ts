import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/admin-auth";
import { NextResponse } from "next/server";

export async function GET(request: Request) {
  const { error } = await requireAdmin(request);
  if (error) return error;

  const reviews = await prisma.review.findMany({
    orderBy: { createdAt: "desc" },
    // shortcut: newest 200; add server-side pagination when older records matter.
    take: 200,
    select: {
      id: true,
      rating: true,
      comment: true,
      createdAt: true,
      user: { select: { name: true, email: true } },
      package: { select: { title: true } },
    },
  });

  return NextResponse.json(reviews);
}
