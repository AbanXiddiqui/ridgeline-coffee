// Pages hosts static files. Keep the Node API for full-stack installations.
const demo = location.hostname.endsWith(".github.io")
  ? await import("./demo.js")
  : null;
const $ = (id) => document.getElementById(id);
const modal = document.querySelector("dialog");
const money = (n) => "Rs. " + n.toLocaleString("en-US");
let coffees = [],
  filter = "All",
  key = "";
const read = (k) =>
  JSON.parse(localStorage.getItem(demo ? "ridgeline." + k : k) || "[]");
let bag = read("bag");
const save = () => {
  localStorage.setItem(demo ? "ridgeline.bag" : "bag", JSON.stringify(bag));
  $("bag").textContent = "Bag (" + bag.reduce((n, i) => n + i.qty, 0) + ")";
};
const escape = (s) =>
  String(s)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
async function api(path, data) {
  if (demo) return demo.request(path, data);
  const r = await fetch("/api/" + path, {
    method: data ? "POST" : "GET",
    headers: {
      "Content-Type": "application/json",
      ...(path.startsWith("admin/") ? { Authorization: "Bearer " + key } : {}),
    },
    body: JSON.stringify(data),
  });
  const value = await r.json();
  if (!r.ok) throw Error(value.error);
  return value;
}
function show(title, html) {
  $("title").textContent = title;
  $("content").innerHTML = html;
  $("error").textContent = "";
  if (!modal.open) modal.showModal();
  modal.scrollTop = 0;
}
$("close").onclick = () => modal.close();
modal.onclose = () => {
  key = "";
  $("content").replaceChildren();
};
window.addEventListener("unhandledrejection", (e) => {
  $(modal.open ? "error" : "notice").textContent = e.reason.message;
});
$("trees").innerHTML = Array.from({ length: 80 }, (_, i) => {
  const x = i * 11,
    y = Math.min(396, 160 + x * 0.31, 246 + (860 - x) * 0.62);
  return (
    '<path fill="#133c30" transform="translate(' +
    x +
    " " +
    y +
    ") scale(" +
    (0.4 + ((i * 19) % 13) / 13) +
    ')" d="M0 -59L-9 -26H-5L-15 -6H-10L-20 12H20L10 -6H15L5 -26H9Z"/>'
  );
}).join("");
const colors = [
  ["#f6dfbe", "#ce502c"],
  ["#d6e2ce", "#28624d"],
  ["#dedced", "#353867"],
  ["#f4d4d5", "#973b51"],
  ["#c8e2e3", "#225a68"],
  ["#f0d9b8", "#89512d"],
];
function render() {
  $("filters").innerHTML = ["All", "Light", "Medium", "Dark"]
    .map(
      (f) =>
        `<button aria-pressed="${filter === f}" data-filter="${f}">${f}</button>`,
    )
    .join("");
  $("grid").innerHTML = coffees
    .filter((c) => filter === "All" || c.roast === filter)
    .map((c) => {
      const [bg, tone] = colors[c.id - 1];
      return `<article><div class="art" style="--bg:${bg};--tone:${tone}"><div class="pack"><div class="label">Ridgeline<svg viewBox="0 0 140 73"><circle fill="#ffca72" cx="${28 + c.id * 12}" cy="32" r="24"/><path fill="#fff5d9" d="M0 58L38 22 77 49 98 25 140 60V73H0"/><path fill="#153d33" d="M0 49L41 62 72 39 100 58 140 38V73H0"/></svg><span>${c.name}</span></div></div><button class="plus" data-add="${c.id}" aria-label="Choose ${c.name}" ${!c.stock ? "disabled" : ""}>${c.stock ? "+" : "–"}</button></div><div class="row"><h3>${c.name}</h3><b>${money(c.price)}</b></div><small>${c.origin.toUpperCase()} / ${c.roast.toUpperCase()} / 250 G</small><p>${c.stock ? c.notes : "Sold out"}</p></article>`;
    })
    .join("");
}
async function load() {
  coffees = await api("coffees");
  render();
  save();
}
const coffee = (id) => coffees.find((c) => c.id === id);
const count = (id) =>
  bag.filter((i) => i.id === id).reduce((s, i) => s + i.qty, 0);
