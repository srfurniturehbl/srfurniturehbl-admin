import { reactive, watch } from 'vue';

export const imageUrl = (name) => import.meta.env.BASE_URL + 'images/' + name;
export const stores = [
  { id: 'BZA', name: 'Vijayawada', area: 'Benz Circle', address: 'Benz Circle, Vijayawada', lead: 'Ananya Rao', color: '#7460df' },
  { id: 'GNT', name: 'Guntur', area: 'Brodipet', address: 'Brodipet, Guntur', lead: 'Kiran Varma', color: '#ef9664' },
  { id: 'VIZ', name: 'Visakhapatnam', area: 'MVP Colony', address: 'MVP Colony, Visakhapatnam', lead: 'Sravani Devi', color: '#4a9f9e' },
  { id: 'TPT', name: 'Tirupati', area: 'Air Bypass Road', address: 'Air Bypass Road, Tirupati', lead: 'Rohit Kumar', color: '#a16ade' },
  { id: 'HYD', name: 'Hyderabad', area: 'Jubilee Hills', address: 'Jubilee Hills, Hyderabad', lead: 'Meera Reddy', color: '#4564b3' },
];
export const categories = ['Seating', 'Dining', 'Storage', 'Bedroom', 'Office'];
export const categoryColors = ['#6851da', '#ef9960', '#3f9d9e', '#a26de3', '#536fba'];
const products = [
  ['Oakline Lounge Chair', 'GF-LC01', 'Seating', 14900, 8700, 12, 0, 'Fumed oak / Oat bouclé'],
  ['Terra Three-Seater', 'GF-SF02', 'Seating', 42800, 25100, 9, 1, 'Olive velvet / Oak'],
  ['Nila Dining Table', 'GF-DT03', 'Dining', 32200, 18400, 11, 2, 'Solid walnut'],
  ['Reed Sideboard', 'GF-SB04', 'Storage', 27500, 15300, 8, 3, 'Natural oak'],
  ['Dune King Bed', 'GF-KB05', 'Bedroom', 36700, 21900, 9, 4, 'Sand linen / Oak'],
  ['Linea Writing Desk', 'GF-WD06', 'Office', 18400, 9900, 10, 5, 'Forest lacquer / Oak'],
].map(([name, sku, category, price, cost, reorder, image, finish], i) => ({
  id: 'p' + (i + 1), name, sku, category, price, cost, reorder, image, finish, archived: false,
  opening: Object.fromEntries(stores.map((s, j) => [s.id, [[53,32,37,14,56],[31,29,32,10,54],[42,12,34,19,35],[27,28,22,15,31],[36,21,34,8,42],[32,21,16,25,28]][i][j]])),
}));
export const stageNames = ['Planned', 'In transit', 'Received'];
export const movementInfo = {
  receive: { name: 'Stock received', sign: 1 },
  sale: { name: 'Sale', sign: -1 },
  dispatch: { name: 'Stock dispatched', sign: -1 },
  return: { name: 'Customer return', sign: 1 },
};
const suppliers = ['Deccan Woodworks', 'Coastal Upholstery', 'Oak & Loom', 'Andhra Timber Co.'];
let serial = 1040;
export const today = () => {
  const now = new Date();
  return new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
};
const seedMonth = () => today().slice(0, 7);
export const monthAt = (month, offset) => {
  const [year, value] = month.split('-').map(Number);
  const date = new Date(Date.UTC(year, value - 1 + offset, 1));
  return date.toISOString().slice(0, 7);
};
export function monthLabel(month, short = false) {
  return new Intl.DateTimeFormat('en-IN', { month: short ? 'short' : 'long', ...(short ? {} : { year: 'numeric' }), timeZone: 'UTC' }).format(new Date(month + '-01T00:00:00Z'));
}
export const formatDate = (date) => new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }).format(new Date(date + 'T00:00:00Z'));
const dateIn = (month, day) => month + '-' + String(Math.min(day, month === seedMonth() ? Number(today().slice(8)) : 26)).padStart(2, '0');
function seed() {
  const movements = [];
  for (let offset = -5; offset <= 0; offset++) {
    const month = monthAt(seedMonth(), offset);
    for (const [branch, store] of stores.entries()) {
      for (let item = 0; item < 3; item++) {
        const product = products[(branch + item + offset + 12) % products.length];
        const qty = 1 + ((branch * 3 + item * 2 + offset + 7) % 3) + (offset > -3 ? 1 : 0);
        movements.push({ id: 'm' + ++serial, ref: 'INV-' + serial, type: 'sale', store: store.id, product: product.id, qty, unitPrice: product.price, unitCost: product.cost, date: dateIn(month, 4 + branch + 5 * item), party: ['Walk-in', 'Interior design order', 'Showroom order'][item], notes: '' });
      }
      const product = products[(branch * 2 + offset + 12) % products.length];
      const qty = 5 + (branch + offset + 6) % 6;
      movements.push({ id: 'm' + ++serial, ref: 'GRN-' + serial, type: 'receive', store: store.id, product: product.id, qty, unitPrice: 0, unitCost: product.cost, date: dateIn(month, 2 + branch), party: suppliers[branch % suppliers.length], notes: 'Supplier delivery' });
    }
  }
  const entries = [
    ['dispatch', 'VIZ', 'p1', 3, 'Interior fit-out'],
    ['return', 'BZA', 'p2', 1, 'Customer return'],
    ['receive', 'GNT', 'p4', 12, 'Deccan Woodworks'],
  ];
  for (const [type, store, product, qty, party] of entries) {
    const p = products.find((item) => item.id === product);
    movements.push({ id: 'm' + ++serial, ref: (type === 'receive' ? 'GRN-' : type === 'return' ? 'RTN-' : 'OUT-') + serial, type, store, product, qty, party, notes: '', date: today(), unitPrice: p.price, unitCost: p.cost });
  }
  const transfers = [
    { id: 'tr-1', ref: 'TR-0108', from: 'BZA', to: 'TPT', product: 'p1', qty: 8, stage: 0, date: today(), dispatched: '', received: '' },
    { id: 'tr-2', ref: 'TR-0109', from: 'HYD', to: 'GNT', product: 'p3', qty: 6, stage: 1, date: dateIn(seedMonth(), 2), dispatched: dateIn(seedMonth(), 3), received: '' },
    { id: 'tr-3', ref: 'TR-0110', from: 'VIZ', to: 'BZA', product: 'p4', qty: 4, stage: 2, date: dateIn(seedMonth(), 1), dispatched: dateIn(seedMonth(), 1), received: dateIn(seedMonth(), 2) },
    { id: 'tr-4', ref: 'TR-0111', from: 'GNT', to: 'VIZ', product: 'p6', qty: 4, stage: 0, date: today(), dispatched: '', received: '' },
  ];
  return { products, movements, transfers, sequence: serial + 1 };
}
const storageKey = 'ganesh-furniture-operations-v1';
function restore() {
  try {
    const stored = JSON.parse(localStorage.getItem(storageKey));
    if (Array.isArray(stored?.products) && Array.isArray(stored?.movements) && Array.isArray(stored?.transfers) && Number.isSafeInteger(stored.sequence)) return stored;
  } catch { /* Storage may be disabled. */ }
  return seed();
}
export const db = reactive(restore());
watch(db, () => {
  try { localStorage.setItem(storageKey, JSON.stringify(db)); } catch { /* The workspace remains usable without storage. */ }
}, { deep: true, flush: 'sync' });

