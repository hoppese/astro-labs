// render/frontier.js: marks the places of js/frontier.js: an open diamond with its name, and for GW150914 the band of sky the waves came from.

import { mulMV } from '../astro.js';
import { state } from '../state.js';
import { cam, projectHor } from '../camera.js';
import { addPick } from '../picks.js';
import { R, projTrueHor } from './proj.js';
import { FRONTIER, FR_FOV } from '../frontier.js';

const p = [0, 0];
export function drawFrontier(ctx) {
  const { frame, labels } = R, b = frame.beta;
  const sel = state.selected && state.selected.kind === 'fr' ? state.selected.id : null;
  for (const o of FRONTIER) {
    if (!o.vec || (o.id !== sel && !(state.show.dso && cam.fov < FR_FOV && !o.cells))) continue;
    const place = (v) => { const h = mulMV(frame.Mjh, [v[0] + b[0], v[1] + b[1], v[2] + b[2]]); return !(R.ground && h[2] < 0) && projTrueHor(h, p); };
    ctx.save();
    if (o.cells) {
      ctx.fillStyle = 'rgba(190,150,255,0.30)';
      const w = Math.max(2, o.cell * cam.pxPerDeg * 0.9);
      for (const v of o.cells) if (place(v)) { ctx.beginPath(); ctx.arc(p[0], p[1], w / 2, 0, 2 * Math.PI); ctx.fill(); }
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
