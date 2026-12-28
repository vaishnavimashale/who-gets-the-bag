// Animation that plays as each piece comes into view or changes. Text and results are always the real ones; if the visitor prefers less motion, none of this runs.
if (!calm) {
  const all = (q, r = document) => [...r.querySelectorAll(q)], OUT = 'cubic-bezier(.2,.7,.2,1)', SPRING = 'cubic-bezier(.3,1.5,.5,1)';
  const play = (el, frames, duration, delay = 0, easing = OUT) => el.animate(frames, { duration, delay, easing, fill: 'backwards' });
  const watch = (els, fn, threshold = .25) => { const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { io.unobserve(e.target); fn(e.target); } }), { threshold }); els.forEach(e => io.observe(e)); };
  const onChange = (el, fn) => new MutationObserver(fn).observe(el, { childList: true });

  // Titles rise letter by letter. Screen readers still get the whole title.
  const split = h => { const text = h.textContent; h.setAttribute('aria-label', text); h.innerHTML = text.split(' ').map(w => `<span class="word" aria-hidden="true">${[...w].map(l => `<span>${l}</span>`).join('')}</span>`).join(' '); return all('.word > span', h); };
  const rise = (letters, delay = 0, gap = 45) => letters.forEach((l, i) => play(l, [{ transform: 'translateY(110%) rotate(8deg)' }, { transform: 'none' }], 900, delay + i * gap));
  rise(split(document.querySelector('h1')), 500);
  play(document.querySelector('.intro'), [{ clipPath: 'inset(-12px 100% -12px -12px)' }, { clipPath: 'inset(-12px)' }], 1100, 250);

  // Each part's plate: the brass border draws itself, the number rolls up, then the title arrives
  all('.plaque').forEach(p => {
    p.classList.add('drawn'); p.insertAdjacentHTML('afterbegin', '<svg class="rule" aria-hidden="true"><rect pathLength="1"/><rect pathLength="1"/></svg>');
    const letters = split(p.querySelector('.h')), number = p.querySelector(':scope > span'), text = p.querySelector('div p'), lines = all('rect', p);
    [...letters, number, text, ...lines].forEach(e => { e.style.opacity = 0; });
    watch([p], () => {
      [...letters, number, text, ...lines].forEach(e => { e.style.opacity = ''; });
      lines.forEach((l, i) => play(l, [{ strokeDashoffset: i ? -1 : 1 }, { strokeDashoffset: 0 }], 1900, 0, 'ease-in-out'));
      play(number, [{ transform: 'translateY(60%) scale(.8)', opacity: 0 }, { transform: 'none', opacity: 1 }], 1000, 150);
      rise(letters, 350, 60); play(text, [{ opacity: 0, transform: 'translateY(16px)' }, { opacity: 1, transform: 'none' }], 800, 800);
    }, .3);
  });

  // Headings, text and lists settle into place. Blocks that measure their own positions only fade.
  const still = '.alloc, .desk, .ask, .mixrow', movers = all('#guide > *:not(ol), .steps li, .uses li, .sub > *:not(#tip), .sub.split > div > *, .biz > div, dl > *').filter(e => !e.matches('.pan') && e.getBoundingClientRect().top > innerHeight);
  movers.forEach(e => { e.style.opacity = 0; });
  const reveal = e => { if (e.style.opacity !== '0') return; e.style.opacity = ''; const row = e.matches('.steps li, .uses li') ? [...e.parentNode.children].indexOf(e) * 120 : 0; play(e, e.matches(still) ? [{ opacity: 0 }, { opacity: 1 }] : [{ opacity: 0, transform: 'translateY(34px)' }, { opacity: 1, transform: 'none' }], 850, row); };
  watch(movers, reveal, .08);
  addEventListener('beforeprint', () => all('[style*="opacity"]').forEach(e => { e.style.opacity = ''; }));

  // Totals count up once, and always finish on the exact figure
  watch(all('#cmp .bar'), b => { const s = b.querySelector('span:last-child'), end = s.textContent, n = +end.replace(/[^\d.]/g, ''), t0 = performance.now(), shown = v => end.startsWith('€') ? '€' + Math.round(v).toLocaleString('en-GB') : v.toFixed(1); const tick = now => { const k = Math.min(1, (now - t0) / 1100); s.textContent = k < 1 ? shown(n * (1 - (1 - k) ** 3)) : end; if (k < 1) requestAnimationFrame(tick); }; requestAnimationFrame(tick); }, .5);

  // Fairness chart: every rule starts at equal chances, then moves to where it really landed
  watch([$('fair')], box => { const mid = +box.querySelector('line[stroke-dasharray]').getAttribute('x1'); all('g', box).forEach((g, i) => { const dot = g.querySelector('circle'), line = g.querySelector('line'), d = 200 + i * 220; line.setAttribute('pathLength', 1); line.style.strokeDasharray = 1; play(line, [{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], 1100, d); play(dot, [{ transform: `translateX(${mid - dot.getAttribute('cx')}px)` }, { transform: 'none' }], 1300, d + 150, 'cubic-bezier(.5,0,.2,1)'); }); }, .4);
  // Hiding chart: the lines draw from left to right
  watch([$('hide')], box => { const svg = box.querySelector('svg'); play(svg, [{ clipPath: 'inset(-10px 100% -10px -10px)' }, { clipPath: 'inset(-10px)' }], 1900, 100, 'ease-in-out'); all('circle', svg).forEach((c, i) => play(c, [{ transform: 'scale(0)' }, { transform: 'none' }], 500, 400 + i * 330, SPRING)); }, .4);
  // Weights chart: 1,771 mixes spread out from the corner where resellers get least
  watch([$('mix')], box => { const svg = box.querySelector('svg'); play(svg, [{ clipPath: 'circle(0% at 12% 90%)' }, { clipPath: 'circle(145% at 12% 90%)' }], 2200, 100, 'ease-in-out'); }, .4);

  // Client card: the bars refill for each new client, and a decision stamps the old card and sends it to the log
  let client = $('card').querySelector('h3').textContent;
  onChange($('card'), () => { const h = $('card').querySelector('h3'); if (h.textContent === client) return; client = h.textContent; play(h, [{ opacity: 0, transform: 'translateX(24px)' }, { opacity: 1, transform: 'none' }], 500); all('.f i', $('card')).forEach((b, i) => play(b, [{ transform: 'scaleX(0)' }, { transform: 'none' }], 700, 80 + i * 90)); });
  $('card').addEventListener('click', e => {
    if (e.target.id !== 'offer' && e.target.id !== 'pass') return;
    const card = $('card'), desk = card.parentNode, a = card.getBoundingClientRect(), b = desk.getBoundingClientRect(), g = card.cloneNode(true); all('.ghost').forEach(x => x.remove());
    g.removeAttribute('id'); all('[id]', g).forEach(x => x.removeAttribute('id')); g.className = 'ghost'; g.inert = true; g.setAttribute('aria-hidden', 'true'); g.style.cssText = `left:${a.left - b.left}px;top:${a.top - b.top}px;width:${a.width}px;height:${a.height}px`;
    const offered = e.target.id === 'offer'; g.insertAdjacentHTML('beforeend', `<strong>${offered ? 'Offered' : 'Passed'}</strong>`); desk.append(g);
    play(g.lastChild, [{ opacity: 0, transform: 'rotate(-14deg) scale(2.4)' }, { opacity: 1, transform: 'rotate(-14deg) scale(1)' }], 260, 0, 'ease-in');
    const away = g.animate([{ transform: 'none', opacity: 1 }, { transform: offered ? 'translateY(45%) scale(.5) rotate(-5deg)' : 'translateX(40%) rotate(7deg)', opacity: 0 }], { duration: 650, delay: 620, easing: 'cubic-bezier(.6,0,.8,.4)', fill: 'forwards' }); away.onfinish = () => g.remove();
  }, true);
  let logged = $('log').children.length; onChange($('log'), () => { const n = $('log').children.length; if (n > logged) play($('log').firstElementChild, [{ opacity: 0, transform: 'translateY(-14px)' }, { opacity: 1, transform: 'none' }], 500, 900); logged = n; });

  // Look-up results arrive line by line, and the business case figures roll into place
  onChange($('answer'), () => all('h3, p, li', $('answer')).forEach((e, i) => play(e, [{ opacity: 0, transform: 'translateX(-18px)' }, { opacity: 1, transform: 'none' }], 480, i * 60)));
  let sums = all('#money b, #money .big span:last-child').map(e => e.textContent);
  onChange($('money'), () => { const now = all('#money b, #money .big span:last-child'); now.forEach((e, i) => { if (e.textContent !== sums[i]) play(e, [{ opacity: 0, transform: 'translateY(70%)' }, { opacity: 1, transform: 'none' }], 420, i * 50); }); sums = now.map(e => e.textContent); });

  // A line of saddle stitching sews itself along the menu as you read
  const top = document.querySelector('.top'); top.insertAdjacentHTML('beforeend', '<i class="stitch" aria-hidden="true"></i>'); const thread = top.lastElementChild;
  const sew = () => { thread.style.setProperty('--done', (scrollY / Math.max(1, document.documentElement.scrollHeight - innerHeight) * 100).toFixed(2) + '%'); }; addEventListener('scroll', sew, { passive: true }); sew();
}
