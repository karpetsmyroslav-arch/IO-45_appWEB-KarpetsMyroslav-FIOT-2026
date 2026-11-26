'use strict';
/* =====================================================================
   auth.js — вікно авторизації з перевіркою введених даних
   (ЛР4, Завдання 10: «У власному вебзастосунку створити вікно
   авторизації з перевіркою на валідність введених даних»)

   Демо-режим: акаунти зберігаються лише у localStorage браузера.
   У реальному застосунку перевірка пароля виконується на сервері.
   ===================================================================== */
(() => {
  const USERS_KEY = 'd20-users';
  const SESSION_KEY = 'd20-session';

  // ---------- Безпечна робота з localStorage ----------
  const store = {
    get(key, fallback) {
      try {
        const raw = localStorage.getItem(key);
        return raw ? JSON.parse(raw) : fallback;
      } catch {
        return fallback;
      }
    },
    set(key, value) {
      try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* сховище недоступне */ }
    },
    remove(key) {
      try { localStorage.removeItem(key); } catch { /* сховище недоступне */ }
    },
  };

  const escapeHtml = (text) => String(text).replace(/[&<>"']/g, (ch) => (
    { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]
  ));

  // Хешування пароля (SHA-256), щоб не зберігати його у відкритому вигляді
  const hash = async (text) => {
    if (window.crypto?.subtle) {
      const buffer = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
      return [...new Uint8Array(buffer)].map((b) => b.toString(16).padStart(2, '0')).join('');
    }
    return btoa(unescape(encodeURIComponent(text)));
  };

  // ---------- Правила валідації ----------
  const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  const NAME_RE = /^[\p{L}][\p{L}\s'’-]{1,29}$/u;

  const rules = {
    name: (value) => {
      if (!value.trim()) return 'Вкажіть ім’я.';
      return NAME_RE.test(value.trim()) ? '' : 'Від 2 до 30 літер; можна пробіл, дефіс, апостроф.';
    },
    email: (value) => {
      if (!value.trim()) return 'Вкажіть електронну пошту.';
      return EMAIL_RE.test(value.trim()) ? '' : 'Некоректний формат (приклад: hero@tavern.ua).';
    },
    password: (value) => {
      if (!value) return 'Вкажіть пароль.';
      if (value.length < 8) return 'Пароль має містити щонайменше 8 символів.';
      if (!/\d/.test(value) || !/\p{L}/u.test(value)) return 'Пароль має містити і літери, і цифри.';
      return '';
    },
    loginPassword: (value) => (value ? '' : 'Вкажіть пароль.'),
    confirm: (value, form) => {
      if (!value) return 'Повторіть пароль.';
      return value === form.elements.password.value ? '' : 'Паролі не збігаються.';
    },
    agree: (value, form, el) => (el.checked ? '' : 'Потрібна ваша згода з правилами.'),
  };

  // ---------- Розмітка вікна (шаблонні рядки) ----------
  const field = ({ id, name, label, type = 'text', rule, autocomplete = 'off', placeholder = '' }) => `
    <div class="field">
      <label for="${id}">${label} <span class="req" aria-hidden="true">*</span></label>
      <div class="field__control">
        <input id="${id}" name="${name}" type="${type}" data-rule="${rule}"
               autocomplete="${autocomplete}" placeholder="${placeholder}"
               aria-describedby="${id}-error" required>
        ${type === 'password'
          ? '<button type="button" class="field__toggle" data-toggle-password aria-label="Показати пароль">показати</button>'
          : ''}
      </div>
      <p class="field__error" id="${id}-error"></p>
    </div>`;

  const modalHtml = `
    <div class="modal" id="auth-modal" aria-hidden="true">
      <div class="modal__dialog" role="dialog" aria-modal="true" aria-labelledby="auth-title">
        <button type="button" class="modal__close" data-close-auth aria-label="Закрити вікно">&times;</button>
        <h2 class="modal__title" id="auth-title">Вхід до таверни</h2>

        <div class="tabs" role="tablist">
          <button type="button" class="tabs__btn is-active" role="tab" aria-selected="true" data-tab="login">Вхід</button>
          <button type="button" class="tabs__btn" role="tab" aria-selected="false" data-tab="register">Реєстрація</button>
        </div>

        <form class="form" id="login-form" data-panel="login" novalidate>
          ${field({ id: 'login-email', name: 'email', label: 'Електронна пошта', type: 'email', rule: 'email', autocomplete: 'email', placeholder: 'hero@tavern.ua' })}
          ${field({ id: 'login-password', name: 'password', label: 'Пароль', type: 'password', rule: 'loginPassword', autocomplete: 'current-password' })}
          <p class="form-alert" data-form-alert hidden></p>
          <button type="submit" class="btn btn--primary">Увійти</button>
          <p class="note">Ще немає акаунта? <a href="#" data-switch-tab="register">Зареєструйтеся</a>.</p>
        </form>

        <form class="form" id="register-form" data-panel="register" novalidate hidden>
          ${field({ id: 'reg-name', name: 'name', label: 'Ім’я гравця', rule: 'name', autocomplete: 'nickname', placeholder: 'Наприклад, Мирослав' })}
          ${field({ id: 'reg-email', name: 'email', label: 'Електронна пошта', type: 'email', rule: 'email', autocomplete: 'email', placeholder: 'hero@tavern.ua' })}
          ${field({ id: 'reg-password', name: 'password', label: 'Пароль', type: 'password', rule: 'password', autocomplete: 'new-password', placeholder: 'Мінімум 8 символів, літери й цифри' })}
          ${field({ id: 'reg-confirm', name: 'confirm', label: 'Повторіть пароль', type: 'password', rule: 'confirm', autocomplete: 'new-password' })}
          <div class="field">
            <label class="check" for="reg-agree">
              <input type="checkbox" id="reg-agree" name="agree" data-rule="agree" aria-describedby="reg-agree-error" required>
              Приймаю правила таверни <span class="req" aria-hidden="true">*</span>
            </label>
            <p class="field__error" id="reg-agree-error"></p>
          </div>
          <p class="form-alert" data-form-alert hidden></p>
          <button type="submit" class="btn btn--primary">Створити акаунт</button>
        </form>

        <p class="note"><span class="req">*</span> — обов’язкові поля. Демо-режим: дані зберігаються лише у вашому браузері.</p>
      </div>
    </div>`;

  document.body.insertAdjacentHTML('beforeend', modalHtml);

  const modal = document.getElementById('auth-modal');
  const title = document.getElementById('auth-title');
  const forms = {
    login: document.getElementById('login-form'),
    register: document.getElementById('register-form'),
  };

  // ---------- Валідація ----------
  const setError = (input, message) => {
    const error = document.getElementById(`${input.id}-error`);
    if (error) error.textContent = message;
    input.setAttribute('aria-invalid', message ? 'true' : 'false');
  };

  const validateField = (input) => {
    const message = rules[input.dataset.rule](input.value, input.form, input);
    setError(input, message);
    return !message;
  };

  const validateForm = (form) => {
    const inputs = [...form.querySelectorAll('[data-rule]')];
    const results = inputs.map(validateField);
    const firstInvalid = inputs.find((input, i) => !results[i]);
    firstInvalid?.focus();
    return results.every(Boolean);
  };

  const showAlert = (form, message) => {
    const alert = form.querySelector('[data-form-alert]');
    alert.textContent = message;
    alert.hidden = !message;
  };

  // Перевірка «на льоту» після першої взаємодії з полем
  Object.values(forms).forEach((form) => {
    form.addEventListener('focusout', (event) => {
      const input = event.target.closest('[data-rule]');
      if (input && (input.value || input.type === 'checkbox')) validateField(input);
    });
    form.addEventListener('input', (event) => {
      const input = event.target.closest('[data-rule]');
      if (input?.getAttribute('aria-invalid') === 'true') validateField(input);
      // повторна перевірка підтвердження, якщо змінили основний пароль
      if (input?.name === 'password' && form.elements.confirm?.value) validateField(form.elements.confirm);
      showAlert(form, '');
    });
  });

  // ---------- Сесія та слот у шапці ----------
  const toast = document.createElement('div');
  toast.className = 'toast';
  toast.setAttribute('role', 'status');
  document.body.append(toast);

  let toastTimer;
  const showToast = (text) => {
    toast.textContent = text;
    toast.classList.add('is-visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove('is-visible'), 2800);
  };

  const renderSlot = () => {
    const slot = document.getElementById('auth-slot');
    if (!slot) return;
    const session = store.get(SESSION_KEY, null);
    slot.innerHTML = session
      ? `<span class="user-chip">
           <span class="user-chip__avatar" aria-hidden="true">${escapeHtml(session.name.charAt(0).toUpperCase())}</span>
           ${escapeHtml(session.name)}
         </span>
         <button type="button" class="btn btn--ghost btn--small" data-logout>Вийти</button>`
      : '<button type="button" class="btn btn--ghost btn--small" data-open-auth="login">Увійти</button>';
  };

  const startSession = ({ name, email }) => {
    store.set(SESSION_KEY, { name, email });
    renderSlot();
    closeModal();
    showToast(`Вітаємо в таверні, ${name}!`);
    document.dispatchEvent(new CustomEvent('d20:auth'));
  };

  // ---------- Відкриття / закриття / вкладки ----------
  let lastFocus = null;

  const switchTab = (tab) => {
    document.querySelectorAll('.tabs__btn').forEach((btn) => {
      const active = btn.dataset.tab === tab;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-selected', String(active));
    });
    Object.entries(forms).forEach(([key, form]) => { form.hidden = key !== tab; });
    title.textContent = tab === 'login' ? 'Вхід до таверни' : 'Реєстрація гравця';
    forms[tab].querySelector('input')?.focus();
  };

  const openModal = (tab = 'login') => {
    lastFocus = document.activeElement;
    modal.classList.add('is-open');
    modal.setAttribute('aria-hidden', 'false');
    document.body.classList.add('modal-open');
    setTimeout(() => switchTab(tab), 50);
  };

  function closeModal() {
    if (!modal.classList.contains('is-open')) return;
    modal.classList.remove('is-open');
    modal.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('modal-open');
    Object.values(forms).forEach((form) => {
      form.reset();
      showAlert(form, '');
      form.querySelectorAll('[data-rule]').forEach((input) => setError(input, ''));
    });
    lastFocus?.focus?.();
  }

  document.addEventListener('click', (event) => {
    const opener = event.target.closest('[data-open-auth]');
    if (opener) {
      event.preventDefault();
      openModal(opener.dataset.openAuth || 'login');
      return;
    }

    if (event.target.closest('[data-close-auth]') || event.target === modal) closeModal();

    const tabBtn = event.target.closest('[data-tab], [data-switch-tab]');
    if (tabBtn) {
      event.preventDefault();
      switchTab(tabBtn.dataset.tab || tabBtn.dataset.switchTab);
    }

    const toggle = event.target.closest('[data-toggle-password]');
    if (toggle) {
      const input = toggle.previousElementSibling;
      const show = input.type === 'password';
      input.type = show ? 'text' : 'password';
      toggle.textContent = show ? 'сховати' : 'показати';
      toggle.setAttribute('aria-label', show ? 'Сховати пароль' : 'Показати пароль');
    }

    if (event.target.closest('[data-logout]')) {
      const session = store.get(SESSION_KEY, null);
      store.remove(SESSION_KEY);
      renderSlot();
      showToast(`До зустрічі${session ? `, ${session.name}` : ''}!`);
      document.dispatchEvent(new CustomEvent('d20:auth'));
    }
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') closeModal();
  });

  // ---------- Обробка форм ----------
  forms.login.addEventListener('submit', async (event) => {
    event.preventDefault();
    showAlert(forms.login, '');
    if (!validateForm(forms.login)) return;

    const email = forms.login.elements.email.value.trim().toLowerCase();
    const passHash = await hash(forms.login.elements.password.value);
    const user = store.get(USERS_KEY, []).find((u) => u.email === email);

    if (!user || user.pass !== passHash) {
      showAlert(forms.login, 'Невірна пошта або пароль. Перевірте дані чи зареєструйтеся.');
      return;
    }
    startSession(user);
  });

  forms.register.addEventListener('submit', async (event) => {
    event.preventDefault();
    showAlert(forms.register, '');
    if (!validateForm(forms.register)) return;

    const { name, email, password } = forms.register.elements;
    const users = store.get(USERS_KEY, []);
    const normalizedEmail = email.value.trim().toLowerCase();

    if (users.some((u) => u.email === normalizedEmail)) {
      setError(email, 'Користувач з такою поштою вже існує.');
      email.focus();
      return;
    }

    const user = { name: name.value.trim(), email: normalizedEmail, pass: await hash(password.value) };
    store.set(USERS_KEY, [...users, user]);
    startSession(user);
  });

  renderSlot();

  // Відкриття вікна за посиланням: …/index.html#login або #register
  if (['#login', '#register'].includes(window.location.hash)) openModal(window.location.hash.slice(1));
})();
