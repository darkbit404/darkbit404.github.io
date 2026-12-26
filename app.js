/* Site interactions: loading screen, live camera feed with radar, terminal, reveals, counters, scroll spy (Home);
   topic filter and reading progress (Blogs). Every part checks that its elements exist, so the same file runs on every page. */
{
const root = document.documentElement;
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const coarse = matchMedia('(pointer: coarse)').matches;
const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const byId = id => document.getElementById(id);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const easeIO = k => (k < .5 ? 4 * k * k * k : 1 - ((-2 * k + 2) ** 3) / 2);

/* ---------- typewriter for the rank line ---------- */
function typeRole() {
  const el = byId('role');
  if (!el || reduce) return;
  const full = el.textContent;
  el.dataset.full = full;
  el.textContent = '';
  el.classList.add('typing');
  let i = 0;
  const typer = setInterval(() => {
    el.textContent = full.slice(0, ++i);
    if (i >= full.length) {
      clearInterval(typer);
      setTimeout(() => el.classList.remove('typing'), 1800);
    }
  }, 34);
}

const readyQ = [];
function ready() {
  if (root.classList.contains('ready')) return;
  root.classList.add('ready');
  typeRole();
  readyQ.splice(0).forEach(f => f());
}
const whenReady = f => (root.classList.contains('ready') ? f() : readyQ.push(f));
let paused = root.classList.contains('still');   // visitor chose to pause animation (remembered)

/* ---------- live camera feed ---------- */
const svg = byId('svg');
const W = 600, H = 450;
const calm = reduce || paused;
let split = calm ? W * .42 : W;            // detector output shows to the right of this line
let sweep = calm ? null : { from: W, to: W * .42, at: null, dur: 1.4 };
let lockI = -1, hotI = -1, locks = 0, T = 0, hm = null;
const par = { x: 0, y: 0, tx: 0, ty: 0 };
const feed = [];
const say = text => { feed.unshift({ text, at: T }); if (feed.length > 3) feed.pop(); };

// near, mid and far drone: base position, swing, speed, phase, size and parallax depth
const D = [
  { bx: 375, by: 152, ax: 110, ay: 32, fx: .45, fy: .9, px: 0, py: .6, s: 1.25, dp: 16 },
  { bx: 160, by: 226, ax: 85, ay: 24, fx: .55, fy: 1.1, px: 2.1, py: 1.3, s: .79, dp: 11 },
  { bx: 468, by: 272, ax: 70, ay: 12, fx: .38, fy: .76, px: 4.2, py: .2, s: .5, dp: 7 }
];

if (svg) {
  D.forEach((d, i) => {
    Object.assign(d, {
      g: byId('d' + i), grp: byId('bx' + i), box: byId('bb' + i), tag: byId('tg' + i), txt: byId('tt' + i),
      trail: byId('tr' + i), blip: byId('rb' + i), pts: [], sx: null, sy: null, label: '', tw: 0, th: 0, zone: null
    });
  });
  const detRect = byId('detRect'), divLine = byId('divLine'), knob = byId('knob');
  const lRaw = byId('lRaw'), lDet = byId('lDet'), scan = byId('scan'), edge = byId('edge');
  const lockG = byId('lockG'), aim = byId('aim'), lockC = byId('lockC');
  const hmG = byId('hm'), pop = byId('pop'), sweepG = byId('sweep');
  const layers = [byId('L0'), byId('L1'), byId('L2'), byId('L3')], depth = [3, 6, 10, 14];
  const feedEls = [byId('f0'), byId('f1'), byId('f2')];
  const fpsT = byId('fps'), trk = byId('trk'), range = byId('split');
  let tick = 0, jit = [0, 0, 0, 0, 0, 0], fpsN = 0, fpsAt = 0;

  const setLabel = (d, i) => {
    const text = 'drone #' + (i + 1) + (lockI === i ? ' · locked' : '');
    if (text !== d.label) { d.label = text; d.txt.textContent = text; d.tw = 0; }
    if (!d.tw) {
      const len = d.txt.getComputedTextLength();
      if (!len) return;
      d.tw = len + 12;
      d.th = parseFloat(getComputedStyle(d.txt).fontSize) * 1.45;
      d.tag.setAttribute('width', d.tw.toFixed(1));
      d.tag.setAttribute('height', d.th.toFixed(1));
    }
  };

  const render = dt => {
    const t = T;
    const k = Math.min(1, dt * 4);
    par.x += (par.tx - par.x) * k;
    par.y += (par.ty - par.y) * k;
    layers.forEach((g, i) => g.setAttribute('transform',
      `translate(${(-par.x * depth[i]).toFixed(2)} ${(-par.y * depth[i] * .5).toFixed(2)})`));
    if (dt && ++tick % 6 === 0) jit = jit.map(() => (Math.random() - .5) * 1.2);

    let on = 0;
    D.forEach((d, i) => {
      const x = d.bx + d.ax * Math.sin(t * d.fx + d.px) - par.x * d.dp;
      const y = d.by + d.ay * Math.sin(t * d.fy + d.py) + 2.5 * Math.sin(t * 3.1 + d.px) - par.y * d.dp * .6;
      const vx = d.ax * d.fx * Math.cos(t * d.fx + d.px);
      const a = clamp(vx * .18, -10, 10);
      d.g.setAttribute('transform', `translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${a.toFixed(2)}) scale(${d.s})`);

      // the tracker's box follows the drone with a little lag and noise
      const f = dt ? Math.min(1, dt * 10) : 1;
      d.sx = d.sx == null ? x : d.sx + (x - d.sx) * f;
      d.sy = d.sy == null ? y : d.sy + (y - d.sy) * f;
      const pad = 4 + 3 * d.s, hw = 58.5 * d.s + pad + Math.abs(a) * .35;
      const n = dt ? 1 : 0;
      d.cx = d.sx + jit[i * 2] * n;
      const cy = d.sy + jit[i * 2 + 1] * n;
      d.hw = hw;
      d.top = cy - 12.6 * d.s - pad;
      d.bot = cy + 16 * d.s + pad;
      d.box.setAttribute('x', (d.cx - hw).toFixed(1));
      d.box.setAttribute('y', d.top.toFixed(1));
      d.box.setAttribute('width', (hw * 2).toFixed(1));
      d.box.setAttribute('height', (d.bot - d.top).toFixed(1));
      setLabel(d, i);
      d.tag.setAttribute('x', (d.cx - hw - 1).toFixed(1));
      d.tag.setAttribute('y', (d.top - d.th).toFixed(1));
      d.txt.setAttribute('x', (d.cx - hw + 5).toFixed(1));
      d.txt.setAttribute('y', (d.top - d.th * .3).toFixed(1));
      d.grp.classList.toggle('hot', hotI === i);
      d.grp.classList.toggle('lock', lockI === i);
      if (dt && tick % 3 === 0) {
        d.pts.push(x.toFixed(1) + ',' + y.toFixed(1));
        if (d.pts.length > 32) d.pts.shift();
        d.trail.setAttribute('points', d.pts.join(' '));
      }
      // feed events when a drone crosses into or out of the detector's side
      const z = x > split;
      if (d.zone !== null && z !== d.zone) say(z ? `DRONE #${i + 1} DETECTED` : `DRONE #${i + 1} LEFT ZONE`);
      d.zone = z;
      if (z) on++;
    });

    // radar: the camera sits at the centre, drones show inside its field of view
    const sw = (t * 130) % 360;
    sweepG.setAttribute('transform', `rotate(${sw.toFixed(1)})`);
    D.forEach((d, i) => {
      const th = clamp((d.cx - 300) / 300, -1, 1) * 35 * Math.PI / 180;
      const dist = 12 + (1.3 - d.s) * 40 + ((d.top + d.bot) / 2 - d.by) * .08;
      const rx = dist * Math.sin(th), ry = -dist * Math.cos(th);
      const beta = (Math.atan2(rx, -ry) * 180 / Math.PI + 360) % 360;
      const since = (sw + 45 - beta + 720) % 360;
      d.blip.setAttribute('cx', rx.toFixed(1));
      d.blip.setAttribute('cy', ry.toFixed(1));
      d.blip.setAttribute('opacity', (lockI === i ? 1 : .2 + .8 * Math.max(0, 1 - since / 240)).toFixed(2));
      d.blip.classList.toggle('lk', lockI === i);
    });

    const lk = D[lockI];
    if (lk) {
      const my = (lk.top + lk.bot) / 2;
      lockG.setAttribute('opacity', 1);
      aim.setAttribute('d', `M0 ${my.toFixed(1)} H${W} M${lk.cx.toFixed(1)} 0 V${H}`);
      lockC.setAttribute('r', (lk.hw * .62).toFixed(1));
      lockC.setAttribute('transform', `translate(${lk.cx.toFixed(1)} ${my.toFixed(1)}) rotate(${(t * 70 % 360).toFixed(1)})`);
    } else {
      lockG.setAttribute('opacity', 0);
    }

    // hit marker and "+1 LOCK" popup after a lock
    if (hm) {
      const age = t - hm.at;
      const m = Math.max(0, 1 - age / .5);
      hmG.setAttribute('transform', `translate(${hm.x.toFixed(1)} ${hm.y.toFixed(1)}) scale(${(1 + m * .5).toFixed(2)})`);
      hmG.setAttribute('opacity', m.toFixed(2));
      pop.setAttribute('x', hm.x.toFixed(1));
      pop.setAttribute('y', (hm.y - 24 - age * 26).toFixed(1));
      pop.setAttribute('opacity', Math.max(0, 1 - age / 1.1).toFixed(2));
      if (age > 1.1 || !dt) { hmG.setAttribute('opacity', 0); pop.setAttribute('opacity', 0); hm = null; }
    }

    const sx = split.toFixed(1);
    detRect.setAttribute('x', sx);
    detRect.setAttribute('width', (W - split).toFixed(1));
    edge.setAttribute('x', sx);
    divLine.setAttribute('x1', sx);
    divLine.setAttribute('x2', sx);
    knob.setAttribute('transform', `translate(${sx} 225)`);
    lRaw.setAttribute('x', (split - 12).toFixed(1));
    lDet.setAttribute('x', (split + 12).toFixed(1));
    lRaw.style.opacity = split < 100 ? 0 : 1;
    lDet.style.opacity = split > W - 100 ? 0 : 1;
    scan.setAttribute('y', dt ? (((t % 3.6) / 3.6) * (H + 140) - 140).toFixed(1) : -200);

    feedEls.forEach((el, j) => {
      const it = feed[j];
      if (!it) { el.textContent = ''; return; }
      if (el.textContent !== it.text) el.textContent = it.text;
      const fade = dt ? clamp(5 - (t - it.at), 0, 1) : 1;
      el.setAttribute('opacity', (fade * (1 - j * .22)).toFixed(2));
    });
    trk.textContent = `TRACKS ${on} · LOCKS ${locks}`;
  };

  let raf = 0, last = 0, running = false, inView = true;
  const loop = now => {
    const dt = clamp((now - last) / 1000 || 0, 0, .05);
    last = now;
    T += dt;
    if (sweep && root.classList.contains('ready')) {
      if (sweep.at == null) sweep.at = T + .45;
      const k = clamp((T - sweep.at) / sweep.dur, 0, 1);
      split = sweep.from + (sweep.to - sweep.from) * easeIO(k);
      range.value = Math.round(split / W * 100);
      if (k >= 1) sweep = null;
    }
    render(dt);
    fpsN++;
    if (now - fpsAt > 500) {
      fpsT.textContent = Math.round(fpsN * 1000 / (now - fpsAt)) + ' FPS';
      fpsN = 0;
      fpsAt = now;
    }
    raf = requestAnimationFrame(loop);
  };
  const start = () => {
    if (running || reduce || paused || !inView || document.hidden) return;
    running = true;
    last = fpsAt = performance.now();
    fpsN = 0;
    raf = requestAnimationFrame(loop);
  };
  const stop = () => { running = false; cancelAnimationFrame(raf); };
  const still = () => { if (!running) render(0); };

  // pointer: drag the divider, hover and click drones to lock on
  const pt = e => {
    const r = svg.getBoundingClientRect();
    return [(e.clientX - r.left) * W / r.width, (e.clientY - r.top) * H / r.height, 26 * W / r.width];
  };
  const hit = (x, y) => D.findIndex(d => d.cx != null && Math.abs(x - d.cx) < d.hw && y > d.top - 8 && y < d.bot + 8);
  let drag = false;
  svg.addEventListener('pointerdown', e => {
    const [x, y, thr] = pt(e);
    if (Math.abs(x - split) < thr) {
      drag = true;
      sweep = null;
      svg.setPointerCapture(e.pointerId);
      e.preventDefault();
      return;
    }
    const i = hit(x, y);
    if (i >= 0 && i !== lockI) {
      lockI = i;
      locks++;
      say(`TARGET LOCKED · DRONE #${i + 1}`);
      if (!reduce) hm = { x, y, at: T };
    } else if (lockI >= 0) {
      lockI = -1;
      say('LOCK RELEASED');
    }
    still();
  });
  svg.addEventListener('pointermove', e => {
    const [x, y, thr] = pt(e);
    if (drag) {
      split = clamp(x, 0, W);
      range.value = Math.round(split / W * 100);
      still();
      return;
    }
    const near = Math.abs(x - split) < thr;
    hotI = near ? -1 : hit(x, y);
    svg.style.cursor = near ? 'ew-resize' : hotI >= 0 ? 'pointer' : '';
    still();
  });
  const end = () => { drag = false; };
  svg.addEventListener('pointerup', end);
  svg.addEventListener('pointercancel', end);
  svg.addEventListener('pointerleave', () => { if (!drag) { hotI = -1; still(); } });
  range.addEventListener('input', () => { sweep = null; split = range.value / 100 * W; still(); });

  // parallax: the hills and drones shift with the mouse
  if (!reduce && !coarse) {
    const hero = $('.hero');
    hero.addEventListener('pointermove', e => {
      const r = hero.getBoundingClientRect();
      par.tx = ((e.clientX - r.left) / r.width - .5) * 2;
      par.ty = ((e.clientY - r.top) / r.height - .5) * 2;
    });
    hero.addEventListener('pointerleave', () => { par.tx = 0; par.ty = 0; });
  }

  // only animate while the feed is on screen
  const sceneIO = new IntersectionObserver(es => { inView = es[0].isIntersecting; if (inView) start(); else stop(); });
  sceneIO.observe(svg);
  document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); else start(); });
  addEventListener('resize', () => D.forEach(d => { d.tw = 0; }));

  const hintText = byId('hintText');
  if (hintText && coarse) hintText.textContent = hintText.textContent.replace('Click', 'Tap');
  range.value = Math.round(split / W * 100);
  if (reduce) {
    if (svg.pauseAnimations) svg.pauseAnimations();
    fpsT.textContent = 'MOTION OFF';
  }

  // pause or play every looping animation: the feed and the background radar
  const motion = byId('motion');
  const syncMotion = () => {
    motion.textContent = paused ? 'Play animation' : 'Pause animation';
    if (paused) {
      stop();
      if (svg.pauseAnimations) svg.pauseAnimations();
      fpsT.textContent = 'PAUSED';
    } else {
      if (svg.unpauseAnimations) svg.unpauseAnimations();
      start();
    }
  };
  if (motion) {
    if (reduce) motion.hidden = true;
    else {
      if (paused) syncMotion();
      motion.addEventListener('click', () => {
        paused = !paused;
        root.classList.toggle('still', paused);
        try {
          if (paused) localStorage.setItem('pks-still', '1'); else localStorage.removeItem('pks-still');
        } catch (e) { /* storage blocked: the choice lasts for this visit */ }
        syncMotion();
      });
    }
  }
  render(0);
  start();
}

