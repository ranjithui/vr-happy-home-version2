// The loading film: words follow the film's own clock, then its last frame becomes two doors that open onto the page.
export function playIntro(root) {
  const $ = (s) => root.querySelector(s), html = document.documentElement, film = $('[data-intro-film]'), skip = $('[data-intro-skip]');
  const doors = [...root.querySelectorAll('.door')], lines = [...root.querySelectorAll('.intro-words span')], beats = [...root.querySelectorAll('.intro-words p')];
  const behind = [...document.querySelectorAll('.skip, .top, main > :not([data-intro]), .foot, body > aside')];
  const WELCOME = 5.55; let opened = false, raf = 0;
  window.introReady = true;
  behind.forEach((e) => { e.inert = true; }); scrollTo(0, 0);

  // each door takes its half of the frame on screen, cropped exactly like the full-screen film
  const hang = () => {
    const W = root.clientWidth, H = root.clientHeight, vw = film.videoWidth, vh = film.videoHeight; if (!vw || film.readyState < 2) return;
    const s = Math.max(W / vw, H / vh), x = (W - vw * s) / 2, y = (H - vh * s) / 2, q = Math.min(2, devicePixelRatio || 1);
    doors.forEach((d, i) => { const c = d.querySelector('canvas'), half = W / 2; c.width = Math.ceil(half * q); c.height = Math.ceil(H * q); const g = c.getContext('2d'); g.scale(q, q); g.drawImage(film, x - i * half, y, vw * s, vh * s); });
  };
  const done = () => { root.remove(); html.classList.remove('intro-open'); };
  const open = async () => {
    if (opened) return; opened = true; cancelAnimationFrame(raf); film.pause(); root.classList.add('welcome');
    try { sessionStorage.setItem('intro', '1'); } catch { /* private mode: it simply plays again */ }
    // do not open onto an empty picture, but never wait long for it
    const hero = document.querySelector('.hero-film img');
    await Promise.race([hero?.decode().catch(() => {}), new Promise((r) => setTimeout(r, 1800))]);
    html.classList.replace('intro-on', 'intro-open'); hang(); behind.forEach((e) => { e.inert = false; });
    if (root.contains(document.activeElement)) document.querySelector('.brand')?.focus({ preventScroll: true });
    root.classList.add('open');
    setTimeout(done, 2300);
  };
  const tick = () => {
    const t = film.currentTime;
    lines.forEach((l) => l.classList.toggle('on', t >= +l.dataset.from)); beats.forEach((b) => b.classList.toggle('gone', t >= +b.dataset.to));
    root.classList.toggle('welcome', t >= WELCOME); root.style.setProperty('--t', film.duration ? t / film.duration : 0);
    raf = requestAnimationFrame(tick);
  };

  skip.addEventListener('click', open); film.addEventListener('ended', open);
  const esc = (e) => { if (e.key === 'Escape') { open(); removeEventListener('keydown', esc); } }; addEventListener('keydown', esc);
  // 4K on computers, once enough has arrived to play without stalling; phones and slow lines get the light 720p film, and a very slow line gets the page
  let slow; const small = () => { film.src = film.dataset.src; slow = setTimeout(open, 4500); film.play().catch((e) => { if (e.name !== 'AbortError') open(); }); };
  film.addEventListener('playing', () => { clearTimeout(slow); setTimeout(open, 14000); }, { once: true });
  let late = 0; film.addEventListener('error', () => { if (late) { clearTimeout(late); late = 0; if (!opened) small(); } else open(); });
  if (innerWidth >= 1000) {
    late = setTimeout(() => { late = 0; if (!opened) small(); }, 3000);
    film.addEventListener('canplaythrough', () => { clearTimeout(late); if (!opened) film.play().catch(open); }, { once: true });
    film.preload = 'auto'; film.src = film.dataset.big;
  } else small();
  tick();
}
