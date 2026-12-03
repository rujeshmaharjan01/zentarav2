import { expect, test } from "bun:test";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";

const databaseUrl = process.env.TEST_DATABASE_URL;

test.skipIf(!databaseUrl)("two concurrent bookings cannot oversell a package date", async () => {
  const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: databaseUrl! }) });
  const suffix = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
  const bookingDay = new Date("2030-01-01T00:00:00.000Z");
  let packageId: string | undefined;
  const userIds: string[] = [];

  try {
    const pkg = await prisma.package.create({
      data: { title: `Capacity test ${suffix}`, description: "test", price: 100, duration: 1, maxGroupSize: 10 },
    });
    packageId = pkg.id;

    const users = await Promise.all([0, 1].map(async (i) => {
      const user = await prisma.user.create({
        data: { id: `test-${suffix}-${i}`, name: "Test User", email: `test-${suffix}-${i}@test.invalid` },
      });
      userIds.push(user.id);
      return user;
    }));

    const book = (userId: string) => prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT id FROM "Package" WHERE id = ${pkg.id} FOR UPDATE`;
      const locked = await tx.package.findUniqueOrThrow({ where: { id: pkg.id } });
      const sum = await tx.booking.aggregate({
        _sum: { guests: true },
        where: { packageId: pkg.id, status: { not: "cancelled" }, travelDate: bookingDay },
      });
      if ((sum._sum.guests || 0) + 6 > locked.maxGroupSize) throw new Error("Only spots left");
      return tx.booking.create({
        data: { userId, packageId: pkg.id, travelDate: bookingDay, guests: 6, totalPrice: 600 },
      });
    });

    const results = await Promise.allSettled([book(users[0].id), book(users[1].id)]);
    expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(1);

    const total = await prisma.booking.aggregate({
      _sum: { guests: true },
      where: { packageId: pkg.id },
    });
    expect(total._sum.guests).toBe(6);
  } finally {
    if (packageId) {
      await prisma.booking.deleteMany({ where: { packageId } });
      await prisma.package.delete({ where: { id: packageId } });
    }
    if (userIds.length) {
      await prisma.user.deleteMany({ where: { id: { in: userIds } } });
    }
    await prisma.$disconnect();
  }
});
