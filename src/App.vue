<script setup>
import { computed, defineAsyncComponent, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import {
  ArrowDownLeft, ArrowLeftRight, ArrowRight, ArrowUpRight, Box, Building2, CalendarDays, ChevronDown, ChevronRight, CircleAlert,
  Download, Eye, EyeOff, GripVertical, LayoutDashboard, LogOut, Menu, Package, Pencil, Plus, Search, ShoppingBag, SlidersHorizontal,
  Store, Trash2, TrendingUp, Truck, Undo2, X,
} from 'lucide-vue-next';
import TrendChart from './TrendChart.vue';
import DonutChart from './DonutChart.vue';
import BranchBars from './BranchBars.vue';
import {
  activeProducts, balance, byProduct, byStore, categories, categoryColors, compactMoney, db, deleteMovement, deleteProduct, deleteTransfer,
  exportCsv, formatDate, imageUrl, ledger, lowStock, money, monthAt, monthLabel, moveTransfer, movementInfo, number, sales, saveMovement,
  saveProduct, saveTransfer, stageNames, stock, stores, today,
} from './data.js';

const ChairViewer = defineAsyncComponent(() => import('./ChairViewer.vue'));

const navigation = [
  { id: 'dashboard', label: 'Overview', icon: LayoutDashboard },
  { id: 'inventory', label: 'Inventory', icon: Package },
  { id: 'movements', label: 'Stock movements', icon: ArrowLeftRight },
  { id: 'sales', label: 'Sales', icon: TrendingUp },
  { id: 'stores', label: 'Stores', icon: Store },
  { id: 'transfers', label: 'Transfers', icon: Truck },
  { id: 'studio', label: 'Furniture studio', icon: Box },
];
const currentRoute = () => navigation.some((page) => page.id === location.hash.slice(1)) ? location.hash.slice(1) : 'dashboard';
const page = ref(currentRoute());
const navPage = computed(() => navigation.find((entry) => entry.id === page.value));
const sidebar = ref(false);
const profile = ref(false);
const username = ref('');
const password = ref('');
const showPassword = ref(false);
const loginError = ref('');
function storedSession() {
  try { return sessionStorage.getItem('ganesh-operations-auth') === '1'; } catch { return false; }
}
const signedIn = ref(storedSession());
function signIn() {
  if (username.value.trim() !== 'test' || password.value !== 'test') {
    loginError.value = 'Check your username and password.';
    return;
  }
  try { sessionStorage.setItem('ganesh-operations-auth', '1'); } catch { /* Session can run in memory. */ }
  signedIn.value = true;
  loginError.value = '';
  username.value = password.value = '';
  showPassword.value = false;
  go('dashboard');
}
function signOut() {
  try { sessionStorage.removeItem('ganesh-operations-auth'); } catch { /* Clear the in-memory session below. */ }
  signedIn.value = false;
  profile.value = false;
  sidebar.value = false;
  showPassword.value = false;
}
function syncRoute() { page.value = currentRoute(); }
function go(id) {
  if (page.value !== id) location.hash = id;
  page.value = id;
  sidebar.value = false;
  profile.value = false;
}
watch(page, () => {
  window.scrollTo({ top: 0, behavior: 'instant' });
  toast.value = '';
});
const storeFilter = ref('all');
const selectedMonth = ref(today().slice(0, 7));
const months = computed(() => {
  const recent = Array.from({ length: 12 }, (_, i) => monthAt(today().slice(0, 7), -i));
  return [...new Set([...recent, ...db.movements.map((m) => m.date.slice(0, 7))])].sort().reverse();
});
const storeLabel = computed(() => byStore(storeFilter.value)?.name ?? 'All stores');
const stockScope = computed(() => activeProducts().map((p) => ({ p, qty: stock(p.id, storeFilter.value) })));
const totalStock = computed(() => stockScope.value.reduce((total, { qty }) => total + qty, 0));
const stockValue = computed(() => stockScope.value.reduce((total, { p, qty }) => total + p.cost * qty, 0));
const alerts = computed(() => lowStock(storeFilter.value));
const currentSales = computed(() => sales(selectedMonth.value, storeFilter.value));
const previousSales = computed(() => sales(monthAt(selectedMonth.value, -1), storeFilter.value));
const growth = computed(() => previousSales.value.revenue > 0 ? Math.round((currentSales.value.revenue - previousSales.value.revenue) / previousSales.value.revenue * 100) : null);
const trend = computed(() => Array.from({ length: 6 }, (_, index) => {
  const month = monthAt(selectedMonth.value, index - 5);
  return { label: monthLabel(month, true), value: sales(month, storeFilter.value).revenue };
}));
const inventoryMix = computed(() => categories.map((label, i) => ({
  label, color: categoryColors[i], value: stockScope.value.filter(({ p }) => p.category === label).reduce((total, { qty }) => total + qty, 0),
})));
const branchSales = computed(() => stores.map((s) => ({ id: s.id, label: s.name, color: s.color, value: sales(selectedMonth.value, s.id).revenue })));
const visibleBranchSales = computed(() => branchSales.value.filter((branch) => storeFilter.value === 'all' || storeFilter.value === branch.id));
const scopedLedger = computed(() => ledger().filter((m) => (storeFilter.value === 'all' || m.store === storeFilter.value) && m.date.startsWith(selectedMonth.value)));
const received = computed(() => scopedLedger.value.filter((m) => movementInfo[m.type].sign > 0).reduce((total, m) => total + m.qty, 0));
const sent = computed(() => scopedLedger.value.filter((m) => movementInfo[m.type].sign < 0).reduce((total, m) => total + m.qty, 0));
const moveType = ref('all');
const moveSearch = ref('');
const movementList = computed(() => {
  const query = moveSearch.value.trim().toLowerCase();
  return scopedLedger.value.filter((m) => (moveType.value === 'all' || m.type === moveType.value)
    && (!query || [m.ref, byProduct(m.product)?.name, byStore(m.store)?.name, m.party].some((field) => field?.toLowerCase().includes(query))));
});
const inventorySearch = ref('');
const categoryFilter = ref('all');
const stockFilter = ref('all');
const categoryTabs = computed(() => [
  { id: 'all', name: 'All furniture', count: stockScope.value.length },
  ...categories.map((name) => ({ id: name, name, count: stockScope.value.filter(({ p }) => p.category === name).length })),
]);
const inventory = computed(() => {
  const query = inventorySearch.value.trim().toLowerCase();
  return stockScope.value.filter(({ p, qty }) => (!query || [p.name, p.sku, p.finish].some((field) => field.toLowerCase().includes(query)))
    && (categoryFilter.value === 'all' || categoryFilter.value === p.category)
    && (stockFilter.value === 'all' || (stockFilter.value === 'out' ? qty === 0 : alerts.value.some((item) => item.p.id === p.id))));
});
const selectedStore = ref('BZA');
const branch = computed(() => byStore(selectedStore.value));
const branchStockTotals = computed(() => Object.fromEntries(stores.map((s) => [
  s.id, activeProducts().reduce((sum, product) => sum + balance(product.id, s.id), 0),
])));
const branchInventory = computed(() => activeProducts().map((p) => ({ p, qty: balance(p.id, selectedStore.value) })));
const branchUnits = computed(() => branchInventory.value.reduce((total, item) => total + item.qty, 0));
const branchMonthSales = computed(() => sales(selectedMonth.value, selectedStore.value));
const branchMoves = computed(() => ledger().filter((m) => m.store === selectedStore.value && m.date.startsWith(selectedMonth.value)));
const branchIn = computed(() => branchMoves.value.filter((m) => movementInfo[m.type].sign > 0).reduce((n, m) => n + m.qty, 0));
const branchOut = computed(() => branchMoves.value.filter((m) => movementInfo[m.type].sign < 0).reduce((n, m) => n + m.qty, 0));
const transitUnits = computed(() => db.transfers.filter((t) => t.stage === 1).reduce((sum, t) => sum + t.qty, 0));
const itemImage = (product) => imageUrl('collection-' + (product?.image ?? 0) + '.webp');
const icons = { receive: ArrowDownLeft, sale: ShoppingBag, dispatch: ArrowUpRight, return: Undo2 };
const stageHover = ref(-1);
const dragging = ref('');
function startDrag(event, transfer) {
  if (transfer.stage === 2) return;
  dragging.value = transfer.id;
  event.dataTransfer.effectAllowed = 'move';
  event.dataTransfer.setData('text/plain', transfer.id);
}
function dragOver(event, stage) {
  const transfer = db.transfers.find((item) => item.id === dragging.value);
  if (!transfer || stage !== transfer.stage + 1) return;
  event.preventDefault();
  event.dataTransfer.dropEffect = 'move';
  stageHover.value = stage;
}
function clearDrag() { dragging.value = ''; stageHover.value = -1; }
function dropTransfer(event, stage) {
  event.preventDefault();
  const transfer = db.transfers.find((item) => item.id === dragging.value && item.id === event.dataTransfer.getData('text/plain'));
  if (transfer) advance(transfer, stage);
  clearDrag();
}
function advance(transfer, stage) {
  try { moveTransfer(transfer, stage); notify(transfer.ref + ' moved to ' + stageNames[stage].toLowerCase() + '.'); }
  catch (error) { notify(error.message, true); }
}
function downloadMovements() {
  exportCsv('ganesh-stock-movements-' + selectedMonth.value + '.csv', [
    ['Reference', 'Date', 'Movement', 'Store', 'SKU', 'Item', 'Units', 'Party', 'Notes'],
    ...movementList.value.map((m) => [m.ref, m.date, movementInfo[m.type].name, byStore(m.store).name, byProduct(m.product)?.sku, byProduct(m.product)?.name, movementInfo[m.type].sign * m.qty, m.party, m.notes]),
  ]);
}
function downloadSales() {
  exportCsv('ganesh-sales-' + selectedMonth.value + '.csv', [
    ['Reference', 'Date', 'Type', 'Store', 'Product', 'Units', 'Unit price', 'Net amount'],
    ...currentSales.value.entries.map((m) => [m.ref, m.date, movementInfo[m.type].name, byStore(m.store).name, byProduct(m.product)?.name, m.type === 'sale' ? m.qty : -m.qty, m.unitPrice, m.unitPrice * m.qty * (m.type === 'sale' ? 1 : -1)]),
  ]);
}
function downloadInventory() {
  exportCsv('ganesh-inventory.csv', [
    ['SKU', 'Product', 'Category', ...stores.map((s) => s.name), storeLabel.value + ' units', 'Reorder point', 'Unit cost', 'Price'],
    ...inventory.value.map(({ p, qty }) => [p.sku, p.name, p.category, ...stores.map((s) => balance(p.id, s.id)), qty, p.reorder, p.cost, p.price]),
  ]);
}
const dialog = ref(null);
const modal = ref('');
const editing = ref(null);
const form = ref({});
const formError = ref('');
const globalQuery = ref('');
const isEditing = computed(() => Boolean(editing.value));
const globalResults = computed(() => {
  const query = globalQuery.value.trim().toLowerCase();
  const pageLinks = navigation.filter((p) => !query || p.label.toLowerCase().includes(query)).map((p) => ({ ...p, key: p.id, type: 'Page' }));
  if (!query) return pageLinks;
  const itemLinks = activeProducts().filter((p) => (p.name + ' ' + p.sku).toLowerCase().includes(query)).map((p) => ({ ...p, label: p.name, key: p.id, type: 'Item', icon: Package }));
  const storeLinks = stores.filter((s) => s.name.toLowerCase().includes(query)).map((s) => ({ ...s, label: s.name, key: s.id, type: 'Store', icon: Store }));
  return [...pageLinks, ...itemLinks, ...storeLinks];
});
const modalTitles = { movement: 'Stock movement', product: 'Furniture item', transfer: 'Store transfer', remove: 'Delete record', search: 'Search operations' };
const modalHeading = computed(() => ['movement', 'product', 'transfer'].includes(modal.value)
  ? (isEditing.value ? 'Edit ' : 'Add ') + modalTitles[modal.value].toLowerCase()
  : modalTitles[modal.value]);
let returnFocus;
function openModal(type, record = null, preset = {}) {
  returnFocus = document.activeElement;
  modal.value = type;
  editing.value = record;
  formError.value = '';
  const product = activeProducts()[0];
  const defaultStore = storeFilter.value === 'all' ? stores[0].id : storeFilter.value;
  const forms = {
    movement: { type: 'receive', store: defaultStore, product: product?.id ?? '', date: today(), qty: 1, unitPrice: product?.price ?? 0, party: '', notes: '' },
    product: { name: '', sku: '', category: categories[0], price: '', cost: '', reorder: 8, finish: '', image: 0 },
    transfer: { from: defaultStore, to: stores.find((s) => s.id !== defaultStore).id, product: product?.id ?? '', qty: 1, date: today() },
  };
  globalQuery.value = '';
  form.value = { ...forms[type], ...record, ...preset };
  nextTick(() => {
    if (dialog.value && !dialog.value.open) dialog.value.showModal();
    dialog.value?.querySelector('input:not([type=hidden]), select')?.focus();
  });
}
function closeModal() {
  dialog.value?.close();
  modal.value = '';
  nextTick(() => returnFocus?.focus());
}
function chooseResult(result) {
  closeModal();
  if (result.type === 'Item') { inventorySearch.value = result.sku; categoryFilter.value = stockFilter.value = 'all'; storeFilter.value = 'all'; go('inventory'); }
  else if (result.type === 'Store') { selectedStore.value = result.id; go('stores'); }
  else go(result.id);
}
function changeMovementProduct() { form.value.unitPrice = byProduct(form.value.product)?.price ?? 0; }
function submitForm() {
  const handlers = { movement: saveMovement, product: saveProduct, transfer: saveTransfer };
  try {
    handlers[modal.value](form.value);
    if (modal.value === 'movement') selectedMonth.value = form.value.date.slice(0, 7);
    closeModal();
    notify('Changes saved.');
  } catch (error) { formError.value = error.message; }
}
function confirmDelete(type, entry) { openModal('remove', entry, { kind: type }); }
function removeRecord() {
  const handlers = { movement: deleteMovement, product: deleteProduct, transfer: deleteTransfer };
  try { handlers[form.value.kind](editing.value); closeModal(); notify('Record deleted.'); }
  catch (error) { formError.value = error.message; }
}
const toast = ref('');
const toastError = ref(false);
let timer;
function notify(message, error = false) {
  clearTimeout(timer);
  toast.value = message;
  toastError.value = error;
  timer = setTimeout(() => { toast.value = ''; }, 3800);
}
function keys(event) {
  if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k' && signedIn.value) {
    event.preventDefault();
    if (!modal.value) openModal('search');
  }
  if (event.key === 'Escape') { profile.value = false; sidebar.value = false; }
}
onMounted(() => { window.addEventListener('hashchange', syncRoute); window.addEventListener('keydown', keys); });
onBeforeUnmount(() => { window.removeEventListener('hashchange', syncRoute); window.removeEventListener('keydown', keys); clearTimeout(timer); });
</script>

