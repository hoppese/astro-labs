// Checks for the lab-guide link (js/lab-link/): the message, the list of allowed addresses, the clipboard line, and that the
// code never sends to '*', never uses the network and never listens for messages.   Section of tools/check.mjs; also alone:
//   node tools/check-lab-link.mjs                       (exit code 1 if a check fails)
import { readFileSync } from 'node:fs';
import * as M from '../js/lab-link/message.js';
import { taskOf, panelAway, TASK_MAX } from '../js/task.js';
import { labelPlace } from '../js/render/orbits.js';
import { pick } from '../js/labs/stopwatch.js';

export function checkLabLink({ line }) {
  let n = 0; const need = (ok, t) => { n++; if (!ok) throw new Error('lab-link: ' + t); };
  // ---- the allow-list ----
  const pub = 'https://hoppese.github.io', pre = 'http://preview.test:8962';
  for (const [o, here] of [[pub, pub], [pub, pre], [pre, pre], ['http://preview.test:8893', pre], ['http://preview.test', pre]]) need(M.isAllowed(o, here), 'should be allowed: ' + o + ' from ' + here);
  for (const o of [pre, 'http://preview.test', 'http://hoppese.github.io']) need(!M.isAllowed(o, pub), 'the published site answers to no preview: ' + o);
  for (const o of ['*', '', null, undefined, 'null', 'http://hoppese.github.io', 'https://hoppese.github.io.evil.com', 'https://evil.com', 'https://evilhoppese.github.io', 'https://hoppese.github.io:8443', 'https://hoppese.github.io/x', 'https://hoppese.github.io@evil.com',
    'https://preview.test:8962', 'http://preview.tests:80', 'http://preview.test.evil.com:80', 'http://preview.test:80@evil.com', 'javascript:alert(1)', 'file://']) need(!M.isAllowed(o, pre), 'should be refused: ' + o);
  need(M.FIXED_ORIGINS.every((o) => !o.includes('*') && M.isAllowed(o)), 'fixed origins are whole origins');
  // ---- the address ----
  const h = (s) => JSON.stringify(M.parseHash(s));
  need(h('#lab=jupiter-mass&step=3') === '{"lab":"jupiter-mass","step":"3"}' && h('#lab=s2-orbit') === '{"lab":"s2-orbit","step":null}', 'fragment');
  need(h('') === 'null' && h('#step=2') === 'null' && h('#lab=<script>&step=1') === 'null' && h('#lab=a&step=b%20c') === '{"lab":"a","step":null}' && h('#lab=' + 'x'.repeat(65)) === 'null', 'a fragment that is not plain ids is ignored');
  // ---- the message ----
  const t = Date.UTC(2027, 0, 15, 3, 4, 5), site = { name: 'Richmond', lat: 39.83, lon: -84.89 };
  const m = M.buildMessage({ kind: 'separation', label: 'Io to Jupiter', ...M.sepValue(0.0391), object: 'Io', object2: 'Jupiter', student: 'nobody', extra: { deg: 0.0391 } }, { lab: 'jupiter-mass', step: '3', timeMs: t, site: { ...site, email: 'x' } });
  need(JSON.stringify(m) === '{"type":"astro-measure","v":1,"lab":"jupiter-mass","step":"3","kind":"separation","label":"Io to Jupiter","value":2.346,"unit":"arcmin","object":"Io","object2":"Jupiter","time":"2027-01-15T03:04:05.000Z","site":{"name":"Richmond","lat":39.83,"lon":-84.89},"extra":{"deg":0.0391}}', 'message: ' + JSON.stringify(m));
  need(M.describe(m) === 'Io to Jupiter 2.346 arcmin', M.describe(m));
  const p = M.buildMessage({ kind: 'position', label: 'x'.repeat(300), value: NaN, unit: null, ra: 10.5, dec: -3, alt: Infinity, extra: { text: 'RA …' } }, { timeMs: -7e13 });
  need(p.value === null && p.lab === null && p.step === null && p.ra === 10.5 && p.dec === -3 && !('alt' in p) && !('az' in p) && !('site' in p) && p.label.length === 120 && p.time.startsWith('-000'), 'only finite numbers, null for what is missing, years before 0');
  for (const bad of [() => M.buildMessage({ kind: 'grade', label: 'x' }, { timeMs: t }), () => M.buildMessage({ kind: 'time', label: 'x' }, { timeMs: NaN })]) { let threw = false; try { bad(); } catch (e) { threw = true; } need(threw, 'a message that breaks the contract is not built'); }
  need(JSON.stringify([M.sepValue(12.34567), M.sepValue(1), M.sepValue(0.5), M.sepValue(1 / 60), M.sepValue(0.001)]) === '[{"value":12.3457,"unit":"deg"},{"value":1,"unit":"deg"},{"value":30,"unit":"arcmin"},{"value":1,"unit":"arcmin"},{"value":3.6,"unit":"arcsec"}]', 'units of a separation');
  need(JSON.stringify(M.sepValue(0.03, 'arcsec')) === '{"value":108,"unit":"arcsec"}', 'a row keeps the unit it was first sent in');
  need(M.firstNumber('−1.46 (V)') === -1.46 && M.firstNumber('about −3 (in the Earth’s shadow)') === -3 && M.firstNumber('+1,234 km/s') === 1234 && M.firstNumber('no data') === null, 'numbers out of the panel');
  // ---- the clipboard line ----
  const u = { ...m, label: 'α Ori → “Betelgeuse” 2.3′ ~~~???>>>' }, s = M.encodeLine(u);
  need(/^ASTROLAB1 [A-Za-z0-9_-]+$/.test(s), 'one line, base64url, no padding: ' + s);
  need(JSON.stringify(M.decodeLine(s)) === JSON.stringify(u) && JSON.stringify(M.decodeLine('  ' + s + '\n')) === JSON.stringify(u), 'there and back, with Greek letters and quotation marks');
  need(JSON.stringify(JSON.parse(Buffer.from(s.split(' ')[1], 'base64url').toString('utf8'))) === JSON.stringify(u), 'another base64url reader agrees');
  for (const bad of ['', 'hello', 'ASTROLAB1', 'ASTROLAB1 @@@', s.slice(0, -9), s.replace('ASTROLAB1', 'ASTROLAB2'), 'ASTROLAB1 ' + Buffer.from('{"type":"other","v":1}').toString('base64url')]) need(M.decodeLine(bad) === null, 'refused: ' + bad.slice(0, 30));
  // ---- the stopwatch: which two marks ----
  const ms = [{ t: 1 }, { t: 2 }, { t: 3 }, { t: 4 }], run = (...k) => k.reduce((now, i) => pick(now, ms[i - 1], ms), []).map((x) => x.t).join();
  need(run(1, 2) === '1,2' && run(3, 1) === '1,3', 'two marks, in order');
  need(run(1, 2, 1, 3) === '1,3' && run(1, 2, 2, 3) === '2,3' && run(1, 2, 3) === '3' && run(1, 3, 2, 4) === '2,4', 'with a pair there, the next press starts a new pair');
  need(run(2, 2) === '' && run(2, 2, 4) === '4', 'the only one pressed again is let go');
  // ---- the code itself ----
  const src = ['message', 'link', 'index'].map((f) => readFileSync(new URL(`../js/lab-link/${f}.js`, import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '')).join('\n');
  need(!/postMessage\([^)]*['"`]\*['"`]/.test(src) && (src.match(/\.postMessage\(/g) || []).length === 3, 'three postMessage calls (the opener, the fixed addresses, the channel), none to *');
  need(!/\bfetch\(|XMLHttpRequest|sendBeacon|WebSocket|EventSource|localStorage|sessionStorage|cookie/.test(src), 'no network, nothing stored');
  need(!/addEventListener\(\s*['"]message|onmessage/.test(src), 'listens for no messages');
  // the two parameters of a link from a course page (js/task.js), and the guide's part
  const Q = (s) => new URLSearchParams(s);
  need(taskOf(Q('task=Find+where+the+Sun+sets.')) === 'Find where the Sun sets.' && taskOf(Q('')) === '', 'the task line');
  need(taskOf(Q('task=See+https://bad.test/x+www.bad.test%0Anow')) === 'See now', 'no addresses and one line'); need(taskOf(Q('task=' + 'word+'.repeat(80))).length <= TASK_MAX, 'not longer than it may be');
  need(['0', 'no', 'off', 'FALSE'].every((v) => panelAway(Q('panel=' + v))) && !panelAway(Q('panel=1')) && !panelAway(Q('')), 'panel=0');
  need(M.parseHash('#lab=kepler-mars&step=x&at=2&part=3').part === 3 && !('part' in M.parseHash('#lab=kepler-mars&part=-1')), 'the part');
  // the name of a path sits on the path, up and to the right, and never outside the screen
  const ring = (cx, cy, r) => Array.from({ length: 73 }, (_, k) => ({ x: cx + r * Math.cos(k * Math.PI / 36), y: cy + r * Math.sin(k * Math.PI / 36) })), at = labelPlace(ring(200, 400, 120), 390, 800);
  need(at && at.x > 200 && at.y < 400, 'the name of an orbit'); need(labelPlace(ring(200, 400, 20), 390, 800) === null, 'a small path has no name'); need(labelPlace(ring(200, 400, 5000), 390, 800) === null, 'a path off the screen has no name');
  line(`  lab-guide link: ${n} checks passed`);
}
if (process.argv[1] && process.argv[1].endsWith('check-lab-link.mjs')) { try { checkLabLink({ line: console.log }); } catch (e) { console.error(e.message); process.exit(1); } }
