// render/frontier.js: marks the places of js/frontier.js: an open diamond with its name, and for GW150914 and the search of 17 August 2017 the region of sky.

import { mulMV } from '../astro.js';
import { state } from '../state.js';
import { cam, projectHor } from '../camera.js';
import { addPick } from '../picks.js';
import { R, projTrueHor, projectPolyline, strokeStrips } from './proj.js';
import { FRONTIER, FR_FOV, baseline, ring, ringCircle } from '../frontier.js';

const p = [0, 0];
export function drawFrontier(ctx) {
  const { frame, labels } = R, b = frame.beta;
  const sel = state.selected && state.selected.kind === 'fr' ? state.selected.id : null;
  for (const o of FRONTIER) {
    const always = o.id === 'CMBdipole' ? state.show.cmbDipole : state.show.dso && cam.fov < FR_FOV && !o.region;
    const drawn = o.id === 'GW150914' && ring.ms != null;      // the student's ring stays when a click on empty sky lets go of the source
    if (!o.vec || (o.id !== sel && !always && !drawn)) continue;
    const place = (v) => { const h = mulMV(frame.Mjh, [v[0] + b[0], v[1] + b[1], v[2] + b[2]]); return !(R.ground && h[2] < 0) && projTrueHor(h, p); };
    ctx.save();
    for (const [cells, cell, color] of [[o.cells2, o.cell2, 'rgba(255,170,90,0.24)'], [o.cells, o.cell, o.cells2 ? 'rgba(200,160,255,0.60)' : 'rgba(190,150,255,0.30)']]) if (cells) {
      ctx.fillStyle = color;
      const w = Math.max(2, cell * cam.pxPerDeg * 0.9);
      for (const v of cells) if (place(v)) { ctx.beginPath(); ctx.arc(p[0], p[1], w / 2, 0, 2 * Math.PI); ctx.fill(); }
    }
    if (o.id === 'GW150914' && ring.ms != null) {      // the student's ring: the delay (solid) and the delay give or take half a millisecond (dashed)
      ctx.strokeStyle = '#7fe0c3';
      for (const [d, w, dash] of [[0, 2, []], [-ring.err, 1.2, [5, 4]], [ring.err, 1.2, [5, 4]]]) {
        const pts = ringCircle(ring.ms + d); if (!pts) continue;
        const arr = new Float64Array(3 * pts.length); pts.forEach((v, i) => arr.set(mulMV(frame.Mjh, [v[0] + b[0], v[1] + b[1], v[2] + b[2]]), 3 * i));
        ctx.lineWidth = w; ctx.setLineDash(dash); strokeStrips(ctx, projectPolyline(arr, Math.max(cam.fov / 10, 1e-3)));
      }
      ctx.setLineDash([]);
      if (place(baseline)) { ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(p[0] - 7, p[1]); ctx.lineTo(p[0] + 7, p[1]); ctx.moveTo(p[0], p[1] - 7); ctx.lineTo(p[0], p[1] + 7); ctx.stroke(); labels.add(p[0], p[1], 'from Hanford toward Livingston', 'dso', 60, { gap: 10, color: '#7fe0c3' }); }
    }
    if (place(o.vec)) {
      ctx.strokeStyle = '#c7a6ff'; ctx.lineWidth = 1.3;
      ctx.beginPath(); ctx.moveTo(p[0] - 6, p[1]); ctx.lineTo(p[0], p[1] - 6); ctx.lineTo(p[0] + 6, p[1]); ctx.lineTo(p[0], p[1] + 6); ctx.closePath(); ctx.stroke();
      addPick(p[0], p[1], 6, 6, { kind: 'fr', id: o.id });
      labels.add(p[0], p[1], o.name, 'dso', 60, { gap: 10, color: '#d3bcff' });
    }
    ctx.restore();
  }
}
