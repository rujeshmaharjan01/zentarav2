import type { MetadataRoute } from "next";
import { prisma } from "@/lib/prisma";
import { SITE_URL } from "@/lib/site";

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = SITE_URL;

  const [packages, destinations] = await Promise.all([
    prisma.package.findMany({
      where: { available: true },
      select: { id: true, updatedAt: true },
    }),
    prisma.destination.findMany({
      select: { slug: true, updatedAt: true },
    }),
  ]);

  const packageUrls = packages.map((pkg) => ({
    url: `${baseUrl}/packages/${pkg.id}`,
    lastModified: pkg.updatedAt,
    changeFrequency: "weekly" as const,
    priority: 0.8,
  }));

  const destinationUrls = destinations.map((d) => ({
    url: `${baseUrl}/destinations/${d.slug}`,
    lastModified: d.updatedAt,
    changeFrequency: "weekly" as const,
    priority: 0.7,
  }));

  return [
    { url: baseUrl, changeFrequency: "daily", priority: 1 },
    { url: `${baseUrl}/packages`, changeFrequency: "daily", priority: 0.9 },
    { url: `${baseUrl}/destinations`, changeFrequency: "weekly", priority: 0.8 },
    { url: `${baseUrl}/sign-in`, changeFrequency: "never", priority: 0.3 },
    { url: `${baseUrl}/sign-up`, changeFrequency: "never", priority: 0.3 },
    ...destinationUrls,
    ...packageUrls,
  ];
}
