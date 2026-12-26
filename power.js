/* Power layer: WebGL sky, 3D Jyotirlinga ring, particle finale. No libraries. */
(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const small = innerWidth < 760;

  /* ---------- WebGL helpers ---------- */
  const context = (c, opts) => { try { return c.getContext('webgl', opts); } catch (e) { return null; } };
  function program(gl, vs, fs) {
    const p = gl.createProgram();
    [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]].forEach(([type, src]) => {
      const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.error('Shader:', gl.getShaderInfoLog(s));
      gl.attachShader(p, s);
    });
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) return null;
    gl.useProgram(p);
    return { p, u: n => gl.getUniformLocation(p, n), a: n => gl.getAttribLocation(p, n) };
  }
  // Runs draw(seconds) only while the element is on screen and the tab is visible.
  function whileVisible(el, draw) {
    let on = false, raf = 0;
    const loop = t => { raf = 0; if (!on || document.hidden) return; draw(t / 1000); raf = requestAnimationFrame(loop); };
    const start = () => { if (on && !raf) raf = requestAnimationFrame(loop); };
    new IntersectionObserver(es => { on = es[es.length - 1].isIntersecting; start(); }).observe(el);
    document.addEventListener('visibilitychange', start);
  }

  /* =====================================================
     1. LIVE SKY: aurora, stars and mist that bend toward the pointer
     ===================================================== */
  (function sky() {
    const c = $('#sky'), hero = $('#home'); if (!c) return;
    const gl = context(c, { alpha: false, antialias: false, powerPreference: 'low-power' }); if (!gl) return;
    const P = program(gl, 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}', `
      precision highp float;
      uniform vec2 R,M; uniform vec3 Q; uniform float T;
      float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
      float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
      float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<4;i++){v+=a*n(p);p=p*2.03+17.;a*=.5;}return v;}
      void main(){
        vec2 uv=gl_FragCoord.xy/R; float asp=R.x/R.y; vec2 p=vec2(uv.x*asp,uv.y);
        vec2 q=p-vec2(Q.x*asp,Q.y); float d=length(q);
        p+=q/(d+.001)*sin((d-Q.z*.55)*46.)*.014*exp(-abs(d-Q.z*.55)*11.)*exp(-Q.z*1.5);
        vec2 m=vec2(M.x*asp,M.y); p+=(m-p)*.07*exp(-dot(p-m,p-m)*7.);
        float y=p.y;
        vec3 col=mix(vec3(.98,.90,.69),vec3(.90,.71,.35),smoothstep(0.,.08,y));
        col=mix(col,vec3(.70,.46,.11),smoothstep(.08,.2,y));
        col=mix(col,vec3(.43,.26,.05),smoothstep(.2,.38,y));
        col=mix(col,vec3(.23,.13,.03),smoothstep(.38,.66,y));
        col=mix(col,vec3(.10,.06,.02),smoothstep(.66,1.,y));
        float w=fbm(vec2(p.x*1.4+T*.04,T*.06));
        for(int i=0;i<2;i++){
          float k=float(i), base=.58+k*.17+(w-.5)*.42+.05*sin(p.x*3.+T*.25+k*2.);
          float up=y-base, curtain=smoothstep(-.015,.03,up)*exp(-max(up,0.)*(7.-k*2.));
          float rays=.35+.9*fbm(vec2(p.x*10.+w*7.+k*9.,y*.9-T*.1));
          vec3 a=mix(vec3(1.,.78,.32),vec3(.92,.56,.16),clamp(up*5.+k*.4,0.,1.));
          col+=a*curtain*rays*(.42-k*.12);
        }
        vec2 g=p*62.; vec2 id=floor(g); float s=h(id);
        float star=step(.955,s)*smoothstep(.16,.0,length(fract(g)-.5-(h(id+7.)-.5)*.5));
        col+=star*smoothstep(.42,.75,y)*(.45+.55*sin(T*(1.+s*2.)+s*90.))*vec3(1.,.94,.78);
        float mist=fbm(vec2(p.x*2.2-T*.05,y*5.+T*.02));
        col+=vec3(.96,.82,.52)*mist*smoothstep(.42,.05,y)*.18;
        col+=(h(gl_FragCoord.xy)-.5)/170.;
        gl_FragColor=vec4(col,1.);
      }`);
    if (!P) return;
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(P.a('p')); gl.vertexAttribPointer(P.a('p'), 2, gl.FLOAT, false, 0, 0);
    const uR = P.u('R'), uM = P.u('M'), uQ = P.u('Q'), uT = P.u('T');
    let mx = .7, my = .6, tx = .7, ty = .6, ring = null, now = 0;
    const size = () => {
      const k = small ? .7 : .75;
      c.width = Math.max(1, c.clientWidth * k); c.height = Math.max(1, c.clientHeight * k);
      gl.viewport(0, 0, c.width, c.height);
    };
    const at = e => { const r = hero.getBoundingClientRect(); return [(e.clientX - r.left) / r.width, 1 - (e.clientY - r.top) / r.height]; };
    const draw = t => {
      now = t; mx += (tx - mx) * .05; my += (ty - my) * .05;
      gl.uniform2f(uR, c.width, c.height); gl.uniform2f(uM, mx, my); gl.uniform1f(uT, t);
      if (ring) gl.uniform3f(uQ, ring[0], ring[1], t - ring[2]); else gl.uniform3f(uQ, 0, 0, 20);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
    size(); addEventListener('resize', () => { size(); if (reduce) draw(8); });
    c.addEventListener('webglcontextlost', () => c.classList.remove('on'));
    draw(8); c.classList.add('on');
    if (reduce) return;
    hero.addEventListener('pointermove', e => { [tx, ty] = at(e); }, { passive: true });
    hero.addEventListener('pointerdown', e => { ring = [...at(e), now]; }, { passive: true });
    whileVisible(hero, draw);
  })();

  /* =====================================================
     2. 3D RING: drag, throw, snap; arrows and keyboard too
     ===================================================== */
  (function ring() {
    const stage = $('#ringStage'), el = $('#ring'); if (!el) return;
    const cards = $$('.jyo', el), STEP = 360 / cards.length, link = $('#ringMap'), live = $('#ringNow');
    let a = reduce ? 0 : 150, goal = 0, v = 0, mode = 'rest', raf = 0, then = 0, x = 0, y = 0, moved = 0, active = -1;
    const mod = (n, m) => ((n % m) + m) % m;
    function paint() {
      el.style.setProperty('--a', a.toFixed(2) + 'deg');
      cards.forEach((c, i) => c.style.setProperty('--f', Math.max(0, Math.cos((i * STEP + a) * Math.PI / 180)).toFixed(3)));
    }
    function choose(speak) {
      const i = mod(Math.round(-goal / STEP), cards.length);
      if (i !== active) {
        active = i;
        link.href = 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(cards[i].dataset.q);
      }
      if (speak) live.textContent = $('h3', cards[i]).textContent + ', ' + $('p', cards[i]).textContent;
    }
    function tick(t) {
      raf = 0; const dt = then ? Math.min(t - then, 60) : 16; then = t;
      if (mode === 'ease') {
        a += (goal - a) * (1 - Math.exp(-dt / 150));
        if (Math.abs(goal - a) < .03) { a = goal; mode = 'rest'; }
      }
      paint();
      if (mode === 'ease') raf = requestAnimationFrame(tick); else then = 0;
    }
    const kick = () => { if (!raf) raf = requestAnimationFrame(tick); };
    const to = g => { goal = g; choose(true); if (reduce) { a = goal; paint(); } else { mode = 'ease'; kick(); } };
    const by = d => to(Math.round(goal / STEP) * STEP - d * STEP);
    const degPerPx = () => 34 / cards[0].offsetWidth * .8;

    stage.addEventListener('pointerdown', e => {
      if (e.button) return;
      mode = 'drag'; x = e.clientX; y = e.timeStamp; v = 0; moved = 0; stage.classList.add('drag');
    });
    addEventListener('pointermove', e => {
      if (mode !== 'drag') return;
      const d = (e.clientX - x) * degPerPx(), dt = Math.max(1, e.timeStamp - y);
      moved += Math.abs(e.clientX - x); x = e.clientX; y = e.timeStamp;
      a += d; v = v * .6 + d / dt * .4; goal = a; kick();
    }, { passive: true });
    const drop = e => {
      if (mode !== 'drag') return; stage.classList.remove('drag');
      if (moved < 7 && e.type === 'pointerup') {
        const card = e.target.closest && e.target.closest('.jyo');
        if (card) { const want = -cards.indexOf(card) * STEP; to(want + Math.round((a - want) / 360) * 360); return; }
      }
      const throwBy = e.timeStamp - y > 90 ? 0 : v * 260;
      to(Math.round((a + throwBy) / STEP) * STEP);
    };
    addEventListener('pointerup', drop); addEventListener('pointercancel', drop);
    stage.addEventListener('keydown', e => {
      if (e.key === 'ArrowRight') { e.preventDefault(); by(1); } else if (e.key === 'ArrowLeft') { e.preventDefault(); by(-1); }
    });
    $('#ringPrev').addEventListener('click', () => by(-1)); $('#ringNext').addEventListener('click', () => by(1));
    paint(); choose(false);
    // The ring turns into place the first time it is seen.
    if (!reduce) new IntersectionObserver((es, o) => { if (es[0].isIntersecting) { o.disconnect(); if (mode === 'rest') { mode = 'ease'; kick(); } } }, { threshold: .35 }).observe(stage);
  })();

  /* =====================================================
     3. FINALE: sparks gather into Om, a trishul, then the call
     ===================================================== */
  (function finale() {
    const c = $('#sparks'), sec = $('#mahadev'); if (!c) return;
    const gl = context(c, { alpha: true, antialias: false, premultipliedAlpha: false });
    const P = gl && program(gl, `
      attribute vec2 a,b,c; attribute vec3 r;
      uniform float S,X,T,A,D; uniform vec3 M; varying vec4 vC;
      float e(float x){x=clamp((x-r.x*.4)/.6,0.,1.);return x*x*(3.-2.*x);}
      void main(){
        float k1=e(S),k2=e(S-1.),g=e(X);
        vec2 p=mix(mix(a,b,k1),c,k2);
        float mid=sin(k1*3.1416)+sin(k2*3.1416), th=r.y*6.2832+mid*3.;
        p+=vec2(cos(th)/A,sin(th))*mid*(.12+.4*r.z);
        vec2 far=vec2(cos(r.y*6.2832+T*.05)*(.5+r.z*1.3),sin(r.y*6.2832+T*.05)*(.4+r.z*1.2));
        p=mix(far,p,g);
        p+=vec2(sin(T*1.3+r.y*40.)/A,cos(T*1.1+r.z*40.))*.0035;
        vec2 q=(p-M.xy)*vec2(A,1.); float l=length(q);
        p+=q/(l+.001)*vec2(1./A,1.)*M.z*.2*exp(-l*l*16.);
        gl_Position=vec4(p,0.,1.);
        gl_PointSize=D*(2.+r.z*r.z*3.4+mid*.8+(1.-g)*.8);
        vec3 brass=mix(vec3(.9,.42,.1),vec3(1.,.63,.3),r.z), water=vec3(.16,.72,.82);
        vC=vec4(mix(brass,water,clamp(mid*.75+(1.-g)*.8,0.,1.)*step(.35,r.x)),.46+.24*sin(T*2.+r.y*60.));
      }`, `
      precision mediump float; varying vec4 vC;
      void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(vC.rgb,vC.a*smoothstep(.5,.12,d));}`);
    if (!P) { document.documentElement.classList.add('no-gl'); return; }
    const N = small ? 16000 : 36000, text = $('.fin-text');
    const buf = {};
    const fill = (name, size, data) => {
      buf[name] = buf[name] || gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf[name]);
      gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
      const l = P.a(name); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, size, gl.FLOAT, false, 0, 0);
    };
    fill('r', 3, Float32Array.from({ length: N * 3 }, Math.random));

    function sample(paint) {
      const w = 900, h = Math.round(w * c.clientHeight / c.clientWidth), k = document.createElement('canvas');
      k.width = w; k.height = h;
      const x = k.getContext('2d', { willReadFrequently: true });
      x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineCap = x.lineJoin = 'round';
      paint(x, w, h);
      const px = x.getImageData(0, 0, w, h).data, hit = [], out = new Float32Array(N * 2);
      for (let i = 0; i < w * h; i++) if (px[i * 4 + 3] > 128) hit.push(i);
      for (let i = 0; i < N && hit.length; i++) {
        const j = hit[(Math.random() * hit.length) | 0];
        out[i * 2] = ((j % w) + Math.random()) / w * 2 - 1; out[i * 2 + 1] = 1 - (Math.floor(j / w) + Math.random()) / h * 2;
      }
      return out;
    }
    const FONT = 'px "Noto Sans Devanagari","Poppins","Nirmala UI",sans-serif';
    function shapes() {
      const dpr = Math.min(devicePixelRatio || 1, 1.5);
      c.width = c.clientWidth * dpr; c.height = c.clientHeight * dpr; gl.viewport(0, 0, c.width, c.height);
      fill('a', 2, sample((x, w, h) => { x.font = Math.min(w * .8, h * .6) + FONT; x.fillText('ॐ', w / 2, h * .54); }));
      fill('b', 2, sample((x, w, h) => {
        const s = Math.min(w / 260, h / 390); x.translate(w / 2, h * .56); x.scale(s, s); x.lineWidth = 11;
        x.stroke(new Path2D('M0 130 V-96 M-62 -72 V-34 C-62 6 -34 24 0 24 S62 6 62 -34 V-72'));
        x.fill(new Path2D('M0 -146 C16 -122 18 -108 0 -84 C-18 -108 -16 -122 0 -146Z M-62 -114 C-48 -92 -48 -80 -62 -60 C-76 -80 -76 -92 -62 -114Z M62 -114 C76 -92 76 -80 62 -60 C48 -80 48 -92 62 -114Z M-34 50 L0 38 L34 50 L22 62 L34 78 L0 66 L-34 78 L-22 62Z'));
      }));
      fill('c', 2, sample((x, w, h) => {
        if (w > h) { x.font = w * .145 + FONT; x.fillText('हर हर महादेव', w / 2, h * .42); }
        else { x.font = w * .27 + FONT; x.fillText('हर हर', w / 2, h * .32); x.fillText('महादेव', w / 2, h * .32 + w * .32); }
      }));
    }
    const u = Object.fromEntries('SXTADM'.split('').map(n => [n, P.u(n)]));
    gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
    let cur = 0, then = 0, mx = 0, my = 0, force = 0, want = 0;
    const seg = (p, a, b) => Math.max(0, Math.min(1, (p - a) / (b - a)));
    function draw(t) {
      const r = sec.getBoundingClientRect(), goal = reduce ? 1 : seg(-r.top, -innerHeight * .5, (r.height - innerHeight) * .96);
      cur = reduce ? 1 : cur + (goal - cur) * (1 - Math.exp(-Math.min(t - then, .2) / .12)); then = t;
      force += (want - force) * .1; want *= .975; // a resting pointer lets the shape heal
      gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform1f(u.X, seg(cur, .02, .26)); gl.uniform1f(u.S, seg(cur, .38, .56) + seg(cur, .68, .88));
      gl.uniform1f(u.T, t); gl.uniform1f(u.A, c.width / c.height); gl.uniform1f(u.D, c.height / 800 * (small ? .8 : 1));
      gl.uniform3f(u.M, mx, my, force);
      gl.drawArrays(gl.POINTS, 0, N);
      text.classList.toggle('on', cur > .87);
    }
    const aim = e => { const r = c.getBoundingClientRect(); mx = (e.clientX - r.left) / r.width * 2 - 1; my = 1 - (e.clientY - r.top) / r.height * 2; want = 1; };
    const pin = c.parentElement;
    pin.addEventListener('pointermove', aim, { passive: true }); pin.addEventListener('pointerdown', aim, { passive: true });
    ['pointerleave', 'pointerup', 'pointercancel'].forEach(n => pin.addEventListener(n, e => { if (n === 'pointerleave' || e.pointerType !== 'mouse') want = 0; }));
    // Shapes are sampled from the real display font, so wait for it (briefly).
    const font = document.fonts ? Promise.race([document.fonts.load('700 80px "Noto Sans Devanagari"', 'ॐ हर महादेव'), new Promise(r => setTimeout(r, 3000))]).catch(() => {}) : Promise.resolve();
    font.then(() => {
      shapes(); let w = innerWidth;
      addEventListener('resize', () => { if (innerWidth !== w) { w = innerWidth; shapes(); if (reduce) draw(1); } });
      if (reduce) draw(1); else whileVisible(sec, draw);
    });
    c.addEventListener('webglcontextlost', () => document.documentElement.classList.add('no-gl'));
  })();

  /* =====================================================
     4. LANGUAGE CHANGE spreads out from the button
     ===================================================== */
  if (document.startViewTransition && !reduce) {
    let pass = false;
    $$('.lang button').forEach(b => b.parentElement.addEventListener('click', e => {
      if (pass || e.target !== b || b.classList.contains('on')) return;
      e.stopImmediatePropagation(); e.preventDefault();
      const r = b.getBoundingClientRect(), s = document.documentElement.style;
      s.setProperty('--lx', r.left + r.width / 2 + 'px'); s.setProperty('--ly', r.top + r.height / 2 + 'px');
      document.startViewTransition(() => { pass = true; b.click(); pass = false; });
    }, true));
  }

  /* ===== 5. Decorative loops sleep while their section is off screen ===== */
  const nap = new IntersectionObserver(es => es.forEach(e => e.target.classList.toggle('asleep', !e.isIntersecting)), { rootMargin: '150px' });
  $$('main > section, .marquee').forEach(s => nap.observe(s));
})();
