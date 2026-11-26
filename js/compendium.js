'use strict';
/* =====================================================================
   compendium.js — пошук і фільтрація заклинань у довіднику
   ===================================================================== */
(() => {
  const search = document.getElementById('spell-search');
  const levelSelect = document.getElementById('spell-level');
  const counter = document.getElementById('spell-count');
  const empty = document.getElementById('spell-empty');
  const rows = [...document.querySelectorAll('#spells-table tbody tr')];
  if (!search || !levelSelect) return;

  const applyFilters = () => {
    const query = search.value.trim().toLowerCase();
    const level = levelSelect.value;

    const visible = rows.filter((row) => {
      const matches = row.textContent.toLowerCase().includes(query)
        && (level === 'all' || row.dataset.level === level);
      row.hidden = !matches;
      return matches;
    });

    counter.textContent = `Знайдено: ${visible.length} з ${rows.length}`;
    empty.hidden = visible.length > 0;
  };

  search.addEventListener('input', applyFilters);
  levelSelect.addEventListener('change', applyFilters);
  applyFilters();
})();
