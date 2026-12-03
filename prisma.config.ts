import { defineConfig } from "prisma/config";

// Prisma 7 no longer loads .env automatically; Vercel provides env vars directly.
try { process.loadEnvFile(); } catch {}

export default defineConfig({
  schema: "prisma/schema.prisma",
  datasource: {
    url: process.env.DATABASE_URL!,
  },
  migrations: {
    seed: "bunx tsx prisma/seed.ts",
  },
});