<template>
  <main v-if="!signedIn" class="login">
    <section class="login-main">
      <div class="brand login-brand"><img :src="imageUrl('ganesh-mark.svg')" alt=""><div><strong>Ganesh</strong><span>FURNITURE</span></div></div>
      <form class="login-form" @submit.prevent="signIn">
        <h1>Welcome back.</h1>
        <p>Sign in to manage your stores.</p>
        <label>Username<input v-model="username" name="username" autocomplete="username" required autofocus></label>
        <label>Password
          <span class="password-wrap"><input v-model="password" name="password" :type="showPassword ? 'text' : 'password'" autocomplete="current-password" required><button type="button" :aria-label="showPassword ? 'Hide password' : 'Show password'" @click="showPassword = !showPassword"><component :is="showPassword ? EyeOff : Eye" :size="19"/></button></span>
        </label>
        <p v-if="loginError" class="field-error" role="alert">{{ loginError }}</p>
        <button class="primary login-submit" type="submit">Sign in <ArrowRight :size="18"/></button>
      </form>
      <span class="login-foot">Ganesh Furniture Operations</span>
    </section>
    <div class="login-photo">
      <img :src="imageUrl('showroom.webp')" alt="Ganesh Furniture showroom">
      <div class="login-photo-frame" aria-hidden="true"></div>
    </div>
  </main>

  <div v-else class="app">
    <button v-if="sidebar" class="nav-scrim" type="button" aria-label="Close navigation" @click="sidebar = false"></button>
    <aside class="sidebar" :class="{ 'nav-open': sidebar }">
      <a class="brand" href="#dashboard" @click.prevent="go('dashboard')"><img :src="imageUrl('ganesh-mark.svg')" alt=""><div><strong>Ganesh</strong><span>FURNITURE</span></div></a>
      <nav aria-label="Main navigation">
        <a v-for="entry in navigation" :key="entry.id" :href="'#' + entry.id" :aria-current="page === entry.id ? 'page' : undefined" @click.prevent="go(entry.id)">
          <component :is="entry.icon" :size="19" :stroke-width="1.65"/><span>{{ entry.label }}</span><span v-if="page === entry.id" class="nav-active-dot"></span>
        </a>
      </nav>
      <div class="side-footer">
        <button class="network-link" type="button" @click="go('stores')"><Building2 :size="19"/><span><strong>Store network</strong><small>5 locations</small></span><ChevronRight :size="15"/></button>
        <button class="logout" type="button" @click="signOut"><LogOut :size="17"/> Sign out</button>
      </div>
    </aside>

    <div class="workplace">
      <header class="topbar">
        <div class="breadcrumbs"><button class="icon-button mobile-menu" type="button" aria-label="Open navigation" @click="sidebar = true"><Menu :size="22"/></button><span>Operations</span><ChevronRight :size="14"/><strong>{{ navPage.label }}</strong></div>
        <div class="top-actions">
          <button class="search-trigger" type="button" aria-label="Search operations" @click="openModal('search')"><Search :size="17"/><span>Search</span><kbd>Ctrl K</kbd></button>
          <div class="account-wrap">
            <button class="account" type="button" aria-label="Account menu" :aria-expanded="profile" @click="profile = !profile"><span>GF</span><ChevronDown :size="14"/></button>
            <div v-if="profile" class="account-menu"><strong>Ganesh Furniture</strong><button type="button" @click="signOut"><LogOut :size="16"/> Sign out</button></div>
          </div>
        </div>
      </header>

      <main class="page" :class="'page-' + page" :key="page">
        <template v-if="page === 'dashboard'">
          <section class="overview-heading">
            <div class="overview-cover" aria-hidden="true"><img :src="imageUrl('showroom.webp')" alt=""></div>
            <div class="overview-intro">
              <p class="eyebrow"><span></span> Store operations</p>
              <h1>Business overview<span class="accent-dot">.</span></h1>
              <div class="page-actions">
                <label class="select-button"><Store :size="16"/><select v-model="storeFilter" aria-label="Filter by store"><option value="all">All stores</option><option v-for="s in stores" :value="s.id" :key="s.id">{{ s.name }}</option></select><ChevronDown :size="13"/></label>
                <label class="select-button"><CalendarDays :size="16"/><select v-model="selectedMonth" aria-label="Reporting month"><option v-for="m in months" :value="m" :key="m">{{ monthLabel(m) }}</option></select><ChevronDown :size="13"/></label>
              </div>
            </div>
          </section>

          <div class="metrics">
            <article class="metric"><div class="metric-top"><span>{{ storeLabel === 'All stores' ? 'Monthly net sales' : storeLabel + ' net sales' }}</span><i class="metric-icon"><TrendingUp :size="18"/></i></div><strong :title="money(currentSales.revenue)">{{ compactMoney(currentSales.revenue) }}</strong><small v-if="growth !== null" :class="growth < 0 ? 'down-label' : 'up-label'"><component :is="growth < 0 ? ArrowDownLeft : ArrowUpRight" :size="13"/>{{ growth > 0 ? '+' : '' }}{{ growth }}% <span>vs previous month</span></small><small v-else>Net of customer returns</small></article>
            <article class="metric"><div class="metric-top"><span>Stock on hand</span><i class="metric-icon"><Package :size="18"/></i></div><strong>{{ number(totalStock) }} <em>units</em></strong><small>{{ compactMoney(stockValue) }} at cost</small></article>
            <article class="metric"><div class="metric-top"><span>Stock received</span><i class="metric-icon"><ArrowDownLeft :size="18"/></i></div><strong>{{ number(received) }} <em>units</em></strong><small>{{ monthLabel(selectedMonth) }}</small></article>
            <article class="metric"><div class="metric-top"><span>Stock out</span><i class="metric-icon"><ArrowUpRight :size="18"/></i></div><strong>{{ number(sent) }} <em>units</em></strong><small>{{ monthLabel(selectedMonth) }}</small></article>
          </div>

          <div class="overview-grid">
            <section class="surface revenue-panel"><div class="section-heading"><div><h2>Revenue trend</h2><p>Net sales over six months</p></div><button class="text-button" type="button" @click="go('sales')">Sales report <ArrowUpRight :size="15"/></button></div><TrendChart :values="trend" id="overview"/></section>
            <section class="surface feature-panel"><div class="section-heading"><div><p class="feature-kicker">Furniture studio</p><h2>Oakline lounge chair</h2></div><button class="feature-arrow" type="button" aria-label="Open furniture studio" @click="go('studio')"><ArrowUpRight :size="20"/></button></div><ChairViewer @details="go('studio')"/></section>
            <section class="surface mix-panel"><div class="section-heading"><div><h2>Inventory mix</h2><p>On-hand units by category</p></div><button class="text-button" type="button" @click="go('inventory')">Inventory <ArrowUpRight :size="15"/></button></div><DonutChart :slices="inventoryMix"/></section>
            <section class="surface branch-revenue"><div class="section-heading"><div><h2>Sales by store</h2><p>{{ monthLabel(selectedMonth) }}</p></div><button class="text-button" type="button" @click="go('stores')">Stores <ArrowUpRight :size="15"/></button></div><BranchBars :values="visibleBranchSales"/></section>
            <section class="surface activity-panel"><div class="section-heading"><div><h2>Recent stock activity</h2><p>{{ storeLabel }} · {{ monthLabel(selectedMonth) }}</p></div><button class="text-button" type="button" @click="moveType = 'all'; moveSearch = ''; go('movements')">View ledger <ArrowUpRight :size="15"/></button></div>
              <div v-if="scopedLedger.length" class="activity-list">
                <div v-for="m in scopedLedger.slice(0, 5)" :key="m.id" class="activity-item">
                  <i :class="m.type"><component :is="icons[m.type]" :size="17"/></i><div><strong>{{ byProduct(m.product)?.name }}</strong><small>{{ movementInfo[m.type].name }} · {{ byStore(m.store).name }}</small></div><span :class="movementInfo[m.type].sign > 0 ? 'positive' : 'negative'">{{ movementInfo[m.type].sign > 0 ? '+' : '−' }}{{ m.qty }}</span>
                </div>
              </div><p v-else class="empty">There are no movements for this period.</p>
            </section>
            <section class="surface alert-panel"><div class="section-heading"><div><h2>Reorder alerts</h2><p>{{ alerts.length }} {{ alerts.length === 1 ? 'item' : 'items' }} at or below store reorder levels</p></div><CircleAlert :size="22"/></div>
              <div v-if="alerts.length" class="alert-list"><div v-for="a in alerts.slice(0, 5)" :key="a.p.id + a.branch.id"><div><strong>{{ a.p.name }}</strong><small>{{ a.branch.name }} · Reorder at {{ a.p.reorder }}</small></div><b>{{ a.qty }} left</b></div></div>
              <p v-else class="empty">Stock is above reorder levels.</p>
              <button class="text-button" type="button" @click="stockFilter = 'low'; categoryFilter = 'all'; inventorySearch = ''; go('inventory')">Review inventory <ArrowRight :size="15"/></button>
            </section>
          </div>
        </template>

        <template v-else-if="page === 'inventory'">
          <div class="page-heading catalog-heading">
            <div><p class="eyebrow"><span></span> {{ storeLabel }}</p><h1>Furniture inventory<span class="accent-dot">.</span></h1><p>{{ number(totalStock) }} units in stock across {{ stockScope.length }} items.</p></div>
            <div class="catalog-heading-art" aria-hidden="true"><img :src="imageUrl('collection-1.webp')" alt=""><img :src="imageUrl('collection-0.webp')" alt=""></div>
            <div class="page-actions"><button class="secondary" type="button" @click="downloadInventory"><Download :size="16"/> Export</button><button class="primary" type="button" @click="openModal('product')"><Plus :size="17"/> Add item</button></div>
          </div>
          <div class="category-tabs" aria-label="Furniture categories">
            <button v-for="category in categoryTabs" :key="category.id" type="button" :aria-pressed="categoryFilter === category.id" @click="categoryFilter = category.id">{{ category.name }} <span>{{ category.count }}</span></button>
          </div>
          <div class="inventory-filters">
            <label class="input-search"><Search :size="18"/><input v-model="inventorySearch" placeholder="Search name, SKU or finish" aria-label="Search inventory"></label>
            <label class="select-button"><Store :size="16"/><select v-model="storeFilter" aria-label="Inventory store"><option value="all">All stores</option><option v-for="s in stores" :value="s.id" :key="s.id">{{ s.name }}</option></select><ChevronDown :size="13"/></label>
            <label class="select-button"><SlidersHorizontal :size="16"/><select v-model="stockFilter" aria-label="Stock status"><option value="all">Any stock level</option><option value="low">Reorder alerts</option><option value="out">Out of stock</option></select><ChevronDown :size="13"/></label>
          </div>
          <p class="result-count">{{ inventory.length }} {{ inventory.length === 1 ? 'item' : 'items' }} · {{ storeLabel }}</p>
          <div v-if="inventory.length" class="catalog-grid">
            <article v-for="{ p, qty } in inventory" :key="p.id" class="catalog-card">
              <div class="catalog-image"><img :src="itemImage(p)" :alt="p.name" loading="lazy"><span>{{ p.category }}</span><button v-if="p.id === 'p1'" class="catalog-studio" type="button" @click="go('studio')" aria-label="Open Oakline in furniture studio"><Box :size="18"/></button></div>
              <div class="catalog-copy"><small>{{ p.sku }}</small><div class="catalog-name"><h2>{{ p.name }}</h2><strong>{{ money(p.price) }}</strong></div><p v-if="p.finish">{{ p.finish }}</p>
                <div class="catalog-stock"><div><strong>{{ qty }}</strong> on hand <span v-if="alerts.some((a) => a.p.id === p.id)" class="low-tag">Reorder</span></div><div class="inline-actions"><button class="icon-button" type="button" :aria-label="'Edit ' + p.name" @click="openModal('product', p)"><Pencil :size="16"/></button><button class="icon-button" type="button" :aria-label="'Delete ' + p.name" @click="confirmDelete('product', p)"><Trash2 :size="16"/></button></div></div>
                <details v-if="storeFilter === 'all'" class="stock-detail"><summary>Stock by store <ChevronDown :size="13"/></summary><div v-for="s in stores" :key="s.id"><span>{{ s.name }}</span><strong>{{ balance(p.id, s.id) }}</strong></div></details>
              </div>
            </article>
          </div><div v-else class="empty surface">No items match your filters.</div>
        </template>

        <template v-else-if="page === 'movements'">
          <div class="page-heading"><div><p class="eyebrow"><span></span> Stock ledger</p><h1>Stock movements<span class="accent-dot">.</span></h1><p>Receipts, dispatches, sales and returns.</p></div><div class="page-actions"><button class="secondary" type="button" @click="downloadMovements"><Download :size="16"/> Export</button><button class="primary" type="button" @click="openModal('movement')"><Plus :size="17"/> Record movement</button></div></div>
          <div class="movement-flow"><div><i><ArrowDownLeft :size="24"/></i><div><span>Units received</span><strong>{{ number(received) }}</strong></div></div><div class="flow-middle"><ArrowLeftRight :size="25"/><span>{{ storeLabel }}</span></div><div><i><ArrowUpRight :size="24"/></i><div><span>Units out</span><strong>{{ number(sent) }}</strong></div></div></div>
          <section class="ledger-paper">
            <div class="ledger-filters"><label class="input-search"><Search :size="17"/><input v-model="moveSearch" placeholder="Search reference, item or store" aria-label="Search stock movements"></label>
              <label class="select-button"><Store :size="16"/><select v-model="storeFilter" aria-label="Movement store"><option value="all">All stores</option><option v-for="s in stores" :value="s.id" :key="s.id">{{ s.name }}</option></select><ChevronDown :size="13"/></label>
              <label class="select-button"><CalendarDays :size="16"/><select v-model="selectedMonth" aria-label="Movement month"><option v-for="m in months" :value="m" :key="m">{{ monthLabel(m) }}</option></select><ChevronDown :size="13"/></label>
            </div>
            <div class="movement-tabs" aria-label="Movement type"><button type="button" :aria-pressed="moveType === 'all'" @click="moveType = 'all'">All activity</button><button v-for="(kind, id) in movementInfo" :key="id" type="button" :aria-pressed="moveType === id" @click="moveType = id">{{ kind.name }}</button></div>
            <div class="table-scroll"><table><thead><tr><th>Date / Reference</th><th>Movement</th><th>Item</th><th>Store</th><th>Party / Destination</th><th class="right">Units</th><th class="right">Actions</th></tr></thead>
              <tbody><tr v-for="m in movementList" :key="m.id"><td><strong>{{ formatDate(m.date) }}</strong><small>{{ m.ref }}</small></td><td><span class="movement-kind" :class="m.type"><component :is="icons[m.type]" :size="15"/>{{ movementInfo[m.type].name }}</span></td><td>{{ byProduct(m.product)?.name }}</td><td>{{ byStore(m.store).name }}</td><td :title="m.notes">{{ m.party || '—' }}</td><td class="right" :class="movementInfo[m.type].sign > 0 ? 'positive' : 'negative'">{{ movementInfo[m.type].sign > 0 ? '+' : '−' }}{{ m.qty }}</td><td><div class="inline-actions" v-if="!m.transfer"><button class="icon-button" type="button" :aria-label="'Edit ' + m.ref" @click="openModal('movement', m)"><Pencil :size="15"/></button><button class="icon-button" type="button" :aria-label="'Delete ' + m.ref" @click="confirmDelete('movement', m)"><Trash2 :size="15"/></button></div><button v-else class="text-button" type="button" @click="go('transfers')">Transfer <ChevronRight :size="13"/></button></td></tr>
              <tr v-if="!movementList.length"><td colspan="7" class="empty">No movements match your filters.</td></tr></tbody></table></div>
          </section>
        </template>

        <template v-else-if="page === 'sales'">
          <div class="page-heading"><div><p class="eyebrow"><span></span> Monthly reporting</p><h1>Sales performance<span class="accent-dot">.</span></h1><p>Monthly revenue and gross profit by store.</p></div><div class="page-actions"><button class="secondary" type="button" @click="downloadSales"><Download :size="16"/> Export</button><button class="primary" type="button" @click="openModal('movement', null, { type: 'sale' })"><Plus :size="17"/> Record sale</button></div></div>
          <div class="sales-banner">
            <div class="sales-amount"><label class="select-button"><CalendarDays :size="16"/><select v-model="selectedMonth" aria-label="Sales month"><option v-for="m in months" :value="m" :key="m">{{ monthLabel(m) }}</option></select><ChevronDown :size="13"/></label><span>Net sales</span><strong>{{ money(currentSales.revenue) }}</strong><small>{{ currentSales.invoices }} invoices · {{ currentSales.units }} net units</small></div>
            <div class="sales-profit"><span>Gross profit</span><strong>{{ money(currentSales.gross) }}</strong><small>{{ currentSales.revenue > 0 ? Math.round(currentSales.gross / currentSales.revenue * 100) + '% gross margin' : 'Gross margin unavailable' }}</small></div>
            <label class="select-button sales-store"><Store :size="16"/><select v-model="storeFilter" aria-label="Sales store"><option value="all">All stores</option><option v-for="s in stores" :value="s.id" :key="s.id">{{ s.name }}</option></select><ChevronDown :size="13"/></label>
          </div>
          <div class="sales-charts"><section class="surface"><div class="section-heading"><div><h2>Six-month revenue</h2><p>{{ storeLabel }}</p></div></div><TrendChart :values="trend" id="sales"/></section><section class="surface"><div class="section-heading"><div><h2>Store comparison</h2><p>{{ monthLabel(selectedMonth) }} · Across all stores</p></div></div><BranchBars :values="branchSales"/></section></div>
          <section class="sales-register"><div class="section-heading"><div><h2>Sales register</h2><p>{{ monthLabel(selectedMonth) }} · {{ storeLabel }}</p></div></div>
            <div v-if="currentSales.entries.length" class="register-rows"><div v-for="m in currentSales.entries" :key="m.id" class="register-item"><i :class="m.type"><component :is="icons[m.type]" :size="18"/></i><div><strong>{{ byProduct(m.product)?.name }}</strong><small>{{ m.ref }} · {{ formatDate(m.date) }} · {{ byStore(m.store).name }}</small></div><span>{{ m.qty }} {{ m.qty === 1 ? 'unit' : 'units' }}</span><b :class="m.type === 'return' ? 'negative' : ''">{{ m.type === 'return' ? '−' : '' }}{{ money(m.unitPrice * m.qty) }}</b><button class="icon-button" type="button" :aria-label="'Edit ' + m.ref" @click="openModal('movement', m)"><Pencil :size="15"/></button><button class="icon-button" type="button" :aria-label="'Delete ' + m.ref" @click="confirmDelete('movement', m)"><Trash2 :size="15"/></button></div></div><p v-else class="empty">There are no sales or returns for this period.</p>
          </section>
        </template>

        <template v-else-if="page === 'stores'">
          <div class="page-heading"><div><p class="eyebrow"><span></span> Branch operations</p><h1>Store network<span class="accent-dot">.</span></h1><p>Stock and sales across all five showrooms.</p></div><label class="select-button"><CalendarDays :size="16"/><select v-model="selectedMonth" aria-label="Store reporting month"><option v-for="m in months" :value="m" :key="m">{{ monthLabel(m) }}</option></select><ChevronDown :size="13"/></label></div>
          <div class="store-explorer">
            <div class="store-list" aria-label="Showrooms"><button v-for="s in stores" :key="s.id" type="button" :aria-pressed="selectedStore === s.id" @click="selectedStore = s.id"><i :style="{ '--branch-color': s.color }"><Store :size="21"/></i><span><strong>{{ s.name }}</strong><small>{{ s.area }}</small></span><span class="store-branch-count">{{ number(branchStockTotals[s.id]) }} units</span></button></div>
            <section class="store-hero" :style="{ '--branch-color': branch.color }"><div class="store-facade" aria-hidden="true"><div class="building-roof"></div><div class="building-front"><span></span><span></span><span></span></div><div class="building-side"></div></div><div class="store-hero-copy"><span>{{ branch.id }} showroom</span><h2>{{ branch.name }}</h2><p>{{ branch.address }}</p><p>Store lead · {{ branch.lead }}</p></div><div class="store-hero-metrics"><div><span>Stock on hand</span><strong>{{ number(branchUnits) }}</strong></div><div><span>Monthly net sales</span><strong>{{ compactMoney(branchMonthSales.revenue) }}</strong></div><div><span>Units in / out</span><strong>{{ branchIn }} / {{ branchOut }}</strong></div></div></section>
          </div>
          <section class="store-availability"><div class="section-heading"><div><h2>Showroom stock</h2><p>On-hand quantities in {{ branch.name }}</p></div><button class="secondary" type="button" @click="storeFilter = selectedStore; stockFilter = categoryFilter = 'all'; inventorySearch = ''; go('inventory')">Open inventory <ArrowRight :size="16"/></button></div>
            <div class="stock-meter-list"><div v-for="{ p, qty } in branchInventory" :key="p.id" class="stock-meter"><img :src="itemImage(p)" alt="" loading="lazy"><div><strong>{{ p.name }}</strong><small>{{ p.sku }}</small></div><span class="meter-track"><i :style="{ width: Math.min(qty / Math.max(...branchInventory.map((item) => item.qty), 1) * 100, 100) + '%', background: qty <= p.reorder ? '#b47759' : branch.color }"></i></span><b>{{ qty }} units</b></div></div>
          </section>
        </template>

        <template v-else-if="page === 'transfers'">
          <div class="page-heading"><div><p class="eyebrow"><span></span> Inter-store logistics</p><h1>Store transfers<span class="accent-dot">.</span></h1><p>Track shipments from planning through receipt.</p></div><button class="primary" type="button" @click="openModal('transfer')"><Plus :size="17"/> New transfer</button></div>
          <div class="transit-summary"><div><Truck :size="22"/><span><strong>{{ transitUnits }} units in transit</strong><small>{{ db.transfers.filter((t) => t.stage === 1).length }} active shipments</small></span></div><p>Stock leaves the origin at dispatch and enters the destination on receipt.</p></div>
          <div class="transfer-board">
            <section v-for="(stage, index) in stageNames" :key="stage" class="transfer-lane" :class="{ 'drop-ready': stageHover === index, 'is-dragging': dragging }" @dragover="dragOver($event, index)" @drop="dropTransfer($event, index)">
              <div class="lane-heading"><i><component :is="[Package, Truck, Store][index]" :size="17"/></i><h2>{{ stage }}</h2><span>{{ db.transfers.filter((t) => t.stage === index).length }}</span></div>
              <article v-for="t in db.transfers.filter((entry) => entry.stage === index)" :key="t.id" class="transfer-card" :class="{ 'card-dragging': dragging === t.id }" :draggable="index < 2" @dragstart="startDrag($event, t)" @dragend="clearDrag">
                <div class="transfer-ref"><strong>{{ t.ref }}</strong><GripVertical v-if="index < 2" :size="18"/></div>
                <div class="transfer-item"><img :src="itemImage(byProduct(t.product))" alt=""><div><h3>{{ byProduct(t.product)?.name }}</h3><span>{{ t.qty }} units</span></div></div>
                <div class="transfer-route"><span>{{ byStore(t.from).name }}</span><ArrowRight :size="15"/><span>{{ byStore(t.to).name }}</span></div>
                <small class="transfer-date">{{ formatDate(t.received || t.dispatched || t.date) }}</small>
                <div v-if="index < 2" class="transfer-actions"><button class="text-button" type="button" @click="advance(t, index + 1)">{{ index === 0 ? 'Dispatch' : 'Mark received' }} <ArrowRight :size="15"/></button><div v-if="index === 0" class="inline-actions"><button class="icon-button" type="button" :aria-label="'Edit ' + t.ref" @click="openModal('transfer', t)"><Pencil :size="15"/></button><button class="icon-button" type="button" :aria-label="'Delete ' + t.ref" @click="confirmDelete('transfer', t)"><Trash2 :size="15"/></button></div></div>
              </article>
              <p v-if="!db.transfers.some((t) => t.stage === index)" class="lane-empty">No transfers in this stage.</p>
            </section>
          </div>
        </template>

        <template v-else>
          <div class="page-heading"><div><p class="eyebrow"><span></span> Collection viewer</p><h1>Furniture studio<span class="accent-dot">.</span></h1><p>3D models and full-resolution furniture renders.</p></div><button class="secondary" type="button" @click="inventorySearch = ''; stockFilter = categoryFilter = 'all'; go('inventory')">View collection <ArrowRight :size="16"/></button></div>
          <div class="studio-layout"><section class="studio-stage"><ChairViewer immersive expanded/></section>
            <section class="studio-info"><p class="eyebrow">{{ byProduct('p1')?.sku ?? 'GF-LC01' }}</p><h2>Oakline<br>lounge chair</h2><p>Solid oak frame with a low, deep seat and separate bouclé cushions.</p><dl><div><dt>Frame</dt><dd>Fumed oak</dd></div><div><dt>Upholstery</dt><dd>Oat bouclé</dd></div><div><dt>Overall size</dt><dd>76 × 77 × 85 cm</dd></div><div><dt>Stock on hand</dt><dd>{{ stock('p1') }} units</dd></div></dl><button class="secondary" type="button" @click="inventorySearch = byProduct('p1')?.sku ?? 'GF-LC01'; stockFilter = categoryFilter = 'all'; storeFilter = 'all'; go('inventory')">Find in inventory <ArrowUpRight :size="16"/></button></section>
          </div>
          <div class="studio-renders" aria-label="Oakline furniture renders">
            <a :href="imageUrl('oakline-assembled-8k.webp')" download><img :src="imageUrl('oakline-assembled.webp')" alt="Oakline chair in full view" loading="lazy"><span>Full render <Download :size="15"/></span></a>
            <a :href="imageUrl('oakline-exploded-8k.webp')" download><img :src="imageUrl('oakline-exploded.webp')" alt="Oakline with its frame and cushions separated" loading="lazy"><span>Parts render <Download :size="15"/></span></a>
          </div>
          <div class="studio-photo"><img :src="imageUrl('showroom.webp')" alt="Oakline lounge chair in a walnut and travertine showroom" loading="lazy"></div>
        </template>
      </main>
    </div>
    <dialog ref="dialog" class="dialog" aria-labelledby="dialog-title" @cancel.prevent="closeModal" @click.self="closeModal">
      <div v-if="modal" class="dialog-content">
        <div class="dialog-heading"><h2 id="dialog-title">{{ modalHeading }}</h2><button class="icon-button" type="button" aria-label="Close dialog" @click="closeModal"><X :size="23"/></button></div>
        <template v-if="modal === 'search'">
          <label class="input-search"><Search :size="19"/><input v-model="globalQuery" placeholder="Search pages, stores or furniture" aria-label="Search operations"></label>
          <div class="global-results"><button v-for="result in globalResults" :key="result.key" type="button" @click="chooseResult(result)"><component :is="result.icon" :size="18"/><span>{{ result.label }}</span><small>{{ result.type }}</small><ChevronRight :size="15"/></button><p v-if="!globalResults.length" class="empty">No matching results.</p></div>
        </template>
        <template v-else-if="modal === 'remove'">
          <p class="delete-copy">Delete <strong>{{ editing?.name || editing?.ref }}</strong>?</p>
          <p v-if="formError" class="field-error" role="alert">{{ formError }}</p>
          <div class="dialog-actions"><button class="secondary" type="button" @click="closeModal">Cancel</button><button class="danger" type="button" @click="removeRecord">Delete</button></div>
        </template>
        <form v-else class="editor" @submit.prevent="submitForm">
          <template v-if="modal === 'movement'">
            <div class="form-pair"><label>Movement type<select v-model="form.type" aria-label="Movement type"><option v-for="(option, id) in movementInfo" :key="id" :value="id">{{ option.name }}</option></select></label><label>Store<select v-model="form.store" aria-label="Store"><option v-for="s in stores" :key="s.id" :value="s.id">{{ s.name }}</option></select></label></div>
            <label>Furniture item<select v-model="form.product" aria-label="Furniture item" required @change="changeMovementProduct"><option disabled value="">Select an item</option><option v-for="p in db.products.filter((p) => !p.archived || p.id === editing?.product)" :key="p.id" :value="p.id">{{ p.name }} · {{ p.sku }}</option></select></label>
            <div class="form-pair"><label>Units<input v-model.number="form.qty" type="number" min="1" max="100000" step="1" required></label><label>Date<input v-model="form.date" type="date" :max="today()" required></label></div>
            <label v-if="form.type === 'sale' || form.type === 'return'">Unit selling price (₹)<input v-model.number="form.unitPrice" type="number" min="0.01" step="0.01" required></label>
            <label>Party or destination<input v-model="form.party" placeholder="Supplier, customer or destination" maxlength="100"></label>
            <label>Notes<textarea v-model="form.notes" rows="2" maxlength="400"></textarea></label>
          </template>
          <template v-else-if="modal === 'product'">
            <label>Item name<input v-model="form.name" required maxlength="70"></label>
            <div class="form-pair"><label>SKU<input v-model="form.sku" required maxlength="30"></label><label>Category<select v-model="form.category"><option v-for="item in categories" :key="item">{{ item }}</option></select></label></div>
            <div class="form-pair"><label>Selling price (₹)<input v-model.number="form.price" type="number" min=".01" step=".01" required></label><label>Unit cost (₹)<input v-model.number="form.cost" type="number" min="0" step=".01" required></label></div>
            <div class="form-pair"><label>Reorder level<input v-model.number="form.reorder" type="number" min="0" step="1" required></label><label>Finish<input v-model="form.finish" maxlength="100"></label></div>
            <label>Collection image<select v-model.number="form.image"><option v-for="(item, i) in ['Oak chair', 'Olive sofa', 'Walnut table', 'Oak sideboard', 'Sand bed', 'Forest desk']" :key="item" :value="i">{{ item }}</option></select></label>
          </template>
          <template v-else>
            <div class="form-pair"><label>Origin<select v-model="form.from" aria-label="Origin"><option v-for="s in stores" :key="s.id" :value="s.id">{{ s.name }}</option></select></label><label>Destination<select v-model="form.to" aria-label="Destination"><option v-for="s in stores" :key="s.id" :value="s.id" :disabled="s.id === form.from">{{ s.name }}</option></select></label></div>
            <label>Furniture item<select v-model="form.product" aria-label="Furniture item" required><option value="" disabled>Select an item</option><option v-for="p in activeProducts()" :key="p.id" :value="p.id">{{ p.name }} · {{ balance(p.id, form.from) }} available</option></select></label>
            <div class="form-pair"><label>Units<input v-model.number="form.qty" type="number" min="1" max="100000" step="1" required></label><label>Transfer date<input v-model="form.date" type="date" :max="today()" required></label></div>
          </template>
          <p v-if="formError" class="field-error" role="alert">{{ formError }}</p>
          <div class="dialog-actions"><button class="secondary" type="button" @click="closeModal">Cancel</button><button class="primary" type="submit">Save {{ modal === 'product' ? 'item' : modal }}</button></div>
        </form>
      </div>
    </dialog>
    <Transition><div v-if="toast" class="toast" :class="{ 'toast-error': toastError }" role="status"><span>{{ toast }}</span><button type="button" aria-label="Dismiss message" @click="toast = ''"><X :size="18"/></button></div></Transition>
  </div>
</template>
