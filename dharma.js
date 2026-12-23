/* Ritual layer: toran, bells, aarti, mantra and rangoli */
(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const flower = (x, y, s) => `<use href="#genda" x="${(x - s / 2).toFixed(1)}" y="${(y - s / 2).toFixed(1)}" width="${s}" height="${s}"/>`;

  /* ===== 1. Toran across the top of selected sections ===== */
  const hosts = ['#visit', '#mantra', '#festivals', '#gallery', '#contact'].map(s => $(s)).filter(Boolean).map(sec => {
    const d = document.createElement('div'); d.className = 'toran'; d.setAttribute('aria-hidden', 'true');
    sec.classList.add('has-toran'); sec.prepend(d); return d;
  });
  function hang() {
    const small = innerWidth < 760, gap = small ? 62 : 84, f = small ? 15 : 19;
    hosts.forEach(d => {
      const w = d.clientWidth; if (!w) return;
      const n = Math.max(3, Math.round(w / gap)), g = w / n; let s = '';
      for (let i = 0; i < n; i++) { // swags of flowers between the knots
        const x0 = i * g, k = Math.round(g / (f * .72));
        for (let j = 0; j <= k; j++) { const t = j / k; s += flower(x0 + t * g, 5 + Math.sin(t * Math.PI) * 20, f * .86); }
      }
      for (let i = 0; i <= n; i++) { // strands: mango leaves alternate with marigold
        const x = i * g, long = i % 2 === 0;
        s += `<g class="st" style="animation-delay:${(-i * .37).toFixed(2)}s"><path d="M${x} 4 V${long ? f * 4.4 : 26}" stroke="#c9862b" stroke-width="1.6"/>`;
        if (long) for (let j = 1; j < 5; j++) s += flower(x, 6 + j * f * .9, f * (j === 4 ? 1.25 : 1));
        else s += [-17, 17, 0].map(a => `<use href="#aam" x="${x - 9}" y="12" width="18" height="${small ? 40 : 52}" transform="rotate(${a} ${x} 12)"/>`).join('') + flower(x, 12, f);
        s += '</g>';
      }
      d.innerHTML = `<svg width="${w}" height="120">${s}</svg>`;
    });
  }
  let lastW = 0;
  const fit = () => { const w = hosts[0] ? hosts[0].clientWidth : 0; if (w && w !== lastW) { lastW = w; hang(); } };
  fit(); if (hosts[0] && 'ResizeObserver' in window) new ResizeObserver(fit).observe(hosts[0]); else addEventListener('resize', fit);

  /* ===== 2. Rangoli and the mantra follow the scroll ===== */
  const rg = $('#rangoli'), sec = $('#mantra');
  if (rg) {
    const around = (n, d, col, extra = '') => Array.from({ length: n }, (_, i) => `<path class="rg" stroke="${col}" d="${d}" transform="rotate(${i * 360 / n})" ${extra}/>`).join('');
    const dots = (n, r, s, col) => Array.from({ length: n }, (_, i) => `<circle cy="${-r}" r="${s}" fill="${col}" transform="rotate(${i * 360 / n})"/>`).join('');
    const K = '#c8371b', S = '#f08a1d', G = '#0c7a5e', B = '#11748c';
    rg.innerHTML = `<g class="turn">${around(16, 'M0 -190 C34 -222 34 -254 0 -288 C-34 -254 -34 -222 0 -190Z', K)}${around(16, 'M0 -204 C16 -226 16 -246 0 -266 C-16 -246 -16 -226 0 -204Z', S, 'style="fill:#f08a1d44"')}${dots(16, 292, 4, S)}</g>` +
      `<g class="turn rev">${around(24, 'M-24 -184 Q0 -146 24 -184', G)}${dots(24, 172, 4, K)}${around(8, 'M0 -70 C58 -96 58 -138 0 -166 C-58 -138 -58 -96 0 -70Z', B)}${around(8, 'M0 -84 C28 -104 28 -128 0 -148 C-28 -128 -28 -104 0 -84Z', S, 'style="fill:#f08a1d44"')}</g>` +
      `<g class="turn">${around(8, 'M0 0 C24 -24 24 -46 0 -66 C-24 -46 -24 -24 0 0Z', K, 'style="fill:#c8371b33"')}${dots(8, 78, 4, G)}</g>`;
    const words = $$('#mtext i');
    let raf = 0;
    const follow = () => {
      raf = 0; const r = sec.getBoundingClientRect(); if (r.bottom < -100 || r.top > innerHeight + 100) return;
      if (!reduce) rg.style.setProperty('--q', ((innerHeight - r.top) / (innerHeight + r.height)).toFixed(4));
      const b = $('#mtext').getBoundingClientRect(), p = reduce ? 1 : (innerHeight * .82 - b.top) / (b.height + innerHeight * .22);
      words.forEach((w, i) => w.classList.toggle('on', p > (i + .5) / words.length));
    };
    addEventListener('scroll', () => { if (!raf) raf = requestAnimationFrame(follow); }, { passive: true }); follow();
  }

  /* ===== 3. Temple bells (sound comes from the mala's bell) ===== */
  const sound = () => { const b = $('#jBell'); if (b) b.click(); };
  const swing = b => { b.classList.remove('ring'); void b.offsetWidth; b.classList.add('ring'); };
  $$('[data-bell]').forEach(b => b.addEventListener('click', () => { swing(b); sound(); }));

  /* ===== 4. Aarti: five clockwise rounds around the Shivling ===== */
  const box = $('#garbha'), thali = $('#thali');
  if (box) {
    // marigold garland resting on the lingam
    $('#aaMala').innerHTML = Array.from({ length: 13 }, (_, i) => { const t = i / 12; return flower(208 + t * 184, 440 + Math.sin(t * Math.PI) * 62, 27); }).join('');
    const lamps = $$('#aaCount svg'), count = $('#aaCount'), msg = $('#aaDone span'), auto = $('#aaAuto'), phool = $('#phool');
    let turned = 0, prev = null, hold = false, playing = 0, done = false;
    const place = (x, y) => { box.style.setProperty('--tx', x * 100 + '%'); box.style.setProperty('--ty', y * 100 + '%'); };
    const CX = .5, CY = .56;
    function advance(x, y) {
      const a = Math.atan2(y - CY, x - CX);
      if (prev !== null && !done) {
        let d = a - prev; if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI;
        turned = Math.max(0, turned + d);
        const n = Math.min(5, Math.floor(turned / (2 * Math.PI) + .02));
        lamps.forEach((l, i) => l.classList.toggle('lit', i < n)); count.setAttribute('aria-label', n + ' / 5');
        if (n === 5) finish();
      }
      prev = a;
    }
    function finish() {
      done = true; msg.hidden = false; $$('[data-bell]').forEach(swing); sound(); setTimeout(sound, 900);
      if (navigator.vibrate) navigator.vibrate([50, 60, 120]);
      if (!reduce) {
        phool.innerHTML = Array.from({ length: 40 }, () => `<svg viewBox="-16 -16 32 32" style="left:${(Math.random() * 96).toFixed(1)}%;animation-delay:${(Math.random() * 1.8).toFixed(2)}s"><use href="#genda" x="-16" y="-16" width="32" height="32"/></svg>`).join('');
        setTimeout(() => { phool.innerHTML = ''; }, 5000);
      }
    }
    const reset = () => { turned = 0; prev = null; done = false; msg.hidden = true; phool.innerHTML = ''; lamps.forEach(l => l.classList.remove('lit')); count.setAttribute('aria-label', '0 / 5'); };
    const point = e => {
      const r = box.getBoundingClientRect();
      const x = Math.min(.94, Math.max(.06, (e.clientX - r.left) / r.width)), y = Math.min(.94, Math.max(.1, (e.clientY - r.top) / r.height));
      place(x, y); advance(x, y);
    };
    thali.addEventListener('pointerdown', e => {
      cancelAnimationFrame(playing); playing = 0; if (done) reset();
      hold = true; prev = null; thali.classList.add('hold'); thali.setPointerCapture(e.pointerId); point(e); e.preventDefault();
    });
    thali.addEventListener('pointermove', e => { if (hold) point(e); });
    ['pointerup', 'pointercancel'].forEach(n => thali.addEventListener(n, () => { hold = false; thali.classList.remove('hold'); }));
    // Button (and keyboard) route: the thali circles by itself.
    auto.addEventListener('click', () => {
      if (playing) return; reset();
      if (reduce) { lamps.forEach(l => l.classList.add('lit')); count.setAttribute('aria-label', '5 / 5'); finish(); return; }
      const ROUND = 1900; let last = 0, a = Math.PI / 2;
      const go = t => {
        a += (last ? Math.min(t - last, 120) : 0) / ROUND * 2 * Math.PI; last = t; // slow frames slow the thali, never skip a round
        const x = CX + Math.cos(a) * .34, y = CY + Math.sin(a) * .29;
        place(x, y); advance(x, y);
        playing = done ? 0 : requestAnimationFrame(go);
      };
      playing = requestAnimationFrame(go);
    });
    place(CX, .85);
  }
})();