/* ---------- loading screen ---------- */
const loader = byId('loader');
if (!loader || root.classList.contains('noload')) {
  if (loader) loader.remove();
  // a visitor who arrives on a blog page has seen the site: going to Home from there skips the loader
  else try { sessionStorage.setItem('pks-seen', '1'); } catch (e) { /* storage blocked */ }
  ready();
} else {
  const fill = byId('ldFill'), dr = byId('ldDrone'), msg = byId('ldMsg'), pct = byId('ldPct'), tipEl = byId('ldTip');
  const steps = [[0, 'Loading frames'], [24, 'Running detector'], [52, 'Verifying labels'], [80, 'Benchmarking'], [100, 'Ready']];
  const tips = [
    'Drag the divider in the live feed to compare raw frames with detections.',
    'Click a drone in the live feed to lock on to it.',
    'The auto-labeling pipeline cut labeling time by 85% across 500K+ images.',
    'Every detector is benchmarked on mAP, confusion matrices and latency with one command.',
    'At AIMXL, parts were measured to 30 µm precision, 2,000 a day.',
    'First-author paper: Distributed Anomaly Detection using Federated Learning, IEEE Access.',
    'Scroll to the terminal and type help to browse this site as a folder of files.'
  ];
  let tipI = Math.floor(Math.random() * tips.length);
  tipEl.textContent = tips[tipI];
  const tipTimer = setInterval(() => { tipI = (tipI + 1) % tips.length; tipEl.textContent = tips[tipI]; }, 1500);
  // The bar is drawn from elapsed time, not frame count, so it keeps the same pace at any frame rate.
  // It climbs toward 90% while the page loads, then fills to 100% once the page has loaded (but not
  // before MIN) or once SLOW has passed, whichever comes first. style.css hides the loader on its own
  // 4.5 s after it appears, so SLOW + FILL + HOLD stays well under that.
  const MIN = 1300, SLOW = 3300, FILL = 350, HOLD = 300;
  const cssGone = loader.getAnimations ? loader.getAnimations().find(a => a.animationName === 'gone') : null;
  const t0 = cssGone && cssGone.startTime != null ? cssGone.startTime : performance.now();   // when the loader first showed
  const climb = el => (el < 1400 ? 90 * (1 - (1 - el / 1400) ** 2) : 90 + 6 * (1 - Math.exp((1400 - el) / 1500)));
  let doneAt = null, from = 0, over = false;
  const draw = p => {
    const v = Math.floor(p);
    pct.textContent = v + '%';
    fill.style.width = p + '%';
    dr.style.left = p + '%';
    msg.textContent = steps.filter(s => v >= s[0]).pop()[1];
  };
  const finish = () => {
    // in a background tab, wait until the visitor looks so the entrance plays in front of them
    if (document.hidden) { document.addEventListener('visibilitychange', finish, { once: true }); return; }
    over = true;
    draw(100);
    clearInterval(tipTimer);
    loader.classList.add('out');
    try { sessionStorage.setItem('pks-seen', '1'); } catch (e) { /* storage blocked: show the loader again next time */ }
    ready();
    setTimeout(() => loader.remove(), 800);
  };
  const settle = () => {
    if (doneAt != null) return;
    doneAt = performance.now();
    from = climb(doneAt - t0);
    setTimeout(finish, FILL + HOLD);
  };
  const since = () => performance.now() - t0;
  const onLoad = () => setTimeout(settle, Math.max(0, MIN - since()));
  if (document.readyState === 'complete') onLoad(); else addEventListener('load', onLoad, { once: true });
  setTimeout(settle, Math.max(0, SLOW - since()));
  const ldStep = now => {
    if (over) return;
    const k = doneAt == null ? 0 : clamp((now - doneAt) / FILL, 0, 1);   // rAF time can be slightly earlier than doneAt
    draw(doneAt == null ? climb(Math.max(0, now - t0)) : from + (100 - from) * (1 - (1 - k) ** 3));
    requestAnimationFrame(ldStep);
  };
  requestAnimationFrame(ldStep);
}

