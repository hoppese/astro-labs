// render/scope.js: draws the telescope and camera frame (js/scope.js) over the sky, as a renderer overlay.
// Where it sits: pinned (state.scope.pin, a J2000 place), else on the selected (or followed) object, which it follows
// as time runs, else in the middle of the view. The rectangle is built in the tangent plane about that centre
// (js/scope.js frameCorners) and its sides are drawn as the great-circle arcs they are, with refraction like the stars.
// It is only lines: it registers no picks, so clicks go to the stars under it, and the land does not hide it.

import { mulMV, unit, unrefractHor } from '../astro.js';
import { state, eff } from '../state.js';
import { cam, centerHor } from '../camera.js';
import { refEqj } from '../objects.js';
import { projectPolyline, projTrueHor } from './proj.js';
import { scopeSpec, scopeValid, frameCorners, planePoint, pinVec, fmtField } from '../scope.js';

const LINE = 'rgba(150,255,205,0.95)', HALO = 'rgba(2,6,14,0.72)';      // a pale green: clear on a blue day sky (with its dark halo) and bright in night mode's red

/** Where the frame is centred now: an apparent J2000 unit vector (aberration included), or null. */
export function scopeCentre(frame, bodies) {
  const sc = state.scope;
  if (sc.pin) { const v = pinVec(sc.pin), b = frame.beta; return unit([v[0] + b[0], v[1] + b[1], v[2] + b[2]]); }
  const ref = state.selected && state.selected.kind !== 'con' ? state.selected : state.tracking && state.trackRef && state.trackRef.kind !== 'con' ? state.trackRef : null;
  if (ref) { const u = refEqj(ref, frame, bodies); if (u) return u; }
  const h = centerHor();
  return unit(mulMV(frame.Mhj, eff.refraction ? unrefractHor(h) : h));
}

const P0 = [0, 0], P1 = [0, 0];
export function drawScope(ctx, R) {
  const sc = state.scope;
  if (!sc.on || state.vantage === 'Above' || document.documentElement.classList.contains('quizzing') || !scopeValid(sc)) return;
  const s = scopeSpec(sc), c = scopeCentre(R.frame, R.bodies);
  if (!c) return;
  const f = frameCorners(c, s.wDeg, s.hDeg, sc.pa), M = R.frame.Mjh;
  const pts = [];
  for (const v of [...f.corners, f.corners[0]]) pts.push(...mulMV(M, v));
  const strips = projectPolyline(pts, Math.min(2, Math.max(s.wDeg, s.hDeg) / 16), true);
  if (!strips.length) return;
  ctx.save();
  ctx.lineJoin = 'round';
  const path = () => { ctx.beginPath(); for (const st of strips) { if (st.length < 4) continue; ctx.moveTo(st[0], st[1]); for (let i = 2; i < st.length; i += 2) ctx.lineTo(st[i], st[i + 1]); } };
  path(); ctx.lineWidth = 3.6; ctx.strokeStyle = HALO; ctx.stroke();
  ctx.lineWidth = 1.5; ctx.strokeStyle = LINE; ctx.stroke();
  // the top side: a small triangle pointing out of its middle, so the camera's turn can be seen
  const out = planePoint(c, f.ax, 0, f.b * 1.02 + 1e-7);
  if (projTrueHor(mulMV(M, f.top), P0) && projTrueHor(mulMV(M, out), P1)) {
    const dx = P1[0] - P0[0], dy = P1[1] - P0[1], d = Math.hypot(dx, dy) || 1, ux = dx / d, uy = dy / d;
    const t = 7;
    ctx.beginPath(); ctx.moveTo(P0[0] - uy * t, P0[1] + ux * t); ctx.lineTo(P0[0] + ux * t * 1.3, P0[1] + uy * t * 1.3); ctx.lineTo(P0[0] + uy * t, P0[1] - ux * t); ctx.closePath();
    ctx.lineWidth = 3; ctx.strokeStyle = HALO; ctx.stroke(); ctx.fillStyle = LINE; ctx.fill();
    // the field's size under the bottom side, once the frame is big enough to carry it
    const wPx = s.wDeg * cam.pxPerDeg;
    if (wPx > 90 && projTrueHor(mulMV(M, planePoint(c, f.ax, 0, -f.b)), P0)) {
      const label = fmtField(s.wDeg, s.hDeg), x = P0[0] - ux * 13, y = P0[1] - uy * 13;
      ctx.font = "600 12px 'Source Sans 3', system-ui, sans-serif"; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.lineWidth = 3.5; ctx.strokeStyle = HALO; ctx.strokeText(label, x, y); ctx.fillStyle = LINE; ctx.fillText(label, x, y);
    }
  }
  ctx.restore();
}
