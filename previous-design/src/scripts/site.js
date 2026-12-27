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

// hero video: honour reduced motion and data saver, always offer a pause control
const video = $('[data-hero]');
if (video) {
  const btn = $('[data-vid]'), quiet = matchMedia('(prefers-reduced-motion: reduce)').matches || navigator.connection?.saveData;
  const sync = () => { btn.textContent = video.paused ? 'Play video' : 'Pause video'; };
  video.addEventListener('play', sync); video.addEventListener('pause', sync);
  btn.addEventListener('click', () => (video.paused ? video.play() : video.pause()));
  if (!quiet) video.play().catch(sync); sync();
}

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

// room finder
const finder = $('[data-finder]');
if (finder) {
  let n = 2; const out = $('[data-count]', finder), note = $('[data-note]', finder), items = $$('.roomlist li', finder), pics = $$('.finder-photos picture', finder);
  const show = (i) => { items.forEach((x, k) => x.classList.toggle('on', k === i)); pics.forEach((x, k) => x.classList.toggle('on', k === i)); };
  const draw = () => {
    out.textContent = n; let first = -1, count = 0;
    items.forEach((x, i) => { const fit = +x.dataset.guests >= n; x.classList.toggle('no', !fit); if (fit) { count++; if (first < 0) first = i; } });
    $('[data-step="-1"]', finder).disabled = n <= 1; $('[data-step="1"]', finder).disabled = n >= 12;
    note.textContent = first < 0 ? `For ${n} guests, take two rooms or apartments. You can book more than one in the same request.`
      : count === items.length ? `Every room fits ${n === 1 ? 'one guest' : n + ' guests'}. Rooms are priced per night, not per person.` : `${count} of our 5 rooms fit ${n} guests.`;
    show(first);
  };
  $$('[data-step]', finder).forEach((b) => b.addEventListener('click', () => { n += +b.dataset.step; draw(); }));
  items.forEach((x, i) => { x.addEventListener('mouseenter', () => show(i)); x.addEventListener('focusin', () => show(i)); });
}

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
const wa = $('.wa'), clear = $('.hero') || form;
if (wa && clear) new IntersectionObserver(([e]) => wa.classList.toggle('away', e.isIntersecting)).observe(clear);
