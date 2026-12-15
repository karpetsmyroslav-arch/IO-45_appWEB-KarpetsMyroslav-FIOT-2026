/* =====================================================================
   shop.js — сторінка «Крамниця» (ЛР7: кошик із пагінацією)
   Точка входу ES-модулів: каталог приходить із JSON через fetch,
   кошик зберігається у localStorage, і каталог, і кошик розбито
   на сторінки по визначеній кількості елементів.
   ===================================================================== */
import { fetchCatalog } from './api.js';
import * as cart from './cart.js';
import { paginate, renderPagination, onPageChange } from './pagination.js';

const CATALOG_PER_PAGE = 8;
const CART_PER_PAGE = 4;

const CATEGORIES = { weapon: 'Зброя', armor: 'Обладунки', gear: 'Спорядження' };

const state = {
  catalog: [],
  category: 'all',
  query: '',
  catalogPage: 1,
  cartPage: 1,
};

const $ = (selector) => document.querySelector(selector);
const refs = {
  filters: $('#shop-filters'),
  search: $('#shop-search'),
  grid: $('#shop-grid'),
  status: $('#shop-status'),
  catalogPages: $('#shop-pages'),
  cartList: $('#cart-list'),
  cartEmpty: $('#cart-empty'),
  cartPages: $('#cart-pages'),
  cartRange: $('#cart-range'),
  cartCount: $('#cart-count'),
  cartTotal: $('#cart-total'),
  checkout: $('#cart-checkout'),
  clear: $('#cart-clear'),
};

// 1 зм (золота) = 10 см (срібних) = 100 мм (мідних)
const formatCost = (cp) => {
  const gold = Math.floor(cp / 100);
  const silver = Math.floor((cp % 100) / 10);
  const copper = cp % 10;
  const parts = [];
  if (gold) parts.push(`${gold.toLocaleString('uk-UA')} зм`);
  if (silver) parts.push(`${silver} см`);
  if (copper) parts.push(`${copper} мм`);
  return parts.join(' ') || '0 зм';
};

const toast = (() => {
  const el = document.createElement('div');
  el.className = 'toast';
  el.setAttribute('role', 'status');
  document.body.append(el);
  let timer;
  return (text) => {
    el.textContent = text;
    el.classList.add('is-visible');
    clearTimeout(timer);
    timer = setTimeout(() => el.classList.remove('is-visible'), 2600);
  };
})();

/* ---------------------------- Каталог ---------------------------- */
const filteredCatalog = () => {
  const query = state.query.toLowerCase();
  return state.catalog.filter(({ name, category, note }) => (
    (state.category === 'all' || category === state.category)
    && `${name} ${note}`.toLowerCase().includes(query)
  ));
};

const renderCatalog = () => {
  const result = paginate(filteredCatalog(), state.catalogPage, CATALOG_PER_PAGE);
  state.catalogPage = result.page;

  refs.grid.innerHTML = result.items.map(({ id, name, category, cost, note }) => {
    const inCart = cart.getQuantity(id);
    return `
      <li class="shop-card" data-category="${category}">
        <span class="tag">${CATEGORIES[category]}</span>
        <h3>${name}</h3>
        <p class="shop-card__note">${note}</p>
        <div class="shop-card__foot">
          <b class="shop-card__price">${formatCost(cost)}</b>
          <button type="button" class="btn btn--primary btn--small" data-add="${id}">У кошик</button>
        </div>
        <p class="shop-card__in-cart" ${inCart ? '' : 'hidden'}>У кошику: ${inCart}</p>
      </li>`;
  }).join('');

  refs.status.textContent = result.total
    ? `Показано ${result.from}–${result.to} з ${result.total}`
    : 'Нічого не знайдено — змініть фільтр або пошук.';
  renderPagination(refs.catalogPages, result, 'Каталог');
};

