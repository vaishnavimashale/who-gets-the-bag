// The turning scenes. People cut from old prints circle a handbag, passing in front of it and then behind it.
// Scrolling and dragging turn the scene, and otherwise it drifts. In the opening, each half turn brings round the next bag and its colour.
// It is decoration only: no result depends on it. If the visitor prefers less motion, every scene is drawn once and stays still.
{
  const TAU = Math.PI * 2, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), ease = t => t * t * (3 - 2 * t), mod = (a, n) => ((a % n) + n) % n;
  const COLOURS = ['var(--pink)', 'var(--yellow)', 'var(--sky)'], colours = [...document.querySelectorAll('.colour')], hero = document.querySelector('.hero');
  const LINES = [$('line').textContent, 'It scores every client on spend, loyalty, waiting time and how unlikely they are to resell.', 'Visitors should have the same chance as locals. A manager always makes the final decision.'];
  const travel = () => clamp(scrollY / Math.max(1, hero.offsetHeight - innerHeight));
  let still = calm, frame = 0, before = 0, line = 0;

  const scenes = [...document.querySelectorAll('[data-round]')].map((el, k) => {
    const s = { el, big: el.dataset.round === 'hero', people: [...el.querySelectorAll('.person')], bags: [...el.querySelectorAll('.bag')], drift: k * .037, drag: 0, speed: 0, held: false, seen: false, entry: calm ? 1 : 0 };
    s.size = () => { const px = n => { const d = document.createElement('i'); d.style.cssText = `position:absolute;visibility:hidden;width:var(${n})`; el.append(d); const w = d.getBoundingClientRect().width; d.remove(); return w; }; s.rx = px('--rx'); s.lift = px('--lift'); };
    // Dragging spins the scene. Letting go leaves it coasting for a moment.
    let x = 0;
    el.addEventListener('pointerdown', e => { if (calm || e.button) return; s.held = true; s.speed = 0; x = e.clientX; el.setPointerCapture(e.pointerId); });
    el.addEventListener('pointermove', e => { if (!s.held) return; const d = (e.clientX - x) / Math.max(320, el.clientWidth) * 1.1; x = e.clientX; s.drag += d; s.speed = d; run(); });
    for (const k of ['pointerup', 'pointercancel']) el.addEventListener(k, () => { s.held = false; run(); });
    s.size(); return s;
  });

  const draw = s => {
    const t = s.big ? travel() : 0, arrive = 1 - (1 - s.entry) ** 3, turn = s.drag + s.drift + (s.big ? t * .8 : 0) - (1 - arrive) * 1.0; // in whole turns
    s.people.forEach((p, i) => {
      const a = (turn + i / s.people.length) * TAU, front = Math.cos(a), size = .78 + .22 * front;
      // The cut-outs turn too: seen from the front on the near side, mirrored on the far side, and edge-on for a moment between
      const face = Math.tanh(front * 16), hop = Math.abs(Math.sin(a * s.people.length * .9)) * 5 * (still ? 0 : 1);
      p.style.transform = `translate(${(Math.sin(a) * s.rx).toFixed(1)}px,${(-(1 - front) / 2 * s.lift - hop).toFixed(1)}px) scale(${(size * face).toFixed(3)},${size.toFixed(3)}) rotate(${(Math.sin(a * s.people.length * .9) * (still ? 0 : 1.6)).toFixed(2)}deg)`;
      p.style.zIndex = Math.round(100 + front * 50 - (front < 0 ? 1 : 0));
    });
    if (s.big) {
      const half = t * 2 + s.drag * 2 - (1 - arrive) * 3, turned = settle(half), n = Math.round(turned), angle = 180 * (turned - n), now = mod(n, 3);
      s.bags.forEach((b, i) => { b.style.visibility = i === now ? 'visible' : 'hidden'; b.style.zIndex = 100; b.style.transform = `rotateY(${angle.toFixed(1)}deg)`; });
      const base = Math.floor(half), sweep = ease(clamp((half - base - .2) / .6));
      colours[0].style.background = COLOURS[mod(base, 3)]; colours[1].style.background = COLOURS[mod(base + 1, 3)]; colours[1].style.clipPath = `inset(0 0 0 ${((1 - sweep) * 100).toFixed(2)}%)`;
      const l = t < .3 ? 0 : t < .75 ? 1 : 2; if (l !== line) { line = l; $('line').textContent = LINES[l]; }
    } else s.bags.forEach(b => { b.style.zIndex = 100; b.style.transform = `rotateY(${(settle(turn * 2) * 180).toFixed(1)}deg)`; });
  };
  // Half turns that linger face-on, so the bag is only edge-on for a moment
  function settle(h) { const n = Math.floor(h), f = h - n; return n + ease(clamp((f - .2) / .6)); }

  const loop = now => {
    const dt = Math.min(50, now - (before || now)) / 1000; before = now; let moving = false;
    for (const s of scenes) {
      if (!s.seen) continue;
      if (s.entry < 1) { s.entry = Math.min(1, s.entry + dt / (s.big ? 3 : 2)); moving = true; }
      if (!s.held && Math.abs(s.speed) > .0002) { s.drag += s.speed; s.speed *= .94; moving = true; } else if (!s.held) s.speed = 0;
      if (!s.held && s.speed === 0 && s.big && !still) { const near = Math.round(s.drag * 2) / 2; s.drag += (near - s.drag) * Math.min(1, dt * 3); } // the bag comes to rest face-on
      if (!still) { s.drift += dt / (s.big ? 70 : 32); moving = true; }
      draw(s);
    }
    frame = moving ? requestAnimationFrame(loop) : 0; if (!frame) before = 0;
  };
  const run = () => { if (!frame && !calm) frame = requestAnimationFrame(loop); };
  scenes.forEach(draw);
  const watch = new IntersectionObserver(es => { es.forEach(e => { scenes.find(s => s.el === e.target).seen = e.isIntersecting; }); run(); });
  if (!calm) scenes.forEach(s => watch.observe(s.el));
  addEventListener('scroll', run, { passive: true });
  addEventListener('resize', () => { scenes.forEach(s => { s.size(); draw(s); }); });
  if (calm) document.querySelector('.spin').hidden = true;
  $('still').addEventListener('click', () => { still = !still; $('still').textContent = still ? 'Play' : 'Pause'; run(); });
}
