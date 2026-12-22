// imaging/plan.js: planning an observing job. Where the panels of a mosaic go on the sky, in what order the telescope visits them, what a
// night's job does step by step, and how long it takes. No imports, no DOM, no clock of its own, nothing about the simulator or any device:
// it is meant to be copied unchanged into telescope-control.
//
// FOUR PARTS
//   1. layoutPanels()   a center, a field of view, a camera angle, columns x rows, overlap -> the panels on the sphere
//   2. makeJob(), jobText(), readJob()   the job as a small JSON object that is saved and loaded
//   3. jobSteps()       a generator: the steps of the job, one at a time. Whoever carries them out says when each has ended
//   4. timeBudget()     runs jobSteps() on paper: every step with its times, totals by kind, what the sky does to the plan
// The budget and the run come from the same generator, so they cannot disagree about WHAT happens; only a step's real length may differ.
//
// UNITS, as in telescope-control: right ascension in HOURS, declination and angles in DEGREES, J2000; times in ms since 1970 (UTC);
// durations in seconds. A camera angle is the position angle of the frame's top side, from north through east.
//
// THE MOUNT is an object the caller supplies (the simulator's is observe/planmount.js), so that every limit is decided by the caller's own
// safety gate, never here. A pointing is { ra, dec, side } or { parked: true }. The mount has
//   sides(to, t)          the pier sides to try for a target at time t, the usual one first
//   check(from, to, t)    -> { allowed, reasons: [text] }: may it slew there now (the safety gate)
//   slewSeconds(from, to, t)
//   limits(to, t)         -> [{ kind: 'meridian' | 'altitude' | 'sun', at: ms }]: when tracking on that side must end (at <= t: already past it)
//   lowUntil(to, t)       -> when a target that is too low but still rising comes above the altitude limit; null when it is going down or never does
//   sunAltitude(t)        degrees

const D2R = Math.PI / 180, R2D = 180 / Math.PI;
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a) => { const n = Math.hypot(a[0], a[1], a[2]); return [a[0] / n, a[1] / n, a[2] / n]; };
const turn = (x, full) => ((x % full) + full) % full;
export const vecOf = (raH, dec) => { const a = raH * 15 * D2R, d = dec * D2R; return [Math.cos(d) * Math.cos(a), Math.cos(d) * Math.sin(a), Math.sin(d)]; };
export const raDecOf = (v) => ({ ra: turn(Math.atan2(v[1], v[0]) * R2D / 15, 24), dec: Math.atan2(v[2], Math.hypot(v[0], v[1])) * R2D });

// ================================================================ 1. the panels
// The panels are laid out in the plane that touches the sky at the mosaic's center, along the camera's own axes there, and their centers are
// carried from the plane onto the sphere. Angles are never added to RA and Dec, which goes wrong away from the equator.
// Then the overlap is MEASURED on the sphere for every pair of neighbors, and the steps are shortened until the smallest is what was asked for.
// That matters far from the equator: a camera that is not turned between panels keeps its angle to celestial north, and north itself
// turns from one panel to the next (by about the step times tan(Dec)), so neighbors sit a little crooked to each other.

/** Up and right of a camera at direction c with position angle pa (deg). */
export function cameraAxes(c, pa) {
  let e = cross([0, 0, 1], c); const r = Math.hypot(...e); e = r > 1e-12 ? e.map((x) => x / r) : [0, 1, 0];
  const n = cross(c, e), cp = Math.cos(pa * D2R), sp = Math.sin(pa * D2R);
  return { up: n.map((x, i) => x * cp + e[i] * sp), right: n.map((x, i) => x * sp - e[i] * cp) };
}
const planePoint = (c, ax, x, y) => unit([0, 1, 2].map((i) => c[i] + x * ax.right[i] + y * ax.up[i]));
/** Position angle at v of the tangent direction that points as `dir` does. */
function angleOf(v, dir) { const a = cameraAxes(v, 0); return turn(Math.atan2(-dot(dir, a.right), dot(dir, a.up)) * R2D, 360); }
/** The corners of a frame, as unit vectors: top left, top right, bottom right, bottom left as the camera sees them. */
export function frameCornersOf(c, pa, field) {
  const ax = cameraAxes(c, pa), a = Math.tan(field[0] * D2R / 2), b = Math.tan(field[1] * D2R / 2);
  return [planePoint(c, ax, -a, b), planePoint(c, ax, a, b), planePoint(c, ax, a, -b), planePoint(c, ax, -a, -b)];
}
/** Is direction v inside the frame? */
export function insideFrame(v, c, pa, field) {
  const d = dot(v, c); if (d <= 0) return false; const ax = cameraAxes(c, pa);
  return Math.abs(dot(v, ax.right) / d) <= Math.tan(field[0] * D2R / 2) && Math.abs(dot(v, ax.up) / d) <= Math.tan(field[1] * D2R / 2);
}
/** How much two neighboring frames share, as a fraction of the field, at the narrowest place along the shared edge.
 *  across: B lies to the right of A (otherwise below it). Below zero: a gap. */
