// A guided tour: it scrolls to each part, works the controls, and says in one or two sentences what the visitor is looking at.
{
  const pick = r => { stopStory(); if (nBags !== 50) { $('bags').value = 50; $('bags').dispatchEvent(new Event('input')); } showRule(r); return measure(picks); };
  const STOPS = [
    [1, '#allocation', () => `The usual habit first. The 50 biggest spenders are offered a bag, and ${pick(0).res} of them are resellers, struck out in red.`],
    [1, '#allocation', () => `Now the fair AI chooses. Only ${pick(3).res} of the 50 bags go to resellers. The other clients still have a place in the queue.`],
    [1, '#ask', () => { $('near').click(); return 'Any client can ask why. This one just missed out, and the last line says what would change the answer.'; }],
    [2, '#desk', () => 'You are the manager here. Move a slider to change what matters most, read the AI’s reason, then offer the bag or pass.'],
    [3, '#fairness', () => 'The first AI gave visitors about two thirds of the locals’ chance. This part shows what misled it and what fixed it.'],
    [4, '#cost', () => 'Fairness has a price. Shorter bars for resellers are better, but the AI’s clients also spend less. The house has to choose.']];
  let at = 0;
  const show = n => {
    at = n; const [part, where, say] = STOPS[n];
    document.querySelector(where).scrollIntoView({ behavior: calm ? 'auto' : 'smooth' });
    $('tour').hidden = false; $('tourtext').textContent = say(); $('tourn').textContent = `Part ${part}, step ${n + 1} of ${STOPS.length}`;
    $('tourback').disabled = n === 0; $('tournext').textContent = n === STOPS.length - 1 ? 'Finish' : 'Next';
  };
  const end = () => { $('tour').hidden = true; };
  document.querySelectorAll('[data-tour]').forEach(b => b.addEventListener('click', () => { show(0); $('tournext').focus({ preventScroll: true }); }));
  $('tournext').addEventListener('click', () => at === STOPS.length - 1 ? end() : show(at + 1));
  $('tourback').addEventListener('click', () => show(at - 1));
  $('tourend').addEventListener('click', end);
  addEventListener('keydown', e => { if (e.key === 'Escape') end(); });

  // The menu marks the part being read
  const parts = [...document.querySelectorAll('[data-part]')], links = [...document.querySelectorAll('nav a')];
  const mark = () => { const now = parts.filter(p => p.getBoundingClientRect().top < innerHeight * .4).pop(); links.forEach(a => { const on = now && a.hash === '#' + now.id; on ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'); }); };
  addEventListener('scroll', mark, { passive: true }); mark();
}
