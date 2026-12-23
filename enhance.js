/* Neelkanth layer: abhishek scrub, jaap mala, touch and drag interactions */
(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ===== 1. Abhishek: eased scroll progress drives every part of the scene ===== */
  const abhi = $('#abhishek'), syl = $$('.syl li');
  if (abhi) {
    const light = p => {
      const n = Math.min(syl.length, Math.floor((p - .04) / .18) + 1);
      syl.forEach((li, i) => { li.classList.toggle('lit', i < n); li.classList.toggle('now', i === n - 1); });
    };
    if (reduce) light(1);
    else {
      let cur = 0, raf = 0, then = 0;
      const goal = () => {
        const r = abhi.getBoundingClientRect(), span = r.height - innerHeight;
        return Math.max(0, Math.min(1, -r.top / (span * .94)));
      };
      const step = now => {
        raf = 0;
        // time-based easing: the same feel at 30, 60 or 120 fps
        const g = goal(), dt = then ? Math.min(now - then, 200) : 16; then = now;
        cur += (g - cur) * (1 - Math.exp(-dt / 110));
        if (Math.abs(g - cur) < .0008) cur = g;
        abhi.style.setProperty('--p', cur.toFixed(4)); light(cur);
        if (cur !== g) raf = requestAnimationFrame(step); else then = 0;
      };
      const kick = () => { if (!raf) raf = requestAnimationFrame(step); };
      addEventListener('scroll', kick, { passive: true }); addEventListener('resize', kick); kick();
    }
  }

  /* ===== 2. Jaap mala ===== */
  const mala = $('#mala');
  if (mala) {
    const KEY = 'kalyaneshwar-jaap', N = 108, g = $('#beads'), out = $('#jCount'), malas = $('#jMalas');
    let total = 0, ctx = null;
    try { total = Math.max(0, parseInt(localStorage.getItem(KEY), 10) || 0); } catch (e) { /* storage blocked */ }
    const beads = Array.from({ length: N }, (_, i) => {
      const a = i / N * Math.PI * 2 - Math.PI / 2, c = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
      c.setAttribute('cx', (Math.cos(a) * 184).toFixed(2)); c.setAttribute('cy', (Math.sin(a) * 184).toFixed(2)); c.setAttribute('r', 5);
      g.appendChild(c); return c;
    });
    // On completion the full mala stays lit until the next chant.
    const draw = () => {
      const n = total ? (total - 1) % N + 1 : 0;
      beads.forEach((b, i) => { b.classList.toggle('on', i < n); b.classList.toggle('cur', i === n - 1); });
      out.textContent = n; malas.textContent = Math.floor(total / N);
      if (!reduce) g.style.transform = 'rotate(' + (-(total * 360 / N)) + 'deg)';
    };
    const save = () => { try { localStorage.setItem(KEY, total); } catch (e) { /* storage blocked */ } };
    const bell = () => {
      const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
      ctx = ctx || new AC(); if (ctx.state === 'suspended') ctx.resume();
      const t = ctx.currentTime;
      [[523, .3, 3.6], [1049, .16, 2.6], [1571, .1, 1.8], [2203, .06, 1.1], [2890, .04, .7]].forEach(([f, v, d]) => {
        const o = ctx.createOscillator(), a = ctx.createGain();
        o.frequency.value = f; a.gain.setValueAtTime(v, t); a.gain.exponentialRampToValueAtTime(.0001, t + d);
        o.connect(a).connect(ctx.destination); o.start(t); o.stop(t + d);
      });
    };
    const flash = (cls, ms) => { mala.classList.remove(cls); void mala.offsetWidth; mala.classList.add(cls); setTimeout(() => mala.classList.remove(cls), ms); };
    mala.addEventListener('click', () => {
      total++; draw(); save(); flash('hit', 360);
      const full = total % N === 0;
      if (navigator.vibrate) navigator.vibrate(full ? [60, 60, 160] : 12);
      if (full) { bell(); flash('full', 1800); }
    });
    $('#jBell').addEventListener('click', bell);
    $('#jReset').addEventListener('click', () => { total = 0; draw(); save(); });
    draw();
  }

  /* ===== 3. Carousel: grab, throw, progress ===== */
  const car = $('#doCar');
  if (car) {
    const line = document.createElement('div'); line.className = 'car-line'; line.innerHTML = '<i></i>'; car.after(line);
    const bar = line.firstChild;
    const paint = () => {
      const max = car.scrollWidth - car.clientWidth;
      line.hidden = max < 4;
      bar.style.width = (car.clientWidth / car.scrollWidth * 100) + '%';
      bar.style.marginLeft = (car.scrollLeft / car.scrollWidth * 100) + '%';
    };
    car.addEventListener('scroll', paint, { passive: true }); addEventListener('resize', paint); paint();
    let down = false, x = 0, v = 0, raf = 0;
    car.addEventListener('pointerdown', e => {
      if (e.pointerType !== 'mouse' || e.button) return;
      down = true; x = e.clientX; v = 0; cancelAnimationFrame(raf);
    });
    addEventListener('pointermove', e => {
      if (!down) return;
      const d = e.clientX - x; if (!d) return;
      car.classList.add('drag'); x = e.clientX; v = d; car.scrollLeft -= d;
    });
    const release = () => {
      if (!down) return; down = false;
      const glide = () => {
        if (Math.abs(v) < .6 || reduce) { car.classList.remove('drag'); return; }
        car.scrollLeft -= v; v *= .94; raf = requestAnimationFrame(glide);
      };
      glide();
    };
    addEventListener('pointerup', release); addEventListener('pointercancel', release);
    car.addEventListener('dragstart', e => e.preventDefault());
  }

  /* ===== 4. Swipe between festival and travel panels ===== */
  ['#festivals [data-tabs]', '#reach [data-tabs]'].forEach(sel => {
    const box = $(sel); if (!box) return;
    const tabs = $$('[role=tab]', box); let sx = 0, sy = 0;
    $$('[role=tabpanel]', box).forEach(p => {
      p.addEventListener('touchstart', e => { sx = e.touches[0].clientX; sy = e.touches[0].clientY; }, { passive: true });
      p.addEventListener('touchend', e => {
        const dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy;
        if (Math.abs(dx) < 55 || Math.abs(dx) < Math.abs(dy) * 1.6) return;
        const i = tabs.findIndex(t => t.getAttribute('aria-selected') === 'true');
        const next = tabs[(i + (dx < 0 ? 1 : -1) + tabs.length) % tabs.length];
        next.click();
        const rail = next.parentElement;
        rail.scrollTo({ left: next.offsetLeft - rail.offsetLeft - 20, behavior: reduce ? 'auto' : 'smooth' });
      }, { passive: true });
    });
  });

  /* ===== 5. Water ring where you tap; brass glare that follows the pointer ===== */
  if (!reduce) {
    addEventListener('click', e => {
      if (!e.clientX && !e.clientY) return; // keyboard activation
      for (let i = 0; i < 2; i++) {
        const d = document.createElement('i'); d.className = 'drop';
        d.style.left = e.clientX + 'px'; d.style.top = e.clientY + 'px';
        document.body.appendChild(d); setTimeout(() => d.remove(), 950);
      }
    });
  }
  if (matchMedia('(hover:hover) and (pointer:fine)').matches) {
    $$('.vcard,.why-item,.dcard,.fcard,.c-card,.stat,.panel').forEach(el => {
      el.classList.add('glare');
      el.addEventListener('pointermove', e => {
        const r = el.getBoundingClientRect();
        el.style.setProperty('--gx', (e.clientX - r.left) + 'px'); el.style.setProperty('--gy', (e.clientY - r.top) + 'px');
      });
    });
  }

  /* ===== 6. Mobile dock: hides on the way down, returns on the way up ===== */
  const dock = $('#dock');
  if (dock) {
    let last = scrollY;
    addEventListener('scroll', () => {
      const y = scrollY; if (Math.abs(y - last) < 8) return;
      dock.classList.toggle('away', y > last && y > 300); last = y;
    }, { passive: true });
    if ('IntersectionObserver' in window) {
      const links = $$('a', dock);
      const io = new IntersectionObserver(es => es.forEach(e => {
        if (!e.isIntersecting) return;
        links.forEach(a => a.setAttribute('aria-current', a.getAttribute('href') === '#' + e.target.id));
      }), { rootMargin: '-45% 0px -50% 0px' });
      $$('main section[id]').forEach(s => io.observe(s));
    }
  }
})();
