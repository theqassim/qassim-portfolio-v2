(() => {
  'use strict';

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const noIntro = new URLSearchParams(location.search).has('nointro');

  /* =========================================================
     language
     ========================================================= */
  const html = document.documentElement;
  const langLabel = $('#langLabel');
  let lang = 'en';
  try { lang = localStorage.getItem('qa-lang') || 'en'; } catch (e) {}

  function applyLang(next, save = true) {
    lang = next;
    html.lang = lang;
    html.dir = lang === 'ar' ? 'rtl' : 'ltr';
    $$('[data-ar]').forEach(el => {
      const v = el.getAttribute('data-' + lang);
      if (v !== null) el.textContent = v;
    });
    $$('[data-ph-ar]').forEach(el => {
      el.setAttribute('placeholder', el.getAttribute('data-ph-' + lang));
    });
    if (langLabel) langLabel.textContent = lang === 'ar' ? 'EN' : 'ع';
    document.title = lang === 'ar' ? 'قاسم أحمد — أنظمة مطاعم وكافيهات' : 'Qassim Ahmed — restaurant & café systems';
    const md = document.querySelector('meta[name="description"]');
    if (md) md.setAttribute('content', lang === 'ar' ? 'قاسم أحمد — باني أنظمة المطاعم والكافيهات: كاشير أوفلاين، منيو QR، مخزون وحسابات.' : 'Qassim Ahmed — I build restaurant and café systems: an offline cashier, a QR menu, stock and accounts.');
    splitStatement();
    syncContact();
    if (save) { try { localStorage.setItem('qa-lang', lang); } catch (e) {} }
  }
  $('#langBtn').addEventListener('click', () => applyLang(lang === 'ar' ? 'en' : 'ar'));

  /* =========================================================
     theme
     ========================================================= */
  const themeBtn = $('#themeBtn');
  function setTheme(t) {
    html.dataset.theme = t;
    try { localStorage.setItem('qa-theme', t); } catch (e) {}
  }
  themeBtn.addEventListener('click', () => setTheme(html.dataset.theme === 'dark' ? 'light' : 'dark'));
  try {
    const saved = localStorage.getItem('qa-theme');
    if (saved) html.dataset.theme = saved;
  } catch (e) {}

  /* =========================================================
     intro
     ========================================================= */
  const intro = $('#intro');
  const grid = $('#introGrid');
  const BITMAP = [
    '011100.00100',
    '100010.01010',
    '100010.01010',
    '100010.10001',
    '101010.11111',
    '100100.10001',
    '011010.10001'
  ];
  let introTimer = null;

  function buildIntro() {
    if (!grid) return;
    grid.innerHTML = '';
    const cols = BITMAP[0].length;
    grid.style.gridTemplateColumns = `repeat(${cols}, var(--cell))`;
    let i = 0;
    BITMAP.forEach(row => {
      for (const ch of row) {
        const cell = document.createElement('i');
        if (ch !== '1') cell.className = 'off';
        cell.style.setProperty('--tx', ((Math.random() - .5) * 240).toFixed(0) + 'px');
        cell.style.setProperty('--ty', ((Math.random() - .5) * 170).toFixed(0) + 'px');
        cell.style.setProperty('--d', (i * 14 + Math.random() * 110).toFixed(0) + 'ms');
        grid.appendChild(cell);
        i++;
      }
    });
  }

  function endIntro() {
    if (!intro || intro.classList.contains('is-done')) return;
    clearTimeout(introTimer);
    intro.classList.add('is-done');
    document.body.classList.remove('intro-open');
  }

  function playIntro() {
    if (!intro) return;
    intro.classList.remove('is-done');
    document.body.classList.add('intro-open');
    buildIntro();
    requestAnimationFrame(() => requestAnimationFrame(() => intro.classList.add('is-in')));
    introTimer = setTimeout(endIntro, reduce ? 400 : 2500);
  }

  if (intro && !reduce && !noIntro) {
    playIntro();
    $('#introSkip').addEventListener('click', endIntro);
    intro.addEventListener('click', e => { if (e.target === intro) endIntro(); });
  } else if (intro) {
    intro.remove();
  }
  const replay = $('#replayIntro');
  if (replay) replay.addEventListener('click', playIntro);

  /* =========================================================
     nav
     ========================================================= */
  const nav = $('#nav');
  const railFill = $('#railFill');
  const links = $$('.nav-link');
  const sections = links.map(a => document.querySelector(a.getAttribute('href'))).filter(Boolean);

  function onScroll() {
    const y = window.scrollY || 0;
    nav.classList.toggle('is-float', y > 30);
    if (railFill) {
      const max = document.documentElement.scrollHeight - innerHeight;
      railFill.style.height = (max > 0 ? Math.min(1, y / max) * 100 : 0) + '%';
    }
    fillStatement();
    moveWordmark();
    tiltStacks();
  }

  const io = new IntersectionObserver(entries => {
    entries.forEach(en => {
      if (en.isIntersecting) {
        links.forEach(l => l.classList.toggle('is-active', l.getAttribute('href') === '#' + en.target.id));
      }
    });
  }, { rootMargin: '-45% 0px -50% 0px' });
  sections.forEach(s => io.observe(s));

  /* =========================================================
     statement word fill
     ========================================================= */
  const statement = $('#statement');
  let words = [];

  function splitStatement() {
    if (!statement) return;
    const raw = statement.textContent.trim().replace(/\s+/g, ' ');
    statement.innerHTML = '';
    words = raw.split(' ').map(w => {
      const s = document.createElement('span');
      s.className = 'w';
      s.textContent = w + ' ';
      statement.appendChild(s);
      return s;
    });
    fillStatement();
  }

  function fillStatement() {
    if (!statement || !words.length) return;
    const r = statement.getBoundingClientRect();
    const vh = innerHeight;
    const p = (vh * 0.82 - r.top) / (r.height + vh * 0.28);
    const n = Math.max(0, Math.min(words.length, Math.round(p * words.length * 1.12)));
    words.forEach((w, i) => w.classList.toggle('on', i < n));
  }

  /* =========================================================
     marquee (duplicate to fill)
     ========================================================= */
  const mq = $('#marqueeTrack');
  if (mq) {
    const seed = mq.innerHTML;
    mq.innerHTML = seed + seed + seed + seed;
  }

  /* =========================================================
     work wordmark slide
     ========================================================= */
  const workWord = $('#workWord');
  function moveWordmark() {
    if (!workWord) return;
    const band = workWord.parentElement;
    const r = band.getBoundingClientRect();
    if (r.bottom < 0 || r.top > innerHeight) return;
    const p = (innerHeight - r.top) / (innerHeight + r.height);
    const dist = Math.max(0, workWord.scrollWidth - innerWidth);
    workWord.style.transform = `translateX(${-p * dist * 0.85}px)`;
  }

  /* =========================================================
     stack tilt
     ========================================================= */
  const stacks = $$('.stack');
  function tiltStacks() {
    stacks.forEach(st => {
      const r = st.getBoundingClientRect();
      if (r.bottom < 0 || r.top > innerHeight) return;
      const p = (innerHeight - r.top) / (innerHeight + r.height);
      const d = (p - .5) * 2;
      const cards = st.children;
      if (cards[0]) cards[0].style.transform = `rotate(${-5 - d * 5}deg) translate3d(${-d * 10}px,${-d * 8}px,0)`;
      if (cards[1]) cards[1].style.transform = `rotate(${3.5 + d * 4}deg) translate3d(${d * 6}px,0,0)`;
      if (cards[2]) cards[2].style.transform = `rotate(${-1.5 - d * 3}deg) translate3d(${-d * 4}px,${d * 10}px,0)`;
    });
  }

  /* =========================================================
     reveal
     ========================================================= */
  const revealTargets = $$('.pcard, .scard, .stat, .meta-row, .skill-copy, .h2, .lead, .eyebrow');
  revealTargets.forEach(el => el.classList.add('rv'));
  const ro = new IntersectionObserver(es => {
    es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); ro.unobserve(e.target); } });
  }, { rootMargin: '0px 0px -8% 0px' });
  revealTargets.forEach(el => ro.observe(el));

  /* =========================================================
     project cards
     ========================================================= */
  $$('.js-more').forEach(b => {
    b.addEventListener('click', () => {
      const card = b.closest('.pcard');
      card.classList.toggle('is-open');
    });
  });

  const lb = $('#lightbox');
  const lbImg = $('#lbImg');
  $$('.js-shot').forEach(b => {
    b.addEventListener('click', () => {
      lbImg.src = b.dataset.img;
      lb.classList.add('is-open');
    });
  });
  function closeLb() { lb.classList.remove('is-open'); lbImg.src = ''; }
  $('#lbClose').addEventListener('click', closeLb);
  lb.addEventListener('click', e => { if (e.target === lb) closeLb(); });
  addEventListener('keydown', e => { if (e.key === 'Escape') closeLb(); });

  /* =========================================================
     compare slider
     ========================================================= */
  const cmp = $('#compare');
  if (cmp) {
    let dragging = false;
    const set = clientX => {
      const r = cmp.getBoundingClientRect();
      let p = (clientX - r.left) / r.width;
      if (html.dir === 'rtl') p = 1 - p;
      p = Math.max(.04, Math.min(.96, p));
      cmp.style.setProperty('--w', (p * 100).toFixed(2) + '%');
    };
    cmp.addEventListener('pointerdown', e => { dragging = true; cmp.setPointerCapture(e.pointerId); set(e.clientX); });
    cmp.addEventListener('pointermove', e => { if (dragging) set(e.clientX); });
    cmp.addEventListener('pointerup', () => dragging = false);
    cmp.addEventListener('pointercancel', () => dragging = false);
  }

  /* =========================================================
     reel
     ========================================================= */
  const reel = $('#reel');
  if (reel) {
    let rot = 0, dragging = false, lastX = 0, vel = 0, raf = null;
    const render = () => { reel.style.transform = `rotate(${rot}deg)`; };
    const spin = () => {
      if (!dragging) { rot += vel; vel *= .95; render(); }
      raf = requestAnimationFrame(spin);
    };
    reel.addEventListener('pointerdown', e => {
      dragging = true; lastX = e.clientX; reel.setPointerCapture(e.pointerId);
      if (!raf) raf = requestAnimationFrame(spin);
    });
    reel.addEventListener('pointermove', e => {
      if (!dragging) return;
      const dx = e.clientX - lastX;
      lastX = e.clientX;
      rot += dx * .8; vel = dx * .35; render();
    });
    const stop = () => { dragging = false; };
    reel.addEventListener('pointerup', stop);
    reel.addEventListener('pointercancel', stop);
    render();

    $$('#swatches .sw').forEach(sw => {
      sw.addEventListener('click', () => {
        $$('#swatches .sw').forEach(s => s.classList.remove('is-on'));
        sw.classList.add('is-on');
        reel.dataset.filter = sw.dataset.filter;
      });
    });
  }

  /* =========================================================
     timeline
     ========================================================= */
  const wave = $('#wave');
  if (wave) {
    let html2 = '';
    for (let i = 0; i < 150; i++) {
      const h = 12 + Math.abs(Math.sin(i * .7)) * 70 + Math.random() * 18;
      html2 += `<i style="height:${Math.min(100, h).toFixed(0)}%"></i>`;
    }
    wave.innerHTML = html2;
  }
  $$('.tgl').forEach(t => {
    t.addEventListener('click', () => {
      t.classList.toggle('is-on');
      const track = document.querySelector(`.tl-track[data-track="${t.dataset.target}"]`);
      if (track) track.classList.toggle('is-off', !t.classList.contains('is-on'));
    });
  });
  const restore = $('#restoreLayers');
  if (restore) {
    restore.addEventListener('click', () => {
      $$('.tgl').forEach(t => t.classList.add('is-on'));
      $$('.tl-track').forEach(t => t.classList.remove('is-off'));
    });
  }

  /* =========================================================
     contact
     ========================================================= */
  const wa = $('#sendWa');
  const mail = $('#sendMail');
  const WA_NUMBER = '201145435095';
  const MAIL = 'kassemahmed1052004@gmail.com';

  function buildMessage() {
    const name = ($('#mlName').value || '').trim();
    const need = $('#mlNeed').selectedOptions[0].textContent.trim();
    const place = $('#mlPlace').selectedOptions[0].textContent.trim();
    const branches = $('#mlBranches').selectedOptions[0].textContent.trim();
    const details = ($('#mlDetails').value || '').trim();

    let text;
    if (lang === 'ar') {
      text = `أهلاً قاسم، أنا ${name || '...'}. محتاج ${need} لمكان ${place} ${branches}.`;
    } else {
      text = `Hi Qassim, I'm ${name || '...'}. I need ${need} for a ${place}, ${branches}.`;
    }
    if (details) text += '\n\n' + details;
    return text;
  }

  function syncContact() {
    if (!wa || !mail) return;
    const text = buildMessage();
    wa.href = `https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(text)}`;
    const subject = lang === 'ar' ? 'مشروع جديد' : 'New project';
    mail.href = `mailto:${MAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(text)}`;
  }
  ['#mlName', '#mlNeed', '#mlPlace', '#mlBranches', '#mlDetails'].forEach(sel => {
    const el = $(sel);
    if (el) { el.addEventListener('input', syncContact); el.addEventListener('change', syncContact); }
  });

  const copyMail = $('#copyMail');
  if (copyMail) {
    copyMail.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(MAIL);
        copyMail.classList.add('is-copied');
        setTimeout(() => copyMail.classList.remove('is-copied'), 1200);
      } catch (e) {}
    });
  }

  const toTop = $('#toTop');
  if (toTop) toTop.addEventListener('click', () => scrollTo({ top: 0, behavior: 'smooth' }));

  const pause = $('#pauseMotion');
  if (pause) {
    pause.addEventListener('click', () => {
      document.body.classList.toggle('no-motion');
      const on = document.body.classList.contains('no-motion');
      pause.querySelector('span').textContent = on
        ? (lang === 'ar' ? 'تشغيل الحركة' : 'Play motion')
        : (lang === 'ar' ? 'إيقاف الحركة' : 'Pause motion');
    });
  }

  /* =========================================================
     boot
     ========================================================= */
  const qp = new URLSearchParams(location.search);
  if (qp.has('y')) {
    const target = parseInt(qp.get('y'), 10) || 0;
    setTimeout(() => {
      document.documentElement.style.scrollBehavior='auto';
      document.body.style.transform = 'translateY(-' + target + 'px)';
      document.body.style.willChange = 'transform';
    }, 60);
  }
  if (qp.has('flat')) {
    const st = document.createElement('style');
    st.textContent = '.rv{opacity:1!important;transform:none!important} .statement .w{color:#fff!important} html[data-theme="light"] .statement .w{color:#17131F!important}';
    document.head.appendChild(st);
  }
  if (qp.has('bolt')) {
    const st = document.createElement('style');
    st.textContent = '.bolt{animation:none!important;stroke-dashoffset:0!important;opacity:1!important}';
    document.head.appendChild(st);
  }
  if (qp.has('debug')) {
    setTimeout(() => {
      const rect = el => { const r = el.getBoundingClientRect(); return { x: Math.round(r.x), w: Math.round(r.width), y: Math.round(r.y), h: Math.round(r.height) }; };
      const info = {
        vw: innerWidth,
        nameWrap: rect($('.hero-name')),
        a: rect($('.name-a')),
        b: rect($('.name-b')),
        heroH: document.querySelector('.hero').scrollHeight,
        pageH: document.body.scrollHeight,
        scrollW: document.documentElement.scrollWidth
      };
      const pre = document.createElement('pre');
      pre.id = 'dbg';
      pre.textContent = JSON.stringify(info);
      document.body.appendChild(pre);
    }, 250);
  }

  applyLang(lang, false);
  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('resize', onScroll);
  onScroll();
  requestAnimationFrame(onScroll);
})();
