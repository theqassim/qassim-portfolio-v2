/* =========================================================
   «كيو» / Q — the portfolio's 3D character.
   One WebGL canvas, one model, moved between its two homes:
   the language-greeting card and the corner dock that follows
   the scroll. Loaded lazily so visitors who never see it pay
   nothing for it.
   ========================================================= */
(function () {
  'use strict';

  var GLB = 'q-character-anim.glb';
  // the greeting is a real recording per language, the way Chefo's Arabic is,
  // so it speaks on a phone that has no Arabic voice installed
  var VOICE = { ar: 'q-greet-ar.wav', en: 'q-greet-en.wav' };
  var st = {
    canvas: null, renderer: null, scene: null, cam: null, model: null,
    ready: false, loading: false, failed: false, host: null,
    raf: 0, last: 0, lastRender: 0, lastScrollAt: 0, t: 0,
    scrollP: 0, scrollY: 0, prevScrollY: 0, vel: 0,
    mx: 0, my: 0, tx: 0, ty: 0,
    reduce: false, docked: false, shown: false,
    mixer: null, clips: {}, jaw: null, jawNow: 0, jawTarget: 0,
    talking: false, blinkAction: null, talkAction: null, introAction: null,
    nextBlink: 0, typing: null, hideT: null,
    actx: null, abuf: {}, afail: {}, asrc: null, aan: null, adata: null, aplaying: false
  };

  try { st.reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}

  /* ---------- script loading ---------- */
  function loadScript(src) {
    return new Promise(function (res) {
      var s = document.createElement('script');
      s.src = src; s.async = false;
      s.onload = function () { res(true); };
      s.onerror = function () { res(false); };
      document.head.appendChild(s);
    });
  }

  /* ---------- voice: a bundled clip through WebAudio ---------- */
  function actx() {
    if (st.actx) return st.actx;
    var C = window.AudioContext || window.webkitAudioContext;
    if (!C) return null;
    try { st.actx = new C(); } catch (e) { st.actx = null; }
    return st.actx;
  }

  function loadClip(lang) {
    lang = lang === 'en' ? 'en' : 'ar';
    if (st.abuf[lang]) return Promise.resolve(st.abuf[lang]);
    if (st.afail[lang]) return Promise.resolve(null);
    var ctx = actx();
    if (!ctx || !window.fetch) return Promise.resolve(null);
    return fetch(VOICE[lang])
      .then(function (r) { if (!r.ok) throw new Error('clip'); return r.arrayBuffer(); })
      .then(function (ab) {
        return new Promise(function (res, rej) { ctx.decodeAudioData(ab, res, rej); });
      })
      .then(function (b) { st.abuf[lang] = b; return b; })
      .catch(function () { st.afail[lang] = true; return null; });
  }

  function playBuffer(b) {
    var ctx = actx();
    if (!ctx || !b) return false;
    if (ctx.state === 'suspended') { try { ctx.resume(); } catch (e) {} }
    var src = ctx.createBufferSource();
    src.buffer = b;
    var an = ctx.createAnalyser();
    an.fftSize = 1024;
    an.smoothingTimeConstant = 0.5;
    src.connect(an);
    an.connect(ctx.destination);
    st.aan = an;
    st.adata = new Uint8Array(an.fftSize);
    st.aplying = true;
    st.talking = true;
    if (st.introAction) { st.introAction.reset(); st.introAction.play(); }
    if (st.talkAction) { st.talkAction.reset(); st.talkAction.play(); }
    start();
    src.onended = function () {
      st.aplying = false; st.aan = null; st.asrc = null;
      window.QChar.hush();
    };
    try { src.start(0); } catch (e) { st.aplying = false; return false; }
    st.asrc = src;
    return true;
  }

  function stopVoice() {
    if (st.asrc) { try { st.asrc.stop(0); } catch (e) {} }
    st.asrc = null; st.aan = null; st.aplying = false;
  }

  /* ---------- renderer ---------- */
  function boot() {
    if (st.renderer) return true;
    if (!window.THREE || !window.GLTFLoader) return false;

    var c = document.createElement('canvas');
    c.className = 'q-canvas';
    c.setAttribute('aria-hidden', 'true');
    st.canvas = c;

    var r = new THREE.WebGLRenderer({ canvas: c, antialias: true, alpha: true, powerPreference: 'low-power' });
    r.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    r.outputColorSpace = THREE.SRGBColorSpace;
    r.toneMapping = THREE.ACESFilmicToneMapping;
    r.toneMappingExposure = 1.18;
    r.setClearAlpha(0);
    st.renderer = r;

    var sc = new THREE.Scene();
    st.scene = sc;

    var cam = new THREE.PerspectiveCamera(24, 1, 0.05, 40);
    st.cam = cam;

    // lighting: soft studio key from the front-left, cool fill, warm rim
    var hemi = new THREE.HemisphereLight(0xfff4ea, 0x3a2a20, 2.1);
    sc.add(hemi);
    var key = new THREE.DirectionalLight(0xffffff, 3.0);
    key.position.set(1.6, 2.4, 3.0);
    sc.add(key);
    var fill = new THREE.DirectionalLight(0xdfe6ff, 1.15);
    fill.position.set(-2.4, 1.2, 1.8);
    sc.add(fill);
    var rim = new THREE.DirectionalLight(0xffffff, 1.4);
    rim.position.set(-0.6, 1.6, -2.6);
    sc.add(rim);

    // a soft environment so the PBR surfaces are not lit only by the three lamps
    try {
      var pm = new THREE.PMREMGenerator(r);
      var c2 = document.createElement('canvas'); c2.width = 64; c2.height = 32;
      var g = c2.getContext('2d');
      var grd = g.createLinearGradient(0, 0, 0, 32);
      grd.addColorStop(0, '#fff6ec'); grd.addColorStop(0.5, '#e9dccd'); grd.addColorStop(1, '#4a3a30');
      g.fillStyle = grd; g.fillRect(0, 0, 64, 32);
      var et = new THREE.CanvasTexture(c2);
      et.mapping = THREE.EquirectangularReflectionMapping;
      et.colorSpace = THREE.SRGBColorSpace;
      sc.environment = pm.fromEquirectangular(et).texture;
      et.dispose(); pm.dispose();
    } catch (e) {}
    return true;
  }

  function loadModel() {
    if (st.ready || st.loading) return Promise.resolve(st.ready);
    st.loading = true;
    return loadScript('three.min.js')
      .then(function (ok) { return ok ? loadScript('GLTFLoader.js') : false; })
      .then(function (ok) {
        if (!ok || !boot()) { st.failed = true; return false; }
        return new Promise(function (res) {
          var ldr = new window.GLTFLoader();
          ldr.load(GLB, function (gltf) {
            var m = gltf.scene;
            var box = new THREE.Box3().setFromObject(m);
            var size = new THREE.Vector3(); box.getSize(size);
            var mid = new THREE.Vector3(); box.getCenter(mid);
            // stand the figure on y=0, centred on x/z
            m.position.x -= mid.x;
            m.position.z -= mid.z;
            m.position.y -= box.min.y;
            m.traverse(function (o) {
              if (o.isMesh && o.material) {
                o.material.envMapIntensity = 0.55;
                o.material.needsUpdate = true;
              }
            });
            st.model = m;
            // ---- animation: Blink idles, Intro + Talk for the greeting ----
            try {
              st.mixer = new THREE.AnimationMixer(m);
              (gltf.animations || []).forEach(function (c) { st.clips[c.name] = c; });
              m.traverse(function (o) {
                if (o.isMesh && o.morphTargetInfluences && o.morphTargetInfluences.length >= 2) st.jaw = o;
              });
              if (st.clips.Blink) {
                st.blinkAction = st.mixer.clipAction(st.clips.Blink);
                st.blinkAction.setLoop(THREE.LoopOnce, 1);
                st.blinkAction.clampWhenFinished = false;
              }
              if (st.clips.Talk) {
                st.talkAction = st.mixer.clipAction(st.clips.Talk);
                st.talkAction.setLoop(THREE.LoopRepeat, Infinity);
              }
              if (st.clips.Intro) {
                st.introAction = st.mixer.clipAction(st.clips.Intro);
                st.introAction.setLoop(THREE.LoopOnce, 1);
                st.introAction.clampWhenFinished = true;
              }
            } catch (e) {}
            st.baseY = m.position.y;
            st.height = size.y || 1.73;
            st.width = Math.max(size.x, size.z);
            st.scene.add(m);
            st.ready = true;
            st.loading = false;
            resize();
            if (st.shown) start();
            res(true);
          }, undefined, function () { st.failed = true; st.loading = false; res(false); });
        });
      });
  }

  /* ---------- sizing ---------- */
  function resize() {
    if (!st.renderer || !st.host) return;
    var rect = st.host.getBoundingClientRect();
    var w = Math.max(40, Math.round(rect.width));
    var h = Math.max(40, Math.round(rect.height));
    st.renderer.setSize(w, h, false);
    if (st.cam) {
      st.cam.aspect = w / h;
      var hh = (st.height || 1.73) * 1.24;              // the figure plus breathing room
      var vfov = st.cam.fov * Math.PI / 180;
      var dist = (hh / 2) / Math.tan(vfov / 2);
      var midY = (st.height || 1.73) * 0.5;
      st.cam.position.set(0, midY, dist);
      st.cam.lookAt(0, midY, 0);
      st.cam.updateProjectionMatrix();
    }
  }

  /* ---------- animation ---------- */
  function animate(dt, now) {
    if (!st.mixer) return;
    // idle blink: one blink every few seconds, never a twitch loop
    if (!st.talking && st.blinkAction && now > st.nextBlink) {
      st.blinkAction.reset();
      st.blinkAction.play();
      st.nextBlink = now + 2600 + Math.random() * 3200;
    }
    st.mixer.update(dt);

    // the jaw follows the actual audio: while the clip plays, the analyser's
    // loudness drives the morph, so the mouth is in sync with the recording
    if (st.aplying && st.aan && st.adata) {
      st.aan.getByteTimeDomainData(st.adata);
      var sum = 0, n = st.adata.length;
      for (var i = 0; i < n; i++) { var v = (st.adata[i] - 128) / 128; sum += v * v; }
      var rms = Math.sqrt(sum / n);
      var lvl = Math.min(1, Math.max(0, (rms - 0.010) * 8.5));
      st.jawTarget = Math.max(st.jawTarget * 0.35, lvl);
    } else if (st.jaw && st.jaw.morphTargetInfluences) {
      // no clip: fall back to the utterance's own word-boundary pulses
      st.jawTarget *= st.talking ? 0.86 : 0.55;
    }
    if (st.jaw && st.jaw.morphTargetInfluences) {
      st.jawNow += (st.jawTarget - st.jawNow) * Math.min(1, dt * 18);
      if (st.jawNow < 0.001) st.jawNow = 0;
      st.jaw.morphTargetInfluences[0] = st.jawNow;
    }
  }

  /* ---------- motion ---------- */
  function applyPose() {
    var m = st.model;
    if (!m) return;
    var t = st.t;
    var p = st.scrollP;                                  // 0..1 through the page
    var breathe = st.reduce ? 0 : Math.sin(t * 1.35) * 0.006;
    var bob = st.reduce ? 0 : Math.sin(t * 1.1) * 0.012;

    // turns as the page is scrolled, and leans with the scroll speed
    var yaw = (-0.18 + p * 0.66) + st.tx * 0.2;
    var lean = Math.max(-0.16, Math.min(0.16, st.vel * 0.0016));
    var pitch = 0.02 + lean + st.ty * 0.05;

    m.rotation.y = yaw;
    m.rotation.x = pitch;
    m.rotation.z = Math.sin(t * 0.7) * 0.006;
    m.position.y = (st.baseY || 0) + bob;
    var s = 1 + breathe;
    m.scale.set(s, s, s);
  }

  function syncScroll() {
    var sy = window.pageYOffset || document.documentElement.scrollTop || 0;
    var dv = sy - st.prevScrollY;
    if (dv) st.lastScrollAt = performance.now();
    st.prevScrollY = sy;
    st.vel += (dv - st.vel) * 0.25;
    var max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    st.scrollP = Math.max(0, Math.min(1, sy / max));
  }

  function drawOnce() {
    if (!st.ready || !st.shown) return;
    syncScroll();
    applyPose();
    st.renderer.render(st.scene, st.cam);
  }

  function frame(now) {
    st.raf = 0;
    if (!st.shown || !st.ready) return;
    // a small corner character on a phone does not need 60fps, and can idle
    // slowly while nothing is happening
    if (window.innerWidth < 760 && st.lastRender) {
      var gap = (now - st.lastScrollAt < 600) ? 33 : 110;
      if (now - st.lastRender < gap) {
        st.raf = requestAnimationFrame(frame);
        return;
      }
    }
    var dt = Math.min(0.05, (now - (st.last || now)) / 1000);
    st.last = now;
    st.lastRender = now;
    if (!st.reduce) st.t += dt;

    syncScroll();
    st.tx += (st.mx - st.tx) * 0.06;
    st.ty += (st.my - st.ty) * 0.06;

    animate(dt, now);
    applyPose();
    st.renderer.render(st.scene, st.cam);
    if (st.reduce) return;            // static pose: redraw on scroll or resize only
    st.raf = requestAnimationFrame(frame);
  }

  function start() {
    if (st.raf || !st.ready) return;
    st.last = 0;
    st.raf = requestAnimationFrame(frame);
  }
  function stop() {
    if (st.raf) cancelAnimationFrame(st.raf);
    st.raf = 0;
  }

  /* ---------- the corner dock, the way Chefo does it ---------- */
  function dockEl() { return document.getElementById('qDock'); }

  function updateDock() {
    var el = dockEl(); if (!el) return;
    var small = window.innerWidth < 760;
    var BW = small ? 96 : 118, BH = small ? 116 : 143;
    var y = window.pageYOffset || document.documentElement.scrollTop || 0;
    var p = Math.max(0, Math.min(1, y / 320));
    var e = p * p * (3 - 2 * p);                 // smoothstep, same as Chefo
    var dockedScale = small ? 0.45 : 0.5;        // Chefo shrinks to 0.36; a touch larger so the face still reads
    var sc = 1 + (dockedScale - 1) * e;
    el.style.setProperty('--cs', sc.toFixed(3));
    var cw = BW * sc, ch = BH * sc;
    var dRight = 6, dBottom = 6;
    var brand = document.querySelector('.brand');
    if (brand) {
      var r = brand.getBoundingClientRect();
      if (r.width > 0) {
        if (small) {
          // on a phone the bar is too tight to hold it beside the name, so it
          // parks just under the bar at the edge, clear of the nav items
          dRight = 8;
          dBottom = window.innerHeight - (r.bottom + 6 + ch);
        } else {
          var rtl = (document.documentElement.dir || 'rtl') === 'rtl';
          dRight = rtl ? (window.innerWidth - (r.left - 8)) : (window.innerWidth - (r.right + 8 + cw));
          dBottom = window.innerHeight - (r.top + r.height / 2) - ch / 2;
        }
      }
    }
    var rightPx = 6 + (dRight - 6) * e;
    var bottomPx = 6 + (dBottom - 6) * e;
    // never sit on a control: if the corner spot lands on a button or a link,
    // lift the character clear of it instead of covering it
    if (e < 0.5) {
      for (var pass = 0; pass < 3; pass++) {
        var px = window.innerWidth - rightPx - cw / 2;
        var py = window.innerHeight - bottomPx - ch * 0.45;
        var stack = document.elementsFromPoint ? document.elementsFromPoint(px, py) : [document.elementFromPoint(px, py)];
        var hit = null;
        for (var k = 0; k < stack.length; k++) {
          if (stack[k] && !el.contains(stack[k])) { hit = stack[k]; break; }
        }
        if (hit && hit.closest && hit.closest('a,button,[role="button"],input,select,textarea')) bottomPx += ch * 0.62;
        else break;
      }
    }
    // the CSS inset is logical, so in one direction it lands on the wrong
    // side; the corner the character flies from is always the right one
    el.style.left = 'auto';
    el.style.top = 'auto';
    el.style.right = rightPx.toFixed(1) + 'px';
    el.style.bottom = bottomPx.toFixed(1) + 'px';
    if (e > 0.8) el.classList.add('is-docked');
    else if (e < 0.6) el.classList.remove('is-docked');
  }

  function say(text, lang) {
    var b = document.getElementById('qBubble');
    if (!b || !text) return;
    var t = b.firstElementChild || b;
    b.setAttribute('dir', lang === 'ar' ? 'rtl' : 'ltr');
    b.classList.add('show');
    if (st.typing) { clearInterval(st.typing); st.typing = null; }
    if (st.hideT) { clearTimeout(st.hideT); st.hideT = null; }
    t.textContent = '';
    var i = 0;
    st.typing = setInterval(function () {
      i++;
      t.textContent = text.slice(0, i);
      if (i >= text.length) {
        clearInterval(st.typing); st.typing = null;
        st.hideT = setTimeout(function () { b.classList.remove('show'); }, 4000);
      }
    }, 26);
  }

  /* ---------- hosting ---------- */
  function attach(host) {
    if (!host) return;
    st.host = host;
    if (st.canvas && st.canvas.parentNode !== host) host.appendChild(st.canvas);
    st.shown = true;
    resize();
    updateDock();
    if (st.ready) { start(); applyPose(); st.renderer.render(st.scene, st.cam); }
  }

  function moveTo(host, animate) {
    if (!host) return;
    var from = st.canvas && st.canvas.parentNode === st.host && st.host
      ? st.host.getBoundingClientRect() : null;
    st.host = host;
    if (st.canvas && st.canvas.parentNode !== host) host.appendChild(st.canvas);
    st.shown = true;
    resize();
    if (animate && from && st.canvas && !st.reduce) {
      var to = host.getBoundingClientRect();
      var dx = from.left + from.width / 2 - (to.left + to.width / 2);
      var dy = from.top + from.height / 2 - (to.top + to.height / 2);
      var sc = Math.max(0.2, from.width / Math.max(1, to.width));
      st.canvas.style.transition = 'none';
      st.canvas.style.transformOrigin = '50% 100%';
      st.canvas.style.transform = 'translate(' + dx + 'px,' + dy + 'px) scale(' + sc + ')';
      st.canvas.getBoundingClientRect();
      st.canvas.style.transition = 'transform .62s cubic-bezier(.22,.9,.24,1)';
      st.canvas.style.transform = 'translate(0,0) scale(1)';
      setTimeout(function () { if (st.canvas) { st.canvas.style.transition = ''; st.canvas.style.transform = ''; } }, 680);
    }
    updateDock();
    // the greeting card is still on screen for a moment after the move, and it
    // would answer the hit test instead of the buttons underneath, so place the
    // dock again once the page has settled
    requestAnimationFrame(updateDock);
    setTimeout(updateDock, 620);
    if (st.ready) { start(); applyPose(); st.renderer.render(st.scene, st.cam); }
  }

  function pointer(e) {
    if (st.reduce) return;
    var w = window.innerWidth || 1, h = window.innerHeight || 1;
    st.mx = ((e.clientX || 0) / w - 0.5) * 2;
    st.my = ((e.clientY || 0) / h - 0.5) * 2;
  }

  window.addEventListener('pointermove', pointer, { passive: true });
  window.addEventListener('resize', function () { resize(); updateDock(); if (st.reduce) drawOnce(); }, { passive: true });
  window.addEventListener('scroll', function () { updateDock(); if (st.reduce) drawOnce(); }, { passive: true });
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) stop(); else if (st.shown) start();
  });

  window.QChar = {
    load: loadModel,
    attach: attach,
    moveTo: moveTo,
    resize: resize,
    start: start,
    stop: stop,
    greet: function () {
      if (!st.ready) return;
      st.talking = true;
      if (st.introAction) { st.introAction.reset(); st.introAction.play(); }
      if (st.talkAction) { st.talkAction.reset(); st.talkAction.play(); }
      start();
    },
    hush: function () {
      st.talking = false;
      st.jawTarget = 0;
      if (st.talkAction) st.talkAction.stop();
    },
    pulse: function (v) {
      st.jawTarget = Math.max(0.35, Math.min(1, v == null ? (0.55 + Math.random() * 0.45) : v));
    },
    say: say,
    // plays the bundled greeting clip; resolves false when there is none, so
    // the caller can fall back to the browser voice
    speakClip: function (lang) {
      var ctx = actx();
      if (!ctx) return Promise.resolve(false);
      if (ctx.state === 'suspended') { try { ctx.resume(); } catch (e) {} }
      return loadClip(lang).then(function (b) { return b ? playBuffer(b) : false; })
        .catch(function () { return false; });
    },
    warm: function (lang) { loadClip(lang); },
    stopVoice: stopVoice,
    updateDock: updateDock,
    jawSample: function () { return st.jaw && st.jaw.morphTargetInfluences ? Math.round(st.jaw.morphTargetInfluences[0]*100)/100 : null; },
    audioState: function () { return { playing: st.aplying, has: Object.keys(st.abuf), fail: Object.keys(st.afail), ctx: st.actx ? st.actx.state : null }; },
    isReady: function () { return st.ready; },
    hasFailed: function () { return st.failed; },
    canvas: function () { return st.canvas; }
  };
})();
