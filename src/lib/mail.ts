import nodemailer from "nodemailer";

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: Number(process.env.SMTP_PORT) || 587,
  secure: false,
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
});

export async function sendMail({
  to,
  subject,
  html,
}: {
  to: string;
  subject: string;
  html: string;
}) {
  // ponytail: skip mail in dev, fail loudly in production instead of pretending it sent.
  if (!process.env.SMTP_HOST) {
    if (process.env.NODE_ENV !== "production") {
      console.log("[mail] SMTP not configured, skipping:", subject);
      return;
    }
    throw new Error("SMTP_HOST is not configured");
  }
  await transporter.sendMail({
    from: process.env.SMTP_FROM || process.env.SMTP_USER,
    to,
    subject,
    html,
  });
}
