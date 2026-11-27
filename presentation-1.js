'use strict';

(() => {
  const slides = Array.from(document.querySelectorAll('.slide'));
  const links = Array.from(document.querySelectorAll('#slide-nav a'));
  const previous = document.getElementById('previous-button');
  const next = document.getElementById('next-button');
  const menu = document.getElementById('menu-toggle');
  const scrim = document.getElementById('scrim');
  const fullscreen = document.getElementById('fullscreen-button');
  const workspace = document.querySelector('.workspace');
  const stage = document.getElementById('slides');
  const sidebar = document.getElementById('sidebar');
  const mobileLayout = matchMedia('(max-width: 950px)');
  let current = 0;
  let touchStart = null;

  function setMenu(open) {
    document.body.classList.toggle('menu-open', open);
    menu.setAttribute('aria-expanded', String(open));
    menu.setAttribute('aria-label', open ? 'Закрыть содержание' : 'Открыть содержание');
    scrim.hidden = !open;
    sidebar.inert = mobileLayout.matches && !open;
    if (open) links[current].focus();
  }

  function fitSlide() {
    const slide = slides[current];
    slide.style.zoom = '';
    slide.style.width = '';
    if (innerWidth <= 950) return;
    const style = getComputedStyle(stage);
    const width = Math.min(1220, stage.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight));
    slide.style.width = `${width}px`;
    const available = innerHeight - document.querySelector('.toolbar').offsetHeight - document.querySelector('.deck-controls').offsetHeight - 27;
    slide.style.zoom = String(Math.min(1, Math.max(0.5, available / slide.offsetHeight)));
  }

  function showSlide(index, updateHash = true) {
    current = Math.max(0, Math.min(slides.length - 1, index));
    slides.forEach((slide, i) => { slide.hidden = i !== current; });
    links.forEach((link, i) => {
      if (i === current) link.setAttribute('aria-current', 'step');
      else link.removeAttribute('aria-current');
    });
    previous.disabled = current === 0;
    next.disabled = current === slides.length - 1;
    document.getElementById('current-number').textContent = String(current + 1).padStart(2, '0');
    document.getElementById('current-title').textContent = slides[current].dataset.short;
    document.getElementById('progress-bar').style.width = `${(current + 1) / slides.length * 100}%`;
    document.getElementById('announcement').textContent = `Слайд ${current + 1} из ${slides.length}. ${slides[current].dataset.short}`;
    document.title = `${String(current + 1).padStart(2, '0')} · ${slides[current].dataset.short} — Лекция 1`;
    if (updateHash) history.replaceState(null, '', `#${slides[current].id}`);
    setMenu(false);
    fitSlide();
    window.scrollTo({ top: 0, behavior: 'instant' });
    workspace.scrollTop = 0;
  }

  function readHash() {
    const index = slides.findIndex(slide => `#${slide.id}` === location.hash);
    showSlide(index < 0 ? 0 : index, false);
  }

  document.documentElement.classList.add('js-enabled');
  links.forEach((link, index) => link.addEventListener('click', event => {
    event.preventDefault();
    const wasMobileMenu = document.body.classList.contains('menu-open');
    showSlide(index);
    if (wasMobileMenu) menu.focus();
  }));
  document.querySelector('.brand').addEventListener('click', event => {
    event.preventDefault();
    showSlide(0);
  });
  previous.addEventListener('click', () => showSlide(current - 1));
  next.addEventListener('click', () => showSlide(current + 1));
  menu.addEventListener('click', () => setMenu(!document.body.classList.contains('menu-open')));
  scrim.addEventListener('click', () => { setMenu(false); menu.focus(); });
  window.addEventListener('hashchange', readHash);
  window.addEventListener('resize', fitSlide);
  mobileLayout.addEventListener('change', () => setMenu(false));
  document.getElementById('print-button').addEventListener('click', () => window.print());

  async function toggleFullscreen() {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await workspace.requestFullscreen();
    } catch {
      document.getElementById('announcement').textContent = 'Полноэкранный режим недоступен в этом браузере. Используйте клавишу F11.';
    }
  }
  fullscreen.addEventListener('click', toggleFullscreen);
  if (!document.fullscreenEnabled) {
    fullscreen.hidden = true;
    fullscreen.style.display = 'none';
  }
  document.addEventListener('fullscreenchange', () => {
    const active = Boolean(document.fullscreenElement);
    fullscreen.querySelector('.fullscreen-label').textContent = active ? 'Свернуть' : 'На весь экран';
    fullscreen.title = active ? 'Выйти из полноэкранного режима (Esc)' : 'Полноэкранный режим (F)';
    fitSlide();
  });

  document.addEventListener('keydown', event => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.target.closest('input, textarea, select, [contenteditable="true"]')) return;
    if (event.key === 'Escape' && document.body.classList.contains('menu-open')) {
      setMenu(false);
      menu.focus();
      return;
    }
    if (document.body.classList.contains('menu-open')) return;
    if (['ArrowRight', 'PageDown'].includes(event.key)) { event.preventDefault(); showSlide(current + 1); }
    if (['ArrowLeft', 'PageUp'].includes(event.key)) { event.preventDefault(); showSlide(current - 1); }
    if (event.key === 'Home') { event.preventDefault(); showSlide(0); }
    if (event.key === 'End') { event.preventDefault(); showSlide(slides.length - 1); }
    if (event.key === ' ' && !event.target.closest('button, a')) { event.preventDefault(); showSlide(current + (event.shiftKey ? -1 : 1)); }
    if (event.key.toLowerCase() === 'f' || event.key.toLowerCase() === 'а') { event.preventDefault(); toggleFullscreen(); }
  });

  // Horizontal swipes switch slides; vertical gestures keep normal page scrolling.
  stage.addEventListener('touchstart', event => {
    if (event.touches.length !== 1 || event.target.closest('.table-wrap, a, button')) { touchStart = null; return; }
    touchStart = { x: event.touches[0].clientX, y: event.touches[0].clientY };
  }, { passive: true });
  stage.addEventListener('touchcancel', () => { touchStart = null; }, { passive: true });
  stage.addEventListener('touchend', event => {
    if (!touchStart || !event.changedTouches.length) return;
    const dx = event.changedTouches[0].clientX - touchStart.x;
    const dy = event.changedTouches[0].clientY - touchStart.y;
    if (Math.abs(dx) > 70 && Math.abs(dx) > Math.abs(dy) * 1.8) showSlide(current + (dx < 0 ? 1 : -1));
    touchStart = null;
  }, { passive: true });
  readHash();
})();