export function overlapOf(A, B, field, across) {
  const k = across ? 0 : 1, half = field[k] * D2R / 2;
  const reach = (P, Q, sign, corners) => {      // how far Q's near corners lie from P's middle, toward Q, as an angle in P's plane
    const c = vecOf(P.ra, P.dec), ax = cameraAxes(c, P.pa), dir = across ? ax.right : ax.up, all = frameCornersOf(vecOf(Q.ra, Q.dec), Q.pa, field);
    return Math.max(...corners.map((i) => sign * Math.atan2(dot(all[i], dir), dot(all[i], c))));
  };
  const a = across ? reach(A, B, 1, [0, 3]) : reach(A, B, -1, [0, 1]), b = across ? reach(B, A, -1, [1, 2]) : reach(B, A, 1, [2, 3]);
  return (half - Math.max(a, b)) / (2 * half);
}

/** The panels of a mosaic.
 *  { ra (h), dec, field: [width, height] (deg), cols, rows, overlap (percent asked for), angle (deg), rotator: true if the camera is turned
 *  for each panel so that all lie square to the mosaic; false (the usual): one camera angle for all }
 *  -> { panels: [{ n (row by row from the top left, as the camera sees it), row, col, ra, dec, pa, corners: [[ra, dec] x 4] }],
 *       overlap: { across, down } (the smallest found, percent; null with one column or row), ok (is it what was asked for), size: [w, h] (deg) } */
export function layoutPanels({ ra, dec, field, cols = 1, rows = 1, overlap = 15, angle = 0, rotator = false }) {
  const c = vecOf(ra, dec), ax = cameraAxes(c, angle), ask = overlap / 100, step = [0, 1].map((k) => 2 * Math.tan((1 - ask) * field[k] * D2R / 2));
  let shrink = [1, 1], panels, least;
  for (let pass = 0; pass < 25; pass++) {
    panels = [];
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
      const x = (i - (cols - 1) / 2) * step[0] * shrink[0], y = ((rows - 1) / 2 - j) * step[1] * shrink[1], v = planePoint(c, ax, x, y), q = cols * rows === 1 ? { ra, dec } : raDecOf(v);
      const up = unit(ax.up.map((u, m) => u - v[m] * dot(v, ax.up)));
      panels.push({ n: j * cols + i + 1, row: j + 1, col: i + 1, ra: q.ra, dec: q.dec, pa: rotator && cols * rows > 1 ? angleOf(v, up) : turn(angle, 360) });
    }
    least = [Infinity, Infinity];
    for (const p of panels) {
      if (p.col < cols) least[0] = Math.min(least[0], overlapOf(p, panels[p.n], field, true));
      if (p.row < rows) least[1] = Math.min(least[1], overlapOf(p, panels[p.n - 1 + cols], field, false));
    }
    let done = true;
    for (const k of [0, 1]) if (least[k] < ask - 1e-5 && shrink[k] > 0.3) { shrink[k] = Math.max(0.3, shrink[k] * Math.max(0.5, (1 - ask) / (1 - least[k]))); done = false; }
    if (done) break;
  }
  for (const p of panels) p.corners = frameCornersOf(vecOf(p.ra, p.dec), p.pa, field).map((v) => { const q = raDecOf(v); return [q.ra, q.dec]; });
  const size = [0, 1].map((k) => 2 * Math.atan(((k ? rows : cols) - 1) / 2 * step[k] * shrink[k]) * R2D + field[k]);
  return { panels, overlap: { across: cols > 1 ? 100 * least[0] : null, down: rows > 1 ? 100 * least[1] : null }, ok: least.every((x) => x > ask - 1e-3), size };
}

