import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { isPrismaError } from "@/lib/admin-auth";
import { canReviewBooking } from "@/lib/review-rules";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";

const ReviewSchema = z.object({
  packageId: z.string().min(1).max(100),
  rating: z.number().int().min(1).max(5),
  comment: z.string().trim().max(2000).optional(),
});

export async function GET(request: NextRequest) {
  const packageId = request.nextUrl.searchParams.get("packageId");
  if (!packageId) {
    return NextResponse.json({ error: "packageId required" }, { status: 400 });
  }

  const take = Math.min(Math.max(Number(request.nextUrl.searchParams.get("take")) || 10, 1), 50);
  const skip = Math.max(Number(request.nextUrl.searchParams.get("skip")) || 0, 0);
  const where = { packageId };

  const [reviews, total, agg] = await Promise.all([
    prisma.review.findMany({
      where,
      include: { user: { select: { name: true } } },
      orderBy: { createdAt: "desc" },
      take,
      skip,
    }),
    prisma.review.count({ where }),
    prisma.review.aggregate({ where, _avg: { rating: true } }),
  ]);

  return NextResponse.json({ reviews, total, average: agg._avg.rating ?? 0 });
}

export async function POST(request: NextRequest) {
  const session = await getSession(request.headers);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  const parsed = ReviewSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten().fieldErrors }, { status: 400 });
  }

  const { packageId, rating, comment } = parsed.data;

  const booking = await prisma.booking.findFirst({
    where: {
      userId: session.user.id,
      packageId,
      status: "completed",
    },
    orderBy: { travelDate: "desc" },
    select: { status: true, travelDate: true },
  });
  if (!booking || !canReviewBooking(booking)) {
    return NextResponse.json(
      { error: "Only travelers who have completed this trip can review it" },
      { status: 403 },
    );
  }

  try {
    const review = await prisma.$transaction(async (tx) => {
      // Serialize rating recalculation so concurrent reviews cannot overwrite each other.
      await tx.$queryRaw`SELECT id FROM "Package" WHERE id = ${packageId} FOR UPDATE`;

      const review = await tx.review.create({
        data: {
          userId: session.user.id,
          packageId,
          rating,
          comment: comment || null,
        },
      });

      const agg = await tx.review.aggregate({
        where: { packageId },
        _avg: { rating: true },
        _count: true,
      });

      await tx.package.update({
        where: { id: packageId },
        data: {
          rating: agg._avg.rating ?? 5,
          reviewCount: agg._count,
        },
      });

      return review;
    });

    return NextResponse.json(review, { status: 201 });
  } catch (e: unknown) {
    if (isPrismaError(e, "P2002")) {
      return NextResponse.json({ error: "You already reviewed this package" }, { status: 409 });
    }
    throw e;
  }
}