/* ---------- header clock (Mumbai time) ---------- */
const clock = byId('clock');
if (clock) {
  try {
    const fmt = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit', hour12: false });
    const tickClock = () => { clock.textContent = 'Mumbai ' + fmt.format(new Date()) + ' IST'; };
    tickClock();
    setInterval(tickClock, 20000);
  } catch (e) { /* no time zone support: keep the city name */ }
}

/* ---------- scroll reveals and counting figures ---------- */
function countUp(el) {
  const to = +el.dataset.count, dec = +(el.dataset.dec || 0), sep = 'sep' in el.dataset, suf = el.dataset.suf || '';
  const f = v => (sep ? Math.round(v).toLocaleString('en-US') : v.toFixed(dec)) + suf;
  const t0 = performance.now(), dur = 1400;
  const step = now => {
    const k = clamp((now - t0) / dur, 0, 1);
    el.textContent = f(to * (1 - (1 - k) ** 3));
    if (k < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}
$$('[data-count]').forEach(b => { b.dataset.final = b.textContent; });
if ('IntersectionObserver' in window && !reduce) {
  root.classList.add('io');
  $$('.cards .card').forEach((c, i) => c.style.setProperty('--d', i * .1 + 's'));
  $$('.slots .slot').forEach((c, i) => c.style.setProperty('--d', i * .07 + 's'));
  const revealIO = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add('in'); revealIO.unobserve(e.target); }
  }), { rootMargin: '0px 0px -6% 0px', threshold: .1 });
  $$('.reveal').forEach(el => revealIO.observe(el));
  const countIO = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) { countUp(e.target); countIO.unobserve(e.target); }
  }), { threshold: .6 });
  $$('[data-count]').forEach(el => countIO.observe(el));
}

