// tools/guide/tests/lunarday.test.js: the "Watch it" version of the lunar-day figure (mr_lunarday_watch.svg.html) moves the right way, stops at
// the right moments, and ends as the still figure (mr_lunarday.svg.html). It reads the script that is in the page, not the source.
const { test } = require('node:test'), assert = require('node:assert'), fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const read = (f) => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const box = {}; vm.runInNewContext(/<script>([\s\S]*?)<\/script>/.exec(read('mr_lunarday_watch.svg.html'))[1], box);
const L = box.lunarDay, { LD, END } = L, still = read('mr_lunarday.svg.html');
const gap = (a, b) => ((a - b) % 360 + 540) % 360 - 180;       // how far a is ahead (counterclockwise) of b
const near = (a, b, d = 1e-6) => assert.ok(Math.abs(a - b) <= d, `${a} is not ${b}`);
const at = (r, a) => [LD.cx + r * Math.cos(a * Math.PI / 180), LD.cy - r * Math.sin(a * Math.PI / 180)];

test('start and end: the Moon is over the person', () => { near(gap(L.person(0), L.moon(0)), 0); near(gap(L.person(L.turnAt(L.RUN)), L.moon(L.turnAt(L.RUN))), 0); near(L.turnAt(L.RUN), END); });
test('the pause: the person is back at the start, the Moon is ahead', () => {
  near(gap(L.person(360), LD.a1), 0); assert.ok(gap(L.moon(360), L.person(360)) > 15);
  const hold = []; for (let t = 0; t <= L.RUN; t += 0.05) if (L.turnAt(t) === 360) hold.push(t);
  assert.ok(hold.at(-1) - hold[0] > 2, 'the run rests there'); assert.ok(L.RUN >= 12 && L.RUN <= 15);
});
test('both go counterclockwise, never back, and the Moon much more slowly', () => {
  let was = 0; for (let t = 0.05; t <= L.RUN; t += 0.05) { const v = L.turnAt(t); assert.ok(v >= was); assert.ok(L.person(v) >= L.person(was) && L.moon(v) >= L.moon(was)); was = v; }
  near((L.moon(END) - L.moon(0)) / END, LD.step / END); const a = at(LD.R, L.moon(0)), b = at(LD.R, L.moon(END)); assert.ok(b[1] < a[1], 'up the screen, on the right');
});
test('the clock is rounded, says about, and does not give the lunar day', () => {
  assert.deepEqual([0, 90, 360, 375, END - 1, END].map(L.clock), ['0 h', 'about 6 h', 'about 24 h', 'more than 24 h', 'more than 24 h', 'more than 24 h']);
  for (let v = 8; v <= END; v++) assert.match(L.clock(v), /^about \d+ h$|^more than 24 h$/);
});
test('the slider goes on where it was left', () => { for (const v of [0, 1, 100, 300, 359, 361, 380, END]) near(L.turnAt(L.timeAt(v)), v, 1e-3); });
test('the same picture as the still figure at the end', () => {
  for (const v of [0, END]) { const [x, y] = at(LD.R, L.moon(v)); assert.ok(still.includes(`<ellipse cx="${+x.toFixed(1)}" cy="${+y.toFixed(1)}" rx="${LD.rm}"`), `the Moon at ${v}`); }
  const tip = L.spiral(END - 1.1), head = /stroke="#d2691e"[^>]*\/><path d="M([\d.]+),([\d.]+)L/.exec(still); assert.ok(Math.hypot(tip[0] - head[1], tip[1] - head[2]) < 1.5, 'the tip of the orange arrow');
});
