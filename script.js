/* Shri Kalyaneshwar Mandir — languages, voice, animation, interactions */
(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const root = document.documentElement;
  root.classList.remove('no-js');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover:hover) and (pointer:fine)').matches;
  const store = {
    get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* ignore */ } }
  };
  const I = window.I18N || { en: {}, mr: {}, titles: {} };
  const DICT = { en: I.en, mr: I.mr };
  let lang = 'hi';

  /* ===== toast ===== */
  const toastEl = document.createElement('div');
  toastEl.className = 'toast'; toastEl.setAttribute('role', 'status');
  document.body.appendChild(toastEl);
  let toastT;
  const toast = (key) => {
    toastEl.textContent = t(key);
    toastEl.classList.add('show');
    clearTimeout(toastT); toastT = setTimeout(() => toastEl.classList.remove('show'), 4200);
  };

  /* =====================================================
     1. LANGUAGE  (Hindi = HTML, English / Marathi = dictionaries)
     ===================================================== */
  const i18nNodes = $$('[data-i18n]');
  const phNodes = $$('[data-i18n-ph]');
  i18nNodes.forEach(n => { n.dataset.hi = n.textContent.trim().replace(/\s+/g, ' '); });
  phNodes.forEach(n => { n.dataset.hi = n.getAttribute('placeholder') || ''; });
  const t = key => {
    if (lang !== 'hi' && DICT[lang] && DICT[lang][key] != null) return DICT[lang][key];
    const n = $('[data-i18n="' + key + '"]');
    return n ? n.dataset.hi : key;
  };

  function splitWords() {
    if (reduce) return;
    let i = 0;
    $$('.hsplit [data-i18n]').forEach(el => {
      const words = el.textContent.trim().split(/\s+/);
      el.textContent = '';
      words.forEach(w => {
        const s = document.createElement('span'); s.className = 'w';
        const k = document.createElement('i'); k.textContent = w; k.style.setProperty('--i', i++);
        s.appendChild(k); el.appendChild(s); el.appendChild(document.createTextNode(' '));
      });
    });
  }

  function setLang(l, silent) {
    lang = l;
    root.lang = l;
    const d = DICT[l];
    i18nNodes.forEach(n => {
      const v = d && d[n.dataset.i18n] != null ? d[n.dataset.i18n] : n.dataset.hi;
      n.textContent = v;
    });
    phNodes.forEach(n => {
      const v = d && d[n.dataset.i18nPh] != null ? d[n.dataset.i18nPh] : n.dataset.hi;
      n.setAttribute('placeholder', v);
    });
    if (I.titles && I.titles[l]) document.title = I.titles[l];
    $$('.lang button').forEach(b => b.classList.toggle('on', b.dataset.lang === l));
    splitWords();
    store.set('kalyaneshwar-lang', l);
    if (!silent) stopReading();
  }
  $$('.lang button').forEach(b => b.addEventListener('click', () => setLang(b.dataset.lang)));
  const saved = store.get('kalyaneshwar-lang');
  if (saved === 'en' || saved === 'mr') setLang(saved, true); else splitWords();

  /* =====================================================
     2. HEADER / PROGRESS / TO-TOP / MENU
     ===================================================== */
  const header = $('#header'), progress = $('#progress'), toTop = $('#toTop');
  function chrome() {
    const y = window.scrollY, max = root.scrollHeight - innerHeight;
    header.classList.toggle('scrolled', y > 60);
    progress.style.transform = 'scaleX(' + (max > 0 ? Math.min(y / max, 1) : 0) + ')';
    toTop.classList.toggle('show', y > 900);
  }
  toTop.addEventListener('click', () => scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' }));
  const burger = $('#burger');
  const setMenu = open => { document.body.classList.toggle('menu-open', open); burger.setAttribute('aria-expanded', open); };
  burger.addEventListener('click', () => setMenu(!document.body.classList.contains('menu-open')));
  $$('#menu a').forEach(a => a.addEventListener('click', () => setMenu(false)));
  addEventListener('keydown', e => { if (e.key === 'Escape') setMenu(false); });

  /* =====================================================
     3. HERO PARALLAX + PETALS
     ===================================================== */
  const hero = $('#home'), layers = $$('.ly'), heroIn = $('.hero-in');
  let mx = 0, my = 0, tx = 0, ty = 0, sy = 0, raf = 0;
  function frame() {
    raf = 0;
    mx += (tx - mx) * .08; my += (ty - my) * .08;
    layers.forEach(el => {
      const d = parseFloat(el.dataset.d || 0);
      el.style.transform = 'translate(' + (mx * d * 30).toFixed(1) + 'px,' + (sy * (1 - d) * .42 + my * d * 12).toFixed(1) + 'px)';
    });
    if (heroIn && sy < innerHeight * 1.2) {
      heroIn.style.transform = 'translateY(' + (sy * .22).toFixed(1) + 'px)';
      heroIn.style.opacity = Math.max(0, 1 - sy / (innerHeight * .75)).toFixed(2);
    }
    if (Math.abs(tx - mx) > .002 || Math.abs(ty - my) > .002) raf = requestAnimationFrame(frame);
  }
  const kick = () => { if (!raf) raf = requestAnimationFrame(frame); };
  addEventListener('scroll', () => { sy = Math.min(window.scrollY, innerHeight * 1.3); chrome(); kick(); }, { passive: true });
  chrome();
  if (!reduce && fine && hero) hero.addEventListener('pointermove', e => {
    tx = (e.clientX / innerWidth - .5) * 2; ty = (e.clientY / innerHeight - .5) * 2; kick();
  });
  kick();

  (function petals() {
    const c = $('#petals');
    if (!c || reduce) return;
    const ctx = c.getContext('2d');
    let W = 0, H = 0, run = false, ps = [];
    const cols = ['#1f9a6d', '#3fb984', '#0f7f5b', '#f0b94a', '#ffffff'];
    const size = () => {
      const dpr = Math.min(devicePixelRatio || 1, 2);
      W = c.clientWidth; H = c.clientHeight;
      c.width = W * dpr; c.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    const make = fresh => ({
      x: Math.random() * W, y: fresh ? -20 : Math.random() * H, r: 4 + Math.random() * 7,
      vy: .35 + Math.random() * .8, vx: -.2 + Math.random() * .5, rot: Math.random() * 6.28, vr: (Math.random() - .5) * .04,
      ph: Math.random() * 6.28, col: cols[(Math.random() * cols.length) | 0], a: .55 + Math.random() * .4
    });
    function loop() {
      if (!run) return;
      ctx.clearRect(0, 0, W, H);
      ps.forEach((p, i) => {
        p.y += p.vy; p.ph += .02; p.x += p.vx + Math.sin(p.ph) * .6; p.rot += p.vr;
        if (p.y > H + 20 || p.x > W + 30 || p.x < -30) ps[i] = make(true);
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.globalAlpha = p.a; ctx.fillStyle = p.col;
        // three-lobed bilva leaf
        for (let k = -1; k < 2; k++) {
          ctx.save(); ctx.rotate(k * .95); ctx.beginPath(); ctx.moveTo(0, 0);
          ctx.quadraticCurveTo(p.r * .75, -p.r * .9, 0, -p.r * 1.9); ctx.quadraticCurveTo(-p.r * .75, -p.r * .9, 0, 0);
          ctx.fill(); ctx.restore();
        }
        ctx.restore();
      });
      requestAnimationFrame(loop);
    }
    size(); addEventListener('resize', size);
    ps = Array.from({ length: innerWidth < 700 ? 16 : 34 }, () => make(false));
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(es => {
        const on = es[0].isIntersecting;
        if (on && !run) { run = true; loop(); } else if (!on) run = false;
      }).observe(hero);
    } else { run = true; loop(); }
  })();

  /* =====================================================
     4. SCROLL REVEAL, STAGGER, COUNTERS
     ===================================================== */
  $$('[data-stagger]').forEach(p => [...p.children].forEach((c, i) => {
    c.classList.add('reveal'); c.style.setProperty('--d', Math.min(i * .09, .5) + 's');
  }));
  function countUp(el) {
    if (el.dataset.done) return; el.dataset.done = 1;
    const target = +el.dataset.count, prefix = el.dataset.prefix || '';
    if (reduce) { el.textContent = prefix + target; return; }
    const t0 = performance.now();
    (function tick(now) {
      const p = Math.min((now - t0) / 1800, 1);
      el.textContent = prefix + Math.round(target * (1 - Math.pow(1 - p, 3)));
      if (p < 1) requestAnimationFrame(tick);
    })(t0);
  }
  const targets = $$('.reveal, .curtain, [data-count]');
  const showEl = el => {
    if (el.hasAttribute('data-count')) return countUp(el);
    el.classList.add('in');
    if (el.classList.contains('reveal') && !el.classList.contains('keep')) {
      // after the entrance finishes, free the transform so hover-tilt works
      setTimeout(() => el.classList.remove('reveal', 'in'), 1500 + (parseFloat(el.style.getPropertyValue('--d')) || 0) * 1000);
    }
  };
  if ('IntersectionObserver' in window) {
    root.classList.add('js-reveal');
    let fired = false;
    const io = new IntersectionObserver(es => {
      fired = true;
      es.forEach(e => { if (e.isIntersecting) { showEl(e.target); io.unobserve(e.target); } });
    }, { threshold: .06, rootMargin: '0px 0px -4% 0px' });
    targets.forEach(el => {
      if (el.classList.contains('curtain')) {   // clipped nodes never intersect: watch the parent instead
        const par = el.parentElement;
        new IntersectionObserver((es, o) => es.forEach(e => { if (e.isIntersecting) { el.classList.add('in'); o.disconnect(); } }), { threshold: .12 }).observe(par);
      } else io.observe(el);
    });
    setTimeout(() => { if (!fired) targets.forEach(showEl); }, 1500);
  } else targets.forEach(showEl);

  /* active nav link */
  const links = $$('#menu a[href^="#"]');
  if ('IntersectionObserver' in window) {
    const nio = new IntersectionObserver(es => es.forEach(e => {
      if (!e.isIntersecting) return;
      const key = e.target.dataset.nav || e.target.id;
      links.forEach(a => a.setAttribute('aria-current', a.getAttribute('href') === '#' + key ? 'true' : 'false'));
    }), { rootMargin: '-45% 0px -50% 0px' });
    $$('main section[id]').forEach(s => nio.observe(s));
  }

  /* =====================================================
     5. TABS  (+ route map reacts to Reach tabs)
     ===================================================== */
  $$('[data-tabs]').forEach(box => {
    const tabs = $$('[role=tab]', box), vertical = box.hasAttribute('data-vertical');
    function select(tab, focus) {
      tabs.forEach(x => {
        const on = x === tab;
        x.setAttribute('aria-selected', on); x.tabIndex = on ? 0 : -1;
        const p = document.getElementById(x.getAttribute('aria-controls'));
        if (p) p.hidden = !on;
      });
      if (focus) tab.focus();
      box.dispatchEvent(new CustomEvent('tabchange', { detail: tab.dataset.mode || '' }));
    }
    tabs.forEach((x, i) => {
      x.addEventListener('click', () => select(x));
      x.addEventListener('keydown', e => {
        const nx = vertical ? ['ArrowDown', 'ArrowRight'] : ['ArrowRight'], pv = vertical ? ['ArrowUp', 'ArrowLeft'] : ['ArrowLeft'];
        if (nx.includes(e.key)) { e.preventDefault(); select(tabs[(i + 1) % tabs.length], true); }
        else if (pv.includes(e.key)) { e.preventDefault(); select(tabs[(i - 1 + tabs.length) % tabs.length], true); }
      });
    });
  });
  const mapCard = $('#mapCard');
  const reachBox = $('#reach [data-tabs]');
  if (mapCard && reachBox) reachBox.addEventListener('tabchange', e => { if (e.detail) mapCard.dataset.mode = e.detail; });

  /* =====================================================
     6. ART (illustrated fallbacks) + real-photo progressive enhance
     ===================================================== */
  let gid = 0;
  const PAL = [['#1d1205', '#8c5812', '#f0b94a'], ['#3a2107', '#b8791c', '#ffe09a'], ['#4b2d0c', '#c7831e', '#ffe29e'], ['#5c380a', '#d99b38', '#ffe9a8'], ['#2d1b09', '#9e6216', '#f3e3b0'], ['#3e260b', '#b45309', '#f0b94a']];
  const rnd = seed => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const bg = (c, id) => `<defs><linearGradient id="g${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c[0]}"/><stop offset=".7" stop-color="${c[1]}"/><stop offset="1" stop-color="${c[2]}"/></linearGradient></defs><rect width="400" height="300" fill="url(#g${id})"/>`;
  const petalsOf = (n, r, rx, ry, cy) => Array.from({ length: n }, (_, i) => `<ellipse rx="${rx}" ry="${ry}" cy="${cy}" transform="rotate(${i * 360 / n})"/>`).join('');
  const ART = {
    hill: (c, id, v) => bg(c, id) + `<circle cx="${v ? 120 : 280}" cy="140" r="78" fill="${c[2]}" opacity=".25"/><circle cx="${v ? 120 : 280}" cy="140" r="44" fill="${c[2]}"/>` +
      `<path d="M0 215 Q100 150 200 200 T400 185 V300H0Z" fill="#052a3b" opacity=".55"/><path d="M0 255 Q120 195 230 238 T400 225 V300H0Z" fill="#021722"/>` +
      `<g fill="#021722"><rect x="150" y="226" width="64" height="10"/><rect x="160" y="206" width="44" height="20"/><path d="M164 206 Q182 150 200 206Z"/><rect x="181" y="146" width="2" height="12"/></g>` +
      `<g fill="${c[2]}" opacity=".9"><circle cx="150" cy="238" r="2"/><circle cx="170" cy="238" r="2"/><circle cx="190" cy="238" r="2"/><circle cx="210" cy="238" r="2"/></g>`,
    ganesh: (c, id, v, g) => bg(c, id) + `<g transform="translate(200 150)" fill="none" stroke="${c[2]}" stroke-opacity=".55"><circle r="125"/><circle r="95" stroke-dasharray="3 7"/><circle r="64"/>${petalsOf(12, 0, 15, 52, -72)}</g>` +
      `<text x="200" y="${g && g.length > 2 ? 182 : 188}" text-anchor="middle" font-family="Noto Sans Devanagari,sans-serif" font-weight="700" font-size="${g && g.length > 2 ? 64 : 104}" fill="${c[2]}">${g || 'गं'}</text>`,
    water: (c, id, v) => bg(c, id) + (v ?
      `<g fill="none" stroke="#fff" stroke-opacity=".55">${[18, 38, 62, 90, 120].map(r => `<ellipse cx="200" cy="170" rx="${r * 1.7}" ry="${r * .7}"/>`).join('')}</g><g fill="#ffb7d5" stroke="#fff" stroke-opacity=".6">${petalsOf(8, 0, 9, 28, -20).replace(/<ellipse/g, '<ellipse transform-origin="0 0"')}</g><g transform="translate(200 170)" fill="#ff7aa8">${petalsOf(8, 0, 9, 28, -22)}</g><circle cx="200" cy="170" r="9" fill="${c[2]}"/>` :
      Array.from({ length: 6 }, (_, i) => `<rect x="${40 + i * 24}" y="${26 + i * 17}" width="${320 - i * 48}" height="${248 - i * 34}" fill="${i % 2 ? '#052a3b' : '#0a4560'}" opacity="${.35 + i * .1}" stroke="${c[2]}" stroke-opacity=".5"/>`).join('') + `<rect x="${40 + 6 * 24 - 2}" y="${26 + 6 * 17 - 2}" width="${320 - 6 * 48 + 4}" height="${248 - 6 * 34 + 4}" fill="${c[2]}" opacity=".85"/>`),
    cow: (c, id) => bg(c, id) + `<circle cx="310" cy="90" r="40" fill="${c[2]}"/><path d="M0 220 Q150 170 400 215 V300H0Z" fill="#14502e" opacity=".85"/><path d="M0 250 Q200 215 400 250 V300H0Z" fill="#0c3a22"/>` +
      `<g fill="#eef5f6"><ellipse cx="190" cy="190" rx="66" ry="34"/><ellipse cx="265" cy="165" rx="24" ry="19"/><rect x="146" y="210" width="12" height="40" rx="4"/><rect x="176" y="214" width="12" height="38" rx="4"/><rect x="212" y="214" width="12" height="38" rx="4"/><rect x="238" y="210" width="12" height="40" rx="4"/></g>` +
      `<g fill="#0a4560"><ellipse cx="170" cy="182" rx="18" ry="12"/><ellipse cx="215" cy="198" rx="14" ry="9"/><ellipse cx="270" cy="172" rx="8" ry="6"/><path d="M252 150 l-6 -14 l12 8z M280 150 l8 -14 l-2 14z" fill="#ffe09a"/></g><path d="M124 180 q-24 10 -22 50" stroke="#eef5f6" stroke-width="6" fill="none" stroke-linecap="round"/>`,
    gada: (c, id) => bg(c, id) + `<circle cx="300" cy="80" r="30" fill="#fff6d6"/><path d="M0 235 Q120 190 220 228 T400 215 V300H0Z" fill="#021722"/>` +
      `<g transform="rotate(-24 200 160)"><rect x="193" y="120" width="14" height="140" rx="6" fill="#ffe09a"/><circle cx="200" cy="96" r="44" fill="#f0b94a"/><circle cx="200" cy="96" r="44" fill="none" stroke="#0c7a5e" stroke-width="5"/>${[0, 60, 120, 180, 240, 300].map(a => `<circle cx="${200 + 44 * Math.cos(a * Math.PI / 180)}" cy="${96 + 44 * Math.sin(a * Math.PI / 180)}" r="6" fill="#0c7a5e"/>`).join('')}</g>` +
      `<text x="200" y="278" text-anchor="middle" font-family="Noto Sans Devanagari,sans-serif" font-weight="700" font-size="22" fill="${c[2]}">जय हनुमान</text>`,
    petals: (c, id, v, g, seed) => { const r = rnd(seed || 7); return bg(c, id) + Array.from({ length: 34 }, () => `<ellipse cx="${r() * 400}" cy="${r() * 300}" rx="${8 + r() * 14}" ry="${5 + r() * 8}" transform="rotate(${r() * 360} 200 150)" fill="${['#f0b94a', '#ff7a1a', '#ff4d6d', '#ffe09a'][(r() * 4) | 0]}" opacity="${.55 + r() * .4}"/>`).join(''); },
    diya: (c, id) => bg(['#03202d', '#07404f', '#0f6f80'], id) + [70, 135, 200, 265, 330].map((x, i) => `<g transform="translate(${x} ${200 - (i % 2) * 14})"><circle cy="-22" r="34" fill="#f0b94a" opacity=".22"/><path d="M-26 0 Q0 28 26 0 Z" fill="#c2410c"/><path d="M0 -8 Q-10 -24 0 -42 Q10 -24 0 -8Z" fill="#ffe09a" class="lamp" style="animation-delay:${i * .3}s"/></g>`).join('') + `<rect y="232" width="400" height="68" fill="#021722"/>`,
    wheel: (c, id) => bg(c, id) + `<path d="M0 230 Q200 200 400 232 V300H0Z" fill="#021722"/><g transform="translate(200 180)"><circle r="78" fill="none" stroke="#ffe09a" stroke-width="10"/><circle r="12" fill="#ffe09a"/>${[0, 30, 60, 90, 120, 150].map(a => `<line x1="0" y1="-70" x2="0" y2="70" stroke="#ffe09a" stroke-width="5" transform="rotate(${a})"/>`).join('')}</g><path d="M60 258 H340" stroke="#f0b94a" stroke-width="6"/>`,
    flags: (c, id) => bg(c, id) + [0, 1].map(k => `<path d="M-10 ${70 + k * 70} Q200 ${150 + k * 70} 410 ${70 + k * 70}" fill="none" stroke="#fff" stroke-opacity=".7"/>` + Array.from({ length: 9 }, (_, i) => { const x = 20 + i * 44, y = (70 + k * 70) + Math.sin((x / 400) * Math.PI) * 40 + 4; return `<path class="flag" d="M${x} ${y} l20 0 l-10 26z" fill="${['#f0b94a', '#0c7a5e', '#1f8a8c', '#ffffff'][(i + k) % 4]}"/>`; }).join('')).join(''),
    thali: (c, id) => bg(c, id) + `<circle cx="200" cy="150" r="118" fill="#e8e8f0"/><circle cx="200" cy="150" r="104" fill="#eef5f6" stroke="#f0b94a" stroke-width="3"/>${[[200, 90, '#0c7a5e'], [152, 130, '#f0b94a'], [248, 130, '#8bc34a'], [166, 190, '#1f8a8c'], [236, 190, '#ffe09a']].map(([x, y, f]) => `<circle cx="${x}" cy="${y}" r="26" fill="${f}"/><circle cx="${x}" cy="${y}" r="26" fill="none" stroke="#fff" stroke-opacity=".6" stroke-width="3"/>`).join('')}<circle cx="200" cy="150" r="18" fill="#fff" stroke="#f0b94a" stroke-width="3"/>`,
    lotus: (c, id) => bg(['#03202d', '#0b5d7a', '#1f8a8c'], id) + `<circle cx="200" cy="120" r="70" fill="#ffe09a" opacity=".18"/><ellipse cx="200" cy="248" rx="150" ry="30" fill="#2e86ab" opacity=".55"/><g transform="translate(200 220)">${[-60, -30, 0, 30, 60].map(a => `<path d="M0 0 Q-26 -50 0 -100 Q26 -50 0 0Z" fill="#ff7aa8" stroke="#fff" stroke-opacity=".6" transform="rotate(${a})"/>`).join('')}</g>`,
    book: (c, id) => bg(c, id) + `<g transform="translate(200 160)"><path d="M0 -50 Q-60 -72 -120 -46 V64 Q-60 40 0 66Z" fill="#eef5f6"/><path d="M0 -50 Q60 -72 120 -46 V64 Q60 40 0 66Z" fill="#ffe9bf"/><path d="M0 -50 V66" stroke="#c2410c" stroke-width="4"/>${[-30, -12, 6].map(y => `<path d="M-100 ${y} Q-55 ${y - 12} -14 ${y}" stroke="#a78bfa" fill="none"/><path d="M100 ${y} Q55 ${y - 12} 14 ${y}" stroke="#a78bfa" fill="none"/>`).join('')}</g><circle cx="200" cy="64" r="34" fill="#f0b94a" opacity=".3"/>`
  };
  const KEY = [
    [/kal-main/, ['ganesh', 1, 'ॐ']], [/kal-see1/, ['ganesh', 1, 'ॐ']], [/kal-see2/, ['water', 0]], [/kal-see3/, ['petals', 0]], [/kal-see4/, ['diya', 0]], [/kal-see5/, ['hill', 1]],
    [/kal-do1/, ['wheel', 0]], [/kal-do2/, ['ganesh', 0, 'सो']], [/kal-do3/, ['water', 1]], [/kal-do4/, ['diya', 0]], [/kal-do5/, ['thali', 0]], [/kal-do6/, ['flags', 0]],
    [/kal-fest1/, ['diya', 0]], [/kal-fest2/, ['petals', 0]], [/kal-fest3/, ['lotus', 0]], [/kal-fest4/, ['thali', 0]],
    [/kal-g1/, ['ganesh', 1, 'ॐ']], [/kal-g2/, ['cow', 0]], [/kal-g3/, ['petals', 0]], [/kal-g4/, ['diya', 0]], [/kal-g5/, ['water', 0]], [/kal-g6/, ['hill', 1]],
    [/temple_img/, ['hill', 0]], [/ganpati_img/, ['ganesh', 0, 'गं']], [/Bavdi/, ['water', 0]], [/\/about\/3\./, ['water', 1]], [/goshala/, ['cow', 0]], [/hanuman_temple/, ['gada', 0]],
    [/what_do1/, ['ganesh', 0, 'गं']], [/what_do2/, ['ganesh', 1, '११']], [/what_do3/, ['hill', 1]], [/what_do4/, ['ganesh', 1, 'ॐ']], [/what_do5/, ['lotus', 0]], [/what_do6/, ['thali', 0]], [/what_do7/, ['water', 0]], [/what_do8/, ['petals', 0]],
    [/Vasant/, ['petals', 0]], [/Dindi/, ['flags', 0]], [/Shankar/, ['wheel', 0]], [/Bhagwat/, ['book', 0]], [/kartik/, ['diya', 0]],
    [/fac_img1\./, ['diya', 0]], [/fac_img8/, ['flags', 0]], [/fac_img2/, ['hill', 1]], [/fac_img10/, ['hill', 0]], [/map\.webp/, ['hill', 1]],
    [/blog\/img1/, ['hill', 0]], [/blog\/img2/, ['ganesh', 0, 'गं']], [/blog\/img3/, ['petals', 0]], [/blog\/img4/, ['diya', 0]], [/blog\/img5/, ['lotus', 0]], [/blog\/img6/, ['water', 1]]
  ];
  let artN = 0;
  function artFor(el, name, g) {
    const hit = KEY.find(k => k[0].test(name)); const m = hit ? hit[1] : ['hill', 0];
    const n = ++artN, id = ++gid, c = PAL[(n * 3 + (name.length || 1)) % PAL.length];
    const svg = ART[m[0]](c, id, m[1], m[2], n * 97 + 13);
    const span = document.createElement('span'); span.className = 'art'; span.setAttribute('aria-hidden', 'true');
    span.innerHTML = `<svg viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg">${svg}</svg>`;
    span.firstChild.style.setProperty('--kd', (-(n % 7) * 2) + 's');
    el.insertBefore(span, el.firstChild);
  }
  $$('.media, .g-item').forEach(el => {
    const img = $('img', el);
    artFor(el, img ? img.getAttribute('src') : (el.dataset.art || ''));
    if (img) {
      const ok = () => { if (img.naturalWidth > 0) el.classList.add('has-img'); };
      img.addEventListener('load', ok);
      img.addEventListener('error', () => el.classList.remove('has-img'));
      if (img.complete) ok();
    }
  });

  /* =====================================================
     7. STORY (pinned stage), CAROUSEL, TILT
     ===================================================== */
  const steps = $$('.step'), stageArts = $$('.stage-art'), stN = $('#stN'), stBar = $('#stBar');
  if (steps.length && 'IntersectionObserver' in window) {
    const sio = new IntersectionObserver(es => es.forEach(e => {
      if (!e.isIntersecting) return;
      const i = +e.target.dataset.i;
      steps.forEach((s, k) => s.classList.toggle('on', k === i));
      stageArts.forEach((a, k) => a.classList.toggle('on', k === i));
      if (stN) stN.textContent = String(i + 1).padStart(2, '0');
      if (stBar) stBar.style.transform = 'translateY(' + (i * 100) + '%)';
    }), { rootMargin: '-42% 0px -42% 0px' });
    steps.forEach(s => sio.observe(s));
  } else { steps.forEach(s => s.classList.add('on')); stageArts[0] && stageArts[0].classList.add('on'); }

  const car = $('#doCar');
  if (car) {
    const by = d => { const card = car.firstElementChild; car.scrollBy({ left: d * ((card ? card.offsetWidth : 300) + 22), behavior: reduce ? 'auto' : 'smooth' }); };
    $('#carPrev').addEventListener('click', () => by(-1));
    $('#carNext').addEventListener('click', () => by(1));
    car.addEventListener('keydown', e => { if (e.key === 'ArrowRight') by(1); if (e.key === 'ArrowLeft') by(-1); });
  }

  if (fine && !reduce) {
    $$('.vcard,.fcard,.dcard,.tcard,.why-item,.stat,.c-card').forEach(el => {
      el.classList.add('tilt');
      el.addEventListener('pointermove', e => {
        if (el.classList.contains('reveal')) return;
        const r = el.getBoundingClientRect(), px = (e.clientX - r.left) / r.width - .5, py = (e.clientY - r.top) / r.height - .5;
        el.style.transform = `perspective(800px) rotateX(${(-py * 7).toFixed(2)}deg) rotateY(${(px * 9).toFixed(2)}deg) translateY(-6px)`;
      });
      el.addEventListener('pointerleave', () => { if (!el.classList.contains('reveal')) el.style.transform = ''; });
    });
  }

  /* =====================================================
     8. LIGHTBOX  (clones whatever the tile shows)
     ===================================================== */
  const items = $$('#galGrid .g-item');
  if (items.length) {
    const lb = document.createElement('div');
    lb.className = 'lightbox'; lb.setAttribute('role', 'dialog'); lb.setAttribute('aria-modal', 'true');
    lb.innerHTML = '<button class="lb-btn lb-close" aria-label="Close">✕</button><button class="lb-btn lb-prev" aria-label="Previous">❮</button><div class="lb-stage"></div><button class="lb-btn lb-next" aria-label="Next">❯</button><div class="lb-count"></div>';
    document.body.appendChild(lb);
    const stage = $('.lb-stage', lb), count = $('.lb-count', lb);
    let cur = 0, last = null;
    const show = i => {
      cur = (i + items.length) % items.length;
      const it = items[cur]; stage.innerHTML = '';
      const a = $('.art', it); if (a) stage.appendChild(a.cloneNode(true));
      const im = $('img', it); if (im && it.classList.contains('has-img')) { const c = document.createElement('img'); c.src = im.src; c.alt = ''; stage.appendChild(c); }
      count.textContent = (cur + 1) + ' / ' + items.length;
    };
    const open = i => { last = document.activeElement; show(i); lb.classList.add('open'); document.body.style.overflow = 'hidden'; $('.lb-close', lb).focus(); };
    const close = () => { lb.classList.remove('open'); document.body.style.overflow = ''; if (last) last.focus(); };
    items.forEach((b, i) => b.addEventListener('click', () => open(i)));
    $('.lb-close', lb).addEventListener('click', close);
    $('.lb-prev', lb).addEventListener('click', () => show(cur - 1));
    $('.lb-next', lb).addEventListener('click', () => show(cur + 1));
    lb.addEventListener('click', e => { if (e.target === lb) close(); });
    addEventListener('keydown', e => {
      if (!lb.classList.contains('open')) return;
      if (e.key === 'Escape') close(); if (e.key === 'ArrowLeft') show(cur - 1); if (e.key === 'ArrowRight') show(cur + 1);
    });
    let sx = 0;
    lb.addEventListener('touchstart', e => { sx = e.changedTouches[0].clientX; }, { passive: true });
    lb.addEventListener('touchend', e => { const dx = e.changedTouches[0].clientX - sx; if (Math.abs(dx) > 50) show(cur + (dx < 0 ? 1 : -1)); }, { passive: true });
  }

  /* =====================================================
     9. READ ALOUD  (Web Speech API: Hindi / Marathi / English)
     ===================================================== */
  const synth = 'speechSynthesis' in window ? window.speechSynthesis : null;
  const player = $('#player'), pTitle = $('#pTitle'), pPause = $('#pPause'), pSpeed = $('#pSpeed');
  const listenBtn = $('#listenBtn');
  let voices = [], queue = [], qi = 0, reading = false, paused = false, secIdx = -1, rate = 1;
  const secs = $$('[data-read]');
  const loadVoices = () => { if (synth) voices = synth.getVoices(); };
  if (synth) { loadVoices(); if (synth.addEventListener) synth.addEventListener('voiceschanged', loadVoices); }

  function pickVoice(l) {
    const want = { hi: ['hi-IN', 'hi'], mr: ['mr-IN', 'mr', 'hi-IN', 'hi'], en: ['en-IN', 'en-GB', 'en-US', 'en'] }[l];
    for (const w of want) {
      const v = voices.find(x => x.lang.replace('_', '-').toLowerCase().startsWith(w.toLowerCase()));
      if (v) return { v, lang: w.length === 2 ? w : w };
    }
    return null;
  }
  function currentSection() {
    let best = 0, bs = -1;
    secs.forEach((s, i) => {
      const r = s.getBoundingClientRect();
      const vis = Math.min(r.bottom, innerHeight) - Math.max(r.top, 0);
      if (vis > bs) { bs = vis; best = i; }
    });
    return best;
  }
  function chunksOf(sec) {
    const raw = (sec.innerText || sec.textContent || '').split(/\n+/).map(s => s.trim()).filter(s => s.length > 2 && !/^[\d~\s/–.\-]+$/.test(s));
    const out = [];
    raw.forEach(line => {
      const parts = line.split(/(?<=[।.!?])\s+/);
      let buf = '';
      parts.forEach(p => {
        if ((buf + ' ' + p).length > 190 && buf) { out.push(buf); buf = p; } else buf = buf ? buf + ' ' + p : p;
      });
      if (buf) out.push(buf);
    });
    return out;
  }
  function label(sec) {
    const h = $('h1,h2', sec); return h ? h.textContent.trim().replace(/\s+/g, ' ') : '';
  }
  function speakNext() {
    if (!reading || paused) return;
    if (qi >= queue.length) { setPlaying(false); return; }
    const u = new SpeechSynthesisUtterance(queue[qi]);
    const pv = pickVoice(lang);
    u.lang = lang === 'en' ? (pv ? pv.v.lang : 'en-IN') : (lang === 'mr' && pv && !/^mr/i.test(pv.v.lang) ? 'hi-IN' : (lang === 'mr' ? 'mr-IN' : 'hi-IN'));
    if (pv) u.voice = pv.v;
    u.rate = rate; u.pitch = 1;
    u.onend = () => { qi++; speakNext(); };
    u.onerror = e => { if (e.error === 'canceled' || e.error === 'interrupted') return; qi++; speakNext(); };
    synth.speak(u);
  }
  function setPlaying(on) {
    reading = on; if (!on) paused = false;
    player.classList.toggle('show', on);
    player.classList.toggle('paused', paused);
    listenBtn.classList.toggle('on', on);
    pPause.textContent = paused ? '▶' : '❚❚';
    pPause.setAttribute('aria-label', t(paused ? 'l.resume' : 'l.pause'));
  }
  function startReading(i) {
    if (!synth) return toast('l.unsupported');
    synth.cancel(); loadVoices();
    secIdx = i == null ? currentSection() : i;
    const sec = secs[secIdx]; if (!sec) return;
    queue = chunksOf(sec); qi = 0; paused = false;
    pTitle.textContent = label(sec);
    const pv = pickVoice(lang);
    if (!pv || (lang === 'mr' && !/^mr/i.test(pv.v.lang))) { if (voices.length) toast('l.novoice'); }
    setPlaying(true);
    const r = sec.getBoundingClientRect();
    if (r.top > innerHeight * .6 || r.bottom < 100) sec.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
    setTimeout(speakNext, 120);
  }
  function stopReading() { if (synth) synth.cancel(); queue = []; setPlaying(false); }
  function togglePause() {
    if (!reading) return;
    paused = !paused;
    if (paused) synth.cancel(); else speakNext();
    setPlaying(true);
  }
  listenBtn.addEventListener('click', () => { reading ? stopReading() : startReading(); });
  $$('[data-listen]').forEach(b => b.addEventListener('click', () => startReading(0)));
  pPause.addEventListener('click', togglePause);
  $('#pStop').addEventListener('click', stopReading);
  $('#pNext').addEventListener('click', () => { const n = Math.min(secIdx + 1, secs.length - 1); startReading(n); });
  pSpeed.addEventListener('click', () => {
    rate = rate === 1 ? 1.2 : rate === 1.2 ? .85 : 1;
    pSpeed.textContent = rate + '×';
    if (reading && !paused) { synth.cancel(); setTimeout(speakNext, 80); }
  });
  addEventListener('pagehide', () => synth && synth.cancel());

  /* =====================================================
     10. CONTACT FORM + live map toggle
     ===================================================== */
  const liveBtn = $('#liveBtn'), live = $('#liveMap');
  if (liveBtn && live) liveBtn.addEventListener('click', () => { live.src = live.dataset.src; live.hidden = false; liveBtn.hidden = true; });

  /* =====================================================
     11. HERO 7-IMAGE BACKGROUND SLIDER
     ===================================================== */
  const hSlides = $$('#heroSlider .hero-slide'), hDots = $('#heroDots');
  if (hSlides.length && hDots) {
    let cur = 0, timer = 0;
    const go = idx => {
      cur = (idx + hSlides.length) % hSlides.length;
      hSlides.forEach((s, i) => s.classList.toggle('on', i === cur));
      $$('button', hDots).forEach((d, i) => {
        d.classList.toggle('on', i === cur);
        d.setAttribute('aria-selected', i === cur);
      });
    };
    hSlides.forEach((_, i) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.setAttribute('role', 'tab');
      b.setAttribute('aria-label', 'Slide ' + (i + 1));
      b.addEventListener('click', () => { go(i); start(); });
      hDots.appendChild(b);
    });
    const start = () => {
      clearInterval(timer);
      if (!reduce) timer = setInterval(() => go(cur + 1), 2500);
    };
    const prev = $('#heroPrev'), next = $('#heroNext');
    if (prev) prev.addEventListener('click', () => { go(cur - 1); start(); });
    if (next) next.addEventListener('click', () => { go(cur + 1); start(); });
    go(0);
    start();
  }

  const yr = $('#year'); if (yr) yr.textContent = new Date().getFullYear();
})();
