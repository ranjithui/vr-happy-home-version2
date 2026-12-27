import { playIntro } from './intro.js';
import { glide } from './scroll.js';
import { arc, wall } from './photos3d.js';
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const addDays = (s, n) => { const [y, m, d] = s.split('-').map(Number); return iso(new Date(y, m - 1, d + n)); };
const nights = (a, b) => { const t = (s) => { const [y, m, d] = s.split('-').map(Number); return Date.UTC(y, m - 1, d); }; return a && b ? Math.round((t(b) - t(a)) / 864e5) : 0; };
const nice = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }); };
const inr = (n) => '₹' + n.toLocaleString('en-IN');
const today = iso(new Date());

// menu
const menu = $('[data-menu-dialog]');
$('[data-menu]')?.addEventListener('click', () => menu.showModal());
$('[data-close]', menu)?.addEventListener('click', () => menu.close());
$$('a', menu).forEach((a) => a.addEventListener('click', () => menu.close()));

// loading film, once per visit
const intro = $('[data-intro]');
if (intro && !intro.hidden) playIntro(intro);

// linked check-in / check-out fields
$$('[data-dates]').forEach((f) => {
  const a = f.elements.in, b = f.elements.out; if (!a || !b) return;
  const q = new URLSearchParams(location.search), ok = (s) => /^\d{4}-\d\d-\d\d$/.test(s || '');
  a.min = today;
  a.value = ok(q.get('in')) && q.get('in') >= today ? q.get('in') : today;
  b.value = ok(q.get('out')) && q.get('out') > a.value ? q.get('out') : addDays(a.value, 1);
  const link = () => { if (!a.value) return; b.min = addDays(a.value, 1); if (!b.value || b.value <= a.value) b.value = b.min; };
  link(); a.addEventListener('change', link);
});

// header turns solid once the page moves
const top = $('[data-top].over');
if (top) { const f = () => top.classList.toggle('solid', scrollY > 40); addEventListener('scroll', f, { passive: true }); f(); }

// watch the hero film on its own, without text over it
const film = $('[data-film]');
if (film) {
  const v = $('video', film);
  $('[data-watch]').addEventListener('click', () => { if (!v.src) v.src = v.dataset.src; film.showModal(); v.currentTime = 0; v.play().catch(() => {}); });
  $('[data-film-close]', film).addEventListener('click', () => film.close());
  film.addEventListener('close', () => { v.pause(); });
}

// guest reviews, one at a time
const says = $('[data-reviews]');
if (says) {
  const list = $$('blockquote', says), at = $('[data-at]', says); let i = 0;
  const go = (k) => { i = (k + list.length) % list.length; list.forEach((x, n) => x.classList.toggle('on', n === i)); at.textContent = `${i + 1} of ${list.length}`; };
  $('[data-rprev]', says).addEventListener('click', () => go(i - 1)); $('[data-rnext]', says).addEventListener('click', () => go(i + 1));
}

const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

// the mouse wheel glides
if (!calm && matchMedia('(hover: hover)').matches) glide();

// 3D walk: the scene code is only fetched when the visitor gets near it
const walk = $('[data-walk].live');
if (walk) new IntersectionObserver(([e], o) => { if (!e.isIntersecting) return; o.disconnect(); import('./walk.js').then((m) => m.startWalk(walk)).catch(() => walk.classList.remove('live')); }, { rootMargin: '1200px 0px' }).observe(walk);

// 3D room stage: a big card and the next room as a small card; they swap places
const stage = $('[data-stage]');
if (stage) {
  const row = $('.cards', stage), cards = $$('.card', stage), n = cards.length, EVERY = 4500, TICK = 100; let at = 0, wasFront = true, since = 0, held = 0;
  const tabs = cards.map((c, i) => { const b = document.createElement('button'), p = document.createElement('span'); b.type = 'button'; b.textContent = $('h3', c).textContent; p.textContent = $('.card-price b', c).textContent; b.append(p); b.addEventListener('click', () => go(i)); $('.stage-tabs', stage).append(b); return b; });
  const go = (k) => {
    at = (k + n) % n; since = 0; tabs.forEach((b, i) => b.setAttribute('aria-pressed', i === at));
    cards.forEach((c, i) => { const d = (i - at + n) % n; c.classList.remove('front', 'next', 'past', 'wait'); c.classList.add(d === 0 ? 'front' : d === 1 ? 'next' : d === n - 1 ? 'past' : 'wait'); });
  };
  go(at); stage.classList.add('on');
  $('[data-sprev]', stage).addEventListener('click', () => go(at - 1)); $('[data-snext]', stage).addEventListener('click', () => go(at + 1));
  // a click on the small card brings it forward; a click on the big card, or on any Enquire button, follows its link
  let swiped = false;
  cards.forEach((c, i) => {
    c.addEventListener('pointerdown', () => { wasFront = i === at; });
    c.addEventListener('click', (e) => { if (swiped) e.preventDefault(); else if (!wasFront && !e.target.closest('.card-foot')) { e.preventDefault(); go(i); } else if (e.target.closest('.card-photo')) $('h3 a', c).click(); wasFront = true; swiped = false; });
  });
  let x0 = null, y0 = 0;
  row.addEventListener('touchstart', (e) => { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; swiped = false; held = Date.now() + 8000; }, { passive: true });
  row.addEventListener('touchend', (e) => { const t = e.changedTouches[0], dx = t.clientX - x0; if (x0 !== null && Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(t.clientY - y0) * 1.5) { swiped = true; go(at + (dx < 0 ? 1 : -1)); setTimeout(() => { swiped = false; }, 400); } x0 = null; }, { passive: true });
  // the slides move on by themselves; they wait while a guest moves the mouse over them, touches or tabs through them
  if (!calm) {
    const stop = $('[data-spause]', stage); let off = false, seen = false;
    new IntersectionObserver(([e]) => { seen = e.isIntersecting; }, { threshold: 0.4 }).observe(row);
    row.addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse' && (e.movementX || e.movementY)) held = Math.max(held, Date.now() + 2000); });
    stop.hidden = false; stage.classList.add('auto');
    stop.addEventListener('click', () => { off = !off; stage.classList.toggle('still', off); stop.setAttribute('aria-label', off ? 'Play the slides' : 'Pause the slides'); });
    setInterval(() => {
      const tabbing = $(':focus-visible', stage);
      if (off || !seen || (tabbing && tabbing !== stop) || document.hidden || Date.now() < held || $('dialog[open]') || document.documentElement.classList.contains('intro-on')) return;
      since += TICK; if (since >= EVERY) go(at + 1); stage.style.setProperty('--p', since / EVERY);
    }, TICK);
  }
}

