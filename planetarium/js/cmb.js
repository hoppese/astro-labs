// cmb.js: the cosmic microwave background as an all-sky layer (Settings; address: ?on=cmb). Off by default.
// data/cmb.bin is WMAP's nine-year map averaged into 0.5-degree boxes of galactic longitude and latitude (tools/build_cmb.py). Real data,
// false color: blue is cooler and orange warmer than the mean 2.725 K, by up to 0.25 thousandths of a degree. It is drawn day and night, above the
// horizon only when the ground is on: there is no direction without it. state.show.cmbDipole (?on=cmbDipole) adds back the dipole that the Sun's motion
// makes and the WMAP team took out, 3.362 mK toward l 264.021, b 48.253 (Planck 2018 results I, III), and widens the scale to 3.6 mK. Sampled like the Milky Way (js/milkyway.js).

import { emit, state } from './state.js';
import { mulMM } from './astro.js';
import { cam } from './camera.js';
import { R } from './render/proj.js';

const GAL = [-0.0548755604, -0.8734370902, -0.4838350155, 0.4941094279, -0.4448296300, 0.7469822445, -0.8676661490, -0.1980763734, 0.4559837762];      // J2000 -> galactic, as in milkyway.js
const BASE = new URL('../data/', import.meta.url), CELL = 6;
let tex = null, W = 0, H = 0, loading = false, retryAt = 0, off = null, octx = null, img = null, note = null;
// 0..255 -> color: blue, near black, orange
const DIP = 3.36208, WIDE = 3.6, dl = 264.021 * Math.PI / 180, db = 48.253 * Math.PI / 180, APEX = [Math.cos(db) * Math.cos(dl), Math.cos(db) * Math.sin(dl), Math.sin(db)];
const LUT = new Uint8Array(768);
for (let i = 0; i < 256; i++) {
  const t = Math.max(-1, Math.min(1, (i - 127.5) / 90)), a = Math.pow(Math.abs(t), 0.8), c = t < 0 ? [70, 140, 255] : [255, 150, 50];
  for (let k = 0; k < 3; k++) LUT[3 * i + k] = 18 + a * (c[k] - 18);
}
/** Temperature difference from the mean, in mK, toward galactic (l, b) in degrees; for tools/check-sky-extras.mjs. */
export const sample = (map, w, h, l, b) => (map[Math.min(h - 1, Math.floor((b + 90) * h / 180)) * w + Math.floor((((l % 360) + 360) % 360) * w / 360)] / 127.5 - 1) * 0.25;

function load() {
  if (loading || performance.now() < retryAt) return;
  loading = true;
  const get = (f) => fetch(new URL(f, BASE)).then((r) => { if (!r.ok) throw new Error(f + ': HTTP ' + r.status); return r; });
  Promise.all([get('cmb.json').then((r) => r.json()), get('cmb.bin').then((r) => r.arrayBuffer())])
    .then(([m, b]) => { if (b.byteLength !== m.w * m.h) throw new Error('cmb.bin has the wrong size'); W = m.w; H = m.h; tex = new Uint8Array(b); loading = false; emit('render'); })
    .catch((e) => { loading = false; retryAt = performance.now() + 20000; console.warn('CMB map failed to load', e); });
}
function label(on, dip) {
  if (!on && !note) return;
  if (!note) { note = document.createElement('div'); note.className = 'imgcredit cmb-note'; note.style.bottom = '82px'; document.body.appendChild(note); }
  note.hidden = !on;
  if (on) note.textContent = dip ? 'Microwave background with the Sun’s motion left in: orange up to 3.4 thousandths of a degree warmer, blue as much cooler. NASA / WMAP Science Team; dipole: Planck' : 'Microwave background (orange warmer, blue cooler, by thousandths of a degree or less). NASA / WMAP Science Team';
}
export function drawCmb(ctx) {
  const dip = !!state.show.cmbDipole, on = dip || !!state.show.cmb; label(on && !!tex, dip);
  if (!on) return;
  if (!tex) { load(); return; }
  const gw = Math.max(8, Math.ceil(cam.w / CELL)), gh = Math.max(8, Math.ceil(cam.h / CELL));
  if (!off || off.width !== gw || off.height !== gh) { off = document.createElement('canvas'); off.width = gw; off.height = gh; octx = off.getContext('2d'); img = octx.createImageData(gw, gh); }
  const Vt = cam.Vt, T = mulMM(GAL, mulMM(R.frame.Mhj, Vt)), d = img.data, xs = W / (2 * Math.PI), ys = H / Math.PI;
  for (let j = 0; j < gh; j++) {
    const py = -((j + 0.5) / gh * cam.h - cam.cy) / cam.s;
    for (let i = 0; i < gw; i++) {
      const o = (j * gw + i) * 4, px = ((i + 0.5) / gw * cam.w - cam.cx) / cam.s;
      const r2 = px * px + py * py, z = (4 - r2) / (4 + r2), k = (1 + z) / 2, vx = px * k, vy = py * k;
      if (R.ground && Vt[6] * vx + Vt[7] * vy + Vt[8] * z < 0) { d[o + 3] = 0; continue; }
      const gx = T[0] * vx + T[1] * vy + T[2] * z, gy = T[3] * vx + T[4] * vy + T[5] * z, gz = Math.max(-1, Math.min(1, T[6] * vx + T[7] * vy + T[8] * z));
      const v = Math.max(0, Math.min(H - 1.001, (Math.asin(gz) + Math.PI / 2) * ys - 0.5));
      let u = Math.atan2(gy, gx) * xs - 0.5; if (u < 0) u += W;
      const u0 = Math.floor(u), v0 = Math.floor(v), fu = u - u0, fv = v - v0, a = v0 * W, b = a + W, p = u0 % W, q = (u0 + 1) % W;
      let t = (tex[a + p] * (1 - fu) + tex[a + q] * fu) * (1 - fv) + (tex[b + p] * (1 - fu) + tex[b + q] * fu) * fv;
      if (dip) t = Math.max(0, Math.min(255, 127.5 + ((t - 127.5) / 127.5 * 0.25 + DIP * (gx * APEX[0] + gy * APEX[1] + gz * APEX[2])) / WIDE * 90));
      t = Math.round(t) * 3;
      d[o] = LUT[t]; d[o + 1] = LUT[t + 1]; d[o + 2] = LUT[t + 2]; d[o + 3] = 200;
    }
  }
  octx.putImageData(img, 0, 0);
  ctx.save(); ctx.imageSmoothingEnabled = true; ctx.drawImage(off, 0, 0, gw, gh, 0, 0, cam.w, cam.h); ctx.restore();
}
