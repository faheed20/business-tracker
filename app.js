"use strict";
/* Business Tracker — vanilla JS + localStorage. No build step. */
const KEY = "business-tracker-v1";
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const inr = n => "₹" + Number(n || 0).toLocaleString("en-IN");
const today = () => new Date().toISOString().slice(0, 10);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

function seed() {
  const d = today();
  return {
    settings: { name: "Sri Lakshmi Kirana Store", tagline: "Hyderabad · Demo shop", color: "#0f2a44" },
    customers: [
      { id: uid(), name: "Ramesh Kumar", phone: "9876543210", balance: 1250, followUp: d },
      { id: uid(), name: "Priya Sharma", phone: "9123456780", balance: 0, followUp: "" },
      { id: uid(), name: "Mohd Imran", phone: "9988776655", balance: 3400, followUp: d },
      { id: uid(), name: "Anitha Reddy", phone: "9012345678", balance: 450, followUp: "" },
      { id: uid(), name: "Suresh Yadav", phone: "9345678901", balance: 0, followUp: "" },
      { id: uid(), name: "Kavitha Nair", phone: "9567890123", balance: 780, followUp: "" },
      { id: uid(), name: "Venkatesh Goud", phone: "9678901234", balance: 2100, followUp: d },
      { id: uid(), name: "Deepika Singh", phone: "9789012345", balance: 0, followUp: "" }
    ],
    products: [
      { id: uid(), name: "Rice 5kg", qty: 42, price: 320, lowAt: 10 },
      { id: uid(), name: "Atta 10kg", qty: 18, price: 450, lowAt: 8 },
      { id: uid(), name: "Sugar 1kg", qty: 6, price: 45, lowAt: 15 },
      { id: uid(), name: "Sunflower Oil 1L", qty: 25, price: 145, lowAt: 10 },
      { id: uid(), name: "Toor Dal 1kg", qty: 4, price: 160, lowAt: 10 },
      { id: uid(), name: "Tea Powder 500g", qty: 30, price: 240, lowAt: 8 },
      { id: uid(), name: "Milk 500ml", qty: 60, price: 27, lowAt: 20 },
      { id: uid(), name: "Eggs (12)", qty: 22, price: 84, lowAt: 10 },
      { id: uid(), name: "Soap Bar", qty: 8, price: 38, lowAt: 12 },
      { id: uid(), name: "Detergent 1kg", qty: 15, price: 110, lowAt: 6 },
      { id: uid(), name: "Biscuits Pack", qty: 90, price: 20, lowAt: 24 },
      { id: uid(), name: "Salt 1kg", qty: 35, price: 28, lowAt: 10 }
    ],
    bills: [],
    employees: [
      { id: uid(), name: "Arun Kumar", role: "Counter", salary: 18000, advance: 2000, attendance: { [d]: true } },
      { id: uid(), name: "Divya Lakshmi", role: "Billing", salary: 16000, advance: 0, attendance: { [d]: true } },
      { id: uid(), name: "Nagaraju", role: "Delivery", salary: 15000, advance: 1000, attendance: {} },
      { id: uid(), name: "Farhan Ali", role: "Stock", salary: 14000, advance: 0, attendance: { [d]: true } },
      { id: uid(), name: "Lakshmi Devi", role: "Helper", salary: 12000, advance: 500, attendance: {} }
    ]
  };
}

let db;
try { db = JSON.parse(localStorage.getItem(KEY)) || null; } catch { db = null; }
if (!db || !db.settings) { db = seed(); save(); }
function save() { localStorage.setItem(KEY, JSON.stringify(db)); }

/* ---------- Navigation ---------- */
function show(view) {
  $$(".view").forEach(v => v.classList.toggle("active", v.id === "view-" + view));
  $$(".tabbar button").forEach(b => b.classList.toggle("active", b.dataset.view === view));
  render();
}
$$(".tabbar button").forEach(b => b.addEventListener("click", () => show(b.dataset.view)));
$("#settingsBtn").addEventListener("click", () => show("settings"));

/* ---------- Rendering ---------- */
const customerName = id => (db.customers.find(c => c.id === id) || {}).name || "Walk-in";
const billTotal = b => b.items.reduce((s, i) => s + i.qty * i.price, 0);
const billStatus = b => b.paid >= billTotal(b) ? "Paid" : b.paid > 0 ? "Part-paid" : "Pending";

function render() {
  document.documentElement.style.setProperty("--brand", db.settings.color || "#0f2a44");
  $("#bizName").textContent = db.settings.name;
  $("#bizTagline").textContent = db.settings.tagline || "";
  renderDashboard(); renderCustomers(); renderStock(); renderBills(); renderEmployees(); renderSettings();
}