/** The order of visits: there and back along the rows or the columns (serpentine), whichever turns the mount's axes least; of equal ones, the one that
 *  begins farthest west, because the west sets first. -> panel numbers. */
export function serpentine(panels) {
  const cols = Math.max(...panels.map((p) => p.col)), rows = Math.max(...panels.map((p) => p.row)), at = (r, c) => panels.find((p) => p.row === r && p.col === c);
  const range = (n, back) => Array.from({ length: n }, (_, i) => (back ? n - i : i + 1));
  const ways = [];
  for (const byRow of [true, false]) for (const v of [false, true]) for (const h of [false, true]) {
    const order = byRow ? range(rows, v).flatMap((r, i) => range(cols, h !== (i % 2 === 1)).map((c) => at(r, c))) : range(cols, h).flatMap((c, i) => range(rows, v !== (i % 2 === 1)).map((r) => at(r, c)));
    let cost = 0; for (let i = 1; i < order.length; i++) cost += axesApart(order[i - 1], order[i]);
    ways.push({ order, cost });
  }
  const least = Math.min(...ways.map((w) => w.cost)), ref = panels[0].ra, east = (p) => turn(p.ra - ref + 12, 24) - 12;
  return ways.filter((w) => w.cost <= least * 1.02 + 1e-9).sort((a, b) => east(a.order[0]) - east(b.order[0]) || a.cost - b.cost)[0].order.map((p) => p.n);
}
/** The larger of the two turns the axes make between two places on the same side of the pier (deg). */
const axesApart = (a, b) => Math.max(Math.abs(turn(a.ra - b.ra + 12, 24) - 12) * 15, Math.abs(a.dec - b.dec));

// ================================================================ 2. the job
export const JOB_KIND = 'observing-job', JOB_VERSION = 1, MAX_GRID = 6, MAX_FRAMES = 200;
/** What each step costs apart from slews and exposures, in seconds. ALL ASSUMED: measure them at the telescope and put the real ones in the job. */
export const OVERHEADS = {
  settle: { seconds: 5, label: 'Settling after a slew', note: 'ASSUMED' },
  solve: { seconds: 30, label: 'Centering by the stars', note: 'ASSUMED: a short exposure, a plate solve, a small correction' },
  focus: { seconds: 120, label: 'One focus run', note: 'ASSUMED: about nine short exposures and the moves between them' },
  download: { seconds: 1, label: 'Reading out and saving a frame', note: 'ASSUMED: a USB 3 camera' },
  dither: { seconds: 6, label: 'One dither, with settling', note: 'ASSUMED' },
  cover: { seconds: 30, label: 'Covering the telescope for darks', note: 'ASSUMED' },
};
export const overheadsOf = (job) => Object.fromEntries(Object.entries(OVERHEADS).map(([k, o]) => [k, job.overheads && Number.isFinite(job.overheads[k]) ? job.overheads[k] : o.seconds]));

/** A job from its settings:
 *  { target: { name, ra, dec } (where the middle of the mosaic goes), camera: { id, reducer, label, field: [w, h] }, angle, rotator, cols, rows, overlap,
 *    frames: { count, exposure, gain, bin }, calibration: { dark, flat, bias (how many), flatExposure }, dither, refocus: { rule: 'start' | 'panel' | 'frames' | 'never',
 *    every }, start: ms or null (when it is run), park: true to park at the end, overheads: { settle: s, ... } (only those that differ) } */
