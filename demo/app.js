// The whole page: the allocation, the manager's desk, charts and the calculator.
const $ = id => document.getElementById(id), C = DATA.clients, BAGS = 50;
// Columns in each client row of data.js
const VIS = 0, RES = 1, SPEND = 2, YEARS = 3, WAIT = 4, P_SPEND = 5, P_YEARS = 6, P_WAIT = 7, P_TRUST_FIRST = 8, P_TRUST = 9, RISK = 10;
const BASE = [30, 25, 25, 20], TUNED = [40, 25, 15, 20], calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const id = i => 'C' + String(i + 1).padStart(3, '0'), nf = n => Math.round(n).toLocaleString('en-GB'), euro = n => (n < 0 ? '−' : '') + '€' + nf(Math.abs(n));

const scores = (w, trust = P_TRUST) => { const t = w.reduce((a, b) => a + b, 0) || 1; return C.map(c => +((w[0] * c[P_SPEND] + w[1] * c[P_YEARS] + w[2] * c[P_WAIT] + w[3] * c[trust]) / t).toFixed(9)); };
const order = v => v.map((_, i) => i).sort((a, b) => v[b] - v[a] || a - b);
const measure = p => { const v = C.filter(c => c[VIS]).length, pv = p.filter(i => C[i][VIS]).length, l = (p.length - pv) / (C.length - v); return { res: p.filter(i => C[i][RES]).length, ratio: l ? pv / v / l : NaN, wait: p.reduce((a, i) => a + C[i][WAIT], 0) / p.length }; };

const RULES = [
  ['Biggest spender', () => order(C.map(c => c[SPEND])).slice(0, 150), 'The usual habit. Resellers spend a lot too, so many bags leave through them.'],
  ['Random draw', () => DATA.random, 'Everyone has the same chance on paper, though luck can tilt a single draw. Years of loyalty count for nothing.'],
  ['First AI', () => order(scores(BASE, P_TRUST_FIRST)).slice(0, 150), 'Few resellers, but visitors lose out. It learned from unfair suspicion in old sales records.'],
  ['Fair AI', () => order(scores(BASE)).slice(0, 150), 'Few resellers and long waits rewarded. It learned only from confirmed resales.'],
  ['Tuned AI', () => order(scores(TUNED)).slice(0, 150), 'The fair AI with better weights: clients who spend more, for about the same number of resellers.']];

// Saved state: the decision log and the desk's weights
let S = { w: [...BASE], log: [], rule: 0, biz: null };
try { const o = JSON.parse(localStorage.getItem('orvane') || 'null'); if (o && Array.isArray(o.w) && o.w.length === 4 && Array.isArray(o.log)) S = { ...S, w: o.w.map(Number), log: o.log.filter(d => C[d.i]), biz: Array.isArray(o.biz) && o.biz.length === 6 ? o.biz : null }; } catch { }
const save = () => { try { localStorage.setItem('orvane', JSON.stringify(S)); } catch { } };