function renderDashboard() {
  const d = today();
  $("#statSales").textContent = inr(db.bills.filter(b => b.date === d).reduce((s, b) => s + billTotal(b), 0));
  $("#statPending").textContent = inr(
    db.customers.reduce((s, c) => s + Number(c.balance || 0), 0) +
    db.bills.reduce((s, b) => s + Math.max(0, billTotal(b) - b.paid), 0));
  const low = db.products.filter(p => p.qty <= p.lowAt);
  $("#statLow").textContent = low.length;
  $("#statStaff").textContent = db.employees.filter(e => e.attendance[d]).length + "/" + db.employees.length;

  $("#recentBills").innerHTML = db.bills.slice(0, 5).map(billCard).join("") ||
    `<div class="empty">No bills yet. Tap Billing → New bill.</div>`;
  const alerts = [
    ...low.map(p => `<div class="card"><div><h3>⚠️ Low stock: ${esc(p.name)}</h3><p>Only ${p.qty} left</p></div></div>`),
    ...db.customers.filter(c => c.balance > 0 && c.followUp && c.followUp <= d)
      .map(c => `<div class="card"><div><h3>📞 Follow up: ${esc(c.name)}</h3><p>${inr(c.balance)} due</p></div>
        <div class="actions"><a class="btn small" href="tel:${esc(c.phone)}">Call</a>${waBtn(c.phone, `Namaste ${c.name}, gentle reminder: ${inr(c.balance)} is pending at ${db.settings.name}. Thank you!`)}</div></div>`)
  ];
  $("#attention").innerHTML = alerts.join("") || `<div class="empty">All good — nothing needs attention.</div>`;
}

function waBtn(phone, text, label = "WhatsApp") {
  const num = String(phone || "").replace(/\D/g, "").replace(/^0/, "");
  const full = num.length === 10 ? "91" + num : num;
  return full ? `<a class="btn small" target="_blank" rel="noopener" href="https://wa.me/${full}?text=${encodeURIComponent(text)}">${label}</a>` : "";
}

function renderCustomers() {
  const q = ($("#customerSearch").value || "").toLowerCase();
  const rows = db.customers.filter(c => (c.name + c.phone).toLowerCase().includes(q));
  $("#customerList").innerHTML = rows.map(c => `
    <div class="card"><div>
      <h3>${esc(c.name)}</h3><p>${esc(c.phone)}${c.followUp ? " · Follow-up " + esc(c.followUp) : ""}</p>
      <p>Balance due: <strong>${inr(c.balance)}</strong></p></div>
      <div class="actions">
        <a class="btn small" href="tel:${esc(c.phone)}">Call</a>
        ${waBtn(c.phone, `Namaste ${c.name}, ${inr(c.balance)} is pending at ${db.settings.name}.`)}
        <button class="btn small" data-edit="customer:${c.id}">Edit</button>
        <button class="btn small danger" data-del="customers:${c.id}">Delete</button>
      </div></div>`).join("") || `<div class="empty">No customers found.</div>`;
}

function renderStock() {
  const q = ($("#stockSearch").value || "").toLowerCase();
  const rows = db.products.filter(p => p.name.toLowerCase().includes(q));
  $("#stockList").innerHTML = rows.map(p => `
    <div class="card"><div>
      <h3>${esc(p.name)} ${p.qty <= p.lowAt ? '<span class="badge low">Low stock</span>' : ""}</h3>
      <p>${inr(p.price)} · alert at ${p.lowAt}</p></div>
      <div class="actions">
        <div class="qty"><button data-qty="${p.id}:-1" aria-label="Decrease">−</button><strong>${p.qty}</strong><button data-qty="${p.id}:1" aria-label="Increase">+</button></div>
        <button class="btn small" data-edit="product:${p.id}">Edit</button>
        <button class="btn small danger" data-del="products:${p.id}">Delete</button>
      </div></div>`).join("") || `<div class="empty">No items found.</div>`;
}