export const number = (value) => new Intl.NumberFormat('en-IN').format(value);
export const money = (value) => '₹' + number(Math.round(value));
export const compactMoney = (value) => {
  if (Math.abs(value) >= 10000000) return '₹' + (value / 10000000).toFixed(2).replace(/\.?0+$/, '') + ' Cr';
  if (Math.abs(value) >= 100000) return '₹' + (value / 100000).toFixed(2).replace(/\.?0+$/, '') + ' L';
  if (Math.abs(value) >= 1000) return '₹' + (value / 1000).toFixed(1).replace(/\.0$/, '') + 'K';
  return money(value);
};
export const byStore = (id) => stores.find((item) => item.id === id);
export const byProduct = (id) => db.products.find((item) => item.id === id);
export const sortDate = (a, b) => b.date.localeCompare(a.date) || b.ref.localeCompare(a.ref, 'en', { numeric: true });
export const activeProducts = () => db.products.filter((p) => !p.archived);

export function balance(productId, store, movements = db.movements, transfers = db.transfers) {
  const product = byProduct(productId);
  let qty = Number(product?.opening[store] || 0);
  for (const entry of movements) {
    if (entry.product === productId && entry.store === store) qty += movementInfo[entry.type].sign * entry.qty;
  }
  for (const transfer of transfers) {
    if (transfer.product !== productId) continue;
    if (transfer.from === store && transfer.stage >= 1) qty -= transfer.qty;
    if (transfer.to === store && transfer.stage === 2) qty += transfer.qty;
  }
  return qty;
}
export const stock = (productId, store = 'all') => store === 'all'
  ? stores.reduce((total, branch) => total + balance(productId, branch.id), 0)
  : balance(productId, store);
