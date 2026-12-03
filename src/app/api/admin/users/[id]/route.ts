import { prisma } from "@/lib/prisma";
import { requireAdmin, isPrismaError } from "@/lib/admin-auth";
import { NextResponse } from "next/server";
import { z } from "zod";

const UpdateRoleSchema = z.object({
  role: z.enum(["user", "admin"]),
});

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { error } = await requireAdmin(request);
  if (error) return error;

  const { id } = await params;
  const user = await prisma.user.findUnique({
    where: { id },
    include: {
      bookings: { orderBy: { createdAt: "desc" }, include: { package: { select: { title: true } } } },
      reviews: { orderBy: { createdAt: "desc" }, include: { package: { select: { title: true } } } },
      _count: { select: { bookings: true } },
    },
  });

  if (!user) {
    return NextResponse.json({ error: "User not found" }, { status: 404 });
  }

  return NextResponse.json(user);
}

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { user: actingAdmin, error } = await requireAdmin(request);
  if (error) return error;

  const parsed = UpdateRoleSchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten().fieldErrors }, { status: 400 });
  }

  const { id } = await params;
  if (id === actingAdmin!.id && parsed.data.role !== "admin") {
    return NextResponse.json({ error: "You cannot remove your own admin access" }, { status: 400 });
  }

  try {
    const user = await prisma.user.update({ where: { id }, data: { role: parsed.data.role } });
    return NextResponse.json({ id: user.id, role: user.role });
  } catch (e: unknown) {
    if (isPrismaError(e, "P2025")) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }
    const msg = e instanceof Error ? e.message : "Failed to update user";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
