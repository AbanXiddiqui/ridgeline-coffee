import { web, database, check, transaction, field } from "./http.js";
import { randomUUID } from "node:crypto";
const db = database(process.env.DB_FILE || "coffee.sqlite");
db.exec(`CREATE TABLE IF NOT EXISTS coffee(id INTEGER PRIMARY KEY,name TEXT,origin TEXT,roast TEXT,notes TEXT,price INTEGER,stock INTEGER CHECK(stock>=0));
CREATE TABLE IF NOT EXISTS orders(id TEXT PRIMARY KEY,customer TEXT,items TEXT,total INTEGER,status TEXT DEFAULT 'Received',created TEXT DEFAULT CURRENT_TIMESTAMP);`);
const seed = db.prepare("INSERT OR IGNORE INTO coffee VALUES(?,?,?,?,?,?,?)");
for (const row of [
  [1, "Daybreak", "Ethiopia", "Light", "Peach · Jasmine · Honey", 2600, 12],
  [
    2,
    "Highland",
    "Colombia",
    "Medium",
    "Red apple · Caramel · Almond",
    2350,
    16,
  ],
  [3, "Nightfall", "Brazil", "Dark", "Cocoa · Walnut · Molasses", 2100, 9],
  [4, "Wild Fig", "Kenya", "Light", "Blackcurrant · Fig · Citrus", 2800, 8],
  [5, "Cloud Forest", "Guatemala", "Medium", "Plum · Toffee · Cacao", 2500, 14],
  [6, "Ember", "Indonesia", "Dark", "Clove · Dark chocolate · Cedar", 2400, 6],
])
  seed.run(...row);
const find = db.prepare("SELECT * FROM coffee WHERE id=?");
const stages = ["Received", "Roasting", "Ready", "Collected"];
function receipt(id) {
  const order = db.prepare("SELECT * FROM orders WHERE id=?").get(id);
  check(order, "Order not found", 404);
  return { ...order, items: JSON.parse(order.items) };
}
export const server = web((route, b, req) => {
  if (route === "GET coffees")
    return db.prepare("SELECT * FROM coffee ORDER BY id").all();
  if (route === "POST orders")
    return transaction(db, () => {
      const customer = field(b.customer, 60);
      check(
        Array.isArray(b.items) && b.items.length && b.items.length <= 18,
        "Choose at least one coffee.",
      );
      let total = 0;
      const items = b.items.map((item) => {
        check(
          Number.isInteger(item?.id) &&
            Number.isInteger(item.qty) &&
            item.qty > 0 &&
            item.qty <= 99,
        );
        check(["Whole bean", "Filter", "Espresso"].includes(item.grind));
        const c = find.get(item.id);
        check(
          c && c.stock >= item.qty,
          "Stock changed. Check your bag and try again.",
          409,
        );
        db.prepare("UPDATE coffee SET stock=stock-? WHERE id=?").run(
          item.qty,
          c.id,
        );
        total += c.price * item.qty;
        return {
          id: c.id,
          name: c.name,
          price: c.price,
          qty: item.qty,
          grind: item.grind,
        };
      });
      const id = randomUUID();
      db.prepare(
        "INSERT INTO orders(id,customer,items,total) VALUES(?,?,?,?)",
      ).run(id, customer, JSON.stringify(items), total);
      return receipt(id);
    });
  if (/^GET orders\/[a-f0-9-]{36}$/.test(route))
    return receipt(route.split("/")[1]);
  if (route.includes(" admin/")) {
    check(
      process.env.ADMIN_KEY?.length >= 16 &&
        req.headers.authorization === "Bearer " + process.env.ADMIN_KEY,
      "Staff key required.",
      401,
    );
    if (route === "GET admin/orders")
      return db
        .prepare("SELECT id FROM orders ORDER BY rowid DESC LIMIT 100")
        .all()
        .map((o) => receipt(o.id));
    if (route === "POST admin/advance")
      return transaction(db, () => {
        const o = receipt(field(b.id));
        const next = stages[stages.indexOf(o.status) + 1];
        check(
          next && o.status === b.status,
          "Order changed. Refresh the queue.",
          409,
        );
        db.prepare("UPDATE orders SET status=? WHERE id=?").run(next, o.id);
        return receipt(o.id);
      });
    if (route === "POST admin/restock") {
      check(
        Number.isInteger(b.id) &&
          Number.isInteger(b.qty) &&
          b.qty >= 1 &&
          b.qty <= 100 &&
          find.get(b.id),
      );
      db.prepare("UPDATE coffee SET stock=stock+? WHERE id=?").run(b.qty, b.id);
      return find.get(b.id);
    }
  }
});
if (import.meta.main)
  server.listen(Number(process.env.PORT || 3000), "127.0.0.1", () =>
    console.log("Ridgeline http://127.0.0.1:" + server.address().port),
  );
