'use strict';
/* =====================================================================
   home.js — логіка головної сторінки (правила D&D 2024)
   • картки класів із фільтрацією (map, filter)
   • симулятор кубиків (функції, масиви, reduce, шаблонні рядки)
   • конструктор героя з валідацією та збереженням (find, деструктуризація)
   ===================================================================== */
(() => {
  // ---------- Утиліти (стрілочні функції) ----------
  const $ = (selector, root = document) => root.querySelector(selector);
  const clamp = (n, min, max) => Math.min(max, Math.max(min, n));
  const rollDie = (sides) => Math.floor(Math.random() * sides) + 1;
  const abilityMod = (score) => Math.floor((score - 10) / 2);
  const formatMod = (mod) => (mod >= 0 ? `+${mod}` : `−${Math.abs(mod)}`);
  const abilityName = (key) => ABILITIES.find((a) => a.key === key).name;
  const escapeHtml = (text) => String(text).replace(/[&<>"']/g, (ch) => (
    { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]
  ));
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* =================================================================
     1. Картки класів
     ================================================================= */
  const initClasses = () => {
    const grid = $('#class-grid');
    const filters = $('#class-filters');
    if (!grid || !filters) return;

    const renderClasses = (role = 'all') => {
      const list = role === 'all' ? CLASSES : CLASSES.filter((cls) => cls.role === role);

      grid.innerHTML = list.map(({ id, name, en, role: clsRole, hitDie, primary, icon, description }, i) => `
        <article class="class-card" data-id="${id}" data-role="${clsRole}" style="--i:${i}">
          <img class="class-card__icon" src="${icon}" alt="" width="60" height="60" loading="lazy">
          <h3>${name}</h3>
          <p class="class-card__en" lang="en">${en}</p>
          <p>${description}</p>
          <ul class="class-card__meta" aria-label="Характеристики класу">
            <li class="tag">${ROLES[clsRole]}</li>
            <li class="tag">Кістка хітів: d${hitDie}</li>
            <li class="tag">${primary}</li>
          </ul>
          <button type="button" class="class-card__more" aria-haspopup="dialog" aria-label="Детальніше про клас «${name}»">Детальніше →</button>
        </article>`).join('');
    };

    filters.addEventListener('click', (event) => {
      const button = event.target.closest('.filter-btn');
      if (!button) return;
      filters.querySelectorAll('.filter-btn').forEach((btn) => {
        const active = btn === button;
        btn.classList.toggle('is-active', active);
        btn.setAttribute('aria-pressed', String(active));
      });
      renderClasses(button.dataset.filter);
    });

    renderClasses();
    initClassModal(grid);
  };

  /* =================================================================
     1.1 Модальне вікно класу (ЛР6: делегування подій)
     Один обробник на контейнері #class-grid обслуговує всі картки,
     навіть ті, що перемальовуються після фільтрації.
     ================================================================= */
  const initClassModal = (grid) => {
    document.body.insertAdjacentHTML('beforeend', `
      <div class="modal class-modal" id="class-modal" aria-hidden="true">
        <div class="modal__dialog class-modal__dialog" role="dialog" aria-modal="true" aria-labelledby="class-modal-title">
          <button type="button" class="modal__close" data-close-class aria-label="Закрити вікно">&times;</button>
          <div class="class-modal__body"></div>
        </div>
      </div>`);

    const modal = $('#class-modal');
    const body = $('.class-modal__body', modal);
    let lastFocus = null;

    const renderDetails = (cls) => {
      const { name, en, role, hitDie, primary, icon, description } = cls;
      const { saves, armor, weapons, features, tip } = CLASS_DETAILS[cls.id];
      return `
        <header class="class-modal__head" data-role="${role}">
          <img class="class-card__icon" src="${icon}" alt="" width="72" height="72">
          <div>
            <h2 class="modal__title" id="class-modal-title">${name}</h2>
            <p class="class-card__en" lang="en">${en} · ${ROLES[role]}</p>
          </div>
        </header>
        <p>${description}</p>
        <dl class="class-modal__stats">
          <div><dt>Кістка хітів</dt><dd>d${hitDie}</dd></div>
          <div><dt>Хіти на 1-му рівні</dt><dd>${hitDie} + мод. Статури</dd></div>
          <div><dt>Основна характеристика</dt><dd>${primary}</dd></div>
          <div><dt>Рятівні кидки</dt><dd>${saves.map(abilityName).join(', ')}</dd></div>
          <div><dt>Обладунки</dt><dd>${armor}</dd></div>
          <div><dt>Зброя</dt><dd>${weapons}</dd></div>
        </dl>
        <h3>Уміння 1-го рівня</h3>
        <ul class="class-modal__features">${features.map((f) => `<li>${f}</li>`).join('')}</ul>
        <p class="note">${tip}</p>
        <a class="btn btn--primary btn--small" href="#creator" data-close-class data-pick-class="${cls.id}">Створити героя цього класу</a>`;
    };

    const open = (id) => {
      const cls = CLASSES.find((c) => c.id === id);
      if (!cls) return;
      lastFocus = document.activeElement;
      body.innerHTML = renderDetails(cls);
      modal.classList.add('is-open');
      modal.setAttribute('aria-hidden', 'false');
      document.body.classList.add('modal-open');
      $('.modal__close', modal).focus();
    };

    const close = () => {
      if (!modal.classList.contains('is-open')) return;
      modal.classList.remove('is-open');
      modal.setAttribute('aria-hidden', 'true');
      document.body.classList.remove('modal-open');
      lastFocus?.focus?.();
    };

    // Делегування: клік у будь-якому місці картки → вікно з описом цього класу.
    // Клік між картками (по самій сітці) нічого не відкриває.
    grid.addEventListener('click', (event) => {
      const card = event.target.closest('.class-card');
      if (!card || !grid.contains(card)) return;
      open(card.dataset.id);
    });

    modal.addEventListener('click', (event) => {
      const picker = event.target.closest('[data-pick-class]');
      if (picker) {
        const select = $('#hero-class');
        if (select) {
          select.value = picker.dataset.pickClass;
          select.dispatchEvent(new Event('change', { bubbles: true }));
        }
      }
      if (event.target === modal || event.target.closest('[data-close-class]')) close();
    });

    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') close();
    });
  };

  /* =================================================================
     2. Симулятор кубиків
     ================================================================= */
  const initDice = () => {
    const buttonsBox = $('#dice-buttons');
    if (!buttonsBox) return;

    const countInput = $('#dice-count');
    const modInput = $('#dice-mod');
    const modeSelect = $('#dice-mode');
    const valueEl = $('#dice-value');
    const detailEl = $('#dice-detail');
    const historyEl = $('#dice-history');
    const history = [];
    let timer = null;

    buttonsBox.innerHTML = DICE.map((sides) => `
      <button type="button" class="die-btn" data-sides="${sides}" aria-label="Кинути d${sides}">d${sides}</button>
    `).join('');

    // Один кидок з урахуванням кількості, модифікатора та переваги/завади
    const makeRoll = (sides) => {
      const mod = clamp(parseInt(modInput.value, 10) || 0, -20, 20);
      const mode = modeSelect.value;
      const modText = mod ? ` ${mod > 0 ? '+' : '−'} ${Math.abs(mod)}` : '';
      let count = clamp(parseInt(countInput.value, 10) || 1, 1, 20);
      let rolls;
      let kept;
      let detail;

      if (sides === 20 && mode !== 'normal') {
        count = 1;
        rolls = [rollDie(20), rollDie(20)];
        kept = mode === 'advantage' ? Math.max(...rolls) : Math.min(...rolls);
        detail = `${mode === 'advantage' ? 'Перевага' : 'Завада'}: [${rolls.join(', ')}] → ${kept}`;
      } else {
        rolls = Array.from({ length: count }, () => rollDie(sides));
        kept = rolls.reduce((sum, n) => sum + n, 0);
        detail = `${count}d${sides}: [${rolls.join(', ')}]`;
      }

      const total = kept + mod;
      const natural = sides === 20 && count === 1 ? kept : null;
      // Правила 2024: натуральна 20 — критичне влучання лише для кидка атаки
      let verdict = '';
      if (natural === 20) verdict = ' — натуральна 20! Для атаки це критичне влучання.';
      if (natural === 1) verdict = ' — натуральна 1. Атака автоматично промахується.';

      return {
        sides,
        total,
        natural,
        label: `${count}d${sides}${modText.replace(/\s/g, '')}`,
        detail: `${detail}${modText} = ${total}${verdict}`,
      };
    };

    const showResult = (roll) => {
      valueEl.textContent = roll.total;
      valueEl.classList.toggle('is-crit', roll.natural === 20);
      valueEl.classList.toggle('is-fail', roll.natural === 1);
      detailEl.textContent = roll.detail;
    };

    // Анімація «обертання» кубика перед показом результату
    const animateResult = (roll) => {
      clearInterval(timer);
      if (reduceMotion) {
        showResult(roll);
        return;
      }
      valueEl.classList.remove('is-rolling', 'is-crit', 'is-fail');
      void valueEl.offsetWidth; // перезапуск CSS-анімації
      valueEl.classList.add('is-rolling');
      detailEl.textContent = 'Кубик котиться…';

      let ticks = 0;
      timer = setInterval(() => {
        valueEl.textContent = rollDie(roll.sides);
        ticks += 1;
        if (ticks >= 10) {
          clearInterval(timer);
          valueEl.classList.remove('is-rolling');
          showResult(roll);
        }
      }, 50);
    };

    const renderHistory = () => {
      historyEl.innerHTML = history.length
        ? history.map(({ label, total }) => `<li><span>${label}</span><strong>${total}</strong></li>`).join('')
        : '<li class="history__empty">Кидків ще не було.</li>';
    };

    buttonsBox.addEventListener('click', (event) => {
      const button = event.target.closest('.die-btn');
      if (!button) return;
      const roll = makeRoll(Number(button.dataset.sides));
      animateResult(roll);
      history.unshift(roll);
      if (history.length > 10) history.pop();
      renderHistory();
    });

    $('#dice-clear').addEventListener('click', () => {
      history.length = 0;
      renderHistory();
    });

    renderHistory();
  };

  /* =================================================================
     3. Конструктор героя (порядок створення за PHB 2024:
        клас → походження (передісторія + вид) → характеристики → деталі)
     ================================================================= */
  const initCreator = () => {
    const form = $('#hero-form');
    if (!form) return;

    const STORE_KEY = 'd20-heroes';
    const classSelect = $('#hero-class');
    const speciesSelect = $('#hero-species');
    const bgSelect = $('#hero-background');
    const bonusMode = $('#bonus-mode');
    const bonusTwo = $('#bonus-two');
    const bonusOne = $('#bonus-one');
    const alignSelect = $('#hero-alignment');
    const status = $('#hero-form-status');
    const abilityInputs = ABILITIES.map(({ key }) => form.elements[key]);

    // Заповнення списків із масивів даних
    const toOptions = (list) => list.map(({ id, name }) => `<option value="${id}">${name}</option>`).join('');
    classSelect.innerHTML = toOptions(CLASSES);
    speciesSelect.innerHTML = toOptions(SPECIES);
    bgSelect.innerHTML = toOptions(BACKGROUNDS);
    alignSelect.innerHTML = ALIGNMENTS.map((a) => `<option>${a}</option>`).join('');

    const setDefaults = () => {
      classSelect.value = 'barbarian';
      speciesSelect.value = 'human';
      bgSelect.value = 'soldier';
      alignSelect.value = 'Нейтральний добрий';
      bonusMode.value = 'split';
    };

    const currentClass = () => CLASSES.find(({ id }) => id === classSelect.value);
    const currentBackground = () => BACKGROUNDS.find(({ id }) => id === bgSelect.value);

    // --- Бонуси передісторії: +2/+1 або +1/+1/+1 ---
    const fillBonusSelects = () => {
      const { abilities } = currentBackground();
      const { priority } = currentClass();
      // спочатку — характеристики, найважливіші для обраного класу
      const sorted = [...abilities].sort((a, b) => priority.indexOf(a) - priority.indexOf(b));
      const options = abilities.map((key) => `<option value="${key}">${abilityName(key)}</option>`).join('');
      bonusTwo.innerHTML = options;
      bonusOne.innerHTML = options;
      [bonusTwo.value, bonusOne.value] = sorted;
      const even = bonusMode.value === 'even';
      bonusTwo.disabled = even;
      bonusOne.disabled = even;
    };

    const getBonuses = () => {
      const { abilities } = currentBackground();
      if (bonusMode.value === 'even') {
        return Object.fromEntries(abilities.map((key) => [key, 1]));
      }
      const bonuses = { [bonusTwo.value]: 2 };
      bonuses[bonusOne.value] = (bonuses[bonusOne.value] || 0) + 1;
      return bonuses;
    };

    // --- Генерація характеристик ---
    const applyStandardArray = () => {
      currentClass().priority.forEach((key, i) => { form.elements[key].value = STANDARD_ARRAY[i]; });
    };

    // 4d6, відкидаємо найменший кубик
    const roll4d6 = () => [rollDie(6), rollDie(6), rollDie(6), rollDie(6)]
      .sort((a, b) => b - a)
      .slice(0, 3)
      .reduce((sum, n) => sum + n, 0);

    const rollAbilities = () => {
      abilityInputs.forEach((input) => { input.value = roll4d6(); });
    };

    // --- Розрахунок параметрів героя ---
    const readBase = (input) => {
      const value = parseInt(input.value, 10);
      return Number.isNaN(value) ? 10 : clamp(value, 1, 30);
    };

    const computeHero = () => {
      const species = SPECIES.find(({ id }) => id === speciesSelect.value);
      const background = currentBackground();
      const cls = currentClass();
      const level = clamp(parseInt(form.elements.level.value, 10) || 1, 1, 20);
      const bonuses = getBonuses();

      // Значення характеристики після бонусу не може перевищувати 20
      const scores = Object.fromEntries(
        ABILITIES.map(({ key }) => [key, Math.min(20, readBase(form.elements[key]) + (bonuses[key] || 0))]),
      );
      const conMod = abilityMod(scores.con);
      const dexMod = abilityMod(scores.dex);
      const extraPerLevel = (species.hpPerLevel || 0) + (background.hpPerLevel || 0);
      const hp = Math.max(
        level,
        cls.hitDie + conMod + (level - 1) * (cls.hitDie / 2 + 1 + conMod) + extraPerLevel * level,
      );

      return {
        name: form.elements.name.value.trim(),
        species,
        background,
        cls,
        level,
        alignment: alignSelect.value,
        scores,
        hp,
        ac: 10 + dexMod,
        initiative: dexMod,
        prof: Math.ceil(level / 4) + 1,
      };
    };

    // --- Аркуш персонажа (живий попередній перегляд) ---
    const renderSheet = () => {
      const hero = computeHero();
      $('#sheet-name').textContent = hero.name || 'Безіменний герой';
      $('#sheet-sub').textContent = `${hero.species.name} · ${hero.cls.name} · ${hero.level} рівень · ${hero.alignment}`;
      $('#sheet-origin').textContent = `Передісторія: ${hero.background.name}. Риса походження: ${hero.background.feat}. Швидкість ${String(hero.species.speed).replace('.', ',')} м.`;
      $('#sheet-trait').textContent = hero.species.trait;
      $('#sheet-hp').textContent = hero.hp;
      $('#sheet-ac').textContent = hero.ac;
      $('#sheet-init').textContent = formatMod(hero.initiative);
      $('#sheet-prof').textContent = `+${hero.prof}`;
      $('#sheet-stats').innerHTML = ABILITIES.map(({ key, short, name }) => `
        <li class="stat" title="${name}">
          <span class="stat__name">${short}</span>
          <span class="stat__mod">${formatMod(abilityMod(hero.scores[key]))}</span>
          <span class="stat__score">${hero.scores[key]}</span>
        </li>`).join('');
    };

    // --- Валідація ---
    const NAME_RE = /^[\p{L}][\p{L}\s'’-]{1,29}$/u;
    const isIntInRange = (value, min, max) => /^\d+$/.test(value) && +value >= min && +value <= max;

    const setError = (input, message, errorEl = $(`#${input.id}-error`)) => {
      input.setAttribute('aria-invalid', message ? 'true' : 'false');
      if (errorEl) errorEl.textContent = message;
    };

    const validate = (moveFocus = true) => {
      const errors = [];
      const { name, level } = form.elements;

      const nameMsg = !name.value.trim()
        ? 'Вкажіть ім’я героя.'
        : NAME_RE.test(name.value.trim()) ? '' : 'Ім’я: 2–30 літер (можна пробіл, дефіс, апостроф).';
      setError(name, nameMsg);
      if (nameMsg) errors.push(name);

      const levelMsg = isIntInRange(level.value.trim(), 1, 20) ? '' : 'Рівень — ціле число від 1 до 20.';
      setError(level, levelMsg);
      if (levelMsg) errors.push(level);

      const bonusMsg = bonusMode.value === 'split' && bonusTwo.value === bonusOne.value
        ? 'Бонуси +2 та +1 мають отримати різні характеристики.'
        : '';
      setError(bonusOne, bonusMsg, $('#bonus-error'));
      if (bonusMsg) errors.push(bonusOne);

      const abilityErrorEl = $('#abilities-error');
      const badAbilities = abilityInputs.filter((input) => !isIntInRange(input.value.trim(), 3, 18));
      abilityInputs.forEach((input) => input.setAttribute('aria-invalid', String(badAbilities.includes(input))));
      abilityErrorEl.textContent = badAbilities.length
        ? 'Кожна характеристика — ціле число від 3 до 18 (до бонусів передісторії).'
        : '';
      errors.push(...badAbilities);

      if (moveFocus) errors[0]?.focus();
      return errors.length === 0;
    };

    // --- Збереження героїв у localStorage ---
    const loadHeroes = () => {
      try { return JSON.parse(localStorage.getItem(STORE_KEY)) || []; } catch { return []; }
    };
    const saveHeroes = (list) => {
      try { localStorage.setItem(STORE_KEY, JSON.stringify(list)); } catch { /* сховище недоступне */ }
    };

    let heroes = loadHeroes();

    const renderHeroes = () => {
      const list = $('#heroes-list');
      $('#heroes-empty').hidden = heroes.length > 0;
      list.innerHTML = heroes.map(({ id, name, speciesName, raceName, className, level, hp, ac, icon }) => `
        <li class="hero-item">
          <img src="${icon}" alt="" width="44" height="44">
          <div class="hero-item__body">
            <p class="hero-item__name">${escapeHtml(name)}</p>
            <p class="hero-item__meta">${escapeHtml(speciesName || raceName || '')} · ${escapeHtml(className)} · ${level} рів. · ХП ${hp} · КЗ ${ac}</p>
          </div>
          <button type="button" class="icon-btn" data-delete="${id}" aria-label="Видалити героя ${escapeHtml(name)}">&times;</button>
        </li>`).join('');
    };

    const setStatus = (text, type = 'success') => {
      status.textContent = text;
      status.className = `form-status is-${type}`;
    };

    // --- Події ---
    form.addEventListener('input', (event) => {
      if (event.target.getAttribute('aria-invalid') === 'true') validate(false);
      setStatus('');
      renderSheet();
    });

    form.addEventListener('change', (event) => {
      const { target } = event;
      if (target.name === 'method') {
        if (target.value === 'standard') applyStandardArray();
        else rollAbilities();
      }
      if (target === classSelect) {
        if (form.elements.method.value === 'standard') applyStandardArray();
        fillBonusSelects();
      }
      if (target === bgSelect || target === bonusMode) fillBonusSelects();
      if (target === bonusTwo || target === bonusOne) validate(false);
      renderSheet();
    });

    $('#roll-abilities').addEventListener('click', () => {
      form.elements.method.value = 'roll';
      rollAbilities();
      validate(false);
      renderSheet();
    });

    form.addEventListener('submit', (event) => {
      event.preventDefault();
      if (!validate()) {
        setStatus('Перевірте поля, позначені червоним.', 'error');
        return;
      }
      const hero = computeHero();
      heroes = [{
        id: Date.now().toString(36),
        name: hero.name,
        speciesName: hero.species.name,
        className: hero.cls.name,
        backgroundName: hero.background.name,
        icon: hero.cls.icon,
        level: hero.level,
        hp: hero.hp,
        ac: hero.ac,
        story: form.elements.story.value.trim(),
      }, ...heroes];
      saveHeroes(heroes);
      renderHeroes();
      setStatus(`Героя «${hero.name}» збережено до вашого загону!`);
    });

    form.addEventListener('reset', () => {
      setTimeout(() => {
        form.querySelectorAll('[aria-invalid]').forEach((el) => el.setAttribute('aria-invalid', 'false'));
        form.querySelectorAll('.field__error').forEach((el) => { el.textContent = ''; });
        setDefaults();
        applyStandardArray();
        fillBonusSelects();
        setStatus('');
        renderSheet();
      });
    });

    $('#heroes-list').addEventListener('click', (event) => {
      const button = event.target.closest('[data-delete]');
      if (!button) return;
      heroes = heroes.filter(({ id }) => id !== button.dataset.delete);
      saveHeroes(heroes);
      renderHeroes();
    });

    setDefaults();
    applyStandardArray();
    fillBonusSelects();
    renderSheet();
    renderHeroes();
  };

  initClasses();
  initDice();
  initCreator();
})();
