import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { roundMoney } from "@/lib/utils";
import { NextResponse } from "next/server";
import { z } from "zod";

// Keep in sync with images.remotePatterns in next.config.ts.
const IMAGE_HOSTS = ["images.pexels.com", "videos.pexels.com"];

export const ImageUrlSchema = z.string().url().refine((value) => {
  try {
    return IMAGE_HOSTS.includes(new URL(value).hostname);
  } catch {
    return false;
  }
}, `Image URL must be hosted on ${IMAGE_HOSTS.join(" or ")}`);

export const OptionalImageUrlSchema = z
  .union([ImageUrlSchema, z.literal("")])
  .transform((value) => value || null)
  .optional()
  .nullable();

export const PackageSchema = z.object({
  title: z.string().min(1),
  description: z.string().min(1),
  destinationId: z.string().nullable().optional(),
  price: z.number().positive(),
  duration: z.number().int().positive(),
  imageUrl: OptionalImageUrlSchema,
  category: z.string().optional(),
  tag: z.string().nullable().optional(),
  maxGroupSize: z.number().int().positive().optional(),
  rating: z.number().min(1).max(5).optional(),
  available: z.boolean().optional(),
  highlights: z.array(z.string()).optional(),
  itinerary: z.array(z.record(z.string(), z.string().nullable())).optional(),
  images: z.array(ImageUrlSchema).optional(),
});

type PackageInput = z.infer<typeof PackageSchema>;

export function buildPackageData(b: PackageInput) {
  return {
    title: b.title, description: b.description,
    destinationId: b.destinationId || null,
    imageUrl: b.imageUrl || null, category: b.category || "trek", tag: b.tag || null,
    price: roundMoney(b.price), duration: b.duration, maxGroupSize: b.maxGroupSize || 20,
    rating: b.rating ?? 5, available: b.available ?? true,
    highlights: b.highlights || [], itinerary: b.itinerary || [],
    images: b.images || [],
  };
}

export async function requireAdmin(request: Request) {
  const session = await getSession(request.headers);
  if (!session) {
    return { user: null, error: NextResponse.json({ error: "Unauthorized" }, { status: 401 }) };
  }
  const user = await prisma.user.findUnique({ where: { id: session.user.id } });
  if (!user || user.role !== "admin") {
    return { user: null, error: NextResponse.json({ error: "Forbidden" }, { status: 403 }) };
  }
  return { user, error: null };
}

export function isPrismaError(e: unknown, code: string): boolean {
  return !!e && typeof e === "object" && "code" in e && (e as Record<string, unknown>).code === code;
}
