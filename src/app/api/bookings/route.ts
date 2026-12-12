import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { sendMail } from "@/lib/mail";
import { formatDay, parseDay } from "@/lib/date";
import { roundMoney } from "@/lib/utils";
import { z } from "zod";

const BookingSchema = z.object({
  packageId: z.string().min(1),
  travelDate: z.string().min(1),
  guests: z.union([z.number().int().positive(), z.string().min(1)]),
  name: z.string().optional(),
  email: z.string().optional(),
  phone: z.string().optional(),
  specialRequests: z.string().optional(),
});

export async function GET(request: NextRequest) {
  const session = await getSession(request.headers);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const bookings = await prisma.booking.findMany({
    where: { userId: session.user.id },
    include: { package: { select: { id: true, title: true, imageUrl: true, destinationRel: { select: { name: true } } } } },
    orderBy: { createdAt: "desc" },
  });

  const packageIds = [...new Set(bookings.map((b) => b.packageId))];
  const reviews = packageIds.length
    ? await prisma.review.findMany({
        where: { userId: session.user.id, packageId: { in: packageIds } },
        select: { packageId: true },
      })
    : [];
  const reviewed = new Set(reviews.map((r) => r.packageId));

  return NextResponse.json(bookings.map((b) => ({ ...b, hasReview: reviewed.has(b.packageId) })));
}

export async function POST(request: NextRequest) {
  const session = await getSession(request.headers);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const parsed = BookingSchema.safeParse(await request.json());
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.flatten().fieldErrors }, { status: 400 });
    }

    const { packageId, travelDate, guests, name, email, phone, specialRequests } = parsed.data;
    const guestCount = typeof guests === "string" ? Number(guests) : guests;
    if (!Number.isInteger(guestCount) || guestCount <= 0) {
      return NextResponse.json({ error: "Invalid guest count" }, { status: 400 });
    }

    let day: Date;
    try {
      day = parseDay(travelDate);
    } catch {
      return NextResponse.json({ error: "Invalid travel date" }, { status: 400 });
    }
    const pkg = await prisma.package.findUnique({ where: { id: packageId } });
    if (!pkg) {
      return NextResponse.json({ error: "Package not found" }, { status: 404 });
    }

    // No capacity gate: requests are always accepted and availability is confirmed manually.
    // shortcut: money stays Float, rounded to cents on write; move to Int cents or Decimal if sub-cent math appears.
    const booking = await prisma.booking.create({
      data: {
        userId: session.user.id,
        packageId,
        travelDate: day,
        guests: guestCount,
        totalPrice: roundMoney(pkg.price * guestCount),
        name: name || null,
        email: email || null,
        phone: phone || null,
        specialRequests: specialRequests || null,
      },
    });

    const toEmail = email || session.user.email;
    if (toEmail) {
      sendMail({
        to: toEmail,
        subject: `Booking Received — ${pkg.title}`,
        html: `
          <h2>We've received your request</h2>
          <p>We'll review availability and email your tailored quote within 24 hours.</p>
          <p><strong>Package:</strong> ${pkg.title}</p>
          <p><strong>Date:</strong> ${formatDay(day)}</p>
          <p><strong>Guests:</strong> ${guestCount}</p>
          <p><strong>Status:</strong> Awaiting quote</p>
          <br>
          <p>For questions, reply to this email or call +977-9761506543.</p>
          <p>— Zentara Travels</p>
        `,
      }).catch(console.error);
    }

    return NextResponse.json(booking);
  } catch (e: unknown) {
    const message = e instanceof Error ? e.message : String(e);
    console.error("POST /api/bookings error:", message, e);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
