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
  let n = 0; for (const g of ids) for (const p of parts(page(g))) for (const [c, k] of [...p.matchAll(/<div class="steps">([\s\S]*?)(?=<div class="steps(?: only-boxes)?">|$)/g)].map((m, k) => [m[1], k])) { const a = c.indexOf('<li class="act'), q = c.indexOf('<p class="place">'); if (a < 0) continue; n++; if (!k) assert.ok(q >= 0 && q < a, `${g} ${at(p, 'id')}`); assert.doesNotMatch(c, /<p class="place">([^<]*)<\/p>(?:(?!<p class="place">)[\s\S])*?<p class="place">\1<\/p>/, `${g} ${at(p, 'id')}: the same place twice`); }
  for (const g of ids) for (const p of parts(page(g))) { let k = 0; for (const m of p.matchAll(/<ol class="acts" start="(\d+)">|<li class="act/g)) if (m[1]) assert.equal(+m[1], k + 1, g); else k++; }
  assert.ok(n > 200, n);
});
test('moonrise: nobody subtracts two times by hand', () => {
  const t = page('moonrise'); for (const [f, a, b] of [['rt', 1, 2], ['ld', 3, 4]]) assert.match(t, new RegExp(`id="by-${f}"><span>Nothing to subtract: click row numbers ${a} and ${b} in the Stopwatch`));
  assert.match(t, /Click the row numbers <b>1<\/b> and <b>2<\/b>: the rise time shows, in seconds\./); assert.match(t, /click the row numbers <b>3<\/b> and <b>4<\/b>: the lunar day shows, in seconds\./);
});
test('the calculator cannot leave the window, and starts beside the text only where there is room', () => {
  const { inside, beside } = require(path.join(G, 'calc.js'));
  assert.deepEqual(inside(-50, -50, 300, 300, 1000, 800), { x: 2, y: 2 }); assert.deepEqual(inside(2000, 2000, 300, 300, 1000, 800), { x: 698, y: 498 }); assert.deepEqual(inside(50, 50, 500, 900, 390, 600), { x: 2, y: 2 });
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
test('a formula stands beside its box in names, never with the numbers of the student in it', () => {
  const say = (g, f) => { const x = page(g).match(new RegExp(`<input class="fld"[^>]*data-f="${f}"[^>]*>`))[0]; return (x.match(/data-words="([^"]*)"/) || [])[1]; };
  assert.equal(say('moonrise', 'w'), '360° × Time for the Moon to rise ÷ Lunar day'); assert.equal(say('romer', 'dd'), 'Jupiter’s distance in August − Jupiter’s distance in December'); assert.equal(say('jupiter-mass', 'M'), undefined);      // a³ ÷ T²: its label says it
  assert.equal(say('cepheid-distance', 'ca'), 'the average of the column Counts'); assert.equal(say('skynet-cluster-hr', 's_m_1'), 'V counts ÷ that exposure time'); assert.equal(say('skynet-supernova', 'q'), undefined);
  const js = fs.readFileSync(path.join(__dirname, '../shell/guide.js'), 'utf8'), from = js.slice(js.indexOf('// an empty box: the formula in names')); assert.match(from.split('\n')[1], /if \(!t\) return say_/); assert.doesNotMatch(from.split('\n')[1], /spell/); assert.doesNotMatch(js, /something else\. Work it out/);
});
// ---------------------------------------------------------------- the bars, the key line, what is typed where (12/27/2026)
const css = fs.readFileSync(path.join(G, 'doing.css'), 'utf8'), SLOTS = ['planetarium', 'guide', 'skynet', 'tool', 'away'];
test('every step stands in a bar with the name of its place, and the key names every bar of the guide', () => {
  for (const g of ids) { const t = page(g), used = new Set([...t.matchAll(/<div class="at at-(\w+)"><p class="place">([^<]+)<\/p>/g)].map((m) => m[1] + ' ' + m[2]));
    assert.equal((t.match(/<div class="at at-/g) || []).length, (t.match(/<p class="place">/g) || []).length, g); assert.ok(used.size, g); assert.doesNotMatch(t, /<!--in \w+ /, g);
    const key = t.match(/<p class="places">[\s\S]*?<\/p>/)[0], fold = t.match(/<details class="places-fold">[\s\S]*?<\/details><\/header>/); assert.ok(fold, g + ': the key for the parts after the first'); for (const k of key.match(/<span class="k at-.*?<\/span>/g)) assert.ok(fold[0].includes(k), g); for (const u of used) { const [s, ...w] = u.split(' '); assert.ok(SLOTS.includes(s), u); assert.ok(key.includes(`<span class="k at-${s}">${w.join(' ')}</span>`), g + ': ' + u); }
    for (const c of t.matchAll(/<ol class="acts"/g)) { const b = t.slice(0, c.index); assert.ok(b.lastIndexOf('<div class="at at-') > b.lastIndexOf('<div class="steps">'), g + ': steps outside a bar'); } }
});
test('the bars are a color, a kind of line and a name, never the color alone', () => {
  const look = SLOTS.map((s) => css.match(new RegExp(`\\.at-${s} \\{ --at: var\\(--at-${s}\\); --line: (\\w+); --w: (\\d+px)`)).slice(1).join(' ')); assert.equal(new Set(look).size, SLOTS.length, look.join(', '));
  for (const s of SLOTS) assert.equal((css.match(new RegExp(`--at-${s}: #`, 'g')) || []).length, 3, s + ': light, dark by the system, dark by the button');
});
test('“type here” stands in the boxes a student fills, and in no box that Send fills', () => {
  let n = 0; for (const g of ids) for (const x of page(g).match(/<(?:input|textarea) class="fld"[^>]*>/g) || []) { const own = /data-by="(?:you|calc|write|from)"/.test(x) && !/readonly/.test(x), has = /placeholder="/.test(x); if (own) { n++; assert.ok(has, g + ': ' + x.slice(0, 120)); } else assert.ok(!/placeholder="type here"/.test(x), g + ': ' + x.slice(0, 120)); }
  assert.ok(n > 1000, n);
});
test('“Enter” is marked in few words, only where a box waits, and a value to type is a chip', () => {
  let e = 0, k = 0; for (const g of ids) for (const p of parts(page(g))) { for (const m of p.matchAll(/<b class="enter">([\s\S]*?)<\/b>/g)) { e++; const w = m[1].replace(/<[^>]+>/g, ''); assert.ok(w.split(' ').length < 11, g + ': ' + w); assert.match(w, /^(?:enter|type)\b/i, g); assert.match(p, /data-by="(?:you|calc|write|from|name)"/, g + ': ' + w); }
    for (const m of p.matchAll(/<kbd class="in"[^>]*>([^<]+)<\/kbd>/g)) { k++; assert.ok(m[1].length < 16, m[1]); } }
  assert.ok(e >= 30 && k >= 30, `${e} marks, ${k} chips`);
});
