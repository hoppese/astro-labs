// Checks for the landscape model (js/landscape.js): the silhouettes join up at north, stay within their stated
// heights, come out the same every time, and hide exactly what is below them.
//   node tools/check-landscape.mjs        (exit code 1 if a check fails)
import './check-env.mjs';
const L = await import('../js/landscape.js');
const { state } = await import('../js/state.js');
const X = await import('../js/astro.js');

let fails = 0;
const ok = (cond, what) => { console.log(`  ${cond ? 'ok  ' : 'FAIL'} ${what}`); if (!cond) fails++; };
const f3 = (v) => v.toFixed(3);

// what each built-in landscape promises: highest hill (layers), highest tree, share of azimuth under 1 degree, share truly flat
const SPEC = {
  meadow: { hills: 2.5, trees: 3.2, under1: 0.8, flat: 0.15 },
  plains: { hills: 0.8, trees: 0, under1: 1, flat: 0.3 },
  mountains: { hills: 7, trees: 0, under1: 0, flat: 0, min: 1 },
  regolith: { hills: 1, trees: 0, under1: 1, flat: 0.15 },
};
for (const [id, sp] of Object.entries(SPEC)) {
  console.log(`== ${id} ==`);
  const a = L.buildLand(id), b = L.buildLand(id);
  const t = a.top, N = L.N;
  let maxStep = 0, hi = 0, lo = Infinity, under1 = 0, flat = 0;
  for (let i = 0; i < N; i++) {
    hi = Math.max(hi, t[i]); lo = Math.min(lo, t[i]);
    if (t[i] < 1) under1++; if (t[i] === 0) flat++;
    if (i > 0) maxStep = Math.max(maxStep, Math.abs(t[i] - t[i - 1]));
  }
  const wrap = Math.abs(t[N - 1] - t[0]);
  ok(wrap <= Math.max(maxStep, 1e-6), `continuous across 0/360: step at north ${f3(wrap)} deg, largest step elsewhere ${f3(maxStep)} deg`);
  ok(Math.abs(L.heightAt(a, 359.999) - L.heightAt(a, 0.001)) < 0.02 && Math.abs(L.heightAt(a, -0.5) - L.heightAt(a, 359.5)) < 1e-6, 'heightAt agrees either side of north and wraps negative azimuths');
  ok(hi <= sp.hills, `hills at most ${sp.hills} deg (highest ${f3(hi)})`);
  if (sp.min) ok(lo >= sp.min, `horizon raised everywhere by at least ${sp.min} deg (lowest ${f3(lo)})`);
  const treeTop = a.trees.reduce((m, tr) => Math.max(m, tr.h1), 0);
  ok(treeTop <= sp.trees + 1e-9, `trees at most ${sp.trees} deg (${a.trees.length} trees, tallest ${f3(treeTop)})`);
  ok(a.max >= hi && a.max >= treeTop && a.max <= Math.max(sp.hills, sp.trees) + 1e-6, `stated maximum ${f3(a.max)} covers hills and trees`);
  ok(under1 / N >= sp.under1, `${(100 * under1 / N).toFixed(0)}% of the horizon under 1 deg (want >= ${100 * sp.under1}%)`);
  ok(flat / N >= sp.flat, `${(100 * flat / N).toFixed(0)}% truly flat (want >= ${100 * sp.flat}%)`);
  let same = a.top.length === b.top.length && a.trees.length === b.trees.length;
  for (let i = 0; same && i < N; i++) if (a.top[i] !== b.top[i]) same = false;
  ok(same, 'deterministic: two builds are identical');
  // hiding: just below the silhouette is hidden, just above is not (away from trees)
  let wrong = 0, tested = 0;
  for (let az = 0.37; az < 360; az += 2.9) {
    const h = L.heightAt(a, az);
    if (h < 0.05 || a.trees.some((tr) => az >= tr.a0 - 0.1 && az <= tr.a1 + 0.1)) continue;
    tested++;
    if (!L.hidesAzAlt(a, az, h - 0.01) || L.hidesAzAlt(a, az, h + 0.01)) wrong++;
    if (!L.hidesHor(a, X.azAltToHor(az, h - 0.01)) || L.hidesHor(a, X.azAltToHor(az, h + 0.01))) wrong++;
  }
  ok(tested > 0 && wrong === 0, `0.01 deg below the silhouette hidden, 0.01 deg above shown (${tested} azimuths, ${wrong} wrong)`);
  ok(!L.hidesAzAlt(a, 10, a.max + 0.001) && !L.hidesAzAlt(a, 200, 45), 'nothing above the stated maximum is hidden');
  if (a.trees.length) {
    let tw = 0;
    for (const tr of a.trees) {
      const leaves = tr.polys.find((p) => p.part === 'leaves');
      const cx = leaves.pts.reduce((s, p) => s + p[0], 0) / leaves.pts.length, cy = leaves.pts.reduce((s, p) => s + p[1], 0) / leaves.pts.length;
      if (!L.hidesAzAlt(a, ((cx % 360) + 360) % 360, cy)) tw++;          // the middle of the crown
      if (L.hidesAzAlt(a, tr.az, tr.h1 + 0.01) && L.heightAt(a, tr.az) < tr.h1) tw++;      // just over the top
    }
    ok(tw === 0, `a star behind a tree's crown is hidden, one just above the tree is not (${a.trees.length} trees, ${tw} wrong)`);
  }
}
console.log('== in force ==');
state.land = 'meadow'; ok(L.activeLand() && L.activeLand().id === 'meadow', 'the meadow by default');
state.show.ground = false; ok(L.activeLand() === null, 'ground off: no landscape, nothing hidden'); state.show.ground = true;
for (const id of ['flat', 'ocean']) { state.land = id; ok(L.activeLand() === null, `${id}: the mathematical horizon, nothing hidden above it`); }
ok(L.landId('desert') === 'plains' && L.landId('MOUNTAINS') === 'mountains' && L.landId('lava') === null, 'URL names: aliases accepted, unknown refused');
state.land = 'meadow'; state.vantage = 'Moon'; state.surface = { lat: 0, lon: 0 };
ok(L.landNow() === 'regolith', 'on the Moon: bare ground, no meadow');
state.land = 'flat'; ok(L.landNow() === 'flat', 'on the Moon with None: flat');
state.vantage = null; state.surface = null; state.land = 'meadow';
const d = L.defineLand('test-photo', { heights: [1, 2, 1, 0], label: 'Test' });
ok(Math.abs(L.heightAt(d, 0) - 1) < 1e-6 && Math.abs(L.heightAt(d, 90) - 2) < 1e-6 && Math.abs(L.heightAt(d, 45) - 1.5) < 1e-6 && Math.abs(L.heightAt(d, 315) - 0.5) < 1e-6, 'a landscape from data: heights by azimuth, interpolated, wrapping');
console.log(fails ? `\n${fails} check(s) FAILED` : '\nall landscape checks passed');
process.exit(fails ? 1 : 0);