function billCard(b) {
  const total = billTotal(b), status = billStatus(b);
  const cust = db.customers.find(c => c.id === b.customerId);
  const lines = b.items.map(i => `${i.name} × ${i.qty} = ${inr(i.qty * i.price)}`).join("\n");
  const text = `${db.settings.name}\nBill ${b.no} · ${b.date}\n${lines}\nTotal: ${inr(total)}\nPaid: ${inr(b.paid)}\nBalance: ${inr(Math.max(0, total - b.paid))}\nThank you!`;
  return `<div class="card"><div>
    <h3>${esc(b.no)} · ${esc(b.customerName || customerName(b.customerId))}
      <span class="badge ${status === "Paid" ? "" : "pending"}">${status}</span></h3>
    <p>${esc(b.date)} · ${b.items.length} item(s)</p>
    <p>Total <strong>${inr(total)}</strong> · Paid ${inr(b.paid)} · Due ${inr(Math.max(0, total - b.paid))}</p></div>
    <div class="actions">
      ${cust ? waBtn(cust.phone, text, "WhatsApp bill") : ""}
      ${status !== "Paid" ? `<button class="btn small" data-pay="${b.id}">Mark paid</button>` : ""}
      <button class="btn small danger" data-del="bills:${b.id}">Delete</button>
    </div></div>`;
}

function renderBills() {
  const q = ($("#billSearch").value || "").toLowerCase();
  const rows = db.bills.filter(b => (b.no + (b.customerName || customerName(b.customerId))).toLowerCase().includes(q));
  $("#billList").innerHTML = rows.map(billCard).join("") || `<div class="empty">No bills yet.</div>`;
}

function renderEmployees() {
  const d = today();
  $("#attendanceDate").textContent = "Attendance · " + d;
  $("#employeeList").innerHTML = db.employees.map(e => `
    <div class="card"><div>
      <h3>${esc(e.name)}</h3><p>${esc(e.role)} · Salary ${inr(e.salary)} · Advance ${inr(e.advance)}</p>
      <p>Payable: <strong>${inr(e.salary - e.advance)}</strong></p></div>
      <div class="actions">
        <button class="btn small ${e.attendance[d] ? "primary" : ""}" data-attend="${e.id}">${e.attendance[d] ? "✓ Present" : "Mark present"}</button>
        <button class="btn small" data-edit="employee:${e.id}">Edit</button>
        <button class="btn small danger" data-del="employees:${e.id}">Delete</button>
      </div></div>`).join("") || `<div class="empty">No employees yet.</div>`;
}

function renderSettings() {
  const f = $("#settingsForm");
  f.name.value = db.settings.name; f.tagline.value = db.settings.tagline || "";
  f.color.value = db.settings.color || "#0f2a44";
}

/* ---------- Generic add/edit ---------- */
const FIELDS = {
  customer: { title: "Customer", coll: "customers", fields: [
    ["name", "Name", "text"], ["phone", "Phone", "tel"],
    ["balance", "Balance due (₹)", "number"], ["followUp", "Follow-up date", "date"]] },
  product: { title: "Stock item", coll: "products", fields: [
    ["name", "Item name", "text"], ["qty", "Quantity", "number"],
    ["price", "Price (₹)", "number"], ["lowAt", "Low-stock alert at", "number"]] },
  employee: { title: "Employee", coll: "employees", fields: [
    ["name", "Name", "text"], ["role", "Role", "text"],
    ["salary", "Monthly salary (₹)", "number"], ["advance", "Advance taken (₹)", "number"]] }
};
let editing = null;

function openEdit(kind, id) {
  const cfg = FIELDS[kind];
  const item = id ? db[cfg.coll].find(x => x.id === id) : {};
  editing = { kind, id };
  $("#editTitle").textContent = (id ? "Edit " : "Add ") + cfg.title;
  $("#editFields").innerHTML = cfg.fields.map(([name, label, type]) =>
    `<label>${label}<input name="${name}" type="${type}" value="${esc(item[name] ?? "")}" ${name === "name" ? "required" : ""}></label>`).join("");
  $("#editDialog").showModal();
}

$("#editForm").addEventListener("submit", e => {
  if (e.submitter && e.submitter.value === "cancel") return;
  const cfg = FIELDS[editing.kind];
  const data = Object.fromEntries(new FormData(e.target).entries());
  cfg.fields.forEach(([name, , type]) => { if (type === "number") data[name] = Number(data[name] || 0); });
  if (editing.id) Object.assign(db[cfg.coll].find(x => x.id === editing.id), data);
  else db[cfg.coll].unshift({ id: uid(), ...(editing.kind === "employee" ? { attendance: {} } : {}), ...data });
  save(); render();
});

