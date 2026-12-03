import { prisma } from "@/lib/prisma";
import { requireAdmin, isPrismaError } from "@/lib/admin-auth";
import { NextResponse } from "next/server";

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { error } = await requireAdmin(request);
  if (error) return error;

  const { id } = await params;
  const review = await prisma.review.findUnique({ where: { id }, select: { packageId: true } });
  if (!review) {
    return NextResponse.json({ error: "Review not found" }, { status: 404 });
  }

  try {
    await prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT id FROM "Package" WHERE id = ${review.packageId} FOR UPDATE`;
      await tx.review.delete({ where: { id } });

      const agg = await tx.review.aggregate({
        where: { packageId: review.packageId },
        _avg: { rating: true },
        _count: true,
      });
      await tx.package.update({
        where: { id: review.packageId },
        data: { rating: agg._avg.rating ?? 5, reviewCount: agg._count },
      });
    });
    return NextResponse.json({ ok: true });
  } catch (e: unknown) {
    if (isPrismaError(e, "P2025")) {
      return NextResponse.json({ error: "Review not found" }, { status: 404 });
    }
    const msg = e instanceof Error ? e.message : "Failed to delete review";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