export const lowStock = (store = 'all') => stores.filter((b) => store === 'all' || store === b.id)
  .flatMap((b) => activeProducts().map((p) => ({ p, branch: b, qty: balance(p.id, b.id) })))
  .filter(({ p, qty }) => qty <= p.reorder).sort((a, b) => a.qty - b.qty);

export function ledger() {
  return [
    ...db.movements,
    ...db.transfers.flatMap((t) => {
      const data = { product: t.product, qty: t.qty, transfer: true, notes: '' };
      const entries = [];
      if (t.stage >= 1) entries.push({ ...data, id: t.id + '-out', ref: t.ref, type: 'dispatch', store: t.from, date: t.dispatched, party: byStore(t.to).name });
      if (t.stage === 2) entries.push({ ...data, id: t.id + '-in', ref: t.ref, type: 'receive', store: t.to, date: t.received, party: byStore(t.from).name });
      return entries;
    }),
  ].sort(sortDate);
}

export function sales(month, store = 'all') {
  const entries = db.movements.filter((m) => (m.type === 'sale' || m.type === 'return') && m.date.startsWith(month) && (store === 'all' || store === m.store)).sort(sortDate);
  const sum = (calc) => entries.reduce((total, m) => total + (m.type === 'sale' ? 1 : -1) * calc(m), 0);
  return { entries, revenue: sum((m) => m.unitPrice * m.qty), gross: sum((m) => (m.unitPrice - m.unitCost) * m.qty), units: sum((m) => m.qty), invoices: entries.filter((m) => m.type === 'sale').length };
}
const validQty = (value) => Number.isSafeInteger(value) && value > 0 && value <= 100000;
const validDate = (value) => /^\d{4}-\d{2}-\d{2}$/.test(value) && value <= today() && !Number.isNaN(Date.parse(value)) && new Date(value).toISOString().slice(0, 10) === value;
const refFor = (type) => ({ receive: 'GRN', sale: 'INV', return: 'RTN', dispatch: 'OUT' })[type];