/* ---------- Billing ---------- */
function billItemRow() {
  const opts = db.products.map(p => `<option value="${p.id}">${esc(p.name)} — ${inr(p.price)}</option>`).join("");
  return `<div class="bill-item">
    <select class="bi-product"><option value="">Custom item…</option>${opts}</select>
    <input class="bi-qty" type="number" min="1" value="1" aria-label="Quantity">
    <input class="bi-price" type="number" min="0" value="0" aria-label="Price">
    <button class="btn small" type="button" onclick="this.parentElement.remove();updateBillTotal()">✕</button>
  </div>`;
}
function updateBillTotal() {
  let total = 0;
  $$(".bill-item").forEach(row => {
    total += Number($(".bi-qty", row).value || 0) * Number($(".bi-price", row).value || 0);
  });
  $("#billTotal").textContent = inr(total);
  return total;
}
window.updateBillTotal = updateBillTotal;

$("#newBillBtn").addEventListener("click", () => {
  $("#billCustomer").innerHTML = `<option value="">Walk-in</option>` +
    db.customers.map(c => `<option value="${c.id}">${esc(c.name)}</option>`).join("");
  $("#billItems").innerHTML = billItemRow();
  $("#billForm").paid.value = 0;
  updateBillTotal();
  $("#billDialog").showModal();
});
$("#addBillItem").addEventListener("click", () => {
  $("#billItems").insertAdjacentHTML("beforeend", billItemRow());
});
$("#billItems").addEventListener("change", e => {
  if (e.target.classList.contains("bi-product")) {
    const p = db.products.find(x => x.id === e.target.value);
    if (p) $(".bi-price", e.target.closest(".bill-item")).value = p.price;
  }
  updateBillTotal();
});
$("#billItems").addEventListener("input", updateBillTotal);

$("#billForm").addEventListener("submit", e => {
  if (e.submitter && e.submitter.value === "cancel") return;
  const items = $$(".bill-item").map(row => {
    const p = db.products.find(x => x.id === $(".bi-product", row).value);
    return { productId: p ? p.id : "", name: p ? p.name : "Item",
             qty: Math.max(1, Number($(".bi-qty", row).value || 1)),
             price: Number($(".bi-price", row).value || 0) };
  }).filter(i => i.price > 0);
  if (!items.length) { alert("Add at least one item with a price."); e.preventDefault(); return; }
  items.forEach(i => { const p = db.products.find(x => x.id === i.productId); if (p) p.qty = Math.max(0, p.qty - i.qty); });
  const customerId = $("#billCustomer").value;
  db.bills.unshift({
    id: uid(), no: "B-" + String(db.bills.length + 1).padStart(4, "0"),
    date: today(), customerId,
    customerName: customerId ? customerName(customerId) : (e.target.walkIn.value.trim() || "Walk-in"),
    items, paid: Number(e.target.paid.value || 0)
  });
  save(); render();
});

/* ---------- Actions (event delegation) ---------- */
document.addEventListener("click", e => {
  const add = e.target.closest("[data-add]");
  if (add) openEdit(add.dataset.add);
  const edit = e.target.closest("[data-edit]");
  if (edit) { const [kind, id] = edit.dataset.edit.split(":"); openEdit(kind, id); }
  const del = e.target.closest("[data-del]");
  if (del && confirm("Delete this record?")) {
    const [coll, id] = del.dataset.del.split(":");
    db[coll] = db[coll].filter(x => x.id !== id); save(); render();
  }
  const qty = e.target.closest("[data-qty]");
  if (qty) {
    const [id, delta] = qty.dataset.qty.split(":");
    const p = db.products.find(x => x.id === id);
    if (p) { p.qty = Math.max(0, p.qty + Number(delta)); save(); render(); }
  }
  const attend = e.target.closest("[data-attend]");
  if (attend) {
    const emp = db.employees.find(x => x.id === attend.dataset.attend);
    if (emp) { emp.attendance[today()] = !emp.attendance[today()]; save(); render(); }
  }
  const pay = e.target.closest("[data-pay]");
  if (pay) {
    const b = db.bills.find(x => x.id === pay.dataset.pay);
    if (b) { b.paid = billTotal(b); save(); render(); }
  }
});
["customerSearch", "stockSearch", "billSearch"].forEach(id =>
  $("#" + id).addEventListener("input", render));

/* ---------- Settings ---------- */
$("#settingsForm").addEventListener("submit", e => {
  e.preventDefault();
  db.settings = { name: e.target.name.value.trim(), tagline: e.target.tagline.value.trim(), color: e.target.color.value };
  save(); render(); alert("Settings saved.");
});
$("#resetDemo").addEventListener("click", () => { if (confirm("Reset to demo data?")) { db = seed(); save(); render(); } });
$("#clearAll").addEventListener("click", () => {
  if (confirm("Clear ALL data and start empty?")) {
    db = { settings: db.settings, customers: [], products: [], bills: [], employees: [] };
    save(); render();
  }
});

render();