// 1. The allocation
let nBags = 50, picks = [], shown = [0, 0, 0], raf = 0, story = 0;
const showRule = r => {
  S.rule = r; picks = RULES[r][1]().slice(0, nBags); $('t1').textContent = `of the ${nBags} bags go to a reseller`; $('nb').textContent = nBags; $('bags').value = nBags; const m = measure(picks), to = [m.res, m.ratio * 100, m.wait], from = [...shown], t0 = performance.now();
  $('rules').innerHTML = RULES.map((x, i) => `<button data-r="${i}" aria-pressed="${i === r}">${x[0]}</button>`).join(''); $('say').textContent = RULES[r][2];
  const put = v => { shown = v; $('n1').textContent = Math.round(v[0]); $('n2').textContent = Math.round(v[1]) + '%'; $('n3').textContent = v[2].toFixed(1); };
  cancelAnimationFrame(raf); const tick = now => { const k = Math.min(1, (now - t0) / 900), e = 1 - (1 - k) ** 3; put(k < 1 ? from.map((a, i) => a + (to[i] - a) * e) : to); if (k < 1) raf = requestAnimationFrame(tick); }; calm ? put(to) : tick(t0);
  allocate();
};
const stopStory = () => { clearTimeout(story); story = 0; $('play').textContent = 'Play all five rules'; };
$('rules').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; stopStory(); const r = +b.dataset.r; showRule(r); $('rules').children[r].focus(); });
$('bags').addEventListener('input', e => { stopStory(); nBags = +e.target.value; showRule(S.rule); if ($('askn').value) ask(+$('askn').value - 1); });
$('play').addEventListener('click', () => { if (story) return stopStory(); let r = 0; const next = () => { showRule(r++); if (r < RULES.length) story = setTimeout(next, 6000); else stopStory(); }; $('play').textContent = 'Stop'; next(); });
const cls = i => (C[i][VIS] ? 'vis ' : '') + (C[i][RES] ? 'res' : ''), num = i => String(i + 1).padStart(3, '0');
$('ledger').innerHTML = C.map((c, i) => `<span class="${c[VIS] ? 'vis' : ''}" data-i="${i}">${num(i)}</span>`).join('');
// Chosen numbers leave their place in the client list and travel to the list above. Numbers chosen by both rules just change place.
function allocate() {
  const box = $('chosen'), cells = $('ledger').children, was = {};
  box.querySelectorAll('li').forEach(e => { was[e.dataset.i] = e.getBoundingClientRect(); });
  box.innerHTML = picks.map(i => `<li class="${cls(i)}" data-i="${i}">${num(i)}</li>`).join('');
  for (const e of cells) e.classList.toggle('gone', picks.includes(+e.dataset.i));
  if (calm) return;
  [...box.children].forEach((e, k) => { const to = e.getBoundingClientRect(), from = was[e.dataset.i] || cells[e.dataset.i].getBoundingClientRect(); e.animate([{ transform: `translate(${from.left - to.left}px,${from.top - to.top}px)` }, { transform: 'none' }], { duration: 1000, delay: was[e.dataset.i] ? 0 : k * 14, fill: 'backwards', easing: 'cubic-bezier(.3,.1,.1,1)' }); });
}
const hint = e => { const t = $('tip'), g = e.target.closest('#chosen [data-i], #ledger [data-i]:not(.gone)'); t.hidden = !g; if (!g) return; const i = +g.dataset.i, c = C[i], b = g.getBoundingClientRect(); t.textContent = `Client ${id(i)}: ${picks.includes(i) ? 'chosen' : 'not chosen'}. ${euro(c[SPEND])} spent, waiting ${c[WAIT]} months, client for ${c[YEARS]} years. ${c[VIS] ? 'Visitor' : 'Local'}${c[RES] ? ', reseller' : ''}.`; t.style.left = Math.max(8, Math.min(b.left, document.documentElement.clientWidth - 240)) + 'px'; t.style.top = b.bottom + scrollY + 6 + 'px'; };
for (const k of ['pointerover', 'pointerdown']) document.addEventListener(k, hint);