$("filters").onclick = (e) => {
  if (e.target.dataset.filter) {
    filter = e.target.dataset.filter;
    render();
  }
};
$("grid").onclick = (e) => {
  const c = coffee(Number(e.target.dataset.add));
  if (!c) return;
  const avail = c.stock - count(c.id);
  show(
    c.name,
    `<p>${c.origin} · ${c.roast} roast · 250 g</p><p>${c.notes}</p>` +
      (avail > 0
        ? `<form><label>Grind<select name="grind"><option>Whole bean</option><option>Filter</option><option>Espresso</option></select></label><label>Bags (${avail} available)<input name="qty" type="number" min="1" max="${avail}" required value="1"></label><button class="primary">Add to bag · ${money(c.price)} each</button></form>`
        : "<p>All available bags are in your basket.</p>"),
  );
  const form = modal.querySelector("form");
  if (form)
    form.onsubmit = (ev) => {
      ev.preventDefault();
      const grind = form.grind.value,
        qty = Number(form.qty.value),
        item = bag.find((i) => i.id === c.id && i.grind === grind);
      if (item) item.qty += qty;
      else bag.push({ id: c.id, grind, qty });
      cart();
    };
};
function cart() {
  save();
  if (!bag.length)
    return show(
      "Your bag",
      "<p>Your bag is empty. Choose a coffee to get started.</p>",
    );
  const total = bag.reduce((s, i) => s + coffee(i.id).price * i.qty, 0);
  show(
    "Your bag",
    bag
      .map(
        (i, n) =>
          `<div class="row line"><div><b>${coffee(i.id).name}</b> · ${escape(i.grind)}<br>${money(coffee(i.id).price * i.qty)}</div><div><button data-minus="${n}" aria-label="Remove one">−</button> ${i.qty} <button data-more="${n}" aria-label="Add one" ${count(i.id) >= coffee(i.id).stock ? "disabled" : ""}>+</button></div></div>`,
      )
      .join("") +
      `<form><label>Pickup name<input name="customer" required maxlength="60" placeholder="Your name"></label><p>Demo order · Pay at pickup in Karachi. No payment is collected online.</p><button class="primary">Place pickup order · ${money(total)}</button></form>`,
  );
  modal.querySelectorAll("[data-minus]").forEach(
    (el) =>
      (el.onclick = () => {
        if (--bag[el.dataset.minus].qty === 0) bag.splice(el.dataset.minus, 1);
        cart();
      }),
  );
  modal.querySelectorAll("[data-more]").forEach(
    (el) =>
      (el.onclick = () => {
        bag[el.dataset.more].qty++;
        cart();
      }),
  );
  modal.querySelector("form").onsubmit = async (ev) => {
    ev.preventDefault();
    const button = ev.submitter;
    button.disabled = true;
    try {
      const o = await api("orders", {
        customer: ev.target.customer.value,
        items: bag,
      });
      localStorage.setItem(
        demo ? "ridgeline.orders" : "orders",
        JSON.stringify([o.id, ...read("orders")].slice(0, 20)),
      );
      bag = [];
      save();
      show("Order received", detail(o));
      await load();
    } catch (error) {
      button.disabled = false;
      await load();
      throw error;
    }
  };
}
const detail = (o) =>
  `<div class="line"><b>#${o.id.slice(0, 8)} · ${o.status}</b><br>${escape(o.customer)} · ${money(o.total)}<br>${o.items.map((i) => i.qty + " × " + i.name + " (" + i.grind + ")").join("<br>")}</div>`;
$("bag").onclick = cart;
$("orders").onclick = async () => {
  const orders = await Promise.all(
    read("orders").map((id) =>
      api("orders/" + id).catch((err) => {
        if (err.message !== "Order not found") throw err;
      }),
    ),
  );
  show(
    "My orders",
    orders.filter(Boolean).map(detail).join("") ||
      "<p>No orders on this device yet.</p>",
  );
};
if (demo) {
  const banner = document.createElement("div");
  banner.textContent =
    "Demo store · Orders stay in this browser. No real purchases.";
  banner.style.cssText =
    "text-align:center;background:#133c30;color:#fff;padding:9px 12px;font-size:13px";
  document.body.prepend(banner);
}
if (!demo) {
  const staff = document.createElement("button");
  staff.textContent = "Staff access";
  document.querySelector("footer").append(staff);
  staff.onclick = () => {
    show(
      "Roastery staff",
      '<form><label>Staff key<input type="password" name="secret" required></label><button class="primary">View orders</button></form>',
    );
    modal.querySelector("form").onsubmit = async (e) => {
      e.preventDefault();
      key = e.target.secret.value;
      await queue();
    };
  };
}
async function queue() {
  const orders = await api("admin/orders");
  await load();
  if (!modal.open || !key) return;
  show(
    "Roastery queue",
    "<h3>Stock</h3>" +
      coffees
        .map(
          (c) =>
            `<div class="line row">${c.name} · ${c.stock}<button data-stock="${c.id}">+ 5 bags</button></div>`,
        )
        .join("") +
      "<p>Latest orders</p>" +
      orders
        .map(
          (o, n) =>
            detail(o) +
            (o.status === "Collected"
              ? ""
              : `<button class="primary" data-next="${n}">Mark ${{ Received: "Roasting", Roasting: "Ready", Ready: "Collected" }[o.status]}</button>`),
        )
        .join(""),
  );
  modal.querySelectorAll("[data-stock]").forEach(
    (el) =>
      (el.onclick = async () => {
        el.disabled = true;
        await api("admin/restock", { id: Number(el.dataset.stock), qty: 5 });
        await queue();
      }),
  );
  modal.querySelectorAll("[data-next]").forEach(
    (el) =>
      (el.onclick = async () => {
        el.disabled = true;
        const { id, status } = orders[el.dataset.next];
        await api("admin/advance", { id, status });
        await queue();
      }),
  );
}
load();