export function makeJob(s) {
  const field = s.camera.field, grid = { cols: s.cols || 1, rows: s.rows || 1, overlap: s.overlap ?? 15 };
  // panels are numbered in the order of the visits (so `order` is 1, 2, 3 ... until somebody changes it)
  const lay = layoutPanels({ ra: s.target.ra, dec: s.target.dec, field, ...grid, angle: s.angle || 0, rotator: !!s.rotator });
  return {
    kind: JOB_KIND, version: JOB_VERSION, target: { ...s.target }, camera: { ...s.camera, field: [...field] }, angle: turn(s.angle || 0, 360), rotator: !!s.rotator, grid,
    panels: serpentine(lay.panels).map((q, i) => ({ ...lay.panels[q - 1], n: i + 1, frames: { ...s.frames } })), order: lay.panels.map((p, i) => i + 1),
    calibration: { dark: 0, flat: 0, bias: 0, flatExposure: 3, ...s.calibration }, dither: !!s.dither, refocus: { rule: 'panel', every: 20, ...s.refocus },
    start: s.start ?? null, park: !!s.park, overheads: { ...s.overheads },
  };
}
/** The job as text for a file (the start as a readable UTC time). */
export const jobText = (job) => JSON.stringify({ ...job, start: job.start === null ? null : new Date(job.start).toISOString() }, null, 2) + '\n';
/** Text (or an object) -> { job, problems: [text] }; job is null when it cannot be used. Every number is checked: a file may come from anywhere. */
export function readJob(text) {
  let j; try { j = typeof text === 'string' ? JSON.parse(text) : text; } catch (e) { return { job: null, problems: ['This file is not a job: it is not readable JSON.'] }; }
  const bad = [], num = (x, lo, hi, what) => { if (!(typeof x === 'number' && Number.isFinite(x) && x >= lo && x <= hi)) bad.push(`${what} must be a number from ${lo} to ${hi}.`); return x; };
  const int = (x, lo, hi, what) => { num(x, lo, hi, what); if (typeof x === 'number' && !Number.isInteger(x)) bad.push(`${what} must be a whole number.`); return x; };
  if (!j || j.kind !== JOB_KIND) return { job: null, problems: ['This file is not an observing job.'] };
  if (j.version !== JOB_VERSION) return { job: null, problems: [`This job was written in version ${j.version}; only version ${JOB_VERSION} can be read.`] };
  const T = j.target || {}, C = j.camera || {}, G = j.grid || {}, K = j.calibration || {}, R = j.refocus || {}, text1 = (x) => String(x ?? '').slice(0, 80);
  const place = (p, what) => { num(p.ra, 0, 24, `${what}: right ascension`); num(p.dec, -90, 90, `${what}: declination`); };
  place(T, 'The target'); if (!Array.isArray(C.field)) bad.push('The camera’s field is missing.'); else C.field.forEach((x) => num(x, 0.001, 20, 'The camera’s field'));
  num(j.angle, 0, 360, 'The camera angle'); int(G.cols, 1, MAX_GRID, 'Columns'); int(G.rows, 1, MAX_GRID, 'Rows'); num(G.overlap, 0, 50, 'The overlap');
  const N = Array.isArray(j.panels) ? j.panels.length : 0; if (!N || N !== G.cols * G.rows) bad.push('The number of panels does not fit the grid.');
  const panels = (Array.isArray(j.panels) ? j.panels : []).slice(0, MAX_GRID * MAX_GRID).map((p, i) => {
    const w = `Panel ${i + 1}`, f = (p && p.frames) || {}; if (!p || p.n !== i + 1) { bad.push('The panels are not numbered in order.'); return null; }
    place(p, w); num(p.pa, 0, 360, `${w}: angle`); int(p.row, 1, MAX_GRID, `${w}: row`); int(p.col, 1, MAX_GRID, `${w}: column`);
    int(f.count, 0, MAX_FRAMES, `${w}: frames`); num(f.exposure, 0.001, 3600, `${w}: exposure`); num(f.gain, 0, 1000, `${w}: gain`); int(f.bin, 1, 8, `${w}: binning`);
    return { n: p.n, row: p.row, col: p.col, ra: p.ra, dec: p.dec, pa: p.pa, corners: bad.length ? [] : frameCornersOf(vecOf(p.ra, p.dec), p.pa, C.field).map((v) => { const q = raDecOf(v); return [q.ra, q.dec]; }), frames: { count: f.count, exposure: f.exposure, gain: f.gain, bin: f.bin } };
  });
  const order = Array.isArray(j.order) ? j.order : []; if (order.length !== N || [...order].sort((a, b) => a - b).some((n, i) => n !== i + 1)) bad.push('The order of the panels does not name each panel once.');
  for (const k of ['dark', 'flat', 'bias']) int(K[k], 0, MAX_FRAMES, `Calibration (${k})`); num(K.flatExposure, 0.001, 60, 'The flats’ exposure');
  if (!['start', 'panel', 'frames', 'never'].includes(R.rule)) bad.push('The focus rule is not one of start, panel, frames, never.'); int(R.every, 1, 1000, 'Focus after every');
  const start = j.start === null || j.start === undefined ? null : typeof j.start === 'number' ? j.start : Date.parse(j.start); if (start !== null && !Number.isFinite(start)) bad.push('The start time cannot be read.');
  const overheads = {}; for (const k of Object.keys(OVERHEADS)) if (j.overheads && j.overheads[k] !== undefined) overheads[k] = num(j.overheads[k], 0, 3600, OVERHEADS[k].label);
  if (bad.length) return { job: null, problems: [...new Set(bad)] };
  return { problems: [], job: { kind: JOB_KIND, version: JOB_VERSION, target: { ...T, name: text1(T.name) }, camera: { ...C, id: text1(C.id), reducer: text1(C.reducer), label: text1(C.label), field: [...C.field] }, angle: j.angle, rotator: !!j.rotator, grid: { cols: G.cols, rows: G.rows, overlap: G.overlap },
    panels, order: [...order], calibration: { dark: K.dark, flat: K.flat, bias: K.bias, flatExposure: K.flatExposure }, dither: !!j.dither, refocus: { rule: R.rule, every: R.every }, start, park: !!j.park, overheads } };
}

