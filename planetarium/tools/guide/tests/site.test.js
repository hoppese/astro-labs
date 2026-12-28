// tools/guide/tests/site.test.js: what sync_shell.py adds to the shell for this site.   node --test tools/guide/tests/*.test.js
const { test } = require('node:test'), assert = require('node:assert'), G = require('../shell/guide.js'), L = require('../shell/link.js');
test('a moment, as it is sent or typed', () => {
  const s = (t) => (G.when(t) || {}).s, z = Date.UTC(2018, 6, 27, 18, 24, 26) / 1000;
  for (const t of ['2018-07-27 21:24:26 UTC+3', '2018-07-27 18:24:26 UTC', '2018-07-27 14:24:26 EDT (UTC−4)', '2018-07-27 23:54:26 IST (UTC+5:30)']) assert.equal(s(t), z, t);
  assert.equal(s('2018-07-27 21:24 UTC+3'), z - 26); assert.ok(Math.abs(s('2458327.26697') - z) < 1);
  assert.equal(s('-0292-03-01 12:00:00 UTC'), new Date(Date.UTC(2000, 2, 1, 12)).setUTCFullYear(-292) / 1000);
  assert.equal(G.when('2018-07-27').day, true); assert.equal(G.when('2018-07-27 UTC').s, z - 6 * 3600 - 24 * 60 - 26);
  assert.deepEqual(G.when('18:24:26'), { s: 66266, abs: false });
  for (const t of ['', 'words', '2018-07-27 21:24:26 at home', '6.2']) assert.equal(G.when(t), null, t);
  assert.equal(s('2018-07-27 18:24:26'), z); assert.equal(G.when('2018-07-27 18:24:26').free, true);      // no zone: taken as UTC, and marked
});
test('the ends of a time between two marks arrive; nonsense does not', () => {
  const m = (extra) => L.clean({ type: 'astro-measure', v: 1, kind: 'time', label: 'Mark 1 to mark 3', value: 10126, unit: 's', extra });
  assert.equal(m({ start: '2018-07-27T18:24:26.000Z', end: '2018-07-27T21:13:12.000Z' }).extra.end, '2018-07-27T21:13:12.000Z'); assert.equal(m({ start: 'soon', end: 5 }).extra.start, undefined);
});
test('boxes where a small difference is the lesson keep their figures', () => {
  const at = (g, id) => { const m = new RegExp(`<input class="fld"[^>]* id="f-${id}"[^>]*>`).exec(require('node:fs').readFileSync(require('node:path').join(__dirname, '..', '..', '..', 'guide', g + '.html'), 'utf8')); assert.ok(m, g + ' ' + id); const d = (k) => (new RegExp(` data-${k}="([^"]*)"`).exec(m[0]) || [])[1]; return { tol: +(d('tol') || 0.02), figs: +(d('figs') || 0), keep: / data-keep=/.test(m[0]) }; };
  const j = (g, id, t, v) => { const b = at(g, id); return G.judge(t, v, b.tol, b.keep, 0, b.figs); };
  for (const [g, id, v, yes, no] of [['sidereal-day', 'turns', 366.24, ['366', '366.2'], ['370', '365', '367']], ['synodic', 'out_S_1', 773.5, ['774', '773.5'], ['770', '780']], ['synodic', 'inn_S_1', 583.9, ['584'], ['580']], ['months', 'syn', 29.53, ['29.5'], ['30', '29']], ['months', 'sidP', 27.32, ['27.3'], ['27', '28']], ['months', 'ldP', 24.84, ['24.8'], ['25', '24']],
    ['moon-apsides', 'q', 1.139, ['1.14'], ['1.1', '1.2']], ['skynet-moon-size', 'ratio', 1.128, ['1.13'], ['1.1', '1.2']], ['skynet-moon-size', 'm_a_1', 31.4, ['31.4'], ['31', '32']], ['day-solar-telescope', 'q', 1.034, ['1.034'], ['1.0', '1.1']], ['polaris-latitude', 'lat', 39.83, ['39.8'], ['40', '39']], ['obliquity', 'tilt', 23.44, ['23.4'], ['23', '24']],
    ['aberration', 'al', 20.6, ['20.6'], ['21', '20']], ['lunar-parallax', 'r', 0.02347, ['0.0235'], ['0.023', '0.024']], ['eratosthenes', 'th', 7.24, ['7.24'], ['7.2', '7']], ['eratosthenes', 'st', 248619, ['250,000'], ['300000', '200000']], ['romer', 'dt', 998.4, ['998'], ['950']]]) {
    for (const t of yes) assert.equal(j(g, id, t, v), 'good', `${g} ${id}: ${t}`); for (const t of no) assert.notEqual(j(g, id, t, v), 'good', `${g} ${id}: ${t}`); }
});
test('fair rounding passes, one digit asks for more', () => { assert.equal(G.judge('0.18', 0.0979 / 0.533), 'good'); assert.equal(G.judge('0.2', 0.0979 / 0.533), 'more'); assert.equal(G.judge('0.21', 0.0979 / 0.533), 'miss'); });
test('powers of ten as a calculator or a label writes them', () => { for (const s of ['1.9e27', '1.9e+27', '1.9 × 10^27', '1.9 × 10²⁷']) assert.equal(G.parse(s), 1.9e27, s); assert.equal(G.parse('3.1 × 10⁻⁵'), 3.1e-5); });
test('a difference is spelled as a sum, never as its answer', () => { const g = (n) => ({ a: 329.5, b: 352.5 })[n]; assert.equal(G.spell('abs(a - b)', g), '352.5 − 329.5'); assert.equal(G.spell('abs(a - b) / 2', g), '(352.5 − 329.5) ÷ 2'); });
test('the switches a reading was made under arrive, and the cluster of its star', () => {
  const m = (extra) => L.clean({ type: 'astro-measure', v: 1, kind: 'position', label: 'moved north', value: 1, unit: 'arcsec', extra }).extra;
  assert.equal(m({ fx: { aberration: false } }).fx.aberration, false); assert.equal(m({ cluster: 'hyades' }).cluster, 'hyades'); assert.equal(m({ cluster: { a: 1 } }).cluster, undefined);
});
test('the calculator adds times to a date', () => {
  const C = require('../../../guide/calc.js'), a = (s) => C.answer(C.work(s));
  assert.match(a('2025-08-04 05:25:38 + 73 × 42 h 28 m 40 s'), /^= 2025-12-11 10:18:18/); assert.match(a('129 d 4 h 52 m 40 s'), /3100 h 52 min 40 s/);
  assert.equal(a('2025-08-04 05:25:38 - 2025-08-01 05:25:38'), '= 3 days'); assert.equal(a('2 + 3 × 4'), '= 14'); assert.match(a('12° 30′ × 2'), /25° 00′ 00″/);
});
test('3.086e19 in a formula is a number, atan is in degrees', () => {
  const g = (n) => ({ H: 50, h: 30, r: 30 })[n]; assert.deepEqual(G.names('3.086e19 / H / 3.156e7'), ['H']); assert.equal(G.spell('3.086e19 / H / 3.156e7', g), '(3.086 × 10¹⁹) ÷ 50 ÷ (3.156 × 10⁷)');
  assert.ok(Math.abs(G.work('atan(h/r)', g) - 45) < 1e-9); assert.ok(Math.abs(G.work('3.086e19 / H / 3.156e7', g) - 1.9557e10) < 1e7);
});
test('Skynet: every guide has its settings, and no value looks like a secret', () => {
  const fs = require('node:fs'), p = require('node:path'), t = fs.readFileSync(p.join(__dirname, '../skynet-settings.txt'), 'utf8'), have = [...t.matchAll(/^\[(\S+) \|/gm)].map((m) => m[1]).sort();
  assert.deepEqual(have, fs.readdirSync(p.join(__dirname, '../stepped')).filter((f) => /^skynet-.*html$/.test(f)).map((f) => f.slice(0, -5)).sort()); assert.doesNotMatch(t.replace(/^#.*$/gm, ''), /password\s*=\s*\S/i);
});
test('the long guides, the instructor’s notes and the keys are not in this public repository', () => {
  const fs = require('node:fs'), p = require('node:path'), root = p.join(__dirname, '../../..'), d = p.join(root, 'guide'), src = p.join(__dirname, '../src');
  for (const f of fs.readdirSync(d)) { assert.doesNotMatch(f, /-whole\.html$/); if (f.endsWith('.html')) assert.doesNotMatch(fs.readFileSync(p.join(d, f), 'utf8'), /-whole\.html|data-whole|class="instr"/, f); }
  for (const f of fs.readdirSync(src)) assert.doesNotMatch(fs.readFileSync(p.join(src, f), 'utf8'), /class="instr"|<summary>Instructor/, `${f}: notes for the instructor go in the private course repository (planetarium-keys)`);
  for (const x of ['guide/homework', 'tools/guide/homework', 'tools/guide/course']) assert.equal(fs.existsSync(p.join(root, x)), false, x);
  for (const f of fs.readdirSync(p.join(d, 'course'))) assert.ok(fs.statSync(p.join(d, 'course', f)).size < 2500, `${f}: only a short page belongs here`);
  for (const f of ['DAYLIGHT.md', 'LABS.md', 'tools/daylight.mjs', 'tools/check-labs.mjs']) assert.equal(fs.existsSync(p.join(root, f)), false, f); assert.doesNotMatch(fs.readFileSync(p.join(root, 'js/labs/presets.js'), 'utf8'), /TRUTH/);
});
// ---- one object to a row, one star to a table
const FS = require('node:fs'), PA = require('node:path'), STEP = PA.join(__dirname, '../stepped'), files = FS.readdirSync(STEP).filter((f) => f.endsWith('.html'));
const grids = files.flatMap((f) => [...FS.readFileSync(PA.join(STEP, f), 'utf8').matchAll(/<!--GRID (\w+)[\s\S]*?-->/g)].map((m) => ({ f, id: m[1], t: m[0], cols: m[0].split('\n').filter((l) => /^\s*col:/.test(l) && l.includes('get=') && !l.includes('get=time')), numbered: /^\s*rows:/m.test(m[0]) })));
test('no numbered table takes a sent reading by its place in the queue alone: every such column names an object, a cluster or a moment', () => {
  for (const g of grids.filter((x) => x.numbered)) for (const c of g.cols) assert.ok(/\b(of|one|not|to|pace|with)\b|\bat=/.test(c.split('get=')[1]) || /RA and Dec/.test(c), `${g.f} ${g.id}: ${c.trim()}`);
});
test('a numbered table with several filters keeps one star to a row', () => { for (const g of grids.filter((x) => x.numbered && x.cols.filter((c) => /is=. filter/.test(c)).length > 1)) for (const c of g.cols) assert.match(c, /\| one\b/, `${g.f} ${g.id}`); });
test('every guide that opens the planetarium says which step goes with each part', () => { for (const f of files) { const t = FS.readFileSync(PA.join(STEP, f), 'utf8'); if (/<!--OPEN-->/.test(t) && !/^(skynet|day)-/.test(f)) assert.match(t.slice(0, 1500), /^at: /m, f); } });
test('a site and a view are kept as they were saved', () => { assert.deepEqual(G.readSaved('{"view":{"δ Cephei":"{}"}}', 3).view, { 'δ Cephei': '{}' }); assert.deepEqual(G.readSaved('{}', 3).view, {}); });
test('a day typed month first is a day; a faint star’s place and the switches arrive', () => {
  for (const t of ['March 18, 2027', 'Mar 18 2027', 'Thursday, March 18, 2027', '3/18/2027', '3/18/27']) assert.deepEqual(G.when(t), { s: Date.UTC(2027, 2, 18, 12) / 1000, abs: true, day: true }, t);
  for (const t of ['March 18', 'practice day', 'Marble 1, 2027', '13/2/2027', 'February 30, 2027']) assert.equal(G.when(t), null, t);
  const m = (extra) => L.clean({ type: 'astro-measure', v: 1, kind: 'custom', label: 'x: counts', value: 1, unit: 'counts', extra }).extra;
  assert.deepEqual(m({ place: [66.123, 15.5] }).place, [66.123, 15.5]); assert.equal(m({ place: [1, 'x'] }).place, undefined); assert.equal(m({ place: 'here' }).place, undefined);
  assert.deepEqual(m({ fx: { sunDisk: false, flat: true, other: true } }).fx, { sunDisk: false, flat: true });
  assert.equal(G.spell('al / x', (n) => ({ al: 9.94e-5, x: 2 })[n], (n) => (n === 'al' ? '9.94e-5' : '2')), '0.0000994 ÷ 2');
});