function validateBalance(pairs, moves, transfers = db.transfers) {
  for (const { product, store } of pairs) {
    const item = byProduct(product);
    const qty = balance(product, store, moves, transfers);
    if (item.archived && qty !== 0) throw new Error('This change would alter the stock balance of an archived item.');
    if (qty < 0) {
      throw new Error('Insufficient stock for ' + item.name + ' in ' + byStore(store).name + '.');
    }
  }
}
export function saveMovement(form) {
  const existing = db.movements.find((item) => item.id === form.id);
  const product = byProduct(form.product);
  const qty = Number(form.qty);
  if (!product || (product.archived && existing?.product !== form.product) || !byStore(form.store) || !movementInfo[form.type] || !validQty(qty) || !validDate(form.date)) throw new Error('Choose a product and store, enter a positive whole quantity and select a valid date.');
  const financial = form.type === 'sale' || form.type === 'return';
  const unitPrice = financial ? Number(form.unitPrice) : 0;
  if (!Number.isFinite(unitPrice) || (financial && unitPrice <= 0)) throw new Error('Enter a selling price greater than zero.');
  const sequence = db.sequence;
  const ref = existing?.ref.split('-').at(-1) ?? sequence;
  const entry = {
    id: existing?.id ?? 'm' + sequence, ref: refFor(form.type) + '-' + ref, type: form.type, store: form.store, product: form.product, qty, date: form.date,
    unitPrice, unitCost: existing?.product === form.product ? existing.unitCost : product.cost,
    party: (form.party ?? '').trim(), notes: (form.notes ?? '').trim(),
  };
  const moves = [...db.movements.filter((m) => m.id !== entry.id), entry];
  validateBalance(existing ? [existing, entry] : [entry], moves);
  if (!existing) db.sequence++;
  db.movements = moves;
}
export function deleteMovement(entry) {
  const moves = db.movements.filter((m) => m.id !== entry.id);
  validateBalance([entry], moves);
  db.movements = moves;
}
export function saveProduct(form) {
  const name = form.name.trim();
  const sku = form.sku.trim().toUpperCase();
  const { id, category } = form;
  const [price, cost, reorder] = [Number(form.price), Number(form.cost), Number(form.reorder)];
  if (!name || !sku || !categories.includes(category) || !Number.isFinite(price) || price <= 0 || !Number.isFinite(cost) || cost < 0 || !Number.isSafeInteger(reorder) || reorder < 0) throw new Error('Enter a name, SKU, category and valid price, cost and reorder level.');
  if (db.products.some((p) => p.sku === sku && p.id !== id)) throw new Error('This SKU is already in use.');
  const product = { name, sku, category, price, cost, reorder, finish: form.finish.trim(), image: Number(form.image) };
  const existing = byProduct(id);
  if (existing) Object.assign(existing, product);
  else db.products.push({ ...product, id: 'p' + db.sequence++, archived: false, opening: {} });
}
export function deleteProduct(product) {
  if (stock(product.id) > 0 || db.transfers.some((t) => t.product === product.id && t.stage < 2)) throw new Error('Clear this item’s stock and open transfers before deleting it.');
  if (db.movements.some((m) => m.product === product.id) || db.transfers.some((t) => t.product === product.id)) product.archived = true;
  else db.products = db.products.filter((p) => p.id !== product.id);
}
export function saveTransfer(form) {
  const existing = db.transfers.find((t) => t.id === form.id);
  if (existing && existing.stage !== 0) throw new Error('This transfer has already been dispatched.');
  const qty = Number(form.qty);
  if (!byStore(form.from) || !byStore(form.to) || form.from === form.to || !byProduct(form.product) || byProduct(form.product).archived || !validQty(qty) || !validDate(form.date)) throw new Error('Choose two different stores, an item, a positive whole quantity and a valid date.');
  if (qty > balance(form.product, form.from)) throw new Error('The origin store has insufficient stock.');
  if (existing) Object.assign(existing, { from: form.from, to: form.to, product: form.product, qty, date: form.date });
  else {
    const sequence = db.sequence++;
    db.transfers.push({ id: 'tr-' + sequence, ref: 'TR-' + sequence, from: form.from, to: form.to, product: form.product, qty, date: form.date, stage: 0, dispatched: '', received: '' });
  }
}
export function moveTransfer(transfer, stage) {
  if (stage === transfer.stage) return;
  if (stage !== transfer.stage + 1 || stage > 2) throw new Error('Move the transfer one stage forward.');
  if (stage === 1 && transfer.qty > balance(transfer.product, transfer.from)) throw new Error('The origin store has insufficient stock to dispatch this transfer.');
  Object.assign(transfer, { stage, ...(stage === 1 ? { dispatched: today() } : { received: today() }) });
}
export function deleteTransfer(transfer) {
  if (transfer.stage !== 0) throw new Error('Only planned transfers can be deleted.');
  db.transfers = db.transfers.filter((t) => t.id !== transfer.id);
}

export function exportCsv(filename, rows) {
  const quote = (value) => {
    const text = String(value ?? '');
    const safe = typeof value === 'string' && /^[\s]*[=+@-]/.test(text) ? "'" + text : text;
    return '"' + safe.replaceAll('"', '""') + '"';
  };
  const url = URL.createObjectURL(new Blob(['\ufeff' + rows.map((row) => row.map(quote).join(',')).join('\r\n')], { type: 'text/csv;charset=utf-8' }));
  const anchor = Object.assign(document.createElement('a'), { href: url, download: filename + '.csv' });
  anchor.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
