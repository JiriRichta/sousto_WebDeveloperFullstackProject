// SOUSTO — drobná vylepšení stránky. Všechno funguje i bez JS (odkazy, formuláře),
// skript jen přidává pohodlí: mobilní menu, video, náhled kategorií a potvrzení smazání.

// Hned na začátku (skript je v <head>): CSS podle třídy .js pozná, že JS běží,
// a teprve pak schová mobilní navigaci za tlačítko Menu.
document.documentElement.classList.add('js');

const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// 1) Mobilní menu: tlačítko otevírá a zavírá panel s odkazy
const setupMobileMenu = () => {
  const toggle = document.querySelector('.menu-toggle');
  const nav = document.querySelector('.nav');
  if (!toggle || !nav) {
    return;
  }

  const setOpen = (isOpen) => {
    nav.classList.toggle('is-open', isOpen);
    toggle.setAttribute('aria-expanded', String(isOpen));
    toggle.textContent = isOpen ? 'Zavřít' : 'Menu';
  };

  toggle.addEventListener('click', () => {
    setOpen(!nav.classList.contains('is-open'));
  });

  // Po kliknutí na odkaz (kotva na téže stránce) panel zavřít
  nav.querySelectorAll('a').forEach((link) => {
    link.addEventListener('click', () => setOpen(false));
  });
};

// 2) Hero video: nemá atribut autoplay, spustíme ho jen bez reduced motion.
//    Při reduced motion se nespustí vůbec a zůstane statický poster.
const setupHeroVideo = () => {
  const video = document.querySelector('.hv__video');
  if (!video || prefersReducedMotion) {
    return;
  }
  video.play().catch(() => {
    // Prohlížeč přehrání odmítl (např. úsporný režim) – poster zůstane, nic dalšího není potřeba
  });
};

// 3) Náhled kategorií na homepage: najetí myší nebo fokus na řádek přepne kresbu vpravo
const setupCategoryPreview = () => {
  const links = document.querySelectorAll('.cat[data-preview]');
  const previews = document.querySelectorAll('.pv');
  if (links.length === 0 || previews.length === 0) {
    return;
  }

  const activate = (index) => {
    links.forEach((link, i) => link.classList.toggle('is-active', i === index));
    previews.forEach((preview, i) => preview.classList.toggle('is-active', i === index));
  };

  links.forEach((link, index) => {
    link.addEventListener('mouseenter', () => activate(index));
    link.addEventListener('focus', () => activate(index));
  });
};

// 4) Potvrzení smazání: zachytí odeslání formuláře a nejdřív ukáže dialog
const setupDeleteDialog = () => {
  const dialog = document.querySelector('#delete-dialog');
  const forms = document.querySelectorAll('.delete-form');
  if (!dialog || typeof dialog.showModal !== 'function') {
    return; // bez podpory <dialog> se formulář odešle rovnou
  }

  const nameElement = dialog.querySelector('[data-dialog-name]');
  const metaElement = dialog.querySelector('[data-dialog-meta]');
  let formToSubmit = null; // formulář jídla, jehož smazání se právě potvrzuje

  forms.forEach((form) => {
    form.addEventListener('submit', (event) => {
      event.preventDefault();
      formToSubmit = form;
      nameElement.textContent = form.dataset.name; // textContent = žádné vkládání HTML
      metaElement.textContent = form.dataset.meta;
      dialog.showModal();
    });
  });

  dialog.querySelector('[data-dialog-cancel]').addEventListener('click', () => {
    dialog.close();
  });

  // Dialog se otevírá jen z události "submit", takže formToSubmit je tu vždy nastavený
  dialog.querySelector('[data-dialog-confirm]').addEventListener('click', () => {
    formToSubmit.submit(); // submit() už znovu nevyvolá událost "submit", dialog se tedy neotevře znovu
  });
};

document.addEventListener('DOMContentLoaded', () => {
  setupMobileMenu();
  setupHeroVideo();
  setupCategoryPreview();
  setupDeleteDialog();
});