// Ask about a client. The answer is worked out from the same scores, by changing one thing at a time.
// Each client is shown as a figure cut from an old fashion print. They are decoration, not portraits.
const PEOPLE = ['topper', 'lilac', 'blueman', 'emerald', 'pearl', 'parasol', 'blue', 'shawl30'], figure = i => `photos/figure-${PEOPLE[i % PEOPLE.length]}.webp`;
const turnPlate = i => { const p = $('plate'), src = C[i] && figure(i); if (!src || p.getAttribute('src') === src) return; if (calm) { p.src = src; return; } p.animate([{ transform: 'none' }, { transform: 'translateX(-120%) rotate(-9deg)' }], { duration: 300, easing: 'ease-in' }).onfinish = () => { p.src = src; p.decode().catch(() => {}).then(() => p.animate([{ transform: 'translateX(-120%) rotate(9deg)' }, { transform: 'rotate(-4deg)', offset: .7 }, { transform: 'none' }], { duration: 560, easing: 'ease-out' })); }; };
const placeOf = (i, v) => order(v).indexOf(i) + 1;
const ranks = x => { const s = [...x].sort((a, b) => a - b), at = {}; s.forEach((v, k) => { (at[v] ||= [k, 0])[1]++; }); return x.map(v => (at[v][0] + at[v][1] / 2) / x.length * 100); };
const monthsNeeded = i => { // The fewest extra months of waiting that would bring this client into the fair AI's list
  const waits = C.map(c => c[WAIT]), fixed = C.map(c => (BASE[0] * c[P_SPEND] + BASE[1] * c[P_YEARS] + BASE[3] * c[P_TRUST]) / 100);
  for (let m = waits[i] + 1; m <= 60; m++) { waits[i] = m; const p = ranks(waits); if (placeOf(i, fixed.map((f, k) => +(f + BASE[2] * p[k] / 100).toFixed(9))) <= nBags) return m - C[i][WAIT]; }
  return 0;
};
function ask(i) {
  turnPlate(i); const c = C[i]; if (!c) { $('answer').innerHTML = '<p>Enter a whole number from 1 to 500.</p>'; return; }
  const places = [placeOf(i, C.map(x => x[SPEND])), DATA.random.indexOf(i) + 1, placeOf(i, scores(BASE, P_TRUST_FIRST)), placeOf(i, scores(BASE)), placeOf(i, scores(TUNED))];
  const inFair = places[3] <= nBags, m = inFair ? 0 : monthsNeeded(i);
  $('answer').innerHTML = `<h3>Client ${id(i)}</h3><p>${euro(c[SPEND])} spent, client for ${c[YEARS]} years, waiting ${c[WAIT]} months. Resale risk ${riskWord(c)}.</p><ul>${RULES.map((r, k) => { const p = places[k], yes = p > 0 && p <= nBags; return `<li class="${yes ? 'yes' : ''}"><span>${r[0]}</span><span>${yes ? 'Offered a bag' : 'Not offered'}</span><span>${p ? 'Place ' + p : 'Not drawn'}</span></li>`; }).join('')}</ul><p>${inFair ? `Under the fair AI, this client is ${nBags - places[3]} places inside the cut.` : `Under the fair AI, this client is ${places[3] - nBags} ${places[3] - nBags === 1 ? 'place' : 'places'} outside the cut. ${m ? `If nothing else changed, ${m} more ${m === 1 ? 'month' : 'months'} of waiting would bring an offer.` : 'Waiting longer would not be enough on its own.'}`}</p>`;
}
$('askf').addEventListener('submit', e => { e.preventDefault(); const n = Number($('askn').value); ask(Number.isInteger(n) ? n - 1 : -1); });
$('near').addEventListener('click', () => { const i = order(scores(BASE))[nBags]; $('askn').value = i + 1; ask(i); });

