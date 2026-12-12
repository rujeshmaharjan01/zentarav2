import { PrismaPg } from "@prisma/adapter-pg";
import { setDefaultAutoSelectFamilyAttemptTimeout } from "node:net";
import { PrismaClient } from "@/generated/prisma/client";

// Neon's TCP handshake can take 2-8s; a shorter happy-eyeballs timeout aborts it with ETIMEDOUT.
setDefaultAutoSelectFamilyAttemptTimeout(5000);

const databaseUrl = process.env.DATABASE_URL;

if (!databaseUrl) {
  throw new Error("DATABASE_URL is not set");
}

const adapter = new PrismaPg({
  connectionString: databaseUrl,
  connectionTimeoutMillis: 30000,
  idleTimeoutMillis: 240000,
  keepAlive: true,
});

const READ_OPS = new Set([
  "findUnique",
  "findUniqueOrThrow",
  "findFirst",
  "findFirstOrThrow",
  "findMany",
  "count",
  "aggregate",
  "groupBy",
]);
const CONNECTION_ERROR =
  /connection|timeout|ECONNRESET|ETIMEDOUT|can't reach database/i;

function isTransientDbError(e: unknown) {
  const err = e as { code?: string; message?: string };
  return (
    ["P1001", "P1002", "P1017", "P2024"].includes(err.code ?? "") ||
    CONNECTION_ERROR.test(err.message ?? "")
  );
}

// Neon's pooler occasionally drops the first connection after idle; reads are safe to retry once.
const extended = new PrismaClient({ adapter }).$extends({
  query: {
    $allModels: {
      async $allOperations({ operation, args, query }) {
        if (!READ_OPS.has(operation)) return query(args);
        try {
          return await query(args);
        } catch (e) {
          if (!isTransientDbError(e)) throw e;
          return query(args);
        }
      },
    },
  },
});

const globalForPrisma = globalThis as unknown as { prisma: typeof extended };

export const prisma = globalForPrisma.prisma ?? extended;

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;
