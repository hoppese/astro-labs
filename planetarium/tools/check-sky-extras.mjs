// tools/check-sky-extras.mjs: the frontier objects (data/frontier.json) and the microwave map (data/cmb.bin).  node tools/check-sky-extras.mjs
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
const D = new URL('../data/', import.meta.url), J = (f) => JSON.parse(readFileSync(new URL(f, D)));
const f = J('frontier.json'), main = J('dso.json'), i = (k) => f.fields.indexOf(k);
assert.deepEqual(f.fields.slice(0, main.fields.length), main.fields);
const cons = new Set(J('constellations.json').map((c) => c.id)), have = new Set(main.rows.concat(J('dso-deep.json').rows).map((r) => r[0]));
for (const r of f.rows) { assert.equal(r.length, f.fields.length, r[0]); assert.ok(cons.has(r[i('con')]) && !have.has(r[0]) && r[i('src')].length > 20, r[0]); assert.ok(r[i('ra')] >= 0 && r[i('ra')] < 360 && Math.abs(r[i('dec')]) <= 90); }
const m = J('cmb.json'), b = new Uint8Array(readFileSync(new URL('cmb.bin', D)));
const at = (l, t) => (b[Math.floor((t + 90) * m.h / 180) * m.w + Math.floor(l * m.w / 360)] / 127.5 - 1) * m.limit_mK;
assert.equal(b.length, m.w * m.h);
// the "Cold Spot" is at l = 209, b = -57 (Vielva et al. 2004): the map must be the right way up and the right way round
let s = 0, n = 0, s2 = 0; for (let l = 206; l <= 212; l++) for (let t = -59; t <= -55; t++) { s += at(l, t); s2 += at(360 - l, t); n++; }
assert.ok(s / n < -0.08, 'Cold Spot ' + s / n); assert.ok(s2 / n > s / n + 0.05, 'mirror image');
console.log(`frontier: ${f.rows.length} objects; microwave map ${m.w} x ${m.h}, Cold Spot ${(1000 * s / n).toFixed(0)} microkelvin (mirrored place ${(1000 * s2 / n).toFixed(0)})`);