// 2. The desk
const W_NAMES = ['Spend', 'Loyalty', 'Waiting time', 'Low resale risk'], PASS = ['Client no longer wants it', 'Client chose another model', 'Needs a closer look'];
let sel = -1;
$('weights').innerHTML = W_NAMES.map((x, i) => `<label for="w${i}">${x} <span id="v${i}"></span></label><input type="range" id="w${i}" min="0" max="100" step="5">`).join('');
const reason = i => {
  const c = C[i], part = [[c[P_SPEND], `spends more than ${Math.floor(c[P_SPEND])}% of clients`], [c[P_YEARS], `has been a client for ${c[YEARS]} years`], [c[P_WAIT], `has waited ${c[WAIT]} months`], [c[P_TRUST], 'shows few signs of reselling']];
  const good = part.map((p, k) => [S.w[k] * (p[0] - 50), ...p]).filter(p => p[0] > 0).sort((a, b) => b[0] - a[0]).slice(0, 2).map(p => p[2]);
  const weak = part.map((p, k) => [p[0], S.w[k], ['spend', 'time as a client', 'waiting time', 'resale risk'][k]]).filter(p => p[1] > 0 && p[0] < 40).sort((a, b) => a[0] - b[0])[0];
  return `${good.length ? 'Suggested because this client ' + good.join(' and ') + '.' : 'No single factor stands out for this client.'}${weak ? ` Weakest point: ${weak[2]}.` : ''}`;
};
const riskWord = c => c[P_TRUST] >= 60 ? 'lower than most' : c[P_TRUST] >= 30 ? 'about average' : 'higher than most';
// "How it works": one real row of the invented data, with each score as a bar
{ const i = 414, c = C[i], row = (n, v, p) => `<div><span>${n}</span><b>${v}</b><i style="width:${Math.max(1, p)}%"></i></div>`; $('who').innerHTML = `<h3>Client ${id(i)}</h3>` + row('Spent', euro(c[SPEND]), c[P_SPEND]) + row('Client for', c[YEARS] + ' years', c[P_YEARS]) + row('Waiting', c[WAIT] + ' months', c[P_WAIT]) + row('Resale risk', riskWord(c), c[P_TRUST]) + '<small>A longer bar means a better score among the 500 clients.</small>'; }
const desk = () => {
  const total = S.w.reduce((a, b) => a + b, 0), v = scores(S.w), done = new Set(S.log.map(d => d.i)), offered = S.log.filter(d => !d.why).map(d => d.i), left = BAGS - offered.length, line = total ? order(v).filter(i => !done.has(i)) : [];
  S.w.forEach((w, k) => { $('w' + k).value = w; $('v' + k).textContent = total ? Math.round(w / total * 100) + '%' : '0%'; });
  [['reset', BASE], ['tuned', TUNED]].forEach(([b, w]) => $(b).setAttribute('aria-pressed', w.every((n, k) => n === S.w[k])));
  if (!line.slice(0, 8).includes(sel)) sel = line[0] ?? -1;
  const old = {}; $('queue').querySelectorAll('button').forEach(b => { old[b.dataset.i] = b.getBoundingClientRect().top; });
  $('queue').innerHTML = left > 0 ? line.slice(0, 8).map((i, k) => `<li><button data-i="${i}" aria-pressed="${i === sel}"><span>${k + 1}</span><span>Client ${id(i)}</span><span>${v[i].toFixed(1)}</span></button></li>`).join('') : '';
  if (!calm) $('queue').querySelectorAll('button').forEach(b => { const y = old[b.dataset.i], d = y === undefined ? 24 : y - b.getBoundingClientRect().top; if (d) b.animate([{ transform: `translateY(${d}px)`, opacity: y === undefined ? 0 : 1 }, { transform: 'none', opacity: 1 }], { duration: 380, easing: 'cubic-bezier(.2,.8,.2,1)' }); });
  if (!total) { $('card').innerHTML = '<h3>Nothing to rank</h3><p>Give at least one factor some weight.</p>'; $('check').textContent = ''; }
  else if (!left) $('card').innerHTML = '<h3>All 50 bags are offered</h3><p>Undo a decision or clear the log to continue.</p>';
  else { const c = C[sel], row = (n, t, p) => `<div class="f"><div><span>${n}</span><b>${t}</b></div><i style="width:${Math.max(1, p)}%"></i></div>`;
    $('card').innerHTML = `<img class="client" src="${figure(sel)}" alt=""><h3>Client ${id(sel)}</h3><p class="why">${reason(sel)}</p>${row('Spend', euro(c[SPEND]), c[P_SPEND])}${row('Client for', c[YEARS] + ' years', c[P_YEARS])}${row('Waiting', c[WAIT] + ' months', c[P_WAIT])}${row('Resale risk', riskWord(c), c[P_TRUST])}<small>Longer bars rank better among the 500 clients. ${left} of 50 bags left.</small><div class="row"><button class="go" id="offer">Offer the bag</button></div><div class="row"><select id="why" aria-label="Reason for passing">${PASS.map(p => `<option>${p}</option>`).join('')}</select><button id="pass">Pass for now</button></div>`; }
  if (total) { const m = measure([...offered, ...line.slice(0, left)]); $('check').innerHTML = `<b>Fairness check on these 50</b><br>Visitors have ${Math.round(m.ratio * 100)}% of the locals' chance. ${m.res} of 50 are resellers in the invented truth, which a real manager would not see.`; }
  $('none').hidden = S.log.length > 0; $('undo').disabled = $('copy').disabled = $('clear').disabled = !S.log.length;
  $('log').innerHTML = [...S.log].reverse().map(d => `<li>Client ${id(d.i)}: ${PASS.includes(d.why) ? 'passed. ' + d.why + '.' : 'bag offered.'} AI rank ${+d.rank}, score ${(+d.score).toFixed(1)}.</li>`).join(''); save();
};
const decide = why => { const v = scores(S.w), done = new Set(S.log.map(d => d.i)); S.log.push({ i: sel, why, rank: order(v).filter(i => !done.has(i)).indexOf(sel) + 1, score: v[sel] }); sel = -1; desk(); $('offer')?.focus({ preventScroll: true }); };
W_NAMES.forEach((_, k) => $('w' + k).addEventListener('input', e => { S.w[k] = +e.target.value; desk(); }));
$('reset').addEventListener('click', () => { S.w = [...BASE]; desk(); }); $('tuned').addEventListener('click', () => { S.w = [...TUNED]; desk(); });
$('queue').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { sel = +b.dataset.i; desk(); $('queue').querySelector(`[data-i="${sel}"]`)?.focus({ preventScroll: true }); } });
$('card').addEventListener('click', e => { if (e.target.id === 'offer') decide(''); if (e.target.id === 'pass') decide($('why').value); });
$('undo').addEventListener('click', () => { S.log.pop(); desk(); }); $('clear').addEventListener('click', () => { S.log = []; desk(); });
$('copy').addEventListener('click', async () => { const text = 'client,decision,reason,ai_rank,ai_score\n' + S.log.map(d => [id(d.i), d.why ? 'passed' : 'offered', d.why, d.rank, d.score.toFixed(1)].join(',')).join('\n'); try { await navigator.clipboard.writeText(text); $('copy').textContent = 'Copied'; } catch { $('copy').textContent = 'Copy was blocked'; } setTimeout(() => { $('copy').textContent = 'Copy log'; }, 1800); });

