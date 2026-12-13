import { expect, test } from "bun:test";
import { canReviewBooking } from "../src/lib/review-rules";

const now = new Date("2026-12-10T12:00:00.000Z");

test("only completed past trips can be reviewed", () => {
  expect(canReviewBooking({ status: "confirmed", travelDate: "2026-12-01" }, now)).toBe(false);
  expect(canReviewBooking({ status: "completed", travelDate: "2026-12-20" }, now)).toBe(false);
  expect(canReviewBooking({ status: "completed", travelDate: "2026-12-01" }, now)).toBe(true);
});
