import { expect, test } from "bun:test";
import { formatMoney, roundMoney } from "../src/lib/utils";

test("money is rounded to cents on write", () => {
  expect(roundMoney(1499.99 * 3)).toBe(4499.97);
});

test("money is formatted without float noise", () => {
  expect(formatMoney(4499.970000001)).toBe("$4,499.97");
  expect(formatMoney(1449)).toBe("$1,449");
});