// surfaces that lean towards the pointer
if (!calm && matchMedia('(hover: hover)').matches) $$('[data-tilt], .stage .card, .cards.four .card').forEach((t) => {
  t.addEventListener('pointermove', (e) => { const r = t.getBoundingClientRect(); t.style.setProperty('--rx', (0.5 - (e.clientY - r.top) / r.height).toFixed(3)); t.style.setProperty('--ry', ((e.clientX - r.left) / r.width - 0.5).toFixed(3)); });
  t.addEventListener('pointerleave', () => { t.style.setProperty('--rx', 0); t.style.setProperty('--ry', 0); });
});

// line icons draw themselves once, when the amenities come into view
const band = $('.band ul');
if (band && !calm) { $$('.icon *', band).forEach((e) => e.setAttribute('pathLength', 1)); band.classList.add('draw'); new IntersectionObserver(([e], o) => { if (e.isIntersecting) { band.classList.add('drawn'); o.disconnect(); } }, { threshold: 0.35 }).observe(band); }

// 3D photo arrangements; set up before the viewer so a side photo can come forward first
const photos = $('[data-photos]');
if (photos?.dataset.photos === 'arc') arc(photos);
if (photos?.dataset.photos === 'wall') wall(photos);

// photo viewer and gallery filters
const box = $('[data-lightbox]');
if (box) {
  const all = $$('[data-shot]'); let i = 0; const im = $('img', box), cap = $('p', box);
  const vis = () => all.filter((x) => !x.hidden);
  const go = (k) => { const v = vis(); i = (k + v.length) % v.length; im.src = v[i].dataset.shot; im.alt = v[i].dataset.alt; cap.textContent = v[i].dataset.alt; };
  all.forEach((b) => b.addEventListener('click', () => { go(vis().indexOf(b)); box.showModal(); }));
  $('[data-prev]', box).addEventListener('click', () => go(i - 1)); $('[data-next]', box).addEventListener('click', () => go(i + 1)); $('[data-x]', box).addEventListener('click', () => box.close());
  box.addEventListener('keydown', (e) => { if (e.key === 'ArrowLeft') go(i - 1); if (e.key === 'ArrowRight') go(i + 1); });
  $$('[data-filter]').forEach((b) => b.addEventListener('click', () => {
    $$('[data-filter]').forEach((x) => x.setAttribute('aria-pressed', x === b));
    all.forEach((s) => { s.hidden = b.dataset.filter !== 'all' && s.dataset.group !== b.dataset.filter; });
    photos?.dispatchEvent(new Event('filtered'));
  }));
}