/* ----------------------------- Кошик ----------------------------- */
const renderCart = () => {
  const items = cart.getItems(state.catalog);
  const result = paginate(items, state.cartPage, CART_PER_PAGE);
  state.cartPage = result.page;

  refs.cartList.innerHTML = result.items.map(({ id, name, cost, qty, sum }) => `
    <li class="cart-line" data-id="${id}">
      <div class="cart-line__info">
        <b>${name}</b>
        <span>${formatCost(cost)} × ${qty} = <b>${formatCost(sum)}</b></span>
      </div>
      <div class="qty" role="group" aria-label="Кількість: ${name}">
        <button type="button" data-action="dec" aria-label="Зменшити кількість">−</button>
        <input type="number" min="1" max="99" value="${qty}" data-action="set" aria-label="Кількість">
        <button type="button" data-action="inc" aria-label="Збільшити кількість">+</button>
      </div>
      <button type="button" class="icon-btn" data-action="remove" aria-label="Видалити «${name}» з кошика">&times;</button>
    </li>`).join('');

  const { count, total } = cart.getSummary(state.catalog);
  refs.cartEmpty.hidden = items.length > 0;
  refs.cartRange.textContent = items.length ? `Позиції ${result.from}–${result.to} з ${result.total}` : '';
  refs.cartCount.textContent = count;
  refs.cartTotal.textContent = formatCost(total);
  refs.checkout.disabled = items.length === 0;
  refs.clear.disabled = items.length === 0;
  renderPagination(refs.cartPages, result, 'Кошик');
};

const renderAll = () => {
  renderCatalog();
  renderCart();
};

/* ----------------------- Слухачі (делегування) ----------------------- */
refs.filters.addEventListener('click', (event) => {
  const button = event.target.closest('[data-category]');
  if (!button) return;
  refs.filters.querySelectorAll('[data-category]').forEach((btn) => {
    const active = btn === button;
    btn.classList.toggle('is-active', active);
    btn.setAttribute('aria-pressed', String(active));
  });
  state.category = button.dataset.category;
  state.catalogPage = 1;
  renderCatalog();
});

refs.search.addEventListener('input', (event) => {
  state.query = event.target.value.trim();
  state.catalogPage = 1;
  renderCatalog();
});

refs.grid.addEventListener('click', (event) => {
  const button = event.target.closest('[data-add]');
  if (!button) return;
  const id = button.dataset.add;
  cart.addItem(id);
  state.cartPage = 1;
  renderAll();
  const { name } = state.catalog.find((item) => item.id === id);
  toast(`«${name}» додано до кошика`);
});

refs.cartList.addEventListener('click', (event) => {
  const button = event.target.closest('button[data-action]');
  if (!button) return;
  const { id } = button.closest('.cart-line').dataset;
  const qty = cart.getQuantity(id);
  const actions = {
    inc: () => cart.setQuantity(id, qty + 1),
    dec: () => cart.setQuantity(id, qty - 1),
    remove: () => cart.removeItem(id),
  };
  actions[button.dataset.action]();
  renderAll();
});

refs.cartList.addEventListener('change', (event) => {
  if (event.target.dataset.action !== 'set') return;
  const { id } = event.target.closest('.cart-line').dataset;
  const qty = Math.round(Number(event.target.value));
  cart.setQuantity(id, Number.isFinite(qty) ? qty : 1);
  renderAll();
});

onPageChange(refs.catalogPages, (page) => {
  state.catalogPage = page;
  renderCatalog();
  refs.grid.scrollIntoView({ block: 'nearest' });
});

onPageChange(refs.cartPages, (page) => {
  state.cartPage = page;
  renderCart();
});

refs.clear.addEventListener('click', () => {
  cart.clear();
  renderAll();
  toast('Кошик очищено');
});

refs.checkout.addEventListener('click', () => {
  const items = cart.getItems(state.catalog);
  const order = {
    items: items.map(({ id, name, qty, sum }) => ({ id, name, qty, sum })),
    total: cart.getSummary(state.catalog).total,
    createdAt: new Date().toISOString(),
  };
  console.log('Замовлення:', order);
  cart.clear();
  renderAll();
  toast(`Замовлення на ${formatCost(order.total)} прийнято! Гарних пригод.`);
});

// Синхронізація кошика між вкладками: подія storage
window.addEventListener('storage', (event) => {
  if (event.key === 'd20-cart') window.location.reload();
});

/* --------------------------- Завантаження --------------------------- */
const start = async () => {
  refs.status.textContent = 'Завантаження каталогу…';
  try {
    state.catalog = await fetchCatalog();
    renderAll();
  } catch (error) {
    refs.status.innerHTML = `Не вдалося завантажити каталог (${error.message}).
      <button type="button" class="btn btn--ghost btn--small" id="shop-retry">Спробувати ще</button>`;
    $('#shop-retry').addEventListener('click', start, { once: true });
  }
};

start();
