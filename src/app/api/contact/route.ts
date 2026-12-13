import { NextRequest, NextResponse } from "next/server";
import { sendMail } from "@/lib/mail";
import { escapeHtml } from "@/lib/utils";
import { allowRequest } from "@/lib/rate-limit";
import { z } from "zod";

const ContactSchema = z.object({
  name: z.string().min(1).max(100),
  email: z.string().email().max(254),
  message: z.string().min(10).max(5000),
  website: z.string().optional(),
});

function clientIp(request: NextRequest) {
  return (
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip") ||
    "unknown"
  );
}

export async function POST(request: NextRequest) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  const parsed = ContactSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten().fieldErrors }, { status: 400 });
  }

  const { name, email, message, website } = parsed.data;

  // Honeypot: bots fill hidden fields, humans never see them.
  if (website) {
    return NextResponse.json({ ok: true });
  }

  if (!(await allowRequest(`contact:${clientIp(request)}`, 5, 60 * 60 * 1000))) {
    return NextResponse.json(
      { error: "Too many messages. Please try again later." },
      { status: 429 },
    );
  }

  try {
    await sendMail({
      to: process.env.SMTP_FROM || "zentaratravel@gmail.com",
      subject: `Contact from ${name.replace(/[\r\n]/g, " ")}`,
      html: `
        <h2>New Contact Message</h2>
        <p><strong>Name:</strong> ${escapeHtml(name)}</p>
        <p><strong>Email:</strong> ${escapeHtml(email)}</p>
        <p><strong>Message:</strong></p>
        <p>${escapeHtml(message).replace(/\n/g, "<br>")}</p>
      `,
    });
  } catch (e) {
    console.error("contact email failed:", e);
    return NextResponse.json(
      { error: "Could not send your message. Please email us directly at zentaratravel@gmail.com." },
      { status: 503 },
    );
  }

  return NextResponse.json({ ok: true });
}
