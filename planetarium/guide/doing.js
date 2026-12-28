// guide/doing.js: doing and reading, told apart (tools/guide/doing.py writes the tags and the captions; this file makes them work).
// - A box that a reading arrives in (data-by="send") cannot be typed in by accident: "Type it instead" opens it. That button always stays.
// - A box the student works out has a button that opens the calculator beside it (calc.js).
// - The foot of a part lists by name what is still missing; each name is a button that goes there.
// Loaded after steps/guide.js, which gives window.labGuide { need, label, steps, M } and the event "labguide" after every change.
(function () {
  'use strict';
  const G = window.labGuide, main = document.querySelector('main[data-guide]'); if (!G || !G.need || !main) return;
  const $$ = (s, r = main) => [...r.querySelectorAll(s)], el = (t, a, ...k) => { const n = document.createElement(t); for (const x in a || {}) n.setAttribute(x, a[x]); n.append(...k); return n; };
  const btn = (t, f, c = 'mini') => { const b = el('button', { type: 'button', class: c }, t); b.addEventListener('click', f); return b; };

  // ---- boxes that fill themselves
  const open = new Set(), sent = $$('.fld[data-by="send"]'), key = (i) => { const g = i.closest('.grid'); return g ? 'g-' + g.dataset.g : i.dataset.f; };
  const typed = (i) => i.value.trim() !== '' && (!G.M.src[i.dataset.f] || i.dataset.edit != null), locked = (i) => i.dataset.by === 'send' && !open.has(key(i)) && !typed(i) && !open.has(i.dataset.f), was = new Map();
  const lockAll = () => { sent.forEach((i) => { const l = locked(i); i.classList.toggle('locked', l); if (l) i.setAttribute('aria-readonly', 'true'); else i.removeAttribute('aria-readonly'); if (l) { was.set(i, i.value); i.removeAttribute('placeholder'); } else i.placeholder = 'type here'; }); next(); };
  // "type here" stands only in the row that is next: a long table with sixty of them looks like sixty things to do. When enough rows are full, nowhere.
  const mine = (i) => !i.readOnly && /^(you|calc|write|from|name)$/.test(i.dataset.by) || i.dataset.by === 'send' && !locked(i), next = () => $$('.grid').forEach((g) => { const R = $$('tbody tr', g).map((r) => $$('.fld', r)), must = (l) => l.filter((i) => !i.readOnly && i.dataset.opt == null), full = R.filter((l) => must(l).length && must(l).every((i) => i.value.trim())).length, now = full >= +g.dataset.need ? null : R.find((l) => must(l).some((i) => !i.value.trim())); R.forEach((l) => l.forEach((i) => { if (l === now && mine(i) && i.dataset.opt == null) i.placeholder = 'type here'; else i.removeAttribute('placeholder'); })); });
  document.addEventListener('labguide-unlock', (e) => { e.detail.forEach((f) => open.add(f)); lockAll(); });
  // a locked box that is typed into says so on the spot, with the button that opens it
  let bub = null; const tellAt = (i) => { if (!bub) { bub = el('div', { class: 'bub', role: 'status' }); main.append(bub); } const r = i.getBoundingClientRect(), m = main.getBoundingClientRect(); bub.replaceChildren('This box fills when you press Send. ', btn('Type it instead', () => { open.add(i.dataset.f); lockAll(); bub.hidden = true; i.focus(); i.select(); }, 'type-instead')); bub.hidden = false; bub.style.left = Math.max(0, Math.min(r.left - m.left, m.width - 280)) + 'px'; bub.style.top = r.bottom - m.top + 6 + 'px'; clearTimeout(bub.t); bub.t = setTimeout(() => { bub.hidden = true; }, 9000); };
  const nudge = (i) => { tellAt(i); const c = i.closest('.gridw') || i.closest('td'), b = c && c.querySelector('.type-instead'); if (b) { b.classList.remove('st-flash'); void b.offsetWidth; b.classList.add('st-flash'); } };
  main.addEventListener('beforeinput', (e) => { if (e.target.matches('.fld') && locked(e.target)) { e.preventDefault(); nudge(e.target); } });
  // a phone's keyboard may write without asking first: what arrived before stays (only for a box that is not open for typing)
  main.addEventListener('input', (e) => { const i = e.target; if (e.isTrusted && i.matches('.fld') && i.dataset.by === 'send' && was.has(i) && i.classList.contains('locked')) { i.value = was.get(i); e.stopImmediatePropagation(); nudge(i); } }, true);
  // a block of cells pasted into a table is typed on purpose
  document.addEventListener('paste', (e) => { const i = e.target.closest && e.target.closest('.grid .fld'), t = e.clipboardData && e.clipboardData.getData('text/plain'); if (i && t && /[\t\n]/.test(t.replace(/\s+$/, ''))) { open.add(key(i)); lockAll(); } }, true);
  $$('.flds .fb-send').forEach((c) => { const i = c.parentElement.querySelector('.fld'), b = btn('Type it instead', () => { open.add(i.dataset.f); lockAll(); i.focus(); i.select(); }, 'type-instead'); c.append(' ', b); });
  $$('.gridw').forEach((w) => { const f = w.querySelector('.fld[data-by="send"]'); if (!f) return; const b = btn('Type into this table instead', () => { open.add(key(f)); lockAll(); const i = $$('.fld[data-by="send"]', w).find((x) => !x.value.trim()) || f; i.focus(); }, 'type-instead'); const p = el('p', { class: 'gtop' }); p.append(b); w.prepend(p); });

  // ---- a value to type into the planetarium or another program: a click copies it
  $$('kbd.in').forEach((k) => {
    const v = k.dataset.copy || k.textContent; k.setAttribute('role', 'button'); k.tabIndex = 0; k.title = 'Click to copy';
    const done = () => { k.classList.add('copied'); setTimeout(() => k.classList.remove('copied'), 1400); };
    const old = () => { const t = el('textarea', { style: 'position:fixed;opacity:0' }); t.value = v; document.body.append(t); t.select(); let ok = false; try { ok = document.execCommand('copy'); } catch (e) { /* not allowed here */ } t.remove(); k.focus({ preventScroll: true }); if (ok) done(); };
    const go = () => { if (navigator.clipboard && isSecureContext) navigator.clipboard.writeText(v).then(done, old); else old(); };
    k.addEventListener('click', go); k.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } });
  });

  // ---- the calculator, beside a box the student works out
  if (window.calcMove) {
    $$('.flds .fb-calc').forEach((c) => { const i = c.parentElement.querySelector('.fld'); c.append(' ', btn('Open the calculator', () => window.calcMove.open(i), 'type-instead')); });
    $$('.gridw').forEach((w) => { const f = w.querySelector('.fld[data-by="calc"]'); if (f) w.querySelector('.gbar').prepend(btn('Open the calculator', () => window.calcMove.open(document.activeElement.matches && document.activeElement.matches('.fld') ? document.activeElement : $$('.fld[data-by="calc"]', w).find((x) => !x.value.trim()) || f), 'type-instead'), ' '); });
  }

  // ---- what is still missing, by name
  const lists = G.steps.map((s) => { const foot = s.querySelector('.st-foot'); if (!foot || !foot.querySelector('.st-go')) return null; const d = el('p', { class: 'miss' }); foot.before(d); return d; });
  const jump = (i) => { i.scrollIntoView({ block: 'center' }); (i.matches('.fld') ? i : i.querySelector('.rc-opt:not(:disabled)')).focus({ preventScroll: true }); };
  const short = (t) => { t = t.replace(/\s+/g, ' ').trim(); return t.length > 70 ? t.slice(0, 66).replace(/ \S*$/, '') + ' …' : t; };
  function missing() {
    const k = G.cur, d = lists[k]; if (!d) return; const all = G.need(k).all, out = [], rows = new Map();
    for (const i of all) {
      if (i.matches('.rc')) { const a = i.querySelector('.rc-ask').cloneNode(true); a.querySelectorAll('.rc-ans, .sr').forEach((x) => x.remove()); a.querySelectorAll('.rc-blank').forEach((x) => x.replaceWith('…')); out.push([i, 'Quick check: ' + short(a.textContent)]); continue; }
      if (i.dataset.slider != null) { const f = i.closest('.plot'), set = f.loose && $$('.fld[data-slider]', f).every((x) => G.M.v[x.dataset.f] != null); out.push([i, !set ? `move the slider “${short(G.label(i))}”` : f.twice ? 'a period with only one cycle in the folded graph (now every rise and fall is there twice)' : f.dataset.plot.includes('"fold"') ? 'a period that brings the cycles onto one curve' : 'a curve that follows your points (try each of its sliders)']); continue; }
      const g = i.closest('.grid'); if (!g) { out.push([i, short(G.label(i))]); continue; }
      const r = i.closest('tr').dataset.row; if (!rows.has(g)) { const e = [i, '', []]; rows.set(g, e); out.push(e); } const l = rows.get(g)[2]; if (!l.includes(r)) l.push(r);
    }
    for (const [g, e] of rows) { const l = e[2].map((r) => (/^\d+$/.test(r) ? 'row ' + r : r)); e[1] = `${g.dataset.title || 'The table'}: ${l.length > 4 ? l.length + ' rows, first ' + l[0] : l.join(', ')}`; }
    const now = out.map((o) => o[1]).join('|'); if (d.dataset.now === now) return; d.dataset.now = now; d.hidden = !out.length; d.nextElementSibling.classList.toggle('told', !!out.length);
    d.replaceChildren(d.nextElementSibling.querySelector('.st-left').textContent.startsWith('To open the next part') ? 'To open the next part, you still need: ' : 'Still missing: ', ...out.flatMap(([i, t], n) => [n ? '; ' : '', btn(t.replace(/[.…\s]+$/, ''), () => jump(i), 'miss-go')]), '.');
  }

  // ---- the values from earlier parts, by name
  const F = (f) => document.getElementById('f-' + f), nice = (v, u) => (/^\d{5,}(\.\d+)?$/.test(v) && !/^yr/.test(u) ? v.replace(/^\d+/, (n) => n.replace(/\B(?=(\d{3})+$)/g, ',')) : v) + (!u || /[a-z°′″]/i.test(v) ? '' : /^[°′″%]$/.test(u) ? u : ' ' + u);
  const boxes = (k) => (F(k) ? [F(k)] : $$('.fld').filter((i) => i.dataset.f.startsWith(k + '_') && /^\d+$/.test(i.dataset.f.slice(k.length + 1))));
  $$('.earlier li').forEach((l) => l.querySelector('.to-part').addEventListener('click', (e) => { e.preventDefault(); G.go(l.dataset.part - 1); }));
  const earlier = () => $$('.earlier li').forEach((l) => { const v = boxes(l.dataset.of).map((i) => i.value.trim()).filter(Boolean), t = !v.length ? 'not measured yet: go to part ' + l.dataset.part : v.length > 6 ? `your ${v.length} values` : v.map((x) => nice(x, l.dataset.unit)).join(', '), s = l.querySelector('.val'); if (s.textContent !== t) s.textContent = t; });
  const all = () => { lockAll(); missing(); earlier(); }; addEventListener('labguide', all); all();
})();
