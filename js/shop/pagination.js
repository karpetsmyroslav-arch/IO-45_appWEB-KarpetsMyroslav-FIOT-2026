/* =====================================================================
   pagination.js — пагінація на визначену кількість елементів
   paginate() ріже масив на сторінки, renderPagination() малює кнопки.
   Кнопки мають data-page — їх обробляє один делегований слухач.
   ===================================================================== */

export function paginate(items, page, perPage) {
  const totalPages = Math.max(1, Math.ceil(items.length / perPage));
  const current = Math.min(Math.max(1, page), totalPages);
  const start = (current - 1) * perPage;

  return {
    items: items.slice(start, start + perPage),
    page: current,
    totalPages,
    from: items.length ? start + 1 : 0,
    to: Math.min(start + perPage, items.length),
    total: items.length,
  };
}

export function renderPagination(container, { page, totalPages }, label) {
  container.hidden = totalPages <= 1;
  if (totalPages <= 1) {
    container.innerHTML = '';
    return;
  }

  const pages = Array.from({ length: totalPages }, (_, i) => i + 1);
  container.innerHTML = `
    <button type="button" class="page-btn" data-page="${page - 1}" ${page === 1 ? 'disabled' : ''}
      aria-label="${label}: попередня сторінка">‹</button>
    ${pages.map((n) => `
      <button type="button" class="page-btn${n === page ? ' is-active' : ''}" data-page="${n}"
        aria-label="${label}: сторінка ${n}" ${n === page ? 'aria-current="page"' : ''}>${n}</button>`).join('')}
    <button type="button" class="page-btn" data-page="${page + 1}" ${page === totalPages ? 'disabled' : ''}
      aria-label="${label}: наступна сторінка">›</button>`;
}

// Делегування: один слухач на контейнері пагінації
export function onPageChange(container, callback) {
  container.addEventListener('click', (event) => {
    const button = event.target.closest('[data-page]');
    if (!button || button.disabled) return;
    callback(Number(button.dataset.page));
  });
}
