// tools/guide/tests/browser/eclipse-send.mjs: the guide "The Earth's shadow on the Moon" with the REAL planetarium, opened by the guide's own
// button, in a real browser: marks, pairs of marks, the umbra and the Moon measured with the mouse, every number sent with its Send button.
// It holds the failure of 2026-12-26: a click meant for the Moon's edge took the center of the shadow, the row was the shadow's radius, the guide's
// question about it was out of sight, and the number ended up in the Moon's box.
//   node tools/guide/tests/browser/eclipse-send.mjs [BASE]      (BASE: the server of preview_steps.py, default http://127.0.0.1:8966)
//   PUPPETEER_FROM: a folder that has puppeteer-core; CHROMIUM: the browser; PROFILE: a folder for its profile; PICTURES: where to put pictures
import { createRequire } from 'node:module'; import assert from 'node:assert';
const pp = createRequire((process.env.PUPPETEER_FROM || process.cwd()) + '/')('puppeteer-core'), BASE = process.argv[2] || 'http://127.0.0.1:8966', PIC = process.env.PICTURES;
const sleep = (t) => new Promise((r) => setTimeout(r, t)); let n = 0; const ok = (c, t) => { n += 1; assert.ok(c, t); console.log('  ok', t); };
const b = await pp.launch({ executablePath: process.env.CHROMIUM || '/snap/bin/chromium', headless: 'new', protocolTimeout: 180000, userDataDir: process.env.PROFILE || undefined, args: ['--no-sandbox', '--disable-dev-shm-usage', '--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows', '--disable-background-timer-throttling'] });
try {
  const g = await b.newPage(), errors = []; g.on('pageerror', (e) => errors.push('guide: ' + e.message)); await g.setViewport({ width: 1100, height: 900 });
  await g.goto(BASE + '/astro-labs/planetarium/guide/eclipse-timing.html', { waitUntil: 'load' }); await g.evaluate(() => localStorage.clear()); await g.reload({ waitUntil: 'load' }); await sleep(300);
  const part = (id) => g.evaluate((id) => { const G = window.labGuide; G.M.f = G.steps.length - 1; G.go(G.steps.findIndex((s) => s.id === id)); }, id), val = (f) => g.$eval('#f-' + f, (i) => i.value);
  const tray = () => g.evaluate(() => { const t = document.querySelector('.tray'), r = t.getBoundingClientRect(); return { text: t.innerText.replace(/\s+/g, ' '), seen: r.top >= -1 && r.top < innerHeight - 40, buttons: [...t.querySelectorAll('li button')].map((x) => x.textContent) }; });
  const answer = (t) => g.evaluate((t) => [...document.querySelectorAll('.tray li button')].find((x) => x.textContent.startsWith(t)).click(), t);
  await part('first');
  // the guide's own button
  const pop = new Promise((r) => g.once('popup', r)), a = (await g.evaluateHandle(() => [...document.querySelectorAll('a.beside')].find((x) => x.offsetParent))).asElement(); if (!a) throw new Error('part “first” has no button'); await a.click();
  const p = await Promise.race([pop, sleep(20000)]); assert.ok(p, 'the planetarium opens'); p.on('pageerror', (e) => errors.push('planetarium: ' + e.message)); await p.setViewport({ width: 1050, height: 1000 });
  await p.waitForFunction(() => window.planetarium && planetarium.labs && document.querySelector('#card-lablink'), { timeout: 90000 }); await sleep(3000);
  const clock = async (t) => { await p.evaluate((t) => { planetarium.state.timeMs = Date.parse(t); planetarium.emit('time'); planetarium.emit('render'); }, t); await sleep(400); };
  const toast = () => p.$eval('.xtoast', (e) => e.textContent), press = async (sel) => { await p.evaluate((s) => { const l = [...document.querySelectorAll(s)]; if (!l.length) throw new Error('no ' + s); l.at(-1).click(); }, sel); await sleep(450); };

  // ---- the four contacts, marked and sent; then the pairs
  for (const t of ['18:24:30', '19:30:20', '21:13:05', '22:19:10']) { await clock(`2018-07-27T${t}Z`); await p.keyboard.press('x'); await sleep(250); }
  await press('[data-labsend="mark:0"]'); ok(/2018-07-27/.test(await val('t_at_1')), 'the first mark lands: ' + await toast());
  await part('rest'); for (const k of [1, 2, 3]) { await press(`[data-labsend="mark:${k}"]`); } ok((await Promise.all(['u_at_1', 'u_at_2', 'u_at_3'].map(val))).every((v) => /2018-07-2[78] \d\d:/.test(v)), 'the other three land in their rows');
  await part('width'); for (const [x, y] of [[0, 1], [0, 2], [2, 3], [1, 3]]) { await p.evaluate(([x, y]) => { for (const k of [x, y]) document.querySelector(`[data-pick="${k}"]`).click(); }, [x, y]); await sleep(200); await press('.sw-total [data-labsend="gap"]'); }
  const s = (await Promise.all([1, 2, 3, 4].map((k) => val('i_s_' + k)))).map(Number); ok(s.every((v) => v > 3000 && v < 12000), 'the four intervals land: ' + s.join(', '));
  const type = (f, v) => g.evaluate((f, v) => { const i = document.getElementById('f-' + f); i.value = v; i.dispatchEvent(new Event('input', { bubbles: true })); }, f, v), w1 = s[1] / s[0], w2 = s[3] / s[2], w = (w1 + w2) / 2;
  await type('w1', w1.toFixed(4)); await type('w2', w2.toFixed(4)); await type('w', w.toFixed(4)); await part('earth'); await type('earth', (w + 1).toFixed(4)); await type('moon', (1 / (w + 1)).toFixed(4));

  // ---- check by measuring, at mid-totality, with the Moon inside the umbra
  await g.evaluate(() => document.getElementById('f-mm').scrollIntoView({ block: 'center' }));
  await g.evaluate(() => [...document.querySelectorAll('.step.cur a.beside')].find((x) => x.offsetParent).click()); await sleep(1500);      // “Back to the planetarium”: the same window, at step 7, with everything still there
  ok(await p.evaluate(() => /Planetarium note 7 of 7/.test(document.body.innerText) && planetarium.labs.marks.length === 4), 'the guide’s button shows step 7, and the four marks are still there'); await clock('2018-07-27T21:01:00Z');
  await p.evaluate(() => [...document.querySelectorAll('[data-do=shadow]')].find((x) => x.offsetParent).click()); await p.keyboard.press('r'); await sleep(500);
  const zoom = async (f) => { await p.evaluate((f) => { planetarium.cam.fov = f; planetarium.emit('render'); }, f); await sleep(900); };
  const at = () => p.evaluate(() => { const r = document.getElementById('sky').getBoundingClientRect(), m = planetarium.allPicks().find((x) => x.ref && x.ref.id === 'Moon'), u = planetarium.labs.allTargets().find((t) => t.id === 'umbra'); return { x: m.x + r.left, y: m.y + r.top, r: planetarium.getBodies(planetarium.getFrame()).byId.Moon.angRadius * planetarium.cam.pxPerDeg, ux: u.x + r.left, uy: u.y + r.top, ur: u.r }; });
  const click = async (x, y) => { await p.mouse.move(x, y); await sleep(1000); const aim = await p.evaluate(() => { const q = document.querySelector('.pickednote.aim'); return q && !q.hidden ? q.textContent : ''; }); await p.mouse.click(x, y); await sleep(250); return aim; };
  const rows = () => p.$$eval('#measurePanel .mp-names', (l) => l.map((x) => x.textContent)), send = async () => { await press('#measurePanel [data-labsend^="sep:"]'); return toast(); };
  // every pair of clicks meant for the Moon's two edges, at any zoom and a few pixels off, never takes hold of the shadow
  for (const fov of [2.6, 5, 8, 12]) { await zoom(fov); const bad = await p.evaluate(async () => { const M = await import(new URL('js/measure.js', document.baseURI).href), m = planetarium.allPicks().find((x) => x.ref && x.ref.id === 'Moon'), r = planetarium.getBodies(planetarium.getFrame()).byId.Moon.angRadius * planetarium.cam.pxPerDeg, out = []; let half = 0;
      for (let a = 0; a < 180; a += 15) for (const e of [-7, -4, 0, 4, 7]) { M.clearMeasures(true); for (const s of [-1, 1]) M.measureClick(m.x + s * Math.cos(a * Math.PI / 180) * (r + e), m.y + s * Math.sin(a * Math.PI / 180) * (r + e)); const q = M.lastMeasure(), t = q.from + ' > ' + q.to; if (/^Umbra > |> Umbra$/.test(t)) out.push(t); if (t === 'Moon limb > Moon limb') half += 1; } M.clearMeasures(true); return { out, half }; });
    ok(!bad.out.length, `field ${fov}°: no click takes the shadow's center; ${bad.half} of 60 pairs are Moon limb to Moon limb`); }
  await zoom(2.6); let q = await at();
  const aim1 = await click(q.ux, q.uy - q.ur); await click(q.ux, q.uy + q.ur); ok(aim1 === 'Click for: Umbra, edge', 'before the click the pointer says what it will take: ' + aim1);
  let t = await send(); const mu = +(await val('mu')); ok(mu > 78 && mu < 81 && /in “Umbra, edge to edge” in the guide/.test(t), `the umbra lands (${mu}′) and the planetarium says so: ${t}`); ok((await tray()).seen, 'the guide says so too, in sight of the boxes');
  // the shadow's radius, from the message Seth's window sent then: it never reaches the Moon's box, not even as an offer, and it is said why
  await g.evaluate(() => { const m = (o) => ({ type: 'astro-measure', v: 1, lab: 'eclipse-timing', step: 'earth', kind: 'separation', unit: 'arcmin', time: '2018-07-27T21:01:00Z', ...o }); window.T_ = (o) => { window.labGuide.arrive(m(o), 'the planetarium'); return window.labGuide.receipts.get(o.extra.id); }; });
  for (const [k, label] of [['r1', 'Umbra center to Umbra edge'], ['r2', 'Umbra edge to Umbra center']]) { const r = await g.evaluate((id, label) => window.T_({ label, value: 39.216, object: 'Umbra', object2: 'Umbra', extra: { id } }), k, label), T = await tray(); ok(!r.ok && /half the width/.test(r.text) && await val('mm') === '' && T.seen && !T.buttons.some((x) => /Moon/.test(x)), 'refused with the reason: ' + r.text); }
  { const r = await g.evaluate(() => window.T_({ label: 'Umbra, edge to edge', value: 39.216, object: 'Umbra', object2: 'Umbra', extra: { id: 'r3' } })), T = await tray(); ok(!r.ok && await val('mm') === '' && !T.buttons.some((x) => /Moon/.test(x)), 'a reading of the umbra is never offered to the Moon’s box: ' + r.text); await g.evaluate(() => document.querySelectorAll('.tray li button')[0].click()); }
  // click away, close the tool, come back
  q = await at(); const d = Math.atan2(q.y - q.uy, q.x - q.ux); await click(q.x - Math.cos(d) * q.r, q.y - Math.sin(d) * q.r); await p.keyboard.press('r'); await sleep(200); await p.keyboard.press('r'); await sleep(200);
  await click(q.x - Math.cos(d) * q.r, q.y - Math.sin(d) * q.r); await click(q.x + Math.cos(d) * q.r, q.y + Math.sin(d) * q.r); ok((await rows()).at(-1) === 'Moon limb → Moon limb', 'the row reads: ' + (await rows()).at(-1));
  await p.keyboard.press('r'); await sleep(300); if (PIC) await p.screenshot({ path: PIC + '/send-planetarium-before.jpg', type: 'jpeg', quality: 55 }); t = await send(); const mm = +(await val('mm')); ok(mm > 20 && mm < 38 && /in “Moon, edge to edge” in the guide/.test(t), `with the tool closed again, the Moon lands (${mm}′): ${t}`);
  ok((await p.$$eval('#measurePanel .ll-ans', (l) => l.at(-1).textContent)).includes('Moon, edge to edge'), 'and it stays written under the row'); if (PIC) { await p.screenshot({ path: PIC + '/send-planetarium.jpg', type: 'jpeg', quality: 55 }); await g.screenshot({ path: PIC + '/send-guide.jpg', type: 'jpeg', quality: 55 }); }
  ok(Math.abs(mu / mm - w) < 0.1 * w, `umbra ÷ Moon by angle ${(mu / mm).toFixed(3)}, by timing ${w.toFixed(3)}: within 10 percent`);
  // a second reading of the umbra: a question, in sight, that stays when the part changes
  await p.keyboard.press('r'); await click(q.ux - 0.3 * q.ur, q.uy - 0.954 * q.ur); await click(q.ux + 0.3 * q.ur, q.uy + 0.954 * q.ur); t = await send(); let T = await tray(); ok(/already holds/.test(t) && T.seen && T.buttons.includes('Keep what is there') && +(await val('mu')) === mu, 'a second umbra is asked about: ' + t + ' (' + (await rows()).at(-1) + ')');
  if (PIC) await g.screenshot({ path: PIC + '/send-question.jpg', type: 'jpeg', quality: 55 }); await part('width'); await part('earth'); ok((await tray()).buttons.some((x) => x.startsWith('Replace')), 'the question is still there after a look at another part'); await answer('Replace'); await sleep(200); ok(+(await val('mu')) !== mu, 'Replace puts the new one in');
  // the clipboard line, pasted anywhere on the page
  const line = await p.evaluate(() => { let c = null; document.addEventListener('copy', () => { c = document.activeElement.value; }, true); [...document.querySelectorAll('#measurePanel [data-labcopy^="sep:"]')][1].click(); return c; });
  if (line) { await g.evaluate((l) => { const i = document.getElementById('f-mm'); i.focus(); const D = new DataTransfer(); D.setData('text/plain', l); i.dispatchEvent(new ClipboardEvent('paste', { clipboardData: D, bubbles: true, cancelable: true })); }, line); ok(/already in the guide|already here/.test((await tray()).text), 'a copied line pasted on the box itself is read: ' + (await tray()).text.slice(0, 120)); } else ok(false, 'Copy gives a line');
  // typed instead: the same limits
  ok(await g.evaluate(() => [...document.querySelectorAll('.step.cur .fld[data-by=send]')].every((i) => { const c = i.closest('.flds > *') || i.parentElement; return !!(c.querySelector('.type-instead') || (c.nextElementSibling && c.nextElementSibling.querySelector('.type-instead'))); })), 'every box that waits for a reading has “Type it instead”');
  const how = (f) => g.evaluate((f) => (document.querySelector(`.how[data-for="${f}"]`) || {}).textContent, f); await type('mm', '39.216'); ok(/never this wide/.test(await how('mm')), 'typed, 39.216 is questioned: ' + await how('mm')); await type('mu', '39.216'); ok(/shadow’s radius/.test(await how('mu')), 'and in the umbra’s box: ' + await how('mu'));
  await type('mu', '76'); await type('mm', '34'); await type('mr', (76 / 34).toFixed(3)); ok(/differ by more than 10 percent/.test(await how('mr')), 'two ways that disagree: ' + await how('mr'));
  assert.deepEqual(errors, []); console.log(n + ' checks passed');
} finally { await b.close(); }
