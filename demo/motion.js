// Movement tied to scrolling and the pointer. Nothing here changes a number, and it all stays still if the visitor prefers less motion.
if (!calm) {
  const all = q => [...document.querySelectorAll(q)], clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), ease = t => t * t * (3 - 2 * t);
  const hero = document.querySelector('.hero'), scenes = all('.scene'), bags3 = all('.bag'), pans = all('.pan'), medals = all('.plaque img');
  const LINES = [$('line').textContent, 'It scores every client on spend, loyalty, waiting time and how unlikely they are to resell.', 'Visitors should have the same chance as locals. A manager always makes the final decision.'];
  let opened = 0, tx = 0, ty = 0, px = 0, py = 0, queued = false, line = 0, swing = 0, push = 0, swinging = false, lastY = scrollY;
  // How far an element has travelled through the window: 0 as it enters at the bottom, 1 as it leaves at the top
  const through = e => { const b = e.getBoundingClientRect(); return clamp((innerHeight - b.top) / (innerHeight + b.height)); };
  const draw = () => {
    queued = false;
    const t = clamp(scrollY / Math.max(1, hero.offsetHeight - innerHeight)), b = ease(clamp((t - .16) / .26)), c = ease(clamp((t - .56) / .26));
    if (hero.getBoundingClientRect().bottom > 0) {
      scenes.forEach((s, i) => { s.style.setProperty('--lx', (50 + px * 12 - (1 - opened) * 90 + Math.sin(t * Math.PI * 2) * 10).toFixed(1) + '%'); });
      scenes[0].style.setProperty('--r', (opened * 150).toFixed(1) + '%'); scenes[1].style.setProperty('--r', (b * 150).toFixed(1) + '%'); scenes[2].style.setProperty('--r', (c * 150).toFixed(1) + '%');
      const step = Math.sin(t * Math.PI * 4) * 5; // The bag turns a little as each scene opens
      bags3.forEach((g, i) => { g.style.setProperty('--ry', (step + px * 7).toFixed(2) + 'deg'); g.style.setProperty('--rx', (py * -3).toFixed(2) + 'deg'); g.style.setProperty('--rz', swing.toFixed(2) + 'deg'); g.style.setProperty('--by', (i ? 14 * (1 - (i === 1 ? b : c)) : (1 - opened) * 60).toFixed(1) + 'vh'); g.style.setProperty('--bz', (.97 + .08 * clamp(t * 1.9 - i * .5)).toFixed(4)); });
      const n = t < .3 ? 0 : t < .7 ? 1 : 2; if (n !== line) { line = n; const p = $('line'); p.textContent = LINES[n]; p.animate([{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'none' }], { duration: 500, easing: 'ease-out' }); }
    }
    pans.forEach((p, i) => p.style.setProperty('--y', (-15 + 14 * (i % 2 ? 1 - through(p) : through(p))).toFixed(2) + '%'));
    medals.forEach(m => { const v = ease(clamp((through(m) - .06) / .3)); m.style.setProperty('--r', (v * 50).toFixed(1) + '%'); m.style.setProperty('--z', (1.18 - .18 * v).toFixed(4)); m.style.setProperty('--turn', ((through(m) - .5) * 36 + swing).toFixed(2) + 'deg'); }); // Each part's fabric opens like the first scene
  };
  const ask4 = () => { if (!queued) { queued = true; requestAnimationFrame(draw); } };
  // Scrolling sets the bags swinging a little, like something hung on a hook, until they come to rest
  const sway = () => { push += -swing * .035; push *= .93; swing += push; draw(); if (Math.abs(swing) + Math.abs(push) > .02) requestAnimationFrame(sway); else { swing = push = 0; swinging = false; draw(); } };
  addEventListener('scroll', () => { push += clamp((scrollY - lastY) * .0035, -.22, .22); lastY = scrollY; if (!swinging) { swinging = true; requestAnimationFrame(sway); } }, { passive: true }); addEventListener('resize', ask4);
  // The bag leans towards the pointer, then settles
  const lean = () => { px += (tx - px) * .09; py += (ty - py) * .09; draw(); if (Math.abs(tx - px) + Math.abs(ty - py) > .004) requestAnimationFrame(lean); else leaning = false; };
  let leaning = false;
  hero.addEventListener('pointermove', e => { if (e.pointerType === 'touch') return; tx = e.clientX / innerWidth * 2 - 1; ty = e.clientY / innerHeight * 2 - 1; if (!leaning) { leaning = true; requestAnimationFrame(lean); } });
  // Opening: the first scene opens like a lens and the bag rises into place
  const t0 = performance.now(), open = now => { opened = 1 - (1 - clamp((now - t0) / 1900)) ** 3; draw(); if (opened < 1) requestAnimationFrame(open); };
  draw(); requestAnimationFrame(open);
  // Bars grow the first time they are seen
  const seen = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('grow'); seen.unobserve(e.target); } }), { threshold: .3 });
  all('#cmp > div').forEach(e => seen.observe(e));
}