// 3. Fairness chart
const R = DATA.repeated, pc = x => Math.round(x * 100) + '%';
const drawFair = () => {
  const box = $('fair'), W = box.clientWidth, rows = [['First AI', 'first_ai'], ['Only fix the suspicion', 'label_fix'], ['Only ignore the boutiques', 'signal_fix'], ['Fair AI (both fixes)', 'fair_ai'], ['Random draw', 'random']], h = 58, H = rows.length * h + 34, x = v => 8 + (v - .3) / 1.4 * (W - 16);
  box.innerHTML = `<svg viewBox="0 0 ${W} ${H}" height="${H}" role="img" aria-label="${rows.map(r => r[0] + ' ' + pc(R[r[1]].ratio)).join(', ')}">${[.5, 1, 1.5].map(v => `<line x1="${x(v)}" x2="${x(v)}" y1="0" y2="${H - 26}" stroke="currentColor" ${v === 1 ? 'stroke-width="1.5" stroke-dasharray="6 4"' : 'opacity=".25"'}/><text x="${x(v)}" y="${H - 6}" text-anchor="middle">${v === 1 ? '100%, equal' : pc(v)}</text>`).join('')}${rows.map(([n, k], i) => { const d = R[k], y = i * h + 40; return `<g data-k="${k}"><rect x="0" y="${i * h}" width="${W}" height="${h}" fill="transparent"/><text x="8" y="${y - 18}">${n}</text><text x="${W - 4}" y="${y - 18}" text-anchor="end" style="font-weight:500">${pc(d.ratio)}</text><line x1="${x(d.ratio_lo)}" x2="${x(d.ratio_hi)}" y1="${y}" y2="${y}" stroke="${k === 'first_ai' ? 'var(--ox)' : 'currentColor'}" stroke-width="2" stroke-linecap="round" opacity=".7"/><circle cx="${x(d.ratio)}" cy="${y}" r="7" fill="${k === 'first_ai' ? 'var(--ox)' : 'currentColor'}" stroke="var(--paper)" stroke-width="2"/></g>`; }).join('')}</svg><div class="pop" hidden></div>`;
};
$('fair').addEventListener('pointermove', e => { const g = e.target.closest('[data-k]'), p = $('fair').querySelector('.pop'); if (!g) { p.hidden = true; return; } const d = R[g.dataset.k], b = $('fair').getBoundingClientRect(); p.hidden = false; p.textContent = `Overall ${pc(d.ratio)}. Middle 90% of runs: ${pc(d.ratio_lo)} to ${pc(d.ratio_hi)}. Below 80% in ${pc(d.below_080)} of runs.`; p.style.left = Math.max(0, Math.min(e.clientX - b.left - 110, b.width - 230)) + 'px'; p.style.top = e.clientY - b.top + 18 + 'px'; });
$('fair').addEventListener('pointerleave', () => { $('fair').querySelector('.pop').hidden = true; });
const fairRo = new ResizeObserver(drawFair); fairRo.observe($('fair').parentNode);

