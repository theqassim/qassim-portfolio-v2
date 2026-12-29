(() => {
  'use strict';

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* =========================================================
     language
     ========================================================= */
  const html = document.documentElement;
  const langLabel = $('#langLabel');
  let lang = 'ar';
  try { lang = localStorage.getItem('qa-lang') || 'ar'; } catch (e) {}

  function applyLang(next, save = true) {
    lang = next;
    html.lang = lang;
    html.dir = lang === 'ar' ? 'rtl' : 'ltr';
    $$('[data-ar]').forEach(el => {
      const v = el.getAttribute('data-' + lang);
      if (v !== null) el.textContent = v;
    });
    $$('[data-al-ar]').forEach(el => {
      const v = el.getAttribute('data-al-' + lang);
      if (v) el.setAttribute('aria-label', v);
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
    if (typeof fitGiant === 'function') {
      fitGiant();
      if (document.fonts && document.fonts.ready) document.fonts.ready.then(fitGiant);
    }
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
    const src = statement.getAttribute('data-st-' + lang) || statement.textContent;
    const raw = src.trim().replace(/\s+/g, ' ');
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
     contact
     ========================================================= */
  const wa = $('#sendWa');
  const mail = $('#sendMail');
  const WA_NUMBER = '201145435095';
  const MAIL = 'kassemahmed1052004@gmail.com';

  /* name field grows with its own text so the sentence never leaves a gap or clips */
  const nameEl = $('#mlName');
  const nameCanvas = document.createElement('canvas').getContext('2d');
  function sizeName() {
    if (!nameEl) return;
    const cs = getComputedStyle(nameEl);
    nameCanvas.font = cs.fontStyle + ' ' + cs.fontWeight + ' ' + cs.fontSize + ' ' + cs.fontFamily;
    const text = nameEl.value || nameEl.placeholder || '';
    const padL = parseFloat(cs.paddingLeft);
    const min = parseFloat(cs.fontSize) * 1.9;
    const w = Math.max(nameCanvas.measureText(text).width + padL + 1, min);
    nameEl.style.width = w + 'px';
  }

  function buildMessage() {
    const name = ($('#mlName').value || '').trim();
    const val = id => { const v = $('#' + id + ' .ml-dd-val'); return v ? v.textContent.trim() : ''; };
    const need = val('mlNeed');
    const place = val('mlPlace');
    const branches = val('mlBranches');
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
  sizeName();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(sizeName);
  addEventListener('load', sizeName);
  addEventListener('resize', sizeName);
  ['#mlName', '#mlNeed', '#mlPlace', '#mlBranches', '#mlDetails'].forEach(sel => {
    const el = $(sel);
    if (el) { el.addEventListener('input', syncContact); el.addEventListener('change', syncContact); }
  });


  /* =========================================================
     custom dropdowns — no native select anywhere on the page
     ========================================================= */
  const dds = $$('.ml-dd');
  const closeAll = except => dds.forEach(d => {
    if (d === except) return;
    d.classList.remove('is-open');
    d.querySelector('.ml-dd-btn').setAttribute('aria-expanded', 'false');
  });
  dds.forEach(d => {
    const btn = d.querySelector('.ml-dd-btn');
    const menu = d.querySelector('.ml-menu');
    const label = d.querySelector('.ml-dd-val');
    const opts = Array.from(menu.querySelectorAll('.ml-opt'));

    /* on a phone the panel is clamped inside the viewport, whichever edge it starts from */
    const placeMenu = () => {
      if (!d.classList.contains('is-open')) return;
      const phone = innerWidth <= 560;
      if (!phone) { menu.style.left = ''; menu.style.right = ''; menu.style.width = ''; menu.style.minWidth = ''; return; }
      const dd = d.getBoundingClientRect();
      const pad = 16;
      const w = Math.min(innerWidth - pad * 2, 340);
      const left = Math.min(Math.max(pad, dd.left), innerWidth - pad - w);
      menu.style.left = (left - dd.left) + 'px';
      menu.style.right = 'auto';
      menu.style.width = w + 'px';
      menu.style.minWidth = '0';
    };
    const open = (focusIdx) => {
      closeAll(d);
      d.classList.add('is-open');
      btn.setAttribute('aria-expanded', 'true');
      placeMenu();
      if (focusIdx != null) opts[focusIdx].focus();
    };
    const close = (refocus) => {
      d.classList.remove('is-open');
      btn.setAttribute('aria-expanded', 'false');
      if (refocus) btn.focus();
    };
    const pick = (opt) => {
      const src = opt.querySelector('span');
      label.textContent = src.textContent;
      label.setAttribute('data-ar', src.getAttribute('data-ar'));
      label.setAttribute('data-en', src.getAttribute('data-en'));
      opts.forEach(o => { o.classList.toggle('is-sel', o === opt); o.setAttribute('aria-selected', o === opt ? 'true' : 'false'); });
      close(true);
      syncContact();
    };

    btn.addEventListener('click', e => {
      e.preventDefault();
      d.classList.contains('is-open') ? close() : open(opts.findIndex(o => o.classList.contains('is-sel')));
    });
    btn.addEventListener('keydown', e => {
      if (e.key === 'ArrowDown' || e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        open(Math.max(0, opts.findIndex(o => o.classList.contains('is-sel'))));
      }
    });
    opts.forEach((opt, i) => {
      opt.addEventListener('click', () => pick(opt));
      opt.addEventListener('keydown', e => {
        if (e.key === 'ArrowDown') { e.preventDefault(); opts[Math.min(opts.length - 1, i + 1)].focus(); }
        else if (e.key === 'ArrowUp') { e.preventDefault(); opts[Math.max(0, i - 1)].focus(); }
        else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(opt); }
        else if (e.key === 'Escape') { e.preventDefault(); close(true); }
        else if (e.key === 'Tab') { close(); }
      });
    });
    menu.addEventListener('mousedown', e => e.preventDefault());
  });
  document.addEventListener('click', e => { if (!e.target.closest('.ml-dd')) closeAll(null); });
  addEventListener('keydown', e => { if (e.key === 'Escape') closeAll(null); });
  const replaceMenus = () => dds.forEach(d => {
    if (!d.classList.contains('is-open')) return;
    const menu = d.querySelector('.ml-menu');
    if (innerWidth > 560) { menu.style.left = ''; menu.style.right = ''; menu.style.width = ''; menu.style.minWidth = ''; return; }
    const dd = d.getBoundingClientRect();
    const pad = 16;
    const w = Math.min(innerWidth - pad * 2, 340);
    const left = Math.min(Math.max(pad, dd.left), innerWidth - pad - w);
    menu.style.left = (left - dd.left) + 'px';
    menu.style.right = 'auto';
    menu.style.width = w + 'px';
    menu.style.minWidth = '0';
  });
  addEventListener('resize', replaceMenus);

  /* the giant footer name is sized to the width it has, so it is never cut off */
  const giant = $('.giant-name');
  function fitGiant() {
    if (!giant) return;
    const inner = giant.firstElementChild || giant;
    const cs = getComputedStyle(giant);
    const avail = giant.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
    if (avail <= 0) return;
    giant.style.fontSize = '100px';
    const w100 = inner.getBoundingClientRect().width;
    if (!w100) { giant.style.fontSize = ''; return; }
    const size = Math.min(340, Math.floor(avail * 100 / w100 * 100) / 100);
    giant.style.fontSize = size + 'px';
  }
  fitGiant();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(fitGiant);
  let fitT = null;
  addEventListener('resize', () => { clearTimeout(fitT); fitT = setTimeout(fitGiant, 120); });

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
    st.textContent = '.statement .w{color:#fff!important} html[data-theme="light"] .statement .w{color:#17131F!important}';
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


  /* =========================================================
     language greeting (character «كيو» / Q)
     ========================================================= */
  const greet = $('#greet');
  const qVoice = $('#qVoice');
  let greetClosed = false;

  function greetSpeak(l) {
    // his own recording per language; the slot is empty until he sends one,
    // so this stays silent rather than using a synthetic voice
    if (!qVoice) return;
    const src = qVoice.getAttribute('data-src-' + l);
    if (!src) return;
    try { qVoice.src = src; qVoice.currentTime = 0; qVoice.play().catch(() => {}); } catch (e) {}
  }

  const qDock = $('#qDock');
  const qStage = $('#greetStage');
  let qSaveData = false;
  try { qSaveData = !!(navigator.connection && navigator.connection.saveData); } catch (e) {}

  function qMountDock(animate) {
    if (!qDock || !window.QChar) return;
    QChar.load().then(ok => {
      if (!ok) return;
      QChar.moveTo(qDock, !!animate);
      qDock.classList.add('is-in');
      setTimeout(qDockGuard, 60);
    });
  }

  // the corner character steps aside rather than sitting on a control
  let qGuardT = 0;
  let qAtFooter = false;
  function qDockGuard() {
    return;                       // the character sits in the nav bar now
    if (!qDock || !qDock.classList.contains('is-in')) return;
    const r = qDock.getBoundingClientRect();
    if (!r.width) return;
    let clash = qAtFooter;
    const pts = [[r.left + r.width * 0.5, r.top + r.height * 0.55],
                 [r.left + r.width * 0.5, r.top + r.height * 0.92]];
    for (let i = 0; i < pts.length; i++) {
      const el = document.elementFromPoint(pts[i][0], pts[i][1]);
      if (el && el.closest('a,button,input,select,textarea,[role="button"],.btn')) { clash = true; break; }
    }
    qDock.classList.toggle('is-away', clash);
    // nothing to draw while the character has stepped aside
    if (window.QChar) { if (clash) QChar.stop(); else QChar.start(); }
  }
  function qGuardSoon() {
    if (qGuardT) return;
    qGuardT = requestAnimationFrame(() => { qGuardT = 0; qDockGuard(); });
  }
  addEventListener('scroll', qGuardSoon, { passive: true });
  addEventListener('resize', qGuardSoon);

  // the giant outlined name in the footer is the sign-off, so the character
  // steps out of the way while it is on screen
  if ('IntersectionObserver' in window) {
    const giant = $('.giant-name');
    if (giant) {
      new IntersectionObserver(es => {
        qAtFooter = es[0].isIntersecting;
        if (qAtFooter) { if (qDock) qDock.classList.add('is-away'); }
        else qGuardSoon();
      }, { threshold: 0 }).observe(giant);
    }
  }

  function qWhenIdle(fn) {
    if ('requestIdleCallback' in window) requestIdleCallback(fn, { timeout: 2500 });
    else setTimeout(fn, 1500);
  }

  // what the character says, and what the bubble types out: the same words,
  // so the speech and the text always agree
  const Q_LINE = {
    ar: 'أهلاً، أنا كيو. هساعدك تتعرف على شغل قاسم.',
    en: "Hi, I am Q. I will help you through Qassim's work."
  };

  // the character speaks one short line when the language is chosen, the way
  // Chefo does: a bundled recording per language played through WebAudio, so
  // the jaw follows the real signal and it works on a phone with no Arabic
  // voice installed. Falls back to the browser voice, then to silence.
  function qSpeak(l) {
    const line = Q_LINE[l] || Q_LINE.en;
    if (window.QChar) QChar.say(line, l);
    const browserVoice = () => {
      try {
        if (!('speechSynthesis' in window)) return;
        const u = new SpeechSynthesisUtterance(line);
        u.lang = l === 'ar' ? 'ar-EG' : 'en-GB';
        const vs = window.speechSynthesis.getVoices() || [];
        const v = l === 'ar'
          ? (vs.find(x => /^ar[-_]EG/i.test(x.lang)) || vs.find(x => /^ar/i.test(x.lang)))
          : (vs.find(x => /^en[-_]GB/i.test(x.lang)) || vs.find(x => /^en/i.test(x.lang)));
        if (v) u.voice = v;
        u.rate = 0.97; u.pitch = 1.02; u.volume = 1;
        u.onstart = function () { if (window.QChar) QChar.greet(); };
        u.onboundary = function () { if (window.QChar) QChar.pulse(); };
        u.onend = function () { if (window.QChar) QChar.hush(); };
        u.onerror = function () { if (window.QChar) QChar.hush(); };
        window.speechSynthesis.cancel();
        window.speechSynthesis.speak(u);
      } catch (e) {}
    };
    if (window.QChar && QChar.speakClip) {
      QChar.speakClip(l).then(ok => { if (!ok) browserVoice(); });
    } else {
      browserVoice();
    }
  }

  // returning visitors never see the card, so the greeting waits for the first
  // real gesture, which is what lets the browser play any sound at all
  function qSpeakOnFirstGesture(l) {
    let fired = false;
    const kick = () => {
      if (fired) return;
      fired = true;
      removeEventListener('pointerdown', kick);
      removeEventListener('keydown', kick);
      removeEventListener('touchstart', kick);
      removeEventListener('scroll', kick);
      qSpeak(l);
    };
    addEventListener('pointerdown', kick, { passive: true });
    addEventListener('keydown', kick);
    addEventListener('touchstart', kick, { passive: true });
    addEventListener('scroll', kick, { passive: true });
  }

  function greetClose(pick) {
    if (!greet || greetClosed) return;
    greetClosed = true;
    if (window.QChar && QChar.isReady()) { QChar.moveTo(qDock, true); qDock.classList.add('is-in'); }
    else qMountDock(false);
    greet.classList.add('is-out');
    setTimeout(() => { if (greet.parentNode) greet.remove(); }, 520);
    if (pick) greetSpeak(pick);
  }

  if (greet) {
    let seen = false;
    try { seen = !!localStorage.getItem('qa-lang'); } catch (e) {}
    if (seen) {
      greet.remove();
      // returning visitors: the character docks in the corner and rides the scroll,
      // loaded only once the page is idle so it never delays the first paint
      if (!qSaveData) qWhenIdle(() => qMountDock(false));
      if (!qSaveData) {
        qWhenIdle(() => { if (window.QChar && QChar.warm) QChar.warm(lang); });
        qSpeakOnFirstGesture(lang);
      }
    } else {
      greet.hidden = false;
      const placeGreet = () => {
        if (innerWidth > 760) return;
        const nm = $('.hero-name');
        const top = nm ? Math.max(96, Math.round(nm.getBoundingClientRect().bottom + 118)) : 300;
        greet.style.setProperty('--greet-top', top + 'px');
      };
      placeGreet();
      addEventListener('resize', placeGreet);
      // three.js + the character scene load only when the greeting will actually show,
      // so returning visitors never download them
      const loadScript = src => new Promise(res => {
        const s = document.createElement('script');
        s.src = src; s.async = false;
        s.onload = () => res(true); s.onerror = () => res(false);
        document.head.appendChild(s);
      });
      if (window.QChar) {
        QChar.load().then(ok => {
          if (!ok) { if (qStage) qStage.style.display = 'none'; return; }
          QChar.attach(qStage);
          if (QChar.warm) { QChar.warm('ar'); QChar.warm('en'); }
        });
      } else if (qStage) {
        qStage.style.display = 'none';
      }
      $$('[data-pick]').forEach(b => b.addEventListener('click', () => {
        const l = b.getAttribute('data-pick');
        applyLang(l, true);
        qSpeak(l);
        greetClose(l);
      }));
      const skip = $('#greetSkip');
      if (skip) skip.addEventListener('click', () => greetClose(null));
      let y0 = scrollY;
      addEventListener('scroll', () => { if (Math.abs(scrollY - y0) > 30) greetClose(null); }, { passive: true });
    }
  }

  applyLang(lang, false);
  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('resize', onScroll);
  onScroll();
  requestAnimationFrame(onScroll);
})();
