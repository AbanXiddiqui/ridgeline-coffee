const products = [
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
];
const stages = ["Received", "Roasting", "Ready", "Collected"];
const storageKey = "ridgeline.demo.v1";
function initialState() {
  return {
    coffees: products.map(([id, name, origin, roast, notes, price, stock]) => ({
      id,
      name,
      origin,
      roast,
      notes,
      price,
      stock,
    })),
    orders: [],
  };
}
export function request(path, body) {
  const state = JSON.parse(localStorage.getItem(storageKey)) || initialState();
  const { coffees, orders } = state;
  const save = (result) => {
    localStorage.setItem(storageKey, JSON.stringify(state));
    return result;
  };
  const product = (id) => coffees.find((c) => c.id === id);
  if (path === "coffees") return coffees;
  if (path === "orders") {
    const customer = body.customer.trim();
    if (!customer || !body.items.length)
      throw Error("Enter a pickup name and choose a coffee.");
    const items = body.items.map(({ id, qty, grind }) => {
      const c = product(id);
      if (!c || !Number.isInteger(qty) || qty < 1 || qty > c.stock)
        throw Error("Stock changed. Check your bag and try again.");
      c.stock -= qty;
      return { id, name: c.name, price: c.price, qty, grind };
    });
    const order = {
      id: crypto.randomUUID(),
      customer,
      items,
      total: items.reduce((s, i) => s + i.price * i.qty, 0),
      status: stages[0],
    };
    orders.unshift(order);
    return save(order);
  }
  if (path === "admin/orders") return orders;
  if (path === "admin/restock") {
    const c = product(body.id);
    c.stock += body.qty;
    return save(c);
  }
  const order = orders.find((o) => o.id === (body?.id || path.split("/")[1]));
  if (!order) throw Error("Order not found");
  if (path === "admin/advance") {
    const next = stages[stages.indexOf(order.status) + 1];
    if (!next || body.status !== order.status)
      throw Error("Reopen the queue to refresh this order.");
    order.status = next;
    return save(order);
  }
  return order;
}
