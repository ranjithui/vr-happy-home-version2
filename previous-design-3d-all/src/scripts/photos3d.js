// Two CSS 3D arrangements of the same photo buttons. Each photo still opens the full-size viewer.
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];

/** Horizontal drag on `el`. A drag never counts as a click, and vertical swipes still scroll the page. */
function drag(el, { move, end }) {
  let x0 = null, last = 0, t = 0, v = 0, moved = false;
  el.addEventListener('pointerdown', (e) => { if (e.button) return; x0 = last = e.clientX; t = e.timeStamp; v = 0; moved = false; });
  addEventListener('pointermove', (e) => {
    if (x0 === null) return;
    if (!moved && Math.abs(e.clientX - x0) > 8) { moved = true; el.classList.add('dragging'); }
    if (!moved) return;
    v = (e.clientX - last) / Math.max(1, e.timeStamp - t); move?.(e.clientX - last); last = e.clientX; t = e.timeStamp;
  });
  const stop = () => { if (x0 === null) return; const d = last - x0; x0 = null; el.classList.remove('dragging'); if (moved) end?.(d, v); };
  addEventListener('pointerup', stop); addEventListener('pointercancel', stop);
  el.addEventListener('dragstart', (e) => e.preventDefault());
  el.addEventListener('click', (e) => { if (moved) { e.preventDefault(); e.stopPropagation(); moved = false; } }, true);
}

/** Room photos standing in an arc; one faces the visitor. */
export function arc(root) {
  const shots = $$('[data-shot]', root), n = shots.length, half = Math.floor(n / 2), reach = n < 5 ? 1 : 2; let at = 0;
  const go = (k) => {
    at = (k + n) % n;
    shots.forEach((b, i) => { const d = ((i - at + n + half) % n) - half, a = Math.abs(d); b.style.setProperty('--k', d); b.style.setProperty('--a', a); b.classList.toggle('front', !d); b.classList.toggle('far-off', a > reach); });
    $('[data-pcap]', root).textContent = shots[at].dataset.alt; $('[data-pat]', root).textContent = `${at + 1} of ${n}`;
  };
  root.classList.add('arc'); go(0);
  $('[data-pprev]', root).addEventListener('click', () => go(at - 1)); $('[data-pnext]', root).addEventListener('click', () => go(at + 1));
  const box = $('.shots', root);
  drag(box, { end: (d) => { if (Math.abs(d) > 40) go(at + (d < 0 ? 1 : -1)); } });
  // a side photo comes forward first; the front photo opens the viewer
  box.addEventListener('click', (e) => { const b = e.target.closest('[data-shot]'); if (b && !b.classList.contains('front')) { e.stopPropagation(); go(shots.indexOf(b)); } }, true);
}

/** The gallery hung on the inside of a cylinder, with the visitor at its centre. */
export function wall(root) {
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const box = $('.shots', root), all = $$('[data-shot]', root);
  let STEP = 20, on = !calm, rot = 0, goal = 0, max = 0, raf = 0, rows = 2, list = all, pitch = 1;
  const ring = document.createElement('div'); ring.className = 'ring'; ring.append(...all); box.append(ring);

  const paint = () => {
    ring.style.setProperty('--rot', `${rot}deg`);
    list.forEach((b, i) => b.classList.toggle('far-off', on && Math.abs(Math.floor(i / rows) * STEP - rot) > 58));
    $('[data-pprev]', root).disabled = goal <= 0.01; $('[data-pnext]', root).disabled = goal >= max - 0.01;
  };
  const tick = () => { raf = 0; rot += (goal - rot) * (calm ? 1 : 0.12); if (Math.abs(goal - rot) < 0.02) rot = goal; paint(); if (rot !== goal) raf = requestAnimationFrame(tick); };
  const turn = (g) => { goal = Math.min(max, Math.max(0, g)); raf ||= requestAnimationFrame(tick); };
  const layout = () => {
    list = all.filter((b) => !b.hidden); root.classList.toggle('wall', on);
    if (!on) return;
    rows = innerWidth < innerHeight ? 3 : 2; if (list.length < 9) rows = 1; STEP = rows === 1 ? 26 : 20;
    const w = Math.min(rows === 1 ? 620 : 420, innerWidth * (rows === 1 ? 0.76 : 0.6)), h = w / 1.5, gap = 20;
    pitch = w + gap; const R = pitch / (2 * Math.tan((STEP * Math.PI) / 360));
    root.style.setProperty('--w', `${w}px`); root.style.setProperty('--h', `${h}px`); root.style.setProperty('--r3', `${R}px`); root.style.setProperty('--wall-h', `${rows * h + (rows - 1) * gap}px`);
    list.forEach((b, i) => { b.style.setProperty('--deg', `${Math.floor(i / rows) * STEP}deg`); b.style.setProperty('--y', `${((i % rows) - (rows - 1) / 2) * (h + gap)}px`); });
    max = (Math.ceil(list.length / rows) - 1) * STEP; goal = Math.min(goal, max); rot = Math.min(rot, max); paint();
  };
  const mode = (w) => { on = w; $$('[data-view]', root).forEach((b) => b.setAttribute('aria-pressed', (b.dataset.view === 'wall') === on)); layout(); };
  $$('[data-view]', root).forEach((b) => b.addEventListener('click', () => mode(b.dataset.view === 'wall')));
  $('[data-pprev]', root).addEventListener('click', () => turn(Math.round(goal / STEP) * STEP - 2 * STEP)); $('[data-pnext]', root).addEventListener('click', () => turn(Math.round(goal / STEP) * STEP + 2 * STEP));
  drag(box, { move: (d) => { if (on) { goal = Math.min(max, Math.max(0, goal - (d / pitch) * STEP)); rot = goal; paint(); } }, end: (d, v) => { if (on) turn(goal - ((v * 260) / pitch) * STEP); } });
  ring.addEventListener('focusin', (e) => { if (on && e.target.matches(':focus-visible')) turn(Math.floor(list.indexOf(e.target) / rows) * STEP); });
  root.addEventListener('filtered', () => { goal = rot = 0; layout(); turn(Math.min(max, STEP)); });
  addEventListener('resize', layout); mode(on); goal = rot = Math.min(max, STEP * (rows === 3 ? 1 : 1.5)); paint();
}