// 4. Rule comparison
const compared = [['Biggest spender', 'spender'], ['Random draw', 'random'], ['First AI', 'first_ai'], ['Fair AI', 'fair_ai'], ['Tuned AI', 'tuned']];
$('cmp').innerHTML = [['Bags that go to resellers, out of 50', 'resellers', v => v.toFixed(1)], ['Months waited by chosen clients', 'wait', v => v.toFixed(1)], ['Average spend of chosen clients', 'spend', euro]].map(([t, k, f]) => { const max = Math.max(...compared.map(r => R[r[1]][k])); return `<div><h3>${t}</h3>${compared.map(([n, r]) => `<div class="bar ${r === 'tuned' ? 'fair' : ''}"><div><span>${n}</span><span>${f(R[r][k])}</span></div><i style="width:${R[r][k] / max * 100}%"></i></div>`).join('')}</div>`; }).join('');
const words = { gain: pc(R.tuned.spend / R.fair_ai.spend - 1), less: (R.fair_ai.wait - R.tuned.wait).toFixed(1), spendcut2: pc(1 - R.tuned.spend / R.spender.spend), hideall: DATA.hiding.fair_ai.at(-1).toFixed(1), hiderand: R.random.resellers.toFixed(1), rnd80: pc(R.random.below_080), spendcut: pc(1 - R.fair_ai.spend / R.spender.spend), fs: DATA.flat.spender.resellers.toFixed(1), fr: DATA.flat.random.resellers.toFixed(1), ff: DATA.flat.fair_ai.resellers.toFixed(1), auc: pc(R.fair_ai.auc), seed: DATA.seed };
document.querySelectorAll('[data-v]').forEach(e => { e.textContent = words[e.dataset.v]; });

