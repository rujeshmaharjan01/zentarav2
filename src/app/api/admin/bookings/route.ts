import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/admin-auth";
import { NextResponse } from "next/server";

export async function GET(request: Request) {
  const { error } = await requireAdmin(request);
  if (error) return error;

  const bookings = await prisma.booking.findMany({
    orderBy: { createdAt: "desc" },
    // shortcut: newest 200; add server-side pagination when older records matter.
    take: 200,
    select: {
      id: true,
      travelDate: true,
      guests: true,
      totalPrice: true,
      status: true,
      createdAt: true,
      name: true,
      email: true,
      phone: true,
      specialRequests: true,
      user: { select: { name: true, email: true } },
      package: {
        select: {
          title: true,
          duration: true,
          destinationRel: { select: { name: true } },
        },
      },
    },
  });

  return NextResponse.json(bookings);
}
