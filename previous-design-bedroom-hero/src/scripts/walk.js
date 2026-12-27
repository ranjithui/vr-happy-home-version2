import { WebGLRenderer, Scene, Group, PerspectiveCamera, Fog, Color, TextureLoader, CanvasTexture, SRGBColorSpace, Mesh, PlaneGeometry, BoxGeometry, MeshBasicMaterial, DoubleSide, Vector3 } from 'three';

const DEEP = 0x0b281e, GOLD = 0xe9c58d, GAP = 9, TILT = 0.28;
const smooth = (x) => x * x * (3 - 2 * x), clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));

export function startWalk(root) {
  const canvas = root.querySelector('canvas'), stage = root.querySelector('.walk-stage');
  const items = [...root.querySelectorAll('.walk-list li')], dots = [...root.querySelectorAll('.walk-nav button')];
  const n = items.length;
  let gl;
  try { gl = new WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); }
  catch { root.classList.remove('live'); return; }
  gl.setClearColor(DEEP); gl.outputColorSpace = SRGBColorSpace;
  const scene = new Scene(), cam = new PerspectiveCamera(45, 1, 0.1, 80);
  scene.background = new Color(DEEP); scene.fog = new Fog(DEEP, 8, 27);

  // reflections fade out away from the floor line
  const g = document.createElement('canvas'); g.width = 4; g.height = 128;
  const x = g.getContext('2d'), fade = x.createLinearGradient(0, 128, 0, 0);
  fade.addColorStop(0, '#5a5a5a'); fade.addColorStop(0.42, '#000'); x.fillStyle = fade; x.fillRect(0, 0, 4, 128);
  const alpha = new CanvasTexture(g);

  let tall, photos = [], poses = [], cur = -1, target = 0, mx = 0, my = 0, raf = 0, last = 0, near = false, active = -1;
  const load = new TextureLoader();

  function build() {
    photos.forEach((p) => { scene.remove(p.group); p.group.traverse((o) => { o.geometry?.dispose(); o.material?.map?.dispose(); o.material?.dispose(); }); });
    const w = tall ? 3.2 : 4.8, h = tall ? 4 : 3.2;
    photos = items.map((li, i) => {
      const side = i % 2 ? 1 : -1, group = new Group();
      const mat = new MeshBasicMaterial({ color: 0x173f30, toneMapped: false });
      const pic = new Mesh(new PlaneGeometry(w, h), mat);
      const frame = new Mesh(new BoxGeometry(w + 0.09, h + 0.09, 0.07), new MeshBasicMaterial({ color: GOLD })); frame.position.z = -0.045;
      const mm = new MeshBasicMaterial({ color: 0x173f30, alphaMap: alpha, transparent: true, side: DoubleSide, depthWrite: false });
      const mirror = new Mesh(new PlaneGeometry(w, h), mm); mirror.scale.y = -1; mirror.position.y = -h - 0.16;
      group.add(pic, frame, mirror);
      group.position.set(side * (tall ? 2.1 : 2.6), 0, -i * GAP); group.rotation.y = -side * TILT; scene.add(group);
      return { group, mat, mm, src: tall ? li.dataset.tall : li.dataset.wide, asked: false };
    });
  }

  function fetchPhotos(from) {
    photos.forEach((p, i) => {
      if (p.asked || Math.abs(i - from) > 2) return; p.asked = true;
      load.load(p.src, (t) => { t.colorSpace = SRGBColorSpace; t.anisotropy = 8; for (const m of [p.mat, p.mm]) { m.map = t; m.color.set(0xffffff); m.needsUpdate = true; } wake(); });
    });
  }

  function size() {
    const W = stage.clientWidth, H = stage.clientHeight, was = tall; tall = W <= 700 || W < H;
    if (was !== tall) build();
    gl.setPixelRatio(Math.min(devicePixelRatio, 1.75)); gl.setSize(W, H, false);
    cam.fov = tall ? 58 : 45; cam.aspect = W / H;
    // leave room for the caption: beside the photo on wide screens, below it on phones
    cam.setViewOffset(W, H, tall ? 0 : -W * 0.15, tall ? H * 0.09 : -H * 0.02, W, H); cam.updateProjectionMatrix();
    const k = 2 * Math.tan((cam.fov * Math.PI) / 360), pw = tall ? 3.2 : 4.8, ph = tall ? 4 : 3.2;
    const d = Math.max(ph / ((tall ? 0.6 : 0.66) * k), pw / ((tall ? 0.86 : 0.58) * k * cam.aspect));
    scene.fog.near = d + 0.8; scene.fog.far = d + 21;
    poses = photos.map(({ group: p }) => ({ pos: new Vector3(p.position.x + Math.sin(p.rotation.y) * d, 0, p.position.z + Math.cos(p.rotation.y) * d), yaw: p.rotation.y }));
    read(); wake();
  }

  function read() {
    const r = root.getBoundingClientRect(), room = r.height - stage.clientHeight;
    target = clamp(-r.top / room) * (n - 1);
  }

  function draw(now) {
    raf = 0; const dt = Math.min(0.05, (now - last) / 1000 || 0.016); last = now;
    if (cur < 0) cur = target; cur += (target - cur) * (1 - Math.exp(-dt * 7));
    if (Math.abs(target - cur) < 0.0008) cur = target;
    const i = Math.min(n - 2, Math.floor(cur)), f = smooth(clamp((cur - i - 0.16) / 0.68)), a = poses[i], b = poses[i + 1];
    cam.position.lerpVectors(a.pos, b.pos, f); cam.rotation.y = a.yaw + (b.yaw - a.yaw) * f;
    const tx = mx * 0.22, ty = -my * 0.12; cam.position.x += tx; cam.position.y = ty; cam.rotation.x = -ty * 0.12;
    gl.render(scene, cam);
    const at = Math.round(cur);
    if (at !== active) { active = at; items.forEach((e, k) => e.classList.toggle('on', k === at)); dots.forEach((e, k) => (k === at ? e.setAttribute('aria-current', 'step') : e.removeAttribute('aria-current'))); fetchPhotos(at); }
    if (cur !== target) wake();
  }
  // Only draws while the scene is on screen and something has changed.
  function wake() { if (near && !raf && poses.length) raf = requestAnimationFrame(draw); }

  new ResizeObserver(size).observe(stage);
  new IntersectionObserver(([e]) => { near = e.isIntersecting; last = performance.now(); if (near) read(); wake(); }).observe(root);
  addEventListener('scroll', () => { if (near) { read(); wake(); } }, { passive: true });
  if (matchMedia('(hover: hover)').matches) stage.addEventListener('pointermove', (e) => { mx = e.clientX / innerWidth - 0.5; my = e.clientY / innerHeight - 0.5; wake(); });
  dots.forEach((b, i) => b.addEventListener('click', () => { const r = root.getBoundingClientRect(); scrollTo({ top: scrollY + r.top + ((r.height - stage.clientHeight) * i) / (n - 1), behavior: 'smooth' }); }));
  canvas.addEventListener('webglcontextlost', () => root.classList.remove('live'));
}
