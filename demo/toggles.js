// Sliding toggles: a plate moves behind whichever choice is pressed. With no matching choice (custom weights, say) it fades out.
document.querySelectorAll('.seg').forEach(seg => {
  const place = () => {
    const b = seg.querySelector('[aria-pressed=true]'); seg.style.setProperty('--on', b ? 1 : 0); if (!b) return;
    Object.entries({ '--tx': b.offsetLeft, '--ty': b.offsetTop, '--tw': b.offsetWidth, '--th': b.offsetHeight }).forEach(([k, v]) => seg.style.setProperty(k, v + 'px'));
  };
  new MutationObserver(place).observe(seg, { childList: true, subtree: true, attributes: true, attributeFilter: ['aria-pressed'] });
  new ResizeObserver(place).observe(seg); document.fonts?.ready.then(place); place();
  requestAnimationFrame(() => requestAnimationFrame(() => seg.classList.add('ready')));
  // Arrow keys move between choices, as in a standard toggle group
  seg.addEventListener('keydown', e => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (!d) return; const all = [...seg.querySelectorAll('button')], n = all.indexOf(document.activeElement); if (n < 0) return; e.preventDefault(); const next = (n + d + all.length) % all.length; all[next].click(); seg.querySelectorAll('button')[next].focus(); });
});