// enquiry forms: validate, then hand a written request to WhatsApp or email
const form = $('[data-enquiry]');
if (form) {
  const kind = form.dataset.enquiry, el = form.elements, err = $('.err', form), q = new URLSearchParams(location.search);
  const rooms = JSON.parse($('[data-rooms]')?.textContent || '[]');
  if (kind === 'stay') {
    const r = q.get('room'); if (r && rooms.some((x) => x.slug === r)) el.room.value = r;
    const g = Math.floor(+q.get('guests')); if (g >= 1 && g <= 30) el.guests.value = g;
    // arriving with only a guest count: start on the smallest room that fits, or enough of the largest
    if (g >= 1 && g <= 30 && !r) { const fit = rooms.find((x) => x.guests >= g) || rooms.at(-1); el.room.value = fit.slug; el.count.value = Math.min(5, Math.ceil(g / fit.guests)); }
    const pick = () => rooms.find((x) => x.slug === el.room.value);
    const sum = () => {
      const p = pick(), n = nights(el.in.value, el.out.value), c = +el.count.value, g = +el.guests.value;
      if (n > 0) { $('[data-line]').textContent = `${c} × ${p.name}, ${n} ${n === 1 ? 'night' : 'nights'}`; $('[data-total]').textContent = inr(p.price * n * c); }
      else { $('[data-line]').textContent = 'Choose a check-out date after check-in.'; $('[data-total]').textContent = '–'; }
      const need = Math.ceil(g / p.guests);
      $('[data-fit]').textContent = g > p.guests * c ? `${g} guests need at least ${need} of these. Raise the number of rooms, or choose a larger one.` : '';
      return g <= p.guests * c;
    };
    form.addEventListener('input', sum); form.addEventListener('change', sum); sum(); form._fits = sum;
  }
  $$('input[type=date]', form).forEach((d) => { d.min ||= today; });
  const problems = () => {
    $$('[aria-invalid]', form).forEach((x) => x.removeAttribute('aria-invalid'));
    const bad = (x, m) => { x.setAttribute('aria-invalid', 'true'); x.focus(); return m; };
    if (kind === 'stay' && nights(el.in.value, el.out.value) < 1) return bad(el.out, 'Check-out must be after check-in.');
    for (const d of $$('input[type=date]', form)) if (d.required && !d.value) return bad(d, 'Choose a date.');
    for (const d of $$('input[type=date]', form)) if (d.value && d.value < today) return bad(d, 'That date has passed. Choose today or later.');
    if (el.guests) { const v = +el.guests.value, max = +el.guests.max; if (!Number.isInteger(v) || v < 1 || v > max) return bad(el.guests, `Enter the number of guests, from 1 to ${max}.`); }
    if (kind === 'stay' && !form._fits()) return bad(el.count, 'There are more guests than this booking can hold. Add a room or choose a larger one.');
    if (el.name.value.trim().length < 2) return bad(el.name, kind === 'stay' ? 'Enter your name so we know who is coming.' : 'Enter your name so we know who to reply to.');
    if (el.phone.value.replace(/\D/g, '').length < 10) return bad(el.phone, 'Enter a phone number with at least 10 digits.');
    if (kind === 'contact' && !el.note.value.trim()) return bad(el.note, 'Write your message first.');
    return '';
  };
  const text = () => {
    const L = []; const note = el.note.value.trim();
    if (kind === 'stay') { const p = rooms.find((x) => x.slug === el.room.value), n = nights(el.in.value, el.out.value), c = +el.count.value;
      L.push('Booking request for VR Happy Homes, Coimbatore', '', `Room: ${c} × ${p.name}`, `Check in: ${nice(el.in.value)}`, `Check out: ${nice(el.out.value)} (${n} ${n === 1 ? 'night' : 'nights'})`, `Guests: ${el.guests.value}`, `Estimate: ${inr(p.price * n * c)}`); }
    if (kind === 'month') L.push('Long stay enquiry for VR Happy Homes, Coimbatore', '', `Room: ${el.room.value}`, `Moving in: ${nice(el.date.value)}`, `Months: ${el.months.value}`);
    if (kind === 'event') L.push('Event enquiry for Veda Banquet Hall, Coimbatore', '', `Event: ${el.event.value}`, `Date: ${nice(el.date.value)}`, `Guests: ${el.guests.value}`);
    if (kind === 'contact') L.push('Message for VR Happy Homes, Coimbatore');
    L.push('', `Name: ${el.name.value.trim()}`, `Phone: ${el.phone.value.trim()}`); if (note) L.push(`Note: ${note}`);
    return L.join('\n');
  };
  const sent = $('[data-sent]', form);
  form.addEventListener('submit', (e) => {
    e.preventDefault(); const m = problems(); err.textContent = m; sent.textContent = ''; if (m) return;
    const t = text(), mail = e.submitter?.value === 'email';
    const url = mail ? `mailto:${form.dataset.email}?subject=${encodeURIComponent(t.split('\n')[0])}&body=${encodeURIComponent(t.replace(/\n/g, '\r\n'))}` : `https://wa.me/${form.dataset.wa}?text=${encodeURIComponent(t)}`;
    form.dataset.last = url; if (mail) location.href = url; else window.open(url, '_blank', 'noopener');
    sent.textContent = `${mail ? 'Your email app' : 'WhatsApp'} should now be open with your request written out. Press send there to reach us. If nothing opened, `;
    const again = document.createElement('a'); again.href = url; again.textContent = mail ? 'open the email' : 'open WhatsApp'; if (!mail) { again.target = '_blank'; again.rel = 'noopener'; }
    sent.append(again, ' or call us.');
  });
}

// keep the floating WhatsApp button clear of the hero booking bar and of forms
const wa = $('.wa'), clear = [$('.hero') || form, walk].filter(Boolean), inView = new Set();
if (wa) clear.forEach((c) => new IntersectionObserver(([e]) => { inView[e.isIntersecting ? 'add' : 'delete'](c); wa.classList.toggle('away', inView.size > 0); }, { rootMargin: c === walk ? '-45% 0px' : '0px' }).observe(c));
