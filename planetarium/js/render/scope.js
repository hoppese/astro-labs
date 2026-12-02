// render/scope.js: draws the telescope and camera frame (js/scope.js) over the sky, as a renderer overlay.
// Where it sits: pinned (state.scope.pin, a J2000 place), else on the selected (or followed) object, which it follows
// as time runs, else in the middle of the view. The rectangle is built in the tangent plane about that centre
// (js/scope.js frameCorners) and its sides are drawn as the great-circle arcs they are, with refraction like the stars.
// A mosaic (state.scope mc x mr) is one such frame per panel, laid out in the tangent plane about that centre (js/scope.js
// mosaicPanels), each numbered in its top-left corner. It is only lines: it registers no picks, so clicks go to the stars under it, and the land does not hide it.

import { mulMV, unit, unrefractHor, DEG } from '../astro.js';
import { state, eff } from '../state.js';
import { cam, centerHor } from '../camera.js';
import { refEqj } from '../objects.js';
import { projectPolyline, projTrueHor } from './proj.js';
import { scopeSpec, scopeValid, frameAxes, planePoint, pinVec, fmtField, mosaicPanels, panelCorners, mosaicLayout, mosaicOf } from '../scope.js';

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

const P0 = [0, 0], P1 = [0, 0], P2 = [0, 0];
export function drawScope(ctx, R) {
  const sc = state.scope;
  if (!sc.on || state.vantage === 'Above' || document.documentElement.classList.contains('quizzing') || !scopeValid(sc)) return;
  const s = scopeSpec(sc), c = scopeCentre(R.frame, R.bodies);
  if (!c) return;
  const M = R.frame.Mjh, panels = mosaicPanels(c, s.wDeg, s.hDeg, sc), many = panels.length > 1;
  const strips = [];
  for (const p of panels) {
    const cn = panelCorners(p, s.wDeg, s.hDeg), pts = [];
    for (const v of [...cn, cn[0]]) pts.push(...mulMV(M, v));
    strips.push(...projectPolyline(pts, Math.min(2, Math.max(s.wDeg, s.hDeg) / 16), true));
  }
  if (!strips.length) return;
  ctx.save();
  ctx.lineJoin = 'round';
  const path = () => { ctx.beginPath(); for (const st of strips) { if (st.length < 4) continue; ctx.moveTo(st[0], st[1]); for (let i = 2; i < st.length; i += 2) ctx.lineTo(st[i], st[i + 1]); } };
  path(); ctx.lineWidth = many ? 3 : 3.6; ctx.strokeStyle = HALO; ctx.stroke();
  ctx.lineWidth = many ? 1.2 : 1.5; ctx.strokeStyle = LINE; ctx.stroke();
  const label = (text, x, y, align = 'center') => {
    ctx.textAlign = align; ctx.textBaseline = 'middle';
    ctx.lineWidth = 3.5; ctx.strokeStyle = HALO; ctx.strokeText(text, x, y); ctx.fillStyle = LINE; ctx.fillText(text, x, y);
  };
  const wPx = s.wDeg * cam.pxPerDeg;
  // panel numbers, small, just inside each panel's top-left corner (as the camera sees it), once the panels are big enough
  if (many && wPx > 34) {
    ctx.font = "600 10.5px 'Source Sans 3', system-ui, sans-serif";
    const a = Math.tan(s.wDeg * DEG / 2), b = Math.tan(s.hDeg * DEG / 2);
    for (const p of panels) {
      if (!projTrueHor(mulMV(M, planePoint(p.v, p.ax, -a, b)), P0) || !projTrueHor(mulMV(M, p.v), P1)) continue;
      const dx = P1[0] - P0[0], dy = P1[1] - P0[1], d = Math.hypot(dx, dy) || 1, k = Math.min(11, d * 0.4) / d;
      label(String(p.n), P0[0] + dx * k, P0[1] + dy * k);
    }
  }
  // the top side: a small triangle pointing out of the middle of the frame's (the mosaic's) top, so the camera's turn can be seen
  const ax = frameAxes(c, sc.pa), L = mosaicLayout(s.wDeg, s.hDeg, Math.max(...panels.map((p) => p.col)), Math.max(...panels.map((p) => p.row)), mosaicOf(sc).ov);
  const b = Math.tan(s.hDeg * DEG / 2), topY = L.yMax + b * (1 + L.yMax * L.yMax) / (1 - b * L.yMax);      // the top edge in the mosaic's plane: tan(atan yMax + h/2)
  const top = planePoint(c, ax, 0, topY), out = planePoint(c, ax, 0, topY * 1.02 + 1e-7), bot = planePoint(c, ax, 0, -topY);
  if (projTrueHor(mulMV(M, top), P0) && projTrueHor(mulMV(M, out), P1)) {
    const dx = P1[0] - P0[0], dy = P1[1] - P0[1], d = Math.hypot(dx, dy) || 1, ux = dx / d, uy = dy / d;
    const t = 7;
    ctx.beginPath(); ctx.moveTo(P0[0] - uy * t, P0[1] + ux * t); ctx.lineTo(P0[0] + ux * t * 1.3, P0[1] + uy * t * 1.3); ctx.lineTo(P0[0] + uy * t, P0[1] - ux * t); ctx.closePath();
    ctx.lineWidth = 3; ctx.strokeStyle = HALO; ctx.stroke(); ctx.fillStyle = LINE; ctx.fill();
    // the size under the bottom side (the frame's, or the whole mosaic's), once it is big enough to carry it
    const allPx = (many ? L.wDeg : s.wDeg) * cam.pxPerDeg;
    if (allPx > 90 && projTrueHor(mulMV(M, bot), P2)) {
      ctx.font = "600 12px 'Source Sans 3', system-ui, sans-serif";
      label(many ? `${panels.length} panels, ${fmtField(L.wDeg, L.hDeg)}` : fmtField(s.wDeg, s.hDeg), P2[0] - ux * 13, P2[1] - uy * 13);
    }
  }
  ctx.restore();
}
