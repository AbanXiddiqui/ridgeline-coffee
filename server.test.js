import test from "node:test";
import assert from "node:assert/strict";
process.env.DB_FILE = ":memory:";
process.env.ADMIN_KEY = "test-only-key-123";
const { server } = await import("./server.js");
await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
test.after(() => server.close());
async function request(path, body, auth = false) {
  const r = await fetch(
    "http://127.0.0.1:" + server.address().port + "/api/" + path,
    {
      method: body ? "POST" : "GET",
      headers: {
        "Content-Type": "application/json",
        Authorization: auth ? "Bearer " + process.env.ADMIN_KEY : "",
      },
      body: JSON.stringify(body),
    },
  );
  return [r.status, await r.json()];
}
const item = { id: 1, qty: 1, grind: "Filter" };
test("atomic checkout rejects combined overbooking", async () => {
  const [status] = await request("orders", {
    customer: "A",
    items: [item, { ...item, qty: 12 }],
  });
  assert.equal(status, 409);
  assert.equal((await request("coffees"))[1][0].stock, 12);
});
test("prices come from catalog and staff changes are guarded", async () => {
  const [, o] = await request("orders", {
    customer: "A",
    items: [{ ...item, price: 1 }],
  });
  assert.equal(o.total, 2600);
  assert.equal((await request("admin/orders"))[0], 401);
  assert.equal((await request("admin/advance", o, true))[1].status, "Roasting");
  assert.equal((await request("admin/advance", o, true))[0], 409);
  assert.equal((await request("orders/" + o.id))[1].status, "Roasting");
});
test("rejects negative units and supports restocking", async () => {
  assert.equal(
    (
      await request("orders", { customer: "A", items: [{ ...item, qty: -1 }] })
    )[0],
    400,
  );
  assert.equal(
    (await request("admin/restock", { id: 2, qty: 5 }, true))[1].stock,
    21,
  );
});
