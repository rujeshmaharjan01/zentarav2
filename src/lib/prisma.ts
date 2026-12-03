import { PrismaPg } from "@prisma/adapter-pg";
import { setDefaultAutoSelectFamilyAttemptTimeout } from "node:net";
import { PrismaClient } from "@/generated/prisma/client";

// Node aborts each IPv4 attempt after 250ms; Neon's handshake takes ~350ms from here.
setDefaultAutoSelectFamilyAttemptTimeout(1000);

const databaseUrl = process.env.DATABASE_URL;

if (!databaseUrl) {
  throw new Error("DATABASE_URL is not set");
}

const adapter = new PrismaPg({
  connectionString: databaseUrl,
});

const globalForPrisma = globalThis as unknown as { prisma: PrismaClient };

export const prisma = globalForPrisma.prisma ?? new PrismaClient({ adapter });

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;
