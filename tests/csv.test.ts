import { expect, test } from "bun:test";
import { toCsv } from "../src/lib/csv";

test("CSV quotes commas, quotes and formulas", () => {
  expect(toCsv(
    ["name", "note"],
    [["Doe, John", 'He said "hi"'], ["=1+1", "@cmd"]],
  )).toBe([
    '"name","note"',
    '"Doe, John","He said ""hi"""',
    '"\'=1+1","\'@cmd"',
  ].join("\r\n"));
});
