// The opening. As the visitor scrolls, the queue shuffles forward like paper puppets, a new colour slides up, and the next bag swings in.
// Nothing here changes a number, and it all stays still if the visitor prefers less motion.
if (!calm) {
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), ease = t => t * t * (3 - 2 * t);
  const hero = document.querySelector('.hero'), scenes = [...document.querySelectorAll('.scene')], bags = [...document.querySelectorAll('.bag')], queue = document.querySelector('.queue'), people = [...queue.children];
  const LINES = [$('line').textContent, 'It scores every client on spend, loyalty, waiting time and how unlikely they are to resell.', 'Visitors should have the same chance as locals. A manager always makes the final decision.'];
  let arrive = 0, tilt = 0, swing = 0, push = 0, line = 0, last = scrollY, running = false, from = 0;
  const draw = () => {
    const t = clamp(scrollY / Math.max(1, hero.offsetHeight - innerHeight)); if (hero.getBoundingClientRect().bottom < 0) return;
    const show = [1, ease(clamp((t - .16) / .24)), ease(clamp((t - .56) / .24))];
    scenes.forEach((s, i) => { if (i) s.style.clipPath = `inset(${((1 - show[i]) * 100).toFixed(2)}% 0 0 0)`; });
    bags.forEach((b, i) => { const k = i ? show[i] : arrive; b.style.transform = `translateY(${((1 - k) * 46).toFixed(2)}%) rotate(${(swing + tilt * 1.6 + (1 - k) * 7).toFixed(2)}deg)`; });
    const step = innerHeight * .012, walked = arrive * innerWidth * .5 + t * innerHeight * .75;
    queue.style.transform = `translateX(${(walked - innerWidth * .5).toFixed(1)}px)`;
    people.forEach((p, i) => { const f = walked / step / 3.4 + i * 1.9, moving = clamp(Math.abs(push) * 14 + (arrive < 1 ? 1 : 0)); p.style.transform = `translateY(${(-Math.abs(Math.sin(f)) * step * moving).toFixed(2)}px) rotate(${(Math.sin(f) * 3.2 * moving).toFixed(2)}deg)`; });
    const n = t < .3 ? 0 : t < .7 ? 1 : 2; if (n !== line) { line = n; $('line').textContent = LINES[n]; }
  };
  // One loop: it runs while anything is still moving, then stops
  const loop = now => { from ||= now; const k = clamp((now - from) / 2600); arrive = 1 - (1 - k) ** 3; push = (push - swing * .035) * .93; swing += push; draw(); if (k < 1 || Math.abs(swing) + Math.abs(push) > .02) requestAnimationFrame(loop); else { swing = push = 0; running = false; draw(); } };
  const start = () => { if (!running) { running = true; requestAnimationFrame(loop); } };
  addEventListener('scroll', () => { push += clamp((scrollY - last) * .0035, -.22, .22); last = scrollY; start(); }, { passive: true });
  addEventListener('resize', start); hero.addEventListener('pointermove', e => { if (e.pointerType !== 'touch') { tilt = e.clientX / innerWidth * 2 - 1; if (!running) draw(); } });
  draw(); start();
}
