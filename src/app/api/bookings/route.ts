import { after, NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { sendMail } from "@/lib/mail";
import { formatDay, parseDay } from "@/lib/date";
import { roundMoney, escapeHtml } from "@/lib/utils";
import { BookingSchema, bookingRequestError } from "@/lib/booking-rules";
import { SITE_URL } from "@/lib/site";

export async function GET(request: NextRequest) {
  const session = await getSession(request.headers);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const bookings = await prisma.booking.findMany({
    where: { userId: session.user.id },
    select: {
      id: true,
      packageId: true,
      travelDate: true,
      guests: true,
      status: true,
      createdAt: true,
      name: true,
      email: true,
      phone: true,
      package: {
        select: {
          id: true,
          title: true,
          imageUrl: true,
          destinationRel: { select: { name: true } },
        },
      },
    },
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

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  const parsed = BookingSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten().fieldErrors }, { status: 400 });
  }

  const { packageId, travelDate, guests, name, email, phone, specialRequests } = parsed.data;

  let day: Date;
  try {
    day = parseDay(travelDate);
  } catch {
    return NextResponse.json({ error: "Invalid travel date" }, { status: 400 });
  }

  try {
    const pkg = await prisma.package.findUnique({ where: { id: packageId } });
    if (!pkg) {
      return NextResponse.json({ error: "Package not found" }, { status: 404 });
    }

    const requestError = bookingRequestError(
      { travelDate: day, guests },
      { available: pkg.available, maxGroupSize: pkg.maxGroupSize },
    );
    if (requestError) {
      return NextResponse.json({ error: requestError }, { status: 400 });
    }

    const recent = await prisma.booking.count({
      where: {
        userId: session.user.id,
        createdAt: { gte: new Date(Date.now() - 60 * 60 * 1000) },
      },
    });
    if (recent >= 5) {
      return NextResponse.json(
        { error: "You have sent several requests already. Please contact us directly for more." },
        { status: 429 },
      );
    }

    // No capacity gate: requests are always accepted and availability is confirmed manually.
    // shortcut: money stays Float, rounded to cents on write; move to Int cents or Decimal if sub-cent math appears.
    const booking = await prisma.booking.create({
      data: {
        userId: session.user.id,
        packageId,
        travelDate: day,
        guests,
        totalPrice: roundMoney(pkg.price * guests),
        name: name || null,
        email: email || null,
        phone: phone || null,
        specialRequests: specialRequests || null,
      },
    });

    const customerEmail = email || session.user.email;
    const notifyEmail =
      process.env.BOOKING_NOTIFY_EMAIL || process.env.SMTP_FROM || "zentaratravel@gmail.com";
    const title = escapeHtml(pkg.title);
    const guestName = escapeHtml(name || session.user.name);

    after(async () => {
      const results = await Promise.allSettled([
        customerEmail
          ? sendMail({
              to: customerEmail,
              subject: `Booking Received — ${pkg.title}`,
              html: `
                <h2>We've received your request</h2>
                <p>We'll review availability and email your tailored quote within 24 hours.</p>
                <p><strong>Package:</strong> ${title}</p>
                <p><strong>Date:</strong> ${formatDay(day)}</p>
                <p><strong>Guests:</strong> ${guests}</p>
                <p><strong>Status:</strong> Awaiting quote</p>
                <p><a href="${SITE_URL}/dashboard">View your request</a></p>
                <br>
                <p>For questions, reply to this email or call +977-9761506543.</p>
                <p>— Zentara Travels</p>
              `,
            })
          : Promise.resolve(),
        sendMail({
          to: notifyEmail,
          subject: `New booking request — ${pkg.title}`,
          html: `
            <h2>New booking request</h2>
            <p><strong>Package:</strong> ${title}</p>
            <p><strong>Date:</strong> ${formatDay(day)}</p>
            <p><strong>Guests:</strong> ${guests}</p>
            <p><strong>Name:</strong> ${guestName}</p>
            <p><strong>Email:</strong> ${escapeHtml(customerEmail)}</p>
            <p><strong>Phone:</strong> ${escapeHtml(phone || "—")}</p>
            <p><strong>Requests:</strong> ${escapeHtml(specialRequests || "—")}</p>
            <p><a href="${SITE_URL}/admin/bookings">Open the admin bookings page</a></p>
          `,
        }),
      ]);

      for (const result of results) {
        if (result.status === "rejected") {
          console.error("booking email failed:", result.reason);
        }
      }
    });

    return NextResponse.json({ id: booking.id, status: booking.status }, { status: 201 });
  } catch (e: unknown) {
    console.error("POST /api/bookings error:", e);
    return NextResponse.json(
      { error: "Could not create your request. Please try again." },
      { status: 500 },
    );
  }
}
