import { expect, test } from "bun:test";
import { BookingSchema, bookingRequestError } from "../src/lib/booking-rules";
import { parseDay } from "../src/lib/date";

const pkg = { available: true, maxGroupSize: 20 };
const later = new Date("2026-12-10T12:00:00.000Z");

test("booking input validates email and guest bounds", () => {
  const base = { packageId: "p1", travelDate: "2026-12-05", guests: "2" };

  expect(BookingSchema.safeParse(base).success).toBe(true);
  expect(BookingSchema.safeParse({ ...base, email: "not-an-email" }).success).toBe(false);
  expect(BookingSchema.safeParse({ ...base, guests: "1001" }).success).toBe(false);
  expect(BookingSchema.safeParse({ ...base, guests: "0" }).success).toBe(false);
});

test("unavailable packages are rejected", () => {
  expect(
    bookingRequestError(
      { travelDate: parseDay("2026-12-05"), guests: 2 },
      { ...pkg, available: false },
      later,
    ),
  ).toBe("This trip is not currently available.");
});

test("too many guests and past dates are rejected", () => {
  expect(
    bookingRequestError({ travelDate: parseDay("2026-12-20"), guests: 21 }, pkg, later),
  ).toContain("up to 20");
  expect(
    bookingRequestError({ travelDate: parseDay("2026-12-09"), guests: 2 }, pkg, later),
  ).toBe("Choose a future travel date.");
});

test("a valid future request passes", () => {
  expect(
    bookingRequestError({ travelDate: parseDay("2026-12-20"), guests: 2 }, pkg, later),
  ).toBeNull();
});
