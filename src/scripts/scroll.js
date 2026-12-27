// Mouse-wheel scrolling that glides instead of stepping. Trackpads, touch, keyboard and the scrollbar keep the browser's own scrolling.
const EASE = 9; // higher settles sooner

export function glide() {
  const page = document.scrollingElement; let goal = 0, at = 0, raf = 0, last = 0;
  const max = () => page.scrollHeight - innerHeight;
  // a wheel turns in whole notches; a trackpad sends small or fractional steps
  const wheel = (e) => e.deltaMode === 1 || (Math.abs(e.wheelDeltaY || 0) >= 120 && e.wheelDeltaY % 120 === 0);
  // boxes that scroll by themselves come first
  const inner = (el, dy) => {
    for (; el && el !== document.body && el !== page; el = el.parentElement) {
      if (el.scrollHeight > el.clientHeight + 1 && /auto|scroll/.test(getComputedStyle(el).overflowY) && (dy < 0 ? el.scrollTop > 0 : el.scrollTop + el.clientHeight < el.scrollHeight - 1)) return true;
    }
    return false;
  };
  const stop = () => { cancelAnimationFrame(raf); raf = 0; };
  const step = (now) => {
    // something else moved the page (keyboard, scrollbar, a link): let it have control
    if (Math.abs(scrollY - at) > 3) return stop();
    const dt = Math.min(0.05, Math.max(0, now - last) / 1000); last = now; // a frame can be stamped before the wheel event
    goal = Math.min(goal, max()); let next = at + (goal - at) * (1 - Math.exp(-dt * EASE));
    if (Math.abs(goal - next) < 0.5) next = goal;
    scrollTo({ top: next, behavior: 'instant' }); at = next;
    raf = next === goal ? 0 : requestAnimationFrame(step);
  };
  addEventListener('wheel', (e) => {
    if (e.defaultPrevented || e.ctrlKey || e.shiftKey || !e.deltaY || !wheel(e)) return;
    if (document.documentElement.classList.contains('intro-on') || document.querySelector('dialog[open]') || inner(e.target, e.deltaY)) return;
    e.preventDefault();
    if (!raf) { at = goal = scrollY; last = performance.now(); }
    goal = Math.max(0, Math.min(max(), goal + (e.deltaMode === 1 ? e.deltaY * 34 : e.deltaY)));
    if (!raf) raf = requestAnimationFrame(step);
  }, { passive: false });
  for (const t of ['pointerdown', 'keydown']) addEventListener(t, stop, { passive: true });
}