// ================================================================ 3. the steps
/** The kinds of step, and the line of the budget each is counted in. */
export const STEP_KINDS = { wait: 'waiting', slew: 'moving', flip: 'moving', settle: 'moving', park: 'moving', solve: 'centering', focus: 'focus', expose: 'exposure', download: 'readout', dither: 'dither', cover: 'calibration' };
export const BUDGET_KINDS = ['exposure', 'moving', 'centering', 'focus', 'readout', 'dither', 'calibration', 'waiting'];

/** The steps of a job, one at a time, as a generator. Each step: { kind, seconds (expected), panel (number, or null), and
 *    slew, flip: to { ra, dec, side }, from;  expose, download: type ('light', 'dark', 'flat', 'bias'), k (0, 1, ...), of, exposure, gain, bin;  part: 'calibration' in the calibration }.
 *  Answer each with next({ t: when it ended (ms), refused: null or [reasons] }) (refused: a slew the safety gate did not allow after all).
 *  `lost`: an array that receives what could not be done: { panel, frames (how many are missing), kind: 'altitude' | 'meridian' | 'sun' | 'refused', t, at, reasons }.
 *
 *  THE PIER SIDE. A German mount must change sides near the meridian. It stays on the side it is on as long as the gate allows, so a mosaic across
 *  the meridian does not go back and forth; and when the rest of a panel does not fit before the limit but would on the other side, it changes
 *  sides before that panel, not in the middle of it. Only a panel too long for either side is cut in two by the flip. */
