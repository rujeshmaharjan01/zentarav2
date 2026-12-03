import { NextRequest, NextResponse } from "next/server";
import { sendMail } from "@/lib/mail";
import { escapeHtml } from "@/lib/utils";
import { z } from "zod";

const ContactSchema = z.object({
  name: z.string().min(1).max(100),
  email: z.string().email(),
  message: z.string().min(10).max(5000),
  website: z.string().optional(),
});

export async function POST(request: NextRequest) {
  const parsed = ContactSchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten().fieldErrors }, { status: 400 });
  }

  const { name, email, message, website } = parsed.data;

  // Honeypot: bots fill hidden fields, humans never see them.
  if (website) {
    return NextResponse.json({ ok: true });
  }

  await sendMail({
    to: process.env.SMTP_FROM || "zentaratravel@gmail.com",
    subject: `Contact from ${name}`,
    html: `
      <h2>New Contact Message</h2>
      <p><strong>Name:</strong> ${escapeHtml(name)}</p>
      <p><strong>Email:</strong> ${escapeHtml(email)}</p>
      <p><strong>Message:</strong></p>
      <p>${escapeHtml(message).replace(/\n/g, "<br>")}</p>
    `,
  });

  return NextResponse.json({ ok: true });
}
