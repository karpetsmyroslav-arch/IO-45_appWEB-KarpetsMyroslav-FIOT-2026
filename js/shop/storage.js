/* =====================================================================
   storage.js — обгортка над Web Storage API (localStorage)
   Дані зберігаються рядком, тому JSON.stringify / JSON.parse.
   try/catch — на випадок приватного режиму чи пошкоджених даних.
   ===================================================================== */

export const load = (key, fallback) => {
  try {
    const raw = localStorage.getItem(key);
    return raw === null ? fallback : JSON.parse(raw);
  } catch {
    return fallback;
  }
};

export const save = (key, value) => {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* сховище недоступне — кошик працює до перезавантаження сторінки */
  }
};

export const remove = (key) => {
  try {
    localStorage.removeItem(key);
  } catch {
    /* сховище недоступне */
  }
};