export function* jobSteps(job, mount, { t, from = { parked: true }, lost = [] }) {
  const o = overheadsOf(job), rule = job.refocus.rule;
  let pos = from, since = Infinity;                  // since: lights since the last focus run
  const step = (kind, seconds, more = {}) => ({ kind, seconds, panel: null, ...more });
  let r; const did = (x) => { r = x; t = x.t; };
  if (job.start !== null && job.start > t) did(yield step('wait', (job.start - t) / 1000));
  for (const n of job.order) {
    const p = job.panels[n - 1], f = p.frames, S = (kind, seconds, more) => step(kind, seconds, { panel: n, ...more }); let k = 0, flipped = false, stuck = null;
    const each = f.exposure + o.download + (job.dither ? o.dither : 0), focusEach = rule === 'panel' || rule === 'frames' ? o.focus : 0;
    while (k < f.count) {
      // which side of the pier
      const need = 1000 * (o.settle + o.solve + focusEach + f.exposure), all = need + 1000 * (f.count - k - 1) * each, tries = pos.parked ? mount.sides(p, t) : [pos.side, ...mount.sides(p, t).filter((s) => s !== pos.side)];
      let pick = null, why = null;
      for (const side of tries) {
        const to = { ra: p.ra, dec: p.dec, side }, stay = k > 0 && side === pos.side; if (stay) continue;       // (it was on this side and had to stop)
        const c = mount.check(pos, to, t), secs = c.allowed ? mount.slewSeconds(pos, to, t) : 0, ends = mount.limits(to, t).slice().sort((a, b) => a.at - b.at)[0];
        if (!c.allowed) { why = why || { ...reasonOf(mount, to, t), reasons: c.reasons }; continue; }
        if (ends && t + secs * 1000 + need > ends.at) { why = why || { kind: ends.kind, at: ends.at, reasons: [] }; continue; }
        const fits = !ends || t + secs * 1000 + all <= ends.at; if (!pick || (fits && !pick.fits)) pick = { to, secs, fits }; if (fits) break;
      }
      if (!pick) { stuck = why || stuck || { kind: 'meridian', at: t, reasons: [] }; break; }
      const flip = !pos.parked && pos.side !== pick.to.side;
      did(yield S(flip ? 'flip' : 'slew', pick.secs, { from: pos, to: pick.to }));
      if (r.refused) { stuck = { ...reasonOf(mount, pick.to, t), reasons: r.refused }; break; }
      pos = pick.to; if (k > 0) flipped = true;
      if (o.settle > 0) did(yield S('settle', o.settle));
      if (o.solve > 0) did(yield S('solve', o.solve));
      if ((rule === 'panel' && k === 0) || (rule === 'start' && since === Infinity)) { did(yield S('focus', o.focus)); since = 0; }
      // the lights, until they are done or a limit comes
      stuck = null; let moved = true;
      while (k < f.count) {
        const due = rule === 'frames' && since >= job.refocus.every, shift = job.dither && k > 0 && !moved, ends = mount.limits(pos, t).slice().sort((a, b) => a.at - b.at)[0];
        if (ends && t + 1000 * ((due ? o.focus : 0) + (shift ? o.dither : 0) + f.exposure) > ends.at) { stuck = { kind: ends.kind, at: ends.at, reasons: [] }; break; }
        if (due) { did(yield S('focus', o.focus)); since = 0; }
        if (shift) did(yield S('dither', o.dither));
        const frame = { type: 'light', k, of: f.count, exposure: f.exposure, gain: f.gain, bin: f.bin };
        did(yield S('expose', f.exposure, frame)); did(yield S('download', o.download, frame)); k++; since++; moved = false;
      }
      if (stuck && (stuck.kind !== 'meridian' || flipped)) break;
    }
    if (k < f.count) lost.push({ panel: n, frames: f.count - k, t, ...(stuck || { kind: 'refused', reasons: [] }) });
  }
  const K = job.calibration, f0 = job.panels[0].frames, cal = { part: 'calibration' };
  if (K.dark + K.bias > 0) did(yield step('cover', o.cover, cal));
  for (const [type, count, exposure] of [['dark', K.dark, f0.exposure], ['bias', K.bias, 0], ['flat', K.flat, K.flatExposure]]) for (let k = 0; k < count; k++) {
    const frame = { ...cal, type, k, of: count, exposure, gain: f0.gain, bin: f0.bin }; did(yield step('expose', exposure, frame)); did(yield step('download', o.download, frame));
  }
  if (job.park && !pos.parked) did(yield step('park', mount.slewSeconds(pos, { parked: true }, t), { from: pos, to: { parked: true } }));
}
/** Why a refused place was refused, as far as the sky explains it. */
function reasonOf(mount, to, t) { const low = mount.limits(to, t).find((l) => l.kind === 'altitude'); return low && low.at <= t ? { kind: 'altitude', at: low.at, up: mount.lowUntil(to, t) } : { kind: 'refused', at: t }; }

