import { prisma } from "@/lib/prisma";

/**
 * Fixed-window limiter shared by every process through Postgres.
 * The upsert is atomic, so concurrent requests cannot lose a count.
 */
export async function allowRequest(key: string, limit: number, windowMs: number) {
  const now = new Date();
  const resetAt = new Date(now.getTime() + windowMs);

  try {
    const rows = await prisma.$queryRaw<{ count: number }[]>`
      INSERT INTO "rate_limit" ("key", "count", "resetAt")
      VALUES (${key}, 1, ${resetAt})
      ON CONFLICT ("key") DO UPDATE SET
        "count" = CASE WHEN "rate_limit"."resetAt" <= ${now} THEN 1 ELSE "rate_limit"."count" + 1 END,
        "resetAt" = CASE WHEN "rate_limit"."resetAt" <= ${now} THEN ${resetAt} ELSE "rate_limit"."resetAt" END
      RETURNING "count"
    `;

    if (Math.random() < 0.01) {
      prisma.rateLimit
        .deleteMany({ where: { resetAt: { lt: new Date(now.getTime() - 86_400_000) } } })
        .catch(() => {});
    }

    return Number(rows[0]?.count ?? 1) <= limit;
  } catch (error) {
    // Availability beats a hard failure: the DB being down is already a bigger alert.
    console.error("rate limit failed:", error);
    return true;
  }
}
