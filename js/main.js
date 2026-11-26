'use strict';
/* =====================================================================
   main.js — спільна логіка для всіх сторінок
   • бургер-меню (ЛР3: адаптивна навігація)
   • тінь шапки під час прокручування
   • поява контенту при прокручуванні (IntersectionObserver)
   • кнопка «вгору», поточний рік у підвалі
   ===================================================================== */
(() => {
  // ---------- Бургер-меню ----------
  const burger = document.getElementById('burger');
  const nav = document.getElementById('main-nav');

  if (burger && nav) {
    const setMenu = (open) => {
      nav.classList.toggle('is-open', open);
      burger.classList.toggle('is-active', open);
      burger.setAttribute('aria-expanded', String(open));
      burger.setAttribute('aria-label', open ? 'Закрити меню' : 'Відкрити меню');
      document.body.classList.toggle('menu-open', open);
    };

    burger.addEventListener('click', () => setMenu(!nav.classList.contains('is-open')));

    // Закриваємо меню після переходу за посиланням
    nav.addEventListener('click', (event) => {
      if (event.target.closest('a, [data-open-auth]')) setMenu(false);
    });

    // Закриваємо меню кліком поза ним та клавішею Escape
    document.addEventListener('click', (event) => {
      if (nav.classList.contains('is-open') && !nav.contains(event.target) && !burger.contains(event.target)) {
        setMenu(false);
      }
    });

    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && nav.classList.contains('is-open')) {
        setMenu(false);
        burger.focus();
      }
    });

    // Якщо вікно розширили до десктопу — скидаємо стан меню
    window.matchMedia('(min-width: 1024px)').addEventListener('change', (event) => {
      if (event.matches) setMenu(false);
    });
  }

  // ---------- Шапка та кнопка «вгору» ----------
  const header = document.querySelector('.site-header');
  const toTop = document.createElement('button');
  toTop.type = 'button';
  toTop.className = 'to-top';
  toTop.setAttribute('aria-label', 'Повернутися вгору');
  toTop.textContent = '↑';
  document.body.append(toTop);
  toTop.addEventListener('click', () => window.scrollTo({ top: 0 }));

  const onScroll = () => {
    const y = window.scrollY;
    header?.classList.toggle('is-scrolled', y > 10);
    toTop.classList.toggle('is-visible', y > window.innerHeight * 0.8);
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  // ---------- Поява блоків при прокручуванні ----------
  const revealItems = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12 });
    revealItems.forEach((item) => observer.observe(item));
  } else {
    revealItems.forEach((item) => item.classList.add('is-visible'));
  }

  // ---------- Поточний рік ----------
  document.querySelectorAll('[data-year]').forEach((el) => {
    el.textContent = new Date().getFullYear();
  });
})();
