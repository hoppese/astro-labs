// The sky as text (js/skytable.js) against astronomy-engine called directly: altitudes and azimuths of the bodies, rise and set, the words.
//   node tools/check-skytable.mjs      (exit code 1 on a failure)
import { A } from './check-env.mjs';
import { readFile } from 'node:fs/promises';
globalThis.fetch = async (u) => { const b = await readFile(new URL(String(u).split('?')[0])); return { ok: true, json: async () => JSON.parse(b), arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength), text: async () => String(b) }; };
globalThis.window ??= { addEventListener() {}, matchMedia: () => ({ matches: false, addEventListener() {} }), innerWidth: 1200, innerHeight: 800 };
globalThis.document ??= { addEventListener() {}, getElementById: () => null, querySelector: () => null, querySelectorAll: () => [], documentElement: { style: { setProperty() {} } }, createElement: () => ({ style: {}, getContext: () => null, setAttribute() {}, append() {}, appendChild() {} }), createElementNS: () => ({ setAttribute() {} }) };
const { state } = await import('../js/state.js'), C = await import('../js/catalog.js');
await C.loadCore();
const T = await import('../js/skytable.js'), { riseSetOf } = await import('../js/info.js'), { getFrame } = await import('../js/skyframe.js');
let bad = 0; const need = (ok, what) => { if (!ok) { bad++; console.log('FAIL', what); } };
for (const iso of ['2027-01-20T02:00:00Z', '2027-03-10T02:00:00Z', '2027-04-21T16:00:00Z']) {
  state.timeMs = Date.parse(iso);
  const rows = T.skyRows(), obs = new A.Observer(state.loc.lat, state.loc.lon, state.loc.elev), t = new A.AstroTime(new Date(iso));
  need(rows.length > 25, 'rows');
  for (const r of rows.filter((x) => x.ref.kind === 'body')) {
    const e = A.Equator(r.name, t, obs, true, true), h = A.Horizon(t, obs, e.ra, e.dec, 'normal');
    need(Math.abs(r.alt - h.altitude) < 0.15 || h.altitude < 0, `${iso} ${r.name} altitude ${r.alt} ${h.altitude}`);
    need(Math.abs(((r.az - h.azimuth + 540) % 360) - 180) < 0.15 / Math.cos(h.altitude * Math.PI / 180), `${iso} ${r.name} azimuth`);
    const s = riseSetOf(r.ref, getFrame(), null);
    need(s && s.rise < s.transit && s.transit < s.set, `${iso} ${r.name} rise, highest, set in order`);
  }
}
need(T.wayOf(0) === 'north' && T.wayOf(359) === 'north' && T.wayOf(90) === 'east' && T.wayOf(202.5) === 'south-southwest', 'directions');
need(/daytime/.test(T.darkness(10)) && /dark/.test(T.darkness(-30)) && /twilight/.test(T.darkness(-10)), 'darkness');
console.log(bad ? `${bad} failures` : 'sky as text: positions, times and words right');
process.exit(bad ? 1 : 0);
