import { expect, test } from "bun:test";
import { GET } from "../src/app/api/admin/bookings/route";

test("admin APIs reject a request with no session", async () => {
  const res = await GET(new Request("http://localhost/api/admin/bookings"));
  expect(res.status).toBe(401);
});