// 5. Every mix of weights, from code/experiments.py
const MIX = DATA.mixes, S_RES = 4, S_SPEND = 5, S_WAIT = 6, mixAt = w => MIX.findIndex(m => w.every((x, k) => x === m[k]));
let picked = -1;
const drawMix = () => {
  const box = $('mix'), W = box.clientWidth, H = Math.min(440, W * .85), L = 46, B = 40, x = v => L + v / 13 * (W - L - 12), y = v => H - B - (v - 5000) / 45000 * (H - B - 12);
  const marks = [['Biggest spender', mixAt([100, 0, 0, 0]), -8, 'end'], ['Fair AI', mixAt(BASE), 11, 'start'], ['Tuned AI', mixAt(TUNED), 11, 'start']].map(([n, i, dx, a]) => [n, MIX[i][S_RES], MIX[i][S_SPEND], dx, a]).concat([['Random draw', ...DATA.practiceRandom, 11, 'start']]);
  box.innerHTML = `<svg viewBox="0 0 ${W} ${H}" height="${H}" role="img" aria-label="Average spend against bags to resellers. ${marks.map(m => `${m[0]}: ${m[1].toFixed(1)} bags, ${euro(m[2])}`).join('. ')}">${[10, 20, 30, 40, 50].map(v => `<line x1="${L}" x2="${W}" y1="${y(v * 1000)}" y2="${y(v * 1000)}" stroke="var(--line)"/><text x="0" y="${y(v * 1000) + 5}">€${v}k</text>`).join('')}${[0, 3, 6, 9, 12].map(v => `<text x="${x(v)}" y="${H - 20}" text-anchor="middle">${v}</text>`).join('')}<text x="${W}" y="${H - 2}" text-anchor="end">Bags to resellers, out of 50</text>${MIX.map(m => `<circle cx="${x(m[S_RES]).toFixed(1)}" cy="${y(m[S_SPEND]).toFixed(1)}" r="1.8" fill="var(--mid)"/>`).join('')}${picked < 0 ? '' : `<circle cx="${x(MIX[picked][S_RES])}" cy="${y(MIX[picked][S_SPEND])}" r="8" fill="none" stroke="var(--ox)" stroke-width="2"/>`}${marks.map(([n, r, s, dx, a]) => `<circle cx="${x(r)}" cy="${y(s)}" r="6" fill="currentColor" stroke="var(--paper)" stroke-width="2"/><text x="${x(r) + dx}" y="${y(s) + (n === 'Biggest spender' ? -8 : 5)}" text-anchor="${a}" class="halo">${n}</text>`).join('')}</svg>`;
  box.nearest = (px, py) => { let best = -1, d = 400; MIX.forEach((m, i) => { const e = (x(m[S_RES]) - px) ** 2 + (y(m[S_SPEND]) - py) ** 2; if (e < d) { d = e; best = i; } }); return best; };
};
const mixText = i => { const m = MIX[i]; return `Spend ${m[0]}%, loyalty ${m[1]}%, waiting ${m[2]}%, low risk ${m[3]}%. On average ${m[S_RES].toFixed(1)} bags to resellers, ${euro(m[S_SPEND])} spent, ${m[S_WAIT].toFixed(1)} months waited.`; };
const mixFrom = e => { const b = $('mix').getBoundingClientRect(); return $('mix').nearest(e.clientX - b.left, e.clientY - b.top); };
$('mix').addEventListener('pointermove', e => { const i = mixFrom(e); $('mix').style.cursor = i < 0 ? '' : 'pointer'; if (i >= 0) $('mixsay').textContent = mixText(i); });
$('mix').addEventListener('click', e => { const i = mixFrom(e); if (i < 0) return; picked = i; S.w = MIX[i].slice(0, 4); desk(); drawMix(); $('mixsay').innerHTML = `${mixText(i)} These weights are now on <a href="#desk">the desk</a>.`; });
new ResizeObserver(drawMix).observe($('mix').parentNode);

