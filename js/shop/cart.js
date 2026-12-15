/* =====================================================================
   cart.js — кошик (CRUD) зі збереженням у localStorage
   Create — addItem, Read — getItems/getSummary,
   Update — setQuantity, Delete — removeItem/clear.
   У сховищі лише { id, qty }; назву та ціну беремо з каталогу.
   ===================================================================== */
import { load, save, remove } from './storage.js';

const CART_KEY = 'd20-cart';
const MAX_QTY = 99;

let lines = load(CART_KEY, []).filter(({ id, qty }) => typeof id === 'string' && qty > 0);

const persist = () => {
  if (lines.length) save(CART_KEY, lines);
  else remove(CART_KEY);
};

export const getLines = () => lines.map((line) => ({ ...line }));

export const getQuantity = (id) => lines.find((line) => line.id === id)?.qty ?? 0;

export const addItem = (id, qty = 1) => {
  const line = lines.find((l) => l.id === id);
  if (line) line.qty = Math.min(MAX_QTY, line.qty + qty);
  else lines.unshift({ id, qty: Math.min(MAX_QTY, qty) }); // новий товар — на першій сторінці кошика
  persist();
};

export const setQuantity = (id, qty) => {
  if (qty <= 0) {
    removeItem(id);
    return;
  }
  const line = lines.find((l) => l.id === id);
  if (!line) return;
  line.qty = Math.min(MAX_QTY, qty);
  persist();
};

export const removeItem = (id) => {
  lines = lines.filter((line) => line.id !== id);
  persist();
};

export const clear = () => {
  lines = [];
  persist();
};

// Рядки кошика разом із даними товару з каталогу
export const getItems = (catalog) => lines
  .map(({ id, qty }) => {
    const product = catalog.find((item) => item.id === id);
    return product ? { ...product, qty, sum: product.cost * qty } : null;
  })
  .filter(Boolean);

export const getSummary = (catalog) => {
  const items = getItems(catalog);
  return {
    count: items.reduce((total, { qty }) => total + qty, 0),
    total: items.reduce((total, { sum }) => total + sum, 0),
  };
};
