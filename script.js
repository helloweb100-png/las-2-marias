/* ==========================================================================
   Las 2 Marías · script.js
   Vanilla JS, sin librerías. Un solo bucle rAF compartido.
   Todo lo importante tiene respaldo: si algo falla, el contenido se ve completo.
   ========================================================================== */

// Único lugar donde vive el número de WhatsApp (formato internacional sin "+").
const WHATSAPP_NUMERO = '523319261484';

(() => {
  'use strict';

  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const root = document.documentElement;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(pointer: fine)').matches;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const ease = t => 1 - Math.pow(1 - t, 3);
  const safe = fn => { try { fn(); } catch (e) { console.warn('[2 Marías]', fn.name, e); } };

  const loops = [];      // funciones que corren en cada frame
  const tasks = [];      // funciones de scroll/resize (solo si hubo cambios)
  let dirty = true;
  const markDirty = () => { dirty = true; };
  addEventListener('scroll', markDirty, { passive: true });
  addEventListener('resize', markDirty, { passive: true });

  let last = performance.now();
  function frame(now) {
    const dt = Math.min(3, (now - last) / 16.67);
    last = now;
    if (dirty) { dirty = false; for (const t of tasks) safe(t); }
    for (const l of loops) l(now, dt);
    requestAnimationFrame(frame);
  }

  /** Progreso 0–1 de una sección alta con un bloque sticky dentro. */
  function prog(el) {
    const r = el.getBoundingClientRect();
    const span = r.height - innerHeight;
    return span > 0 ? clamp(-r.top / span) : 0;
  }
  function tween(from, to, ms, cb) {
    const t0 = performance.now();
    (function s(n) {
      const p = clamp((n - t0) / ms);
      cb(from + (to - from) * ease(p));
      if (p < 1) requestAnimationFrame(s);
    })(t0);
  }

  /* ---------- WhatsApp ---------- */
  function abrirWhatsApp(texto) {
    if (!WHATSAPP_NUMERO) return;
    const url = 'https://wa.me/' + WHATSAPP_NUMERO + '?text=' + encodeURIComponent(texto);
    window.open(url, '_blank', 'noopener');
  }
  function whatsapp() {
    if (!WHATSAPP_NUMERO) {
      const f = $('#wa-flotante'); if (f) f.hidden = true;
      const e = $('#enviar-pedido'); if (e) e.hidden = true;
      const a = $('#aviso-pedido'); if (a) a.hidden = true;
      const s = $('#form button[type="submit"]'); if (s) s.hidden = true;
      return; // los CTA quedan como anclas normales
    }
    $$('[data-wa]').forEach(el => {
      // enlace real a wa.me (funciona aunque el clic falle y es rastreable)
      el.setAttribute('href', 'https://wa.me/' + WHATSAPP_NUMERO + '?text=' + encodeURIComponent(el.getAttribute('data-wa')));
      el.setAttribute('target', '_blank'); el.setAttribute('rel', 'noopener');
      el.addEventListener('click', ev => {
        ev.preventDefault();
        abrirWhatsApp(el.getAttribute('data-wa'));
      });
    });
    const etq = $('#wa-flotante');
    if (etq) setTimeout(() => { etq.classList.add('is-show'); setTimeout(() => etq.classList.remove('is-show'), 3800); }, 6000);
  }

  /* ---------- Cargador ---------- */
  function cargador() {
    const el = $('#cargador');
    const listo = () => { root.classList.add('is-ready'); const h = $('#h1'); if (h) h.classList.add('is-in'); };
    if (!el) { listo(); return; }
    const num = $('#cg-num'), txt = $('#cg-txt');
    const dur = reduce ? 500 : 1600;
    const t0 = performance.now();
    const frases = ['Calentando el comal…', 'Sirviendo el consomé…', 'Listo, pásale.'];
    (function paso(now) {
      const p = clamp((now - t0) / dur);
      const e = reduce ? p : 1 - Math.pow(1 - p, 2.2);
      const v = Math.round(e * 100);
      if (num) num.textContent = String(v).padStart(2, '0') + ' %';
      if (txt) txt.textContent = frases[v < 35 ? 0 : v < 75 ? 1 : 2];
      if (p < 1) requestAnimationFrame(paso);
    })(t0);
    setTimeout(() => el.classList.add('is-out'), reduce ? 600 : 1700);
    setTimeout(() => { el.remove(); listo(); }, reduce ? 1000 : 2200);
  }

  /* ---------- Imágenes rotas ---------- */
  function imagenes() {
    $$('img').forEach(img => {
      const fallo = () => {
        const alt = img.getAttribute('data-alt');
        if (alt && !img.dataset.probado) {
          img.dataset.probado = '1';
          img.removeAttribute('srcset');
          img.src = 'https://images.unsplash.com/photo-' + alt + '?auto=format&fit=crop&w=1000&q=75';
        } else img.classList.add('is-broken');
      };
      img.addEventListener('error', fallo);
      if (img.complete && img.currentSrc && img.naturalWidth === 0) fallo();
    });
  }

  /* ---------- Split por palabras ---------- */
  function split() {
    $$('[data-split]').forEach(el => {
      let i = 0;
      const walk = node => {
        [...node.childNodes].forEach(ch => {
          if (ch.nodeType === 3) {
            const frag = document.createDocumentFragment();
            ch.textContent.split(/(\s+)/).forEach(tok => {
              if (!tok) return;
              if (/^\s+$/.test(tok)) { frag.appendChild(document.createTextNode(' ')); return; }
              if (/^[.,;:!?…)»]+$/.test(tok)) { frag.appendChild(document.createTextNode(tok)); return; }
              const w = document.createElement('span'); w.className = 'w';
              const s = document.createElement('span'); s.textContent = tok; s.style.setProperty('--i', i++);
              w.appendChild(s); frag.appendChild(w);
            });
            node.replaceChild(frag, ch);
          } else if (ch.nodeType === 1 && !ch.classList.contains('nosplit')) walk(ch);
        });
      };
      walk(el);
      el.classList.add('is-split');
    });
  }

  /* ---------- Revelado + respaldo por geometría ---------- */
  const pending = new Set();
  function revelar(el) {
    if (!pending.has(el)) return;
    pending.delete(el);
    el.classList.add('is-in');
    if (el.matches('.cifras li')) {
      const c = $('[data-count]', el);
      if (c) { const to = +c.dataset.count; tween(0, to, 1400, v => { c.textContent = Math.round(v); }); }
    }
  }
  function revelado() {
    const els = $$('.rev, .obs');
    els.forEach(el => pending.add(el));
    if (reduce) { els.forEach(revelar); return; }
    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver(es => {
        es.forEach(e => { if (e.isIntersecting) { revelar(e.target); io.unobserve(e.target); } });
      }, { threshold: .12 });
      els.forEach(el => io.observe(el));
    }
    const geo = () => {
      const h = innerHeight;
      pending.forEach(el => {
        const r = el.getBoundingClientRect();
        if (r.top < h * .96 && r.bottom > 0) revelar(el);
      });
    };
    tasks.push(geo);
    setTimeout(geo, 2000);
    setTimeout(geo, 3500);
  }

  /* ---------- Barra de progreso, nav ---------- */
  function navegacion() {
    const barra = $('#progreso'), nav = $('#nav');
    const temas = $$('[data-tema]');
    let lastY = scrollY;
    tasks.push(() => {
      const max = document.documentElement.scrollHeight - innerHeight;
      if (barra) barra.style.setProperty('--prog', max > 0 ? (scrollY / max).toFixed(4) : 0);
      const y = scrollY;
      if (!root.classList.contains('menu-abierto')) {
        if (y > lastY + 4 && y > 200) nav.classList.add('nav--hide');
        else if (y < lastY - 4 || y < 200) nav.classList.remove('nav--hide');
      }
      lastY = y;
      let claro = false;
      for (const s of temas) {
        const r = s.getBoundingClientRect();
        if (r.top <= 40 && r.bottom > 40) { claro = s.dataset.tema === 'claro'; break; }
      }
      nav.classList.toggle('nav--claro', claro);
    });
    // menú móvil
    const b = $('#burger'), m = $('#menu-movil');
    if (!b || !m) return;
    const set = abierto => {
      b.setAttribute('aria-expanded', abierto);
      b.setAttribute('aria-label', abierto ? 'Cerrar menú' : 'Abrir menú');
      m.classList.toggle('is-open', abierto);
      m.setAttribute('aria-hidden', !abierto);
      root.classList.toggle('menu-abierto', abierto);
      document.body.style.overflow = abierto ? 'hidden' : '';
      if (abierto) nav.classList.remove('nav--hide');
    };
    b.addEventListener('click', () => set(b.getAttribute('aria-expanded') !== 'true'));
    $$('a', m).forEach(a => a.addEventListener('click', () => set(false)));
    addEventListener('keydown', e => { if (e.key === 'Escape') set(false); });
    matchMedia('(min-width:1024px)').addEventListener('change', e => { if (e.matches) set(false); });
  }

  /* ---------- Cursor y botones magnéticos ---------- */
  function cursor() {
    if (!fine || reduce) return;
    const dot = $('#cur-dot'), ring = $('#cur-ring');
    if (!dot || !ring) return;
    root.classList.add('has-cur');
    let x = -100, y = -100, rx = -100, ry = -100;
    addEventListener('pointermove', e => {
      x = e.clientX; y = e.clientY;
      dot.style.transform = 'translate(' + x + 'px,' + y + 'px) translate(-50%,-50%)';
    }, { passive: true });
    document.addEventListener('pointerover', e => {
      ring.classList.toggle('is-btn', !!(e.target.closest && e.target.closest('.btn')));
    });
    loops.push(() => {
      rx += (x - rx) * .18; ry += (y - ry) * .18;
      ring.style.transform = 'translate(' + rx.toFixed(1) + 'px,' + ry.toFixed(1) + 'px) translate(-50%,-50%)';
    });
  }
  function magneticos() {
    if (!fine || reduce) return;
    $$('.btn--mag').forEach(b => {
      b.addEventListener('pointermove', e => {
        const r = b.getBoundingClientRect();
        const dx = (e.clientX - (r.left + r.width / 2)) / (r.width / 2);
        const dy = (e.clientY - (r.top + r.height / 2)) / (r.height / 2);
        b.style.setProperty('--tx', clamp(dx, -1, 1) * 10 + 'px');
        b.style.setProperty('--ty', clamp(dy, -1, 1) * 10 + 'px');
      });
      b.addEventListener('pointerleave', () => { b.style.setProperty('--tx', '0px'); b.style.setProperty('--ty', '0px'); });
    });
  }

  /* ---------- Hero: vapor y brasas (canvas) + parallax ---------- */
  function hero() {
    const sec = $('#inicio'), cv = $('#vapor');
    if (!sec || !cv) return;
    const ctx = cv.getContext('2d');
    if (!ctx) return;
    const movil = innerWidth < 700;
    let W = 0, H = 0, dpr = 1;
    const mouse = { x: -999, y: -999 };
    const resize = () => {
      dpr = Math.min(devicePixelRatio || 1, 1.75);
      W = sec.clientWidth; H = sec.clientHeight;
      cv.width = W * dpr; cv.height = H * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    addEventListener('resize', resize);
    const desk = () => innerWidth >= 1024;
    const nVapor = movil ? 12 : 22, nBr = movil ? 20 : 46;
    const rnd = (a, b) => a + Math.random() * (b - a);
    const nuevoVapor = (ini) => ({
      x: desk() ? rnd(W * .55, W * .95) : rnd(W * .2, W * .8),
      y: ini ? rnd(H * .3, H * .9) : rnd(H * .6, H * .88),
      r: rnd(50, 130), v: rnd(.2, .5), vida: ini ? Math.random() : 0, dur: rnd(500, 900),
      fase: Math.random() * 6.28, der: rnd(.2, .6)
    });
    const nuevaBrasa = (ini) => ({
      x: rnd(0, W), y: ini ? rnd(0, H) : H + rnd(0, 40), s: rnd(1, 2.6), v: rnd(.6, 1.6),
      fase: Math.random() * 6.28, bal: rnd(.2, .7), f: rnd(.02, .06), t: Math.random()
    });
    const vapor = Array.from({ length: nVapor }, () => nuevoVapor(true));
    const brasas = Array.from({ length: nBr }, () => nuevaBrasa(true));
    let visible = true, tab = true;
    new IntersectionObserver(es => { visible = es[0].isIntersecting; }).observe(sec);
    document.addEventListener('visibilitychange', () => { tab = !document.hidden; });

    // parallax por puntero
    const par = { x: 0, y: 0, tx: 0, ty: 0 };
    if (fine && !reduce) {
      sec.addEventListener('pointermove', e => {
        const r = sec.getBoundingClientRect();
        par.tx = ((e.clientX - r.left) / r.width - .5) * 2;
        par.ty = ((e.clientY - r.top) / r.height - .5) * 2;
        mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top;
      }, { passive: true });
      sec.addEventListener('pointerleave', () => { par.tx = 0; par.ty = 0; mouse.x = mouse.y = -999; });
    }
    const dibujar = (t, dt) => {
      ctx.clearRect(0, 0, W, H);
      for (const p of vapor) {
        p.vida += dt / p.dur; p.y -= p.v * dt; p.x += Math.sin(t / 1800 + p.fase) * p.der * .5 * dt;
        if (p.vida >= 1) Object.assign(p, nuevoVapor(false));
        const r = p.r * (.5 + p.vida * .9), a = Math.sin(p.vida * Math.PI);
        const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r);
        g.addColorStop(0, 'rgba(255,236,205,' + (.10 * a).toFixed(3) + ')'); g.addColorStop(1, 'rgba(255,236,205,0)');
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, 6.283); ctx.fill();
      }
      for (const b of brasas) {
        b.y -= b.v * dt; b.x += Math.sin(t / 700 + b.fase) * b.bal * dt; b.t += b.f * dt * .2;
        if (fine) {
          const dx = b.x - mouse.x, dy = b.y - mouse.y, d = Math.hypot(dx, dy);
          if (d < 120 && d > 0) { const f = (1 - d / 120) * 2.2 * dt; b.x += dx / d * f; b.y += dy / d * f; }
        }
        if (b.y < -10) Object.assign(b, nuevaBrasa(false));
        const k = clamp(1 - b.y / H);
        const fl = .5 + .5 * Math.sin(t / 120 + b.fase);
        const col = k < .5 ? '255,180,74' : '229,72,27';
        ctx.fillStyle = 'rgba(' + col + ',' + (.18 * fl * (1 - k * .6)).toFixed(3) + ')';
        ctx.beginPath(); ctx.arc(b.x, b.y, b.s * 3, 0, 6.283); ctx.fill();
        ctx.fillStyle = 'rgba(' + col + ',' + ((.5 + fl * .5) * (1 - k * .7)).toFixed(3) + ')';
        ctx.beginPath(); ctx.arc(b.x, b.y, b.s, 0, 6.283); ctx.fill();
      }
    };
    if (reduce) { for (let i = 0; i < 40; i++) dibujar(i * 16, 1); return; }
    loops.push((t, dt) => {
      if (!visible || !tab) return;
      dibujar(t, dt);
      par.x += (par.tx - par.x) * .06; par.y += (par.ty - par.y) * .06;
      sec.style.setProperty('--mx', par.x.toFixed(3));
      sec.style.setProperty('--my', par.y.toFixed(3));
    });
    // palabra gigante con el scroll
    tasks.push(() => {
      const p = clamp(scrollY / Math.max(1, sec.offsetHeight));
      sec.style.setProperty('--sx', (-6 + 12 * p).toFixed(2));
    });
  }

  /* ---------- Manifiesto: palabras que se iluminan ---------- */
  function manifiesto() {
    const p = $('#manifiesto'), cont = $('#nos-scroll');
    if (!p || !cont || reduce) return;
    const palabras = p.textContent.trim().split(/\s+/);
    p.textContent = '';
    const spans = palabras.map((w, i) => {
      const s = document.createElement('span'); s.className = 'mw'; s.textContent = w; s.style.opacity = .18;
      p.appendChild(s); if (i < palabras.length - 1) p.appendChild(document.createTextNode(' '));
      return s;
    });
    const n = spans.length; const cache = new Array(n).fill(-1);
    tasks.push(() => {
      const lit = prog(cont) * 1.15 * n;
      spans.forEach((s, i) => {
        const o = +(.18 + .82 * clamp(lit - i)).toFixed(2);
        if (o !== cache[i]) { cache[i] = o; s.style.opacity = o; }
      });
    });
    // respaldo: si por algún motivo nada se enciende, todo visible tras 8 s sin scroll no es necesario;
    // el progreso se recalcula en cada scroll/resize.
  }

  /* ---------- Carta: scroll horizontal fijado ---------- */
  function carta() {
    const wrap = $('#carta-wrap'), track = $('#track'), prog$ = $('#carta-prog');
    if (!wrap || !track) return;
    const paneles = $$('.panel', track);
    let pin = false, dist = 0;
    const medir = () => {
      const quiere = innerWidth >= 1024 && !reduce;
      if (quiere !== pin) {
        pin = quiere; wrap.classList.toggle('is-pin', pin);
        if (!pin) { wrap.style.height = ''; track.style.transform = ''; paneles.forEach(p => p.style.removeProperty('--ix')); }
      }
      if (pin) {
        dist = Math.max(0, track.scrollWidth - innerWidth);
        wrap.style.height = (dist + innerHeight) + 'px';
      }
      markDirty();
    };
    medir();
    addEventListener('resize', medir);
    addEventListener('load', medir);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(medir);
    tasks.push(() => {
      if (!pin) return;
      const p = prog(wrap);
      track.style.transform = 'translate3d(' + (-p * dist).toFixed(1) + 'px,0,0)';
      if (prog$) prog$.style.setProperty('--p', p.toFixed(3));
      paneles.forEach(pn => {
        const r = pn.getBoundingClientRect();
        const off = (r.left + r.width / 2 - innerWidth / 2) / innerWidth;
        pn.style.setProperty('--ix', clamp(-off * 8, -8, 8).toFixed(2) + '%');
      });
    });
    // inclinación 3D
    if (fine && !reduce) {
      $$('.tilt').forEach(t => {
        t.addEventListener('pointermove', e => {
          const r = t.getBoundingClientRect();
          const x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
          t.style.setProperty('--ry', (x * 16).toFixed(2) + 'deg');
          t.style.setProperty('--rx', (-y * 16).toFixed(2) + 'deg');
        });
        t.addEventListener('pointerleave', () => { t.style.setProperty('--rx', '0deg'); t.style.setProperty('--ry', '0deg'); });
      });
    }
  }

  /* ---------- Imagen que se abre ---------- */
  function abre() {
    const sec = $('#hoy'), st = $('#abre-sticky');
    if (!sec || !st || reduce) return;
    sec.classList.add('is-live');
    tasks.push(() => {
      const e = ease(clamp(prog(sec) * 1.3));
      st.style.setProperty('--e', e.toFixed(4));
    });
  }

  /* ---------- Ritual (scrub) ---------- */
  function ritual() {
    const sec = $('#ritual');
    if (!sec || reduce) return;
    const cons = $('#r-cons'), taco = $('#r-taco'), vapor = $('#r-vapor'), vaso = $('#r-vaso');
    const ondas = $$('.onda'), pasos = $$('.paso'), puntos = $$('.pasos__riel i');
    if (!cons || !taco) return;
    sec.classList.add('is-live');
    let act = -1;
    tasks.push(() => {
      const p = prog(sec);
      const s = .55 + .45 * ease(clamp(p / .25));
      cons.style.transform = 'scale(' + s.toFixed(3) + ')';
      const e1 = ease(clamp((p - .25) / .3)), e2 = ease(clamp((p - .55) / .2));
      taco.style.opacity = e1.toFixed(3);
      taco.style.transform = 'translate(' + (-120 * (1 - e1)).toFixed(1) + 'px,' + (-70 * (1 - e1) + 50 * e2).toFixed(1) + 'px) rotate(' + (20 * (1 - e1) - 8 * e2).toFixed(1) + 'deg)';
      const t3 = clamp((p - .6) / .35);
      ondas.forEach((o, i) => {
        const l = t3 > 0 ? clamp(t3 * 1.7 - i * .3) : 0;
        o.style.transform = 'scale(' + (1 + l * 3.2).toFixed(2) + ')';
        o.style.opacity = l > 0 && l < 1 ? ((1 - l) * .8).toFixed(2) : 0;
      });
      if (vapor) vapor.style.opacity = (.15 + .85 * p).toFixed(2);
      if (vaso) { const o = clamp((p - .75) / .2); vaso.style.opacity = o.toFixed(2); vaso.style.transform = 'translateY(' + ((1 - o) * 30).toFixed(1) + 'px)'; }
      const a = Math.min(3, Math.floor(p * 4));
      if (a !== act) {
        act = a;
        pasos.forEach((el, i) => el.classList.toggle('is-act', i === a));
        puntos.forEach((el, i) => el.classList.toggle('on', i <= a));
      }
    });
  }

  /* ---------- Horario ---------- */
  function horario() {
    const sec = $('#horario');
    if (!sec) return;
    // dígitos que ruedan
    let k = 0;
    $$('.dig').forEach(d => {
      const n = +d.dataset.d;
      const col = document.createElement('span'); col.className = 'dig__col';
      col.style.setProperty('--n', n); col.style.setProperty('--k', k++);
      for (let i = 0; i <= n; i++) { const s = document.createElement('span'); s.textContent = i; col.appendChild(s); }
      d.textContent = ''; d.appendChild(col);
    });
    // sol sobre el arco
    const arco = $('#arco-p'), sol = $('#sol');
    const L = arco && arco.getTotalLength ? arco.getTotalLength() : 0;
    tasks.push(() => {
      const r = sec.getBoundingClientRect();
      const p = clamp((innerHeight - r.top) / (innerHeight + r.height));
      sec.style.setProperty('--k', p.toFixed(3));
      if (L && sol) {
        const pt = arco.getPointAtLength(L * p);
        sol.setAttribute('transform', 'translate(' + pt.x.toFixed(1) + ' ' + pt.y.toFixed(1) + ')');
      }
    });
    // estado en vivo (hora del visitante)
    const chip = $('#estado'), txt = $('#estado-txt');
    const actualizar = () => {
      const d = new Date(), m = d.getHours() * 60 + d.getMinutes();
      const abierto = m >= 450 && m < 870;
      if (!chip || !txt) return;
      chip.classList.toggle('is-cerrado', !abierto);
      txt.textContent = abierto ? 'Estamos en horario · cierra a las 2:30 p.m.' : 'Fuera de horario · te esperamos desde las 7:30 a.m.';
    };
    actualizar(); setInterval(actualizar, 60000);
  }

  /* ---------- Bebidas ---------- */
  function bebidas() {
    const cont = $('#burbujas');
    if (cont && !reduce) {
      const n = innerWidth < 700 ? 8 : 14;
      for (let i = 0; i < n; i++) {
        const b = document.createElement('i'), s = 6 + Math.random() * 16;
        b.style.cssText = 'left:' + (Math.random() * 100).toFixed(1) + '%;width:' + s.toFixed(0) + 'px;height:' + s.toFixed(0) + 'px;--t:' + (9 + Math.random() * 9).toFixed(1) + 's;--dl:-' + (Math.random() * 14).toFixed(1) + 's';
        cont.appendChild(b);
      }
    }
    const figs = $$('.beb');
    const sec = $('#bebidas');
    if (!figs.length || !sec || reduce) return;
    tasks.push(() => {
      if (innerWidth < 1024) { figs.forEach(f => f.style.removeProperty('--py')); return; }
      const r = sec.getBoundingClientRect();
      const p = clamp((innerHeight - r.top) / (innerHeight + r.height));
      figs.forEach(f => f.style.setProperty('--py', (+f.dataset.par * (p - .5) * 2).toFixed(1) + 'px'));
    });
  }

  /* ---------- Cinta ---------- */
  function cinta() {
    if (reduce) return;
    const carriles = $$('[data-carril]');
    const montar = () => {
      carriles.forEach(c => {
        const set = $('.carril__set', c);
        if (!set) return;
        $$('.clon', c).forEach(x => x.remove());
        const w = set.getBoundingClientRect().width || 1;
        const n = Math.max(1, Math.ceil(innerWidth * 1.3 / w));
        for (let i = 0; i < 2 * n - 1; i++) {
          const cl = set.cloneNode(true); cl.classList.add('clon'); cl.setAttribute('aria-hidden', 'true');
          $$('img', cl).forEach(im => { im.alt = ''; im.addEventListener('error', () => im.classList.add('is-broken')); });
          c.appendChild(cl);
        }
        c.classList.add('is-loop');
      });
    };
    montar();
    addEventListener('load', () => setTimeout(montar, 100), { once: true });
  }

  /* ---------- Pedido / ticket ---------- */
  const ITEMS = {
    tacos_blandos: 'Tacos de barbacoa blandos', tacos_medios: 'Tacos de barbacoa medios', tacos_dorados: 'Tacos de barbacoa dorados',
    consome: 'Consomé', quesabirria: 'Quesabirria', volteadas: 'Volteadas',
    refresco_coca: 'Coca-Cola', refresco_sidral: 'Sidral Mundet', refresco_fanta: 'Fanta', refresco_sprite: 'Sprite',
    agua: 'Agua fresca de litro',
    jericaya: 'Jericaya', arroz: 'Arroz con leche', chocoflan: 'Chocoflán'
  };
  const cant = Object.fromEntries(Object.keys(ITEMS).map(k => [k, 0]));
  function pedido() {
    const ul = $('#ticket-lineas'), tot = $('#ticket-total'), tk = $('#ticket'), sello = $('#sello');
    const aviso = $('#aviso-pedido'), btn = $('#enviar-pedido');
    if (!ul || !tot) return;
    const lis = {};
    let totalPrev = 0;
    const escribir = (el, texto) => {
      if (reduce) { el.textContent = texto; return; }
      el.textContent = ''; let i = 0;
      const t = setInterval(() => { el.textContent = texto.slice(0, ++i); if (i >= texto.length) clearInterval(t); }, 22);
    };
    const render = () => {
      let total = 0;
      Object.keys(ITEMS).forEach(id => {
        const n = cant[id]; total += n;
        const fila = $('.fila[data-id="' + id + '"] output');
        if (fila) fila.textContent = n;
        if (n > 0) {
          if (!lis[id]) {
            const li = document.createElement('li');
            const a = document.createElement('span'), b = document.createElement('span');
            li.appendChild(a); li.appendChild(b); ul.appendChild(li); lis[id] = { li, a, b };
            escribir(a, ITEMS[id]);
          }
          lis[id].b.textContent = '× ' + n;
        } else if (lis[id]) { lis[id].li.remove(); delete lis[id]; }
      });
      tk.classList.toggle('has-items', total > 0);
      sello.classList.toggle('is-on', total > 0);
      btn && btn.classList.toggle('is-off', total === 0);
      if (total > 0 && aviso) aviso.classList.remove('is-on');
      tween(totalPrev, total, 450, v => { tot.textContent = Math.round(v); });
      totalPrev = total;
    };
    $$('.fila').forEach(f => {
      const id = f.dataset.id;
      $('[data-mas]', f).addEventListener('click', () => { cant[id] = Math.min(99, cant[id] + 1); render(); });
      $('[data-menos]', f).addEventListener('click', () => { cant[id] = Math.max(0, cant[id] - 1); render(); });
    });
    // tipo de taco (blandos / medios / dorados) en la tarjeta de la carta
    const ops = $$('.tipo__op');
    ops.forEach(o => o.addEventListener('click', () => {
      ops.forEach(x => { const on = x === o; x.classList.toggle('is-on', on); x.setAttribute('aria-pressed', on); });
    }));
    $$('[data-add]').forEach(b => b.addEventListener('click', () => {
      let id = b.dataset.add;
      if (id === 'tacos') { const on = $('.tipo__op.is-on'); id = 'tacos_' + (on ? on.dataset.tipo : 'blandos'); }
      cant[id] = Math.min(99, cant[id] + 1); render();
      b.classList.remove('is-pop'); void b.offsetWidth; b.classList.add('is-pop');
    }));
    if (btn) btn.addEventListener('click', () => {
      const total = Object.values(cant).reduce((a, b) => a + b, 0);
      if (total === 0) { if (aviso) aviso.classList.add('is-on'); return; }
      const lineas = Object.keys(ITEMS).filter(k => cant[k] > 0).map(k => '• ' + cant[k] + ' × ' + ITEMS[k]).join('\n');
      const nombre = ($('#p-nombre').value || '').trim(), nota = ($('#p-nota').value || '').trim();
      abrirWhatsApp('Hola, Las 2 Marías 👋\nQuiero hacer un pedido:\n' + lineas + '\n\nNombre: ' + (nombre || '—') + '\nNota: ' + (nota || '—') + '\n¿Me confirman, por favor?');
    });
    render();
  }

  /* ---------- Formulario de contacto ---------- */
  function formulario() {
    const f = $('#form');
    if (!f) return;
    f.addEventListener('submit', e => {
      e.preventDefault();
      const nom = $('#f-nombre'), ant = $('#f-antojo'), hora = $('#f-hora');
      let ok = true;
      const err = (inp, id, msg) => { $('#' + id).textContent = msg; inp.setAttribute('aria-invalid', !!msg); if (msg) ok = false; };
      err(nom, 'e-nombre', nom.value.trim() ? '' : 'Dinos tu nombre para saber a quién servirle.');
      err(ant, 'e-antojo', ant.value.trim() ? '' : 'Cuéntanos qué se te antoja.');
      if (!ok) { (nom.value.trim() ? ant : nom).focus(); return; }
      abrirWhatsApp('Hola, Las 2 Marías 👋\nNombre: ' + nom.value.trim() + '\nMe se antoja: ' + ant.value.trim() + '\nPaso: ' + hora.value);
    });
    $$('#form input,#form textarea').forEach(i => i.addEventListener('input', () => {
      const m = $('#e-' + i.id.replace('f-', '')); if (m) m.textContent = '';
    }));
  }

  /* ---------- Cierre: relleno por scroll ---------- */
  function cierre() {
    const g = $('#h-cierre'), w = $('#wordmark');
    if (reduce) return;
    tasks.push(() => {
      if (g) {
        const r = g.getBoundingClientRect();
        const p = clamp((innerHeight * .95 - r.top) / (innerHeight * .6));
        g.style.setProperty('--p', (p * 100).toFixed(1) + '%');
      }
      if (w) {
        const r = w.getBoundingClientRect();
        const p = clamp((innerHeight - r.top) / (innerHeight * .5));
        w.style.setProperty('--w', (p * 100).toFixed(1) + '%');
      }
    });
  }

  /* ---------- Arranque ---------- */
  safe(cargador);
  safe(imagenes);
  safe(split);
  safe(revelado);
  safe(navegacion);
  safe(whatsapp);
  safe(cursor);
  safe(magneticos);
  safe(hero);
  safe(manifiesto);
  safe(carta);
  safe(abre);
  safe(ritual);
  safe(horario);
  safe(bebidas);
  safe(cinta);
  safe(pedido);
  safe(formulario);
  safe(cierre);
  requestAnimationFrame(frame);
  addEventListener('load', markDirty);
})();
