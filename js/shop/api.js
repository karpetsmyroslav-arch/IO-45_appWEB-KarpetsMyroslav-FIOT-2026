/* =====================================================================
   api.js — завантаження каталогу (ЛР7: HTTP-запит, JSON, проміси)
   fetch() повертає проміс; async/await чекає на відповідь сервера,
   response.json() розбирає JSON-рядок в об'єкт JavaScript.
   ===================================================================== */

// Шлях рахується від цього модуля, тож працює з будь-якої сторінки
const CATALOG_URL = new URL('../../data/equipment.json', import.meta.url);

export async function fetchCatalog() {
  const response = await fetch(CATALOG_URL);
  if (!response.ok) {
    throw new Error(`Сервер відповів ${response.status} ${response.statusText}`);
  }
  const { items } = await response.json();
  return items;
}
