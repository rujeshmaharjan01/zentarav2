import { after, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin, isPrismaError } from "@/lib/admin-auth";
import { sendMail } from "@/lib/mail";
import { escapeHtml, formatMoney } from "@/lib/utils";
import { formatDay } from "@/lib/date";
import { SITE_URL } from "@/lib/site";
import { z } from "zod";

const BookingUpdateSchema = z
  .object({
    status: z.enum(["pending", "confirmed", "cancelled", "completed"]).optional(),
    totalPrice: z.number().positive().max(1_000_000).optional(),
  })
  .refine((value) => value.status !== undefined || value.totalPrice !== undefined, {
    message: "Nothing to update",
  });

const STATUS_SUBJECT: Record<string, string> = {
  pending: "Booking pending",
  confirmed: "Booking confirmed",
  cancelled: "Booking cancelled",
  completed: "Trip completed",
};

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { error } = await requireAdmin(request);
  if (error) return error;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  const parsed = BookingUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten().formErrors[0] ?? "Invalid update" }, { status: 400 });
  }

  const { id } = await params;
  const { status, totalPrice } = parsed.data;

  try {
    const booking = await prisma.booking.findUnique({
      where: { id },
      include: {
        user: { select: { name: true, email: true } },
        package: { select: { title: true } },
      },
    });
    if (!booking) {
      return NextResponse.json({ error: "Booking not found" }, { status: 404 });
    }

    const updated = await prisma.booking.update({
      where: { id },
      data: {
        ...(status ? { status } : {}),
        ...(totalPrice !== undefined ? { totalPrice } : {}),
      },
    });

    if (status && status !== booking.status) {
      const to = booking.email || booking.user.email;
      const title = escapeHtml(booking.package.title);
      const name = escapeHtml(booking.name || booking.user.name);
      const quote = formatMoney(updated.totalPrice);

      after(async () => {
        try {
          await sendMail({
            to,
            subject: `${STATUS_SUBJECT[status]} — ${booking.package.title}`,
            html: `
              <h2>${STATUS_SUBJECT[status]}</h2>
              <p>Hi ${name},</p>
              ${status === "confirmed"
                ? `<p>Your trip is confirmed. Your quote total is <strong>${quote}</strong> for ${updated.guests} guest${updated.guests === 1 ? "" : "s"}.</p>`
                : status === "cancelled"
                  ? "<p>Your booking request has been cancelled. If this was a mistake, reply to this email.</p>"
                  : status === "completed"
                    ? "<p>Welcome back. We would love to hear how the trip went — you can leave a review from your dashboard.</p>"
                    : "<p>Your booking is back in the queue. We will email your quote shortly.</p>"}
              <p><strong>Package:</strong> ${title}</p>
              <p><strong>Travel date:</strong> ${formatDay(updated.travelDate)}</p>
              <p><strong>Guests:</strong> ${updated.guests}</p>
              <p><a href="${SITE_URL}/dashboard">View your booking</a></p>
              <br>
              <p>For questions, reply to this email or call +977-9761506543.</p>
              <p>— Zentara Travels</p>
            `,
          });
        } catch (e) {
          console.error("booking status email failed:", e);
        }
      });
    }

    return NextResponse.json(updated);
  } catch (e: unknown) {
    if (isPrismaError(e, "P2025")) {
      return NextResponse.json({ error: "Booking not found" }, { status: 404 });
    }
    console.error("PATCH /api/admin/bookings error:", e);
    return NextResponse.json({ error: "Failed to update booking" }, { status: 500 });
  }
}
