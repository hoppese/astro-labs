// Doing and reading, told apart: every box says how it gets filled, every part says what it asks for, and the calculator stays in the window.
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const G = path.join(__dirname, '../../../guide'), S = path.join(__dirname, '../stepped');
const ids = fs.readdirSync(S).filter((f) => f.endsWith('.html')).map((f) => f.slice(0, -5)).filter((g) => fs.existsSync(path.join(G, g + '.html')));
const page = (g) => fs.readFileSync(path.join(G, g + '.html'), 'utf8'), at = (x, k) => (x.match(new RegExp(` ${k}="([^"]*)"`)) || [])[1];
const parts = (t) => t.match(/<section\b[^>]*class="[^"]*\bstep\b[\s\S]*?<\/section>/g) || [];

test('every box says how it gets filled, and the words are there', () => {
  let n = 0; for (const g of ids) { const t = page(g); for (const x of t.match(/<(?:input|textarea|select)\b[^>]*class="fld"[^>]*>/g) || []) { n++; assert.ok(at(x, 'data-by'), `${g}: ${at(x, 'id') || x.slice(0, 90)}`); const d = at(x, 'aria-describedby'); if (d) assert.ok(d.split(' ').some((q) => q.startsWith('by-') && t.includes(`id="${q}"`)), `${g}: no words ${d}`); } }
  assert.ok(ids.length > 60 && n > 1000, `${ids.length} guides, ${n} boxes`);
});
test('the place stands above the steps, once a run, and the steps are numbered through a part', () => {
  let n = 0; for (const g of ids) for (const p of parts(page(g))) for (const [c, k] of [...p.matchAll(/<div class="steps">([\s\S]*?)(?=<div class="steps">|$)/g)].map((m, k) => [m[1], k])) { const a = c.indexOf('<li class="act'), q = c.indexOf('<p class="place">'); if (a < 0) continue; n++; if (!k) assert.ok(q >= 0 && q < a, `${g} ${at(p, 'id')}`); assert.doesNotMatch(c, /<p class="place">([^<]*)<\/p>(?:(?!<p class="place">)[\s\S])*?<p class="place">\1<\/p>/, `${g} ${at(p, 'id')}: the same place twice`); }
  for (const g of ids) for (const p of parts(page(g))) { let k = 0; for (const m of p.matchAll(/<ol class="acts" start="(\d+)">|<li class="act/g)) if (m[1]) assert.equal(+m[1], k + 1, g); else k++; }
  assert.ok(n > 200, n);
});
test('moonrise: nobody subtracts two times by hand', () => {
  const t = page('moonrise'); for (const [f, a, b] of [['rt', 1, 2], ['ld', 3, 4]]) assert.match(t, new RegExp(`id="by-${f}"><span>Nothing to subtract: click row numbers ${a} and ${b} in the Stopwatch`));
  assert.match(t, /Click the row numbers <b>1<\/b> and <b>2<\/b>: the rise time shows, in seconds\./); assert.match(t, /click the row numbers <b>3<\/b> and <b>4<\/b>: the lunar day shows, in seconds\./);
});
test('the calculator cannot leave the window, and starts beside the text only where there is room', () => {
  const { inside, beside } = require(path.join(G, 'calc-move.js'));
  assert.deepEqual(inside(-50, -50, 300, 300, 1000, 800), { x: 6, y: 6 }); assert.deepEqual(inside(2000, 2000, 300, 300, 1000, 800), { x: 694, y: 494 }); assert.deepEqual(inside(50, 50, 500, 900, 390, 600), { x: 6, y: 6 });
  assert.equal(beside(370, 390, 844, 300), null); const b = beside(1130, 1440, 900, 330); assert.ok(b.x > 1130 && b.x + b.w <= 1440);
});
test('report only: actions still inside a paragraph, and fill-ins that ask "because ___"', (t) => {
  const l = fs.readFileSync(path.join(S, 'buried-actions.txt'), 'utf8').trim().split('\n').slice(1); t.diagnostic(`${l.length} steps to look at by hand (stepped/buried-actions.txt)`);
  const out = []; for (const g of ids) for (const m of fs.readFileSync(path.join(S, g + '.html'), 'utf8').matchAll(/^\s*\? (.*\bbecause ___.*)$/gmi)) out.push(`${g}: ${m[1]}`);
  t.diagnostic(`${out.length} fill-ins with "because ___"`); out.forEach((x) => t.diagnostic(x)); assert.ok(!out.some((x) => x.startsWith('moonrise')));
});
test('a part that works with earlier measurements shows them by name, never the result', () => {
  const t = page('moonrise').match(/<section[^>]*id="result"[\s\S]*?<\/section>/)[0], e = t.match(/<div class="earlier">[\s\S]*?<\/div>/)[0];
  assert.match(e, /From your earlier parts/); assert.match(e, /data-of="rt" data-part="3"[^>]*>Time for the Moon to rise \(/); assert.match(e, /data-of="ld" data-part="4"[^>]*>Lunar day \(/); assert.ok(t.indexOf(e) < t.indexOf('id="f-w"')); assert.match(t, /You work this out: Angular diameter × 60\./);
  for (const g of ids) for (const p of parts(page(g))) assert.doesNotMatch(p, /<span class="u">[°′″]<\/span>/, g);
  const G = require('../shell/guide.js'), v = { rt: 124, ld: 88900 }; assert.equal(G.spell('360° * rt / ld', (n) => v[n], (n) => String(v[n]), () => ' s'), '360° × 124 s ÷ 88,900 s');
});
