// observe/series.js: when the frames of a series are taken, and what differs from one to the next. Pure (no DOM, no clock of its own): it turns "20 lights
// of 60 s from now on" into a timetable, and says how far along it is at any moment. The page follows it with the planetarium's clock (real time,
// ten times faster, or skipped to the end); anything else that wants to run through a night faster can use the same timetable.
import { rng } from './model.js';

export const READOUT_S = 1;          // between two frames: reading out and saving. ASSUMED
export const DITHER_S = 6;           // more when the telescope is moved a little in between: the move and settling. ASSUMED
export const DITHER_PX = 14;         // a dither moves the picture by up to this many (unbinned) pixels each way. ASSUMED, a usual size

/** { frames: [{ k, start, end (ms), seed, dx, dy (pixels moved), sat: null | { u, v (-0.5 to 0.5 across the part being worked on), angle } }], end }.
 *  satellites: about one light in eight is crossed by a satellite, and at least one of a series of three or more. */
export function planSeries({ count, exposure, t0, seed, dither = false, satellites = false }) {
  const r = rng(seed), gap = (READOUT_S + (dither ? DITHER_S : 0)) * 1000, frames = [];
  for (let k = 0; k < count; k++) {
    const start = t0 + k * (exposure * 1000 + gap);
    frames.push({ k, start, end: start + exposure * 1000, seed: Math.floor(r() * 4294967295) + 1, dx: dither && k ? (2 * r() - 1) * DITHER_PX : 0, dy: dither && k ? (2 * r() - 1) * DITHER_PX : 0, sat: null });
  }
  if (satellites && count >= 3) {
    for (let n = Math.max(1, Math.round(count / 8)); n > 0;) { const f = frames[Math.floor(r() * count)]; if (!f.sat) { f.sat = { u: 0.5 * (r() - 0.5), v: 0.5 * (r() - 0.5), angle: 180 * r() }; n--; } }
  }
  return { frames, end: frames[count - 1].end };
}

/** Where a timetable stands at time t: frames finished, the one being exposed (or null, between frames), how far it is (0 to 1), seconds left in all. */
export function seriesAt(plan, t) {
  let done = 0; while (done < plan.frames.length && t >= plan.frames[done].end) done++;
  const f = plan.frames[done] || null, on = f && t >= f.start ? f : null;
  return { done, current: on, fraction: on ? (t - on.start) / Math.max(1, on.end - on.start) : 0, left: Math.max(0, (plan.end - t) / 1000) };
}
