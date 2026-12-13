import { expect, test } from "bun:test";
import { formatDay, formatDayShort, parseDay, toDayString } from "../src/lib/date";

test("a Nepal calendar day stays the same day in UTC", () => {
  const day = parseDay("2026-12-05");
  expect(day.toISOString()).toBe("2026-12-05T00:00:00.000Z");
  expect(formatDay(day)).toBe("Saturday, December 5, 2026");
  expect(formatDayShort(day)).toBe("Dec 5, 2026");
});

test("the date picker serializes its local calendar day", () => {
  expect(toDayString(new Date(2026, 11, 5))).toBe("2026-12-05");
});

test("impossible dates are rejected", () => {
  expect(() => parseDay("2026-02-31")).toThrow("Invalid date");
  expect(() => parseDay("nope")).toThrow("Invalid date");
});