// ================================================================ 4. the time budget
/** The whole job on paper, from time t with the mount at `from`:
 *  { steps: [{ ...step, start, end (ms) }], byKind: { exposure, moving, ... } (s), total (s), start, end, lights, lightSeconds,
 *    panels: [{ n, wanted, frames, start, end, flips }], lost, dark: { until: when the Sun comes above darkAltitude, frames after it, panels } or null }. */
export function timeBudget(job, mount, { t, from, darkAltitude = -15 } = {}) {
  const lost = [], g = jobSteps(job, mount, { t, from, lost }), steps = [], byKind = Object.fromEntries(BUDGET_KINDS.map((k) => [k, 0]));
  const panels = job.panels.map((p) => ({ n: p.n, wanted: p.frames.count, frames: 0, start: null, end: null, flips: 0 })), start = t; let lights = 0, lightSeconds = 0;
  for (let q = g.next(); !q.done;) {
    const s = { ...q.value, start: t, end: t + q.value.seconds * 1000 }; t = s.end; steps.push(s); byKind[s.part || STEP_KINDS[s.kind]] += s.seconds;
    if (s.panel) { const p = panels[s.panel - 1]; if (p.start === null) p.start = s.start; p.end = s.end; if (s.kind === 'flip') p.flips++; if (s.kind === 'expose') { p.frames++; lights++; lightSeconds += s.seconds; } }
    q = g.next({ t, refused: null });
  }
  // twilight: lights that end with the Sun above darkAltitude
  let dark = null; for (const s of steps) if (s.kind === 'expose' && s.type === 'light' && !s.part && mount.sunAltitude(s.end) > darkAltitude) { if (!dark) dark = { from: s.start, frames: 0, panels: [], altitude: darkAltitude }; dark.frames++; if (!dark.panels.includes(s.panel)) dark.panels.push(s.panel); }
  return { steps, byKind, total: (t - start) / 1000, start, end: t, lights, lightSeconds, panels, lost, dark };
}

const many = (list) => { const l = [...list].sort((a, b) => a - b); return `Panel${l.length > 1 ? 's' : ''} ${l.length > 1 ? l.slice(0, -1).join(', ') + ' and ' + l[l.length - 1] : l[0]}`; };
/** What stands in the way, as plain facts. clock: ms -> "02:10"; floor: the altitude limit (deg). -> [text] */
export function budgetFacts(budget, { clock, floor }) {
  const out = [], frames = (n) => `${n} light${n === 1 ? '' : 's'}`, groups = new Map();
  for (const l of budget.lost) { const key = l.kind === 'altitude' ? (l.at <= l.t && l.up ? 'rising' : 'low') : l.kind === 'refused' ? l.reasons.join(' ') : l.kind; if (!groups.has(key)) groups.set(key, []); groups.get(key).push(l); }
  for (const [key, L] of groups) {
    const who = many(L.map((l) => l.panel)), n = frames(L.reduce((s, l) => s + l.frames, 0)), at = (k) => clock(L[0][k]), one = L.length === 1;
    if (key === 'low') out.push(...(L.length <= 3 ? L : [null]).map((l) => (l ? `Panel ${l.panel} would be below the ${floor}° limit after ${clock(l.at)}: ${frames(l.frames)} missing.` : `${who} would be below the ${floor}° limit, the first after ${clock(Math.min(...L.map((x) => x.at)))}: ${n} missing.`)));
    else if (key === 'rising') out.push(`${who} would still be below the ${floor}° limit when ${one ? 'its' : 'their'} turn comes (${at('t')}): above it from ${clock(Math.max(...L.map((l) => l.up)))}. ${n} missing.`);
    else if (key === 'sun') out.push(`Daylight from ${at('at')}: ${who} would miss ${n}.`);
    else if (key === 'meridian') out.push(`${who} would reach the meridian limit at ${at('at')} and could not go on: ${n} missing.`);
    else out.push(`${who}, at ${at('t')}: the mount would not go there. ${key} ${n} missing.`);
  }
  if (budget.dark) out.push(`After ${clock(budget.dark.from)} the Sun is less than ${-budget.dark.altitude}° below the horizon: ${frames(budget.dark.frames)} in twilight.`);
  return out;
}