// 6. Resellers who hide
const drawHide = () => {
  const box = $('hide'), W = box.clientWidth, H = 330, h = DATA.hiding, x = v => 30 + v * (W - 135), y = v => H - 48 - v / 12 * (H - 66), lines = [['Biggest spender', h.spender, 'var(--soft)'], ['Random draw', h.share.map(() => R.random.resellers), 'var(--soft)'], ['Fair AI', h.fair_ai, 'currentColor']];
  box.innerHTML = `<svg viewBox="0 0 ${W} ${H}" height="${H}" role="img" aria-label="${lines.map(l => `${l[0]}: ${l[1][0].toFixed(1)} bags when none hide, ${l[1].at(-1).toFixed(1)} when all hide`).join('. ')}">${[0, 4, 8, 12].map(v => `<line x1="30" x2="${x(1)}" y1="${y(v)}" y2="${y(v)}" stroke="var(--line)"/><text x="0" y="${y(v) + 5}">${v}</text>`).join('')}${h.share.map(v => `<text x="${x(v)}" y="${H - 26}" text-anchor="middle">${v * 100}%</text>`).join('')}<text x="${x(.5)}" y="${H - 4}" text-anchor="middle">Share of resellers who hide</text>${lines.map(([n, d, c]) => `<polyline points="${d.map((v, i) => x(h.share[i]) + ',' + y(v)).join(' ')}" fill="none" stroke="${c}" stroke-width="2" ${n === 'Random draw' ? 'stroke-dasharray="5 5"' : ''}/><text x="${x(1) + 8}" y="${y(d.at(-1)) + 4}">${n}</text>`).join('')}${h.fair_ai.map((v, i) => `<circle cx="${x(h.share[i])}" cy="${y(v)}" r="4" fill="currentColor"/><text x="${x(h.share[i])}" y="${y(v) + 20}" text-anchor="middle" style="font-weight:500">${v.toFixed(1)}</text>`).join('')}</svg>`;
};
new ResizeObserver(drawHide).observe($('hide').parentNode);

// 7. Business case
const FIELDS = [['Staff hours saved each week', 'h'], ['Cost of one staff hour (€)', 'c'], ['Clients kept each year who would have left', 'k'], ['Yearly profit from one kept client (€)', 'p'], ['Cost to set up (€)', 's'], ['Cost to run each year (€)', 'r']];
const CASES = { Low: [4, 35, 2, 3000, 25000, 12000], Middle: [6, 35, 5, 4000, 25000, 12000], High: [8, 35, 8, 5000, 25000, 12000] };
$('inputs').innerHTML = FIELDS.map(([t, k]) => `<label for="b${k}">${t}<input type="number" id="b${k}" min="0" inputmode="decimal"></label>`).join('');
const profit = ([h, c, k, p, s, r]) => { const time = h * c * 48, kept = k * p; return { time, kept, s, r, y1: time + kept - s - r, y2: time + kept - r }; };
const money = () => {
  const v = FIELDS.map(([, k]) => Math.max(0, +$('b' + k).value || 0)), m = profit(v), both = m.y1 + m.y2; S.biz = v; save();
  $('scen').innerHTML = Object.entries(CASES).map(([n, c]) => `<button data-c="${n}" aria-pressed="${c.every((x, i) => x === v[i])}">${n}</button>`).join('');
  $('money').innerHTML = `<p><span>Staff time saved (48 weeks)</span><b>${euro(m.time)}</b></p><p><span>Profit from clients kept</span><b>${euro(m.kept)}</b></p><p><span>Set-up and running cost, first year</span><b>${euro(-(m.s + m.r))}</b></p><p class="big"><span>First year result</span><span>${euro(m.y1)}</span></p><p class="big"><span>Second year result</span><span>${euro(m.y2)}</span></p><p><span>${both >= 0 ? 'After two years the pilot has paid for itself.' : 'After two years the pilot has not paid for itself.'}</span><b>${euro(both)}</b></p>`;
};
const fill = v => { FIELDS.forEach(([, k], i) => { $('b' + k).value = v[i]; }); money(); };
$('scen').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { const n = b.dataset.c; fill(CASES[n]); $('scen').querySelector(`[data-c="${n}"]`).focus(); } });
$('inputs').addEventListener('input', money);

fill(S.biz || CASES.Middle); showRule(0); desk(); $('near').click();
