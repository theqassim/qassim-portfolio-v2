(() => {
  'use strict';

  const params = new URLSearchParams(location.search);
  const noIntro = params.has('nointro');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- intro: pixel QA monogram ---------- */
  const intro = document.getElementById('intro');
  const grid = document.getElementById('introGrid');
  const skip = document.getElementById('introSkip');

  const BITMAP = [
    '01110.00100',
    '10001.01010',
    '10001.01010',
    '10001.10001',
    '10101.11111',
    '10010.10001',
    '01101.10001'
  ];

  function buildIntro() {
    if (!grid) return;
    const rows = BITMAP.length, cols = BITMAP[0].length;
    grid.style.gridTemplateColumns = `repeat(${cols}, var(--cell))`;
    let i = 0;
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        const cell = document.createElement('i');
        const on = BITMAP[y][x] === '1';
        if (!on) cell.className = 'off';
        const dx = (Math.random() - 0.5) * 220;
        const dy = (Math.random() - 0.5) * 160;
        cell.style.setProperty('--tx', dx.toFixed(0) + 'px');
        cell.style.setProperty('--ty', dy.toFixed(0) + 'px');
        cell.style.setProperty('--d', (i * 16 + Math.random() * 120).toFixed(0) + 'ms');
        grid.appendChild(cell);
        i++;
      }
    }
  }

  function endIntro() {
    if (!intro || intro.classList.contains('is-done')) return;
    intro.classList.add('is-done');
    document.body.classList.remove('intro-open');
    setTimeout(() => intro.remove(), 900);
  }

  if (intro && !noIntro && !reduce) {
    document.body.classList.add('intro-open');
    buildIntro();
    requestAnimationFrame(() => requestAnimationFrame(() => intro.classList.add('is-in')));
    setTimeout(endIntro, 2400);
    skip && skip.addEventListener('click', endIntro);
    intro.addEventListener('click', endIntro);
  } else if (intro) {
    intro.remove();
  }

  /* ---------- scroll-driven character ---------- */
  const sprite = document.getElementById('sprite');
  const FRAMES = 58;
  let frame = -1;

  function setFrame(p) {
    if (!sprite) return;
    const f = Math.max(0, Math.min(FRAMES - 1, Math.round(p * (FRAMES - 1))));
    if (f === frame) return;
    frame = f;
    const col = f % 10;
    const row = Math.floor(f / 10);
    sprite.style.backgroundPosition = `${(col / 9) * 100}% ${(row / 5) * 100}%`;
  }

  function onScroll() {
    const h = window.innerHeight || 800;
    const p = Math.max(0, Math.min(1, window.scrollY / (h * 0.9)));
    setFrame(p);
  }

  /* ---------- reveal on scroll ---------- */
  const reveals = [...document.querySelectorAll('.reveal')];
  if ('IntersectionObserver' in window && !reduce) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    reveals.forEach((el) => io.observe(el));
  } else {
    reveals.forEach((el) => el.classList.add('in'));
  }

  /* ---------- nav tone follows the section under it ---------- */
  const nav = document.getElementById('nav');
  const toneSections = [...document.querySelectorAll('[data-nav]')];
  if ('IntersectionObserver' in window && nav) {
    const navIo = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (!e.isIntersecting) return;
        nav.classList.toggle('is-light', e.target.dataset.nav === 'light');
      });
    }, { rootMargin: '-4% 0px -88% 0px', threshold: 0 });
    toneSections.forEach((s) => navIo.observe(s));
  }

  /* ---------- language ---------- */
  const langBtn = document.getElementById('langBtn');
  const LANG_KEY = 'qa-portfolio-lang';

  function applyLang(lang) {
    const ar = lang === 'ar';
    document.documentElement.lang = lang;
    document.documentElement.dir = ar ? 'rtl' : 'ltr';
    document.querySelectorAll('[data-ar]').forEach((el) => {
      const v = el.getAttribute(ar ? 'data-ar' : 'data-en');
      if (v != null) el.textContent = v;
    });
    document.querySelectorAll('[data-ph-ar]').forEach((el) => {
      el.placeholder = el.getAttribute(ar ? 'data-ph-ar' : 'data-ph-en') || '';
    });
    if (langBtn) langBtn.textContent = ar ? 'EN' : 'ع';
    try { localStorage.setItem(LANG_KEY, lang); } catch (e) {}
    buildLinks();
  }

  let lang = 'ar';
  try { lang = localStorage.getItem(LANG_KEY) || 'ar'; } catch (e) {}
  if (params.get('lang')) lang = params.get('lang');
  if (langBtn) {
    langBtn.addEventListener('click', () => {
      lang = lang === 'ar' ? 'en' : 'ar';
      applyLang(lang);
    });
  }

  /* ---------- theme ---------- */
  const themeBtn = document.getElementById('themeBtn');
  const THEME_KEY = 'qa-portfolio-theme';
  function applyTheme(t) {
    document.documentElement.dataset.theme = t;
    try { localStorage.setItem(THEME_KEY, t); } catch (e) {}
  }
  let theme = 'dark';
  try { theme = localStorage.getItem(THEME_KEY) || 'dark'; } catch (e) {}
  applyTheme(theme);
  if (themeBtn) {
    themeBtn.addEventListener('click', () => {
      theme = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
      applyTheme(theme);
    });
  }

  /* ---------- contact mad-lib ---------- */
  const WA_NUMBER = '201145435095';
  const MAIL = 'kassemahmed1052004@gmail.com';
  const fName = document.getElementById('fName');
  const fNeed = document.getElementById('fNeed');
  const fPlace = document.getElementById('fPlace');
  const fSize = document.getElementById('fSize');
  const fDetails = document.getElementById('fDetails');
  const sendWa = document.getElementById('sendWa');
  const sendMail = document.getElementById('sendMail');

  function optionText(sel) {
    if (!sel) return '';
    const o = sel.options[sel.selectedIndex];
    return o ? o.textContent.trim() : '';
  }

  function buildLinks() {
    if (!sendWa || !sendMail) return;
    const ar = document.documentElement.lang !== 'en';
    const name = (fName && fName.value.trim()) || (ar ? '—' : '—');
    const need = optionText(fNeed);
    const place = optionText(fPlace);
    const size = optionText(fSize);
    const details = (fDetails && fDetails.value.trim()) || '';

    const body = ar
      ? `أهلاً قاسم، أنا ${name}. محتاج ${need} لمكان ${place}، وعدد المحطات ${size}.` + (details ? `\n${details}` : '')
      : `Hi Qassim, I'm ${name}. I need ${need} for a ${place}, ${size}.` + (details ? `\n${details}` : '');

    const subject = ar ? 'مشروع جديد من الموقع' : 'New project from the site';
    sendWa.href = `https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(body)}`;
    sendMail.href = `mailto:${MAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  }

  [fName, fNeed, fPlace, fSize, fDetails].forEach((el) => {
    if (!el) return;
    el.addEventListener('input', buildLinks);
    el.addEventListener('change', buildLinks);
  });

  /* ---------- boot ---------- */
  applyLang(lang);
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);

  if (noIntro) {
    reveals.forEach((el) => el.classList.add('in'));
    const target = params.get('section');
    if (target) {
      const el = document.getElementById(target);
      if (el) setTimeout(() => el.scrollIntoView({ behavior: 'instant', block: 'start' }), 60);
    }
  }
})();