/* ---------- project previews animate only while on screen ---------- */
const vizCards = $$('.card .viz').map(v => v.closest('.card'));
if ('IntersectionObserver' in window) {
  const vizIO = new IntersectionObserver(es => es.forEach(e => e.target.classList.toggle('live', e.isIntersecting)), { rootMargin: '60px 0px' });
  vizCards.forEach(c => vizIO.observe(c));
} else {
  vizCards.forEach(c => c.classList.add('live'));
}

/* ---------- section bar highlights the section in view (Home only) ---------- */
const navLinks = $$('.secbar a[href^="#"]');
if (navLinks.length && 'IntersectionObserver' in window) {
  const spyIO = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) navLinks.forEach(a => a.classList.toggle('on', a.getAttribute('href') === '#' + e.target.id));
  }), { rootMargin: '-45% 0px -50% 0px' });
  ['top', 'terminal', 'experience', 'projects', 'publication', 'skills', 'contact'].forEach(id => { const s = byId(id); if (s) spyIO.observe(s); });
}

/* ---------- blogs: topic filter on the hub, for both shelves (built from the topics on each card) ---------- */
const filters = byId('filters');
if (filters) {
  const cards = $$('.shelf .post');
  const tagsOf = c => [...c.querySelectorAll('.tags li')].map(li => li.textContent.trim());
  const topics = [...new Set(cards.flatMap(tagsOf))].sort((a, b) => a.localeCompare(b));
  if (topics.length > 1) {
    const pick = t => {
      [...filters.children].forEach(b => b.setAttribute('aria-pressed', String(b.dataset.topic === t)));
      cards.forEach(c => { c.hidden = t !== '' && !tagsOf(c).includes(t); });
      $$('.shelf').forEach(s => {   // say so when a shelf has posts, but none on this topic
        const none = s.querySelector('.none'), own = [...s.querySelectorAll('.post')];
        if (none) none.hidden = !own.length || own.some(c => !c.hidden);
      });
    };
    ['', ...topics].forEach(t => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'fchip';
      b.dataset.topic = t;
      b.textContent = t || 'All';
      b.addEventListener('click', () => pick(t));
      filters.append(b);
    });
    pick('');
    filters.hidden = false;
  }
}

/* ---------- blogs: reading progress, kept only in this browser ----------
   A part counts as read once its end (the previous/next links) comes into view. Read parts get a tick,
   the series page's button becomes "Continue with Part N", and hub cards show how far you are. */
const READ_KEY = 'pks-read';
const loadRead = () => { try { return new Set(JSON.parse(localStorage.getItem(READ_KEY) || '[]')); } catch (e) { return new Set(); } };
let readSet = loadRead();
const showRead = () => {
  $$('.parts a[data-read]').forEach(a => {
    const done = readSet.has(a.dataset.read);
    a.classList.toggle('done', done);
    let note = a.querySelector('.sr');
    if (done && !note) { note = document.createElement('span'); note.className = 'sr'; note.textContent = ' (read)'; a.append(note); }
    if (!done && note) note.remove();
  });
  const start = byId('start');
  if (start) {
    const list = $$('.series-page .parts a[data-read]');
    const num = a => a.querySelector('.pn').textContent;
    const next = list.find(a => !readSet.has(a.dataset.read));
    const go = (a, text) => { start.setAttribute('href', a.getAttribute('href')); start.firstChild.textContent = text + num(a); };   // firstChild: the text before the arrow
    if (!list.some(a => readSet.has(a.dataset.read))) go(list[0], 'Start with Part ');
    else if (next) go(next, 'Continue with Part ');
    else go(list[0], 'Read again from Part ');
  }
  $$('.series-card[data-parts]').forEach(c => {
    const urls = c.dataset.parts.split(' ').filter(Boolean), bar = c.querySelector('.progress');
    const n = urls.filter(u => readSet.has(u)).length;
    if (!bar) return;
    bar.hidden = !n;
    if (n) {
      bar.querySelector('i').style.width = (100 * n / urls.length) + '%';
      bar.querySelector('.ptext').textContent = n === urls.length ? 'All ' + n + ' read' : n + ' of ' + urls.length + ' read';
    }
  });
};
showRead();
addEventListener('pageshow', e => { if (e.persisted) { readSet = loadRead(); showRead(); } });   // back button
const partPage = $('.part-page[data-read]');
if (partPage) {
  const mark = () => {
    readSet = loadRead();
    if (readSet.has(partPage.dataset.read)) return;
    readSet.add(partPage.dataset.read);
    try { localStorage.setItem(READ_KEY, JSON.stringify([...readSet])); } catch (e) {}
    showRead();
  };
  const end = partPage.querySelector('.post-nav');
  if (end && 'IntersectionObserver' in window) {
    const endIO = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { endIO.disconnect(); mark(); } });
    endIO.observe(end);
  }
}

/* ---------- back to top ring ---------- */
const totop = byId('totop'), ring = byId('ring');
if (totop && ring) {
  const C = 2 * Math.PI * 21;
  ring.style.strokeDasharray = C;
  let queued = false;
  const upd = () => {
    queued = false;
    const max = root.scrollHeight - innerHeight;
    ring.style.strokeDashoffset = C * (1 - (max > 0 ? scrollY / max : 0));
    totop.classList.toggle('show', scrollY > innerHeight * .6);
  };
  addEventListener('scroll', () => { if (!queued) { queued = true; requestAnimationFrame(upd); } }, { passive: true });
  upd();
  totop.addEventListener('click', () => scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' }));
}

/* ---------- copy email ---------- */
const copy = byId('copy');
if (copy) {
  copy.addEventListener('click', () => {
    const done = t => { copy.textContent = t; setTimeout(() => { copy.textContent = 'Copy email'; }, 1800); };
    try {
      navigator.clipboard.writeText(copy.dataset.mail).then(() => done('Copied'), () => done('Copy failed'));
    } catch (e) {
      done('Copy failed');
    }
  });
}

/* ---------- terminal: browse the site as a folder of files ---------- */
const term = byId('term');
if (term) {
  const out = byId('termOut'), scroller = byId('termScroll'), form = byId('termForm'), input = byId('termIn'), ps = byId('termPs'), title = byId('termTitle');
  const USER = 'guest@pks', HOME = '/home/pks';
  const own = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
  const mk = (tag, cls, text) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  };
  const q1 = (el, s) => (el ? el.querySelector(s) : null);
  const qa = (el, s) => (el ? [...el.querySelectorAll(s)] : []);
  const txt = n => (n ? n.textContent.replace(/\s+/g, ' ').trim() : '');

  // Output is built from parts: plain text, {t, c} a styled span, {t, href} a link,
  // {t, run} a button that runs a command, {t, verb, node} a button that runs verb on a file.
  // Everything goes in through textContent, never as HTML.
  const part = p => {
    if (typeof p === 'string') return document.createTextNode(p);
    if (p.run || p.verb) {
      const b = mk('button', 'tb' + (p.c ? ' ' + p.c : ''), p.t);
      b.type = 'button';
      b.tabIndex = -1;
      if (p.run) b.dataset.run = p.run;
      else { b.dataset.verb = p.verb; b.dataset.path = p.node.path; }
      return b;
    }
    if (p.href) {
      const a = mk('a', p.c, p.t);
      a.href = p.href;
      a.tabIndex = -1;
      if (!/^mailto:/.test(p.href)) { a.target = '_blank'; a.rel = 'noopener'; }
      return a;
    }
    return mk('span', p.c, p.t);
  };
  const row = (parts, cls) => {
    const d = mk('div', 'tl' + (cls ? ' ' + cls : ''));
    parts.forEach(p => d.append(part(p)));
    return d;
  };
  const cell = parts => {
    const c = mk('span');
    parts.forEach(p => c.append(part(p)));
    return c;
  };
  const L = (cls, ...parts) => ({ cls, parts });   // a line with a hanging indent
  const print = (...lines) => {
    lines.forEach(l => out.append(l instanceof Node ? l : Array.isArray(l) ? row(l) : row(l.parts, l.cls)));
    while (out.childElementCount > 400) out.firstElementChild.remove();
    scroller.scrollTop = scroller.scrollHeight;
  };
  const dim = t => ({ t, c: 'tk' });
  const err = t => [{ t, c: 'te' }];
  const usage = (u, ex) => [dim('usage: ' + u + '   try '), { t: ex, run: ex }];

  // links read straight from the page
  const shortUrl = a => {
    const s = a.getAttribute('href').replace(/^mailto:/, '').replace(/^https?:\/\/(www\.)?/, '').replace(/[?#].*$/, '').replace(/\/$/, '');
    return s.length > 48 ? txt(a) : s;
  };
  const keyOf = h => (/^mailto:/.test(h) ? 'email' : /doi\.org/.test(h) ? 'doi' : /ieeexplore/.test(h) ? 'paper'
    : /drive\.google/.test(h) ? 'cert' : (h.match(/github|linkedin|orcid/) || ['link'])[0]);
  const linkRows = (el, key) => qa(el, 'a[href]').map(a => L('kv', dim((key || keyOf(a.href)).padEnd(10)), { t: shortUrl(a), href: a.href }));

  // each kind of section printed as a file; the page stays the single source of the text
  const val = b => b.dataset.final || txt(b);
  const figRow = p => L('kv', { t: val(q1(p, 'b')).padEnd(10), c: 'th' }, txt(q1(p, 'span')));
  const H = t => [{ t: '# ' + t, c: 'th' }];
  const fmt = {
    about: el => {
      const role = byId('role');
      return [H(txt(q1(el, 'h1'))), [{ t: txt(q1(el, '.callsign')), c: 'ts' }, dim(' · '), role ? role.dataset.full || txt(role) : ''],
        [], [txt(q1(el, '.lead'))], [], ...linkRows(q1(el, '.links'))];
    },
    mission: el => [
      H(txt(q1(el, 'h3'))),
      [txt(q1(el, '.org'))],
      [{ t: '[' + txt(q1(el, '.status')).toUpperCase() + ']', c: q1(el, '.live') ? 'th' : 'ts' }, ' ', dim(txt(q1(el, '.m-when')))],
      [], [{ t: '## Objectives', c: 'th' }],
      ...qa(el, '.obj li').map(li => L('li', dim('- '), txt(li))),
      [], [{ t: '## Figures', c: 'th' }],
      ...qa(el, '.fig').map(figRow)
    ],
    project: el => [
      H(txt(q1(el, 'h3'))),
      figRow(q1(el, '.fig')),
      [], [txt(q1(el, ':scope > p:not(.fig)'))], [],
      L('kv', dim('tags'.padEnd(10)), qa(el, '.tags li').map(txt).join(' · ')),
      ...linkRows(el, 'code')
    ],
    publication: el => qa(el, '.achv').flatMap((a, i) => {
      const who = q1(a, '.authors').cloneNode(true);
      who.querySelectorAll('a').forEach(x => x.remove());
      const head = txt(q1(a, 'h3')), venue = txt(q1(a, '.venue'));
      return [...(i ? [[]] : []), H(head), ...(head.includes(venue) ? [] : [[dim(venue)]]), [txt(who)], ...linkRows(a)];
    }),
    skills: el => {
      const slots = qa(el, '.slot');
      return [['{'], ...slots.map((s, i) => L('js', '  ',
        { t: JSON.stringify(txt(q1(s, 'h3')).toLowerCase().replace(/[^a-z0-9]+/g, '_')), c: 'th' }, ': [',
        ...qa(s, 'li').flatMap((li, j) => [...(j ? [', '] : []), { t: JSON.stringify(txt(li)), c: 'ts' }]),
        i < slots.length - 1 ? '],' : ']')), ['}']];
    },
    education: el => [H(txt(q1(el, 'h3'))), ...qa(el, 'p').map(p => [p.classList.contains('when') ? dim(txt(p)) : txt(p)])],
    contact: el => [H(txt(q1(el, 'h2'))), [txt(q1(el, '.wrap > p:not(.mail):not(.foot)'))], [],
      ...linkRows(q1(el, '.mail')), ...linkRows(q1(el, '.social'))]
  };
  const kind = el => (el.matches('.mission') ? 'mission' : el.matches('.card') ? 'project' : el.matches('.ach') ? 'publication'
    : el.matches('.slots') ? 'skills' : el.matches('.edu') ? 'education' : el.matches('#contact') ? 'contact' : 'about');
  const linesOf = n => fmt[kind(n.el)](n.el);
  const plain = l => (Array.isArray(l) ? l : l.parts).map(p => (typeof p === 'string' ? p : p.t)).join('').trim();

  // the folder tree comes from data-file attributes, in page order
  const home = { name: '~', dir: true, kids: [], path: '', el: byId('top') };
  $$('[data-file]').forEach(el => {
    const segs = el.dataset.file.split('/');
    const name = segs.pop();
    let d = home;
    segs.forEach(s => {
      let k = d.kids.find(n => n.name === s);
      if (!k) { k = { name: s, dir: true, kids: [], path: d.path + s + '/', parent: d, el: el.closest('section') }; d.kids.push(k); }
      d = k;
    });
    d.kids.push({ name, path: d.path + name, parent: d, el });
  });
  home.kids.push({ name: 'resume.pdf', path: 'resume.pdf', parent: home, href: 'resume.pdf' });
  const nodes = [];
  const walk = d => d.kids.forEach(n => { nodes.push(n); if (n.dir) walk(n); });
  walk(home);
  const ext = {};   // open github, open linkedin, open orcid, open email
  qa(byId('contact'), '.mail a, .social a').forEach(a => { ext[keyOf(a.href)] = a; });

  let cwd = home, prev = home, left = false;
  const where = () => '~' + (cwd.path ? '/' + cwd.path.slice(0, -1) : '');
  const prompt = () => {
    ps.replaceChildren(part({ t: USER, c: 'tu' }), ':', part({ t: where(), c: 'tp' }), '$');
    title.textContent = USER + ': ' + where();
  };
  const echoLine = s => print([{ t: USER, c: 'tu' }, ':', { t: where(), c: 'tp' }, '$ ', { t: s, c: 'tc' }]);

  // paths: relative, ~, .., /home/pks/..., any case, extension optional
  const bare = s => s.toLowerCase().replace(/\/$/, '').replace(/\.[a-z]+$/, '');
  const resolve = raw => {
    let p = raw.trim(), n = cwd;
    if (p.startsWith(HOME)) p = '~' + p.slice(HOME.length);
    if (p === '~' || p.startsWith('~/') || p.startsWith('/')) { n = home; p = p.replace(/^~?\/?/, ''); }
    for (const seg of p.split('/').filter(Boolean)) {
      if (seg === '.') continue;
      if (seg === '..') { n = n.parent || home; continue; }
      if (!n.dir) return null;
      const lo = seg.toLowerCase();
      n = n.kids.find(k => k.name.toLowerCase() === lo) || n.kids.find(k => bare(k.name) === bare(seg));
      if (!n) return null;
    }
    return n;
  };
  const rel = path => (path.startsWith(cwd.path) ? path.slice(cwd.path.length) : '~/' + path) || '.';
  const nb = n => ({ t: n.name + (n.dir ? '/' : ''), verb: n.dir ? 'ls' : n.href ? 'open' : 'cat', node: n, c: n.dir ? 'td' : n.href ? 'ts' : '' });
  const brief = n => {
    if (n.dir) return n.kids.length + ' files';
    if (n.href) return 'PDF, opens in a new tab';
    const e = n.el;
    const s = e.matches('.slots') ? qa(e, '.slot h3').map(txt).join(', ') : e.matches('#contact') ? txt(q1(e, '.mail')) : txt(q1(e, 'h1, h3'));
    return s.length > 46 ? s.slice(0, 45) + '…' : s;
  };

  // "did you mean": edit distance that counts a swapped pair of letters as one edit
  const osa = (a, b) => {
    const d = [];
    for (let i = 0; i <= a.length; i++) d[i] = [i];
    for (let j = 0; j <= b.length; j++) d[0][j] = j;
    for (let i = 1; i <= a.length; i++) {
      for (let j = 1; j <= b.length; j++) {
        d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
        if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
      }
    }
    return d[a.length][b.length];
  };
  const near = (w, list) => {
    let best = null, bd = w.length > 3 ? 3 : 2;
    list.forEach(x => { const v = osa(w, x); if (v < bd) { bd = v; best = x; } });
    return best;
  };
  const guess = p => {
    const w = bare(p.split('/').filter(Boolean).pop() || '');
    if (!w || w === '.' || w === '..') return null;
    return nodes.find(n => bare(n.name).includes(w)) || nodes.find(n => bare(n.name) === near(w, nodes.map(k => bare(k.name))));
  };
  const miss = (verb, p) => {
    const n = guess(p);
    if (!n) return ['Run ', { t: 'ls', run: 'ls' }, ' to see the files here.'];
    const v = n.dir ? (verb === 'cat' ? 'ls' : verb) : n.href ? 'open' : verb === 'cd' || verb === 'ls' ? 'cat' : verb;
    return ['Did you mean ', { t: v + ' ' + rel(n.path), verb: v, node: n }, '?'];
  };

  // open: scroll to the section or card, then it locks on
  const go = n => {
    const el = n.el || byId('top');
    left = true;
    print([dim('Opening '), { t: '~/' + n.path, c: n.dir ? 'td' : 'tc' }, dim(' on the page…')]);
    const top = el.closest('#top');
    const panel = el.matches('.panel, .card');
    const fl = panel ? el : top ? q1(top, 'h1') : q1(el.closest('section, footer') || el, 'h2');
    if (!el.hasAttribute('tabindex')) el.setAttribute('tabindex', '-1');
    el.focus({ preventScroll: true });
    const r = el.getBoundingClientRect();
    const seen = r.top >= 0 && r.bottom <= innerHeight;
    if (top) scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
    else el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: r.height < innerHeight * .7 ? 'center' : 'start' });
    let done = false;
    const fire = () => {
      if (done || !fl) return;
      done = true;
      const cls = panel ? 'pflash' : 'hflash';
      fl.classList.remove(cls);
      void fl.offsetWidth;   // restart the animation
      fl.classList.add(cls);
      setTimeout(() => fl.classList.remove(cls), 2000);
    };
    if (reduce || (seen && !top)) fire();
    else { addEventListener('scrollend', fire, { once: true }); setTimeout(fire, 1000); }
  };
  const openUrl = (href, label) => {
    const mail = /^mailto:/.test(href);
    print([dim('Opening '), { t: label, href }, dim(mail ? ' in your mail app…' : ' in a new tab…')]);
    const a = mk('a');
    a.href = href;
    if (!mail) { a.target = '_blank'; a.rel = 'noopener'; }
    a.click();
  };

  const hist = [];
  const cmds = {
    help() {
      const g = mk('div', 'tgrid');
      [['ls', 'list the files here'], ['ls projects', 'list a folder'], ['cd experience', 'change folder (cd .. goes back)'],
        ['cat about.txt', 'print a file'], ['open skills.json', 'jump to it on the page'], ['tree', 'show every file'],
        ['grep yolo', 'search every file'], ['resume', 'open the PDF resume'], ['history', 'list earlier commands'], ['clear', 'clear the screen']]
        .forEach(([c, d]) => g.append(cell([{ t: c, run: c }]), cell([dim(d)])));
      print([{ t: 'Click a command to run it, or type your own.', c: 'th' }], g,
        [dim('Also: pwd, whoami, date, echo, exit. Paths work as in a shell, with ~, .. and Tab completion.')]);
    },
    ls(args, name) {
      const flags = args.filter(a => a.startsWith('-')).join('');
      const long = name === 'll' || flags.includes('l'), dots = name === 'la' || flags.includes('a');
      const paths = args.filter(a => !a.startsWith('-'));
      const list = paths.length ? paths : ['.'];
      list.forEach((p, i) => {
        const n = resolve(p);
        if (!n) return print(err(`ls: cannot access '${p}': No such file or directory`), miss('ls', p));
        if (list.length > 1) print(...(i ? [[]] : []), [{ t: p + ':', c: 'th' }]);
        const items = n.dir ? n.kids : [n];
        if (long) {
          const g = mk('div', 'tgrid g3');
          items.forEach(k => g.append(cell([dim(k.dir ? 'dr-xr-xr-x' : '-r--r--r--')]), cell([nb(k)]), cell([dim(brief(k))])));
          return print(g);
        }
        const r = mk('div', 'tl tls');
        if (dots && n.dir) r.append(part(dim('.')), part(dim('..')));
        items.forEach(k => r.append(part(nb(k))));
        print(r);
      });
    },
    cd(args, name) {
      const p = name === 'cd..' ? '..' : args[0];
      const n = !p || p === '~' ? home : p === '-' ? prev : resolve(p);
      if (!n) return print(err(`cd: ${p}: No such file or directory`), miss('cd', p));
      if (!n.dir) {
        const v = n.href ? 'open' : 'cat';
        return print(err(`cd: ${p}: Not a directory`), ['Try ', { t: v + ' ' + rel(n.path), verb: v, node: n }]);
      }
      prev = cwd;
      cwd = n;
      prompt();
    },
    pwd() { print([HOME + (cwd.path ? '/' + cwd.path.slice(0, -1) : '')]); },
    cat(args) {
      if (!args.length) return print(usage('cat <file>', 'cat about.txt'));
      args.forEach(p => {
        const n = resolve(p);
        if (!n) return print(err(`cat: ${p}: No such file or directory`), miss('cat', p));
        if (n.dir) return print(err(`cat: ${p}: Is a directory`), ['Try ', { t: 'ls ' + rel(n.path), verb: 'ls', node: n }, ' or ', { t: 'open ' + rel(n.path), verb: 'open', node: n }]);
        if (n.href) return print(err(`cat: ${n.name}: binary file`), ['Run ', { t: 'open ' + rel(n.path), verb: 'open', node: n }, ' to view it.']);
        print(...linesOf(n), [], [dim('↳ '), { t: 'open ' + rel(n.path), verb: 'open', node: n }, dim('  shows it on the page')]);
      });
    },
    open(args) {
      const p = args[0];
      const key = p ? p.toLowerCase() : '';
      if (own(ext, key)) return openUrl(ext[key].href, shortUrl(ext[key]));
      const n = p ? resolve(p) : cwd;
      if (!n) return print(err(`open: ${p}: No such file or directory`), miss('open', p));
      if (n.href) return openUrl(n.href, n.name);
      go(n);
    },
    tree(args) {
      const n = args[0] ? resolve(args[0]) : cwd;
      if (!n || !n.dir) return print(err(`tree: ${args[0]}: not a folder`));
      let dirs = 0, files = 0;
      print([{ t: n === home ? '~' : '~/' + n.path.slice(0, -1), c: 'td' }]);
      const draw = (d, pre) => d.kids.forEach((k, i) => {
        const end = i === d.kids.length - 1;
        print([dim(pre + (end ? '└── ' : '├── ')), nb(k)]);
        if (k.dir) { dirs++; draw(k, pre + (end ? '    ' : '│   ')); } else files++;
      });
      draw(n, '');
      print([], [dim(`${dirs} ${dirs === 1 ? 'directory' : 'directories'}, ${files} files`)]);
    },
    grep(args) {
      const w = args.filter(a => !a.startsWith('-')).join(' ');
      if (!w) return print(usage('grep <word>', 'grep yolo'));
      const esc = w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const test = new RegExp(esc, 'i'), each = new RegExp(esc, 'gi');
      const inFiles = new Set();
      let hits = 0;
      nodes.filter(n => !n.dir && !n.href).forEach(n => linesOf(n).forEach(l => {
        const s = plain(l);
        if (hits >= 40 || !test.test(s)) return;
        hits++;
        inFiles.add(n);
        const parts = [{ t: n.path, verb: 'cat', node: n, c: 'tp' }, dim(': ')];
        let at = 0;
        s.replace(each, (m, i) => { parts.push(s.slice(at, i), { t: m, c: 'tm' }); at = i + m.length; return m; });
        parts.push(s.slice(at));
        print(parts);
      }));
      const f = inFiles.size;
      print([dim(hits ? `${hits} ${hits === 1 ? 'match' : 'matches'} in ${f} ${f === 1 ? 'file' : 'files'}` : `No matches for "${w}". Try a tool or skill, like grep python.`)]);
    },
    whoami() { print(['guest'], [dim('A visitor on the portfolio of ' + txt(q1(byId('top'), 'h1')) + '. Try '), { t: 'cat about.txt', run: 'cat about.txt' }]); },
    history() { hist.forEach((h, i) => print([dim(String(i + 1).padStart(4) + '  '), { t: h, run: h }])); },
    clear() { out.replaceChildren(); },
    date() { print([new Date().toString().replace(/\s*\(.*\)$/, '')]); },
    echo(args) { print([args.join(' ')]); },
    resume() { openUrl('resume.pdf', 'resume.pdf'); },
    exit() { print([dim('logout')]); go(resolve('~/experience')); },
    sudo(args) {
      if (/^hire/i.test(args[0] || '')) return cmds.hire();
      print(err('guest is not in the sudoers file. This incident will be reported.'), [dim('Need more access? Try '), { t: 'sudo hire', run: 'sudo hire' }]);
    },
    hire() { print([{ t: 'Permission granted.', c: 'ts' }]); go(resolve('~/contact.txt')); }
  };
  const alias = { dir: 'ls', ll: 'ls', la: 'ls', 'cd..': 'cd', goto: 'open', man: 'help', '?': 'help', cls: 'clear',
    type: 'cat', more: 'cat', less: 'cat', head: 'cat', logout: 'exit', quit: 'exit', cv: 'resume' };
  const readOnly = ['rm', 'mv', 'cp', 'touch', 'mkdir', 'rmdir', 'chmod', 'chown', 'ln', 'nano', 'vim', 'vi', 'emacs'];

  const exec = c => {
    if (/[|>]/.test(c)) return print(err('Pipes and redirects are not supported here.'), ['Try ', { t: 'grep yolo', run: 'grep yolo' }]);
    const [first, ...args] = (c.match(/"[^"]*"|'[^']*'|\S+/g) || []).map(a => a.replace(/^(["'])(.*)\1$/, '$2'));
    const name = first.toLowerCase();
    const key = own(alias, name) ? alias[name] : name;
    if (own(cmds, key)) return cmds[key](args, name);
    if (readOnly.includes(name)) return print(err(`${name}: read-only file system`), ['This portfolio can only be read. Try ', { t: 'cat about.txt', run: 'cat about.txt' }]);
    const sug = near(name, Object.keys(cmds));
    const fix = sug && [sug, ...args].join(' ');
    print(err(`${first}: command not found`), fix ? ['Did you mean ', { t: fix, run: fix }, '?'] : ['Run ', { t: 'help', run: 'help' }, ' to see every command.']);
  };

  let hi = -1, draft = '', booted = false, demo = 0, demoOn = false;
  const run = raw => {
    const s = raw.trim();
    left = false;
    if (!booted) boot(true);
    echoLine(s);
    if (!s) return;
    if (hist[hist.length - 1] !== s) hist.push(s);
    if (hist.length > 100) hist.shift();
    hi = -1;
    s.split(/\s*(?:&&|;)\s*/).filter(Boolean).forEach(exec);
  };

  // Tab: complete a command or a path (only with text in the line, so Tab still moves focus)
  const complete = () => {
    const v = input.value;
    const m = v.match(/^(.*?)(\S*)$/);
    const head = m[1], last = m[2];
    let cands, base = '', pre = last;
    if (!head.trim() || /(&&|;)\s*$/.test(head)) {
      cands = Object.keys(cmds).filter(c => c.startsWith(last.toLowerCase())).map(c => c + ' ');
    } else {
      const cut = last.lastIndexOf('/') + 1;
      base = last.slice(0, cut);
      pre = last.slice(cut);
      const d = base ? resolve(base) : cwd;
      if (!d || !d.dir) return false;
      cands = d.kids.filter(k => k.name.toLowerCase().startsWith(pre.toLowerCase())).map(k => k.name + (k.dir ? '/' : ' '));
    }
    if (!cands.length) return false;
    if (cands.length === 1) { input.value = head + base + cands[0]; return true; }
    const common = cands.reduce((a, b) => {
      let i = 0;
      while (i < a.length && i < b.length && a[i].toLowerCase() === b[i].toLowerCase()) i++;
      return a.slice(0, i);
    });
    if (common.length > pre.length) { input.value = head + base + common; return true; }
    echoLine(v);
    const r = mk('div', 'tl tls');
    cands.forEach(c => r.append(part(dim(c.trim()))));
    print(r);
    return true;
  };
  const toEnd = () => requestAnimationFrame(() => input.setSelectionRange(input.value.length, input.value.length));

  input.addEventListener('keydown', e => {
    if (e.key === 'Tab' && !e.shiftKey && !e.altKey && !e.ctrlKey && !e.metaKey && input.value.trim()) {
      if (complete()) e.preventDefault();
    } else if (e.key === 'ArrowUp' && hist.length) {
      e.preventDefault();
      if (hi < 0) { draft = input.value; hi = hist.length; }
      hi = Math.max(0, hi - 1);
      input.value = hist[hi];
      toEnd();
    } else if (e.key === 'ArrowDown' && hi >= 0) {
      e.preventDefault();
      hi++;
      input.value = hi < hist.length ? hist[hi] : draft;
      if (hi >= hist.length) hi = -1;
      toEnd();
    } else if (e.key === 'Escape' && input.value) {
      e.preventDefault();
      input.value = '';
      hi = -1;
    } else if (e.ctrlKey && (e.key === 'l' || e.key === 'L')) {
      e.preventDefault();
      out.replaceChildren();
    } else if (e.key === 'PageUp' || e.key === 'PageDown') {
      e.preventDefault();
      scroller.scrollBy(0, (e.key === 'PageUp' ? -.8 : .8) * scroller.clientHeight);
    }
  });
  form.addEventListener('submit', e => {
    e.preventDefault();
    const v = input.value;
    input.value = '';
    run(v);
  });
  // after a mouse click keep typing in the prompt; keyboard users keep their place
  const after = e => { if (e.detail && !left && !coarse) input.focus({ preventScroll: true }); };
  out.addEventListener('click', e => {
    const b = e.target.closest('button.tb');
    if (!b) return;
    stopDemo();
    run(b.dataset.run || b.dataset.verb + ' ' + rel(b.dataset.path));
    after(e);
  });
  qa(byId('termChips'), '[data-cmd]').forEach(b => b.addEventListener('click', e => {
    stopDemo();
    run(b.dataset.cmd);
    after(e);
  }));
  term.addEventListener('click', e => {
    if (coarse || e.target.closest('button, a, input') || String(getSelection())) return;
    input.focus({ preventScroll: true });
  });

  // first view: a short banner, then it types "ls" for you
  const stamp = () => new Date().toLocaleString('en-US', { weekday: 'short', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).replace(/,/g, '');
  const stopDemo = () => {
    if (!demoOn) return;
    demoOn = false;
    clearTimeout(demo);
    input.value = '';
  };
  function boot(quiet) {
    if (booted) return;
    booted = true;
    let last = '';
    try {
      last = localStorage.getItem('pks-login') || '';
      localStorage.setItem('pks-login', stamp());
    } catch (e) { /* storage blocked */ }
    print([{ t: 'PKS shell 1.0', c: 'th' }, dim(' · read-only portfolio filesystem')],
      [dim(last ? `Last login: ${last} on tty1` : 'First login on tty1. Welcome.')],
      ['Type ', { t: 'help', run: 'help' }, ' for commands, or pick a quick command. Every section of this page is a file.'], []);
    if (quiet) return;
    if (reduce) { run('ls'); return; }
    demoOn = true;
    let i = 0;
    const step = () => {
      if (!demoOn) return;
      if (i < 2) { input.value = 'ls'.slice(0, ++i); demo = setTimeout(step, 150); return; }
      demo = setTimeout(() => {
        if (!demoOn) return;
        demoOn = false;
        input.value = '';
        run('ls');
      }, 420);
    };
    demo = setTimeout(step, 700);
  }
  input.addEventListener('focus', () => { stopDemo(); if (!booted) boot(true); });

  prompt();
  if ('IntersectionObserver' in window) {
    const tio = new IntersectionObserver(es => {
      if (es.some(e => e.isIntersecting)) { tio.disconnect(); whenReady(() => boot(false)); }
    }, { threshold: .35 });
    tio.observe(term);
  } else {
    whenReady(() => boot(false));
  }
}
}
