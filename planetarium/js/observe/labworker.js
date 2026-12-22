// observe/labworker.js: runs the darkroom (observe/lab.js) off the page's main thread. One request at a time; a request the page no longer wants
// (it sends 'cancel' with the number of the last such one) stops at the next frame; one marked `keep` (a job's little pictures) is always finished.
import { createLab, forScreen, Cancelled, ZERO } from './lab.js';
import { mosaicCanvas, createMosaic, planesOf } from '../imaging/mosaic.js';
import { countValues, statsFromCounts } from '../imaging/stretch.js';
import { backgroundGains } from './color.js';
import { loadTruth } from './fields.js';
import { loadMaps } from './discs.js';

export function createService(send) {
  const lab = createLab({ loadTruth, loadMaps }); let dropped = 0, queue = Promise.resolve();
  /** A result for the page: 16-bit numbers for the screen and, when there are any, the exact ones. */
  const picture = (d, reg, desc, f, zero = 0) => ({ w: reg.W, h: reg.H, bayer: lab.bayerOf(desc), ...(f instanceof Uint16Array ? { data: f.slice() } : { data: forScreen(f, zero), f32: f.slice(), zero }), ...d });
  const OPS = {
    async frame({ d, reg }, ctl) { ctl.progress(0.1, 'Making the frame'); return picture({}, reg, d, await lab.frame(d, reg)); },
    async master({ m, reg }, ctl) { return picture({}, reg, m.frames[0], await lab.master(m, reg, ctl)); },
    async calibrated({ d, cal, stage, reg }, ctl) { return stage === 0 ? picture({}, reg, d, await lab.frame(d, reg)) : picture({}, reg, d, await lab.calibrated(d, cal, stage, reg, ctl), ZERO * taken(cal, stage)); },
    async stack({ lights, cal, options, reg }, ctl) { const { data, ...more } = await lab.stack(lights, cal, options, reg, ctl); return picture(more, reg, lights[0], data, ZERO * taken(cal, options.stage ?? 2)); },
  };
  /** For the planner (observe/planui.js). thumb: a frame as three small planes of 16-bit numbers, with their statistics (the page chooses the stretch).
   *  mosaic: panels = [{ lights, pic: { centre, pa, scale, w, h, bayer } }]; stage null: the first light of each; 0 to 2: each panel stacked at that stage. */
  OPS.thumb = async ({ d, reg, f }) => {
    const { planes } = planesOf({ data: await lab.frame(d, reg), w: reg.W, h: reg.H, bayer: lab.bayerOf(d) }, f), data = planes.map((p) => Uint16Array.from(p.data, (v) => v + 0.5));
    return { w: planes[0].w, h: planes[0].h, data: data[0], rest: data.slice(1), stats: data.map((x) => statsFromCounts(countValues(x))) };
  };
  OPS.mosaic = async ({ panels, stage, cal, options, reg }, ctl) => {
    const g = mosaicCanvas(panels.map((p) => p.pic)), m = createMosaic(g), n = panels.length, zero = ZERO * taken(cal || {}, stage || 0);
    for (let k = 0; k < n; k++) {
      const p = panels[k], sub = { ...ctl, progress: (share, words) => ctl.progress((k + share) / n, `Panel ${k + 1} of ${n}. ${words}`) }; sub.progress(0, 'Making its picture'); await ctl.pause(); if (ctl.cancelled()) throw new Cancelled('cancelled');
      m.add({ ...p.pic, data: stage === null ? await lab.frame(p.lights[0], reg) : (await lab.stack(p.lights, cal, { ...options, stage }, reg, sub)).data });
    }
    const { data, covered } = m.finish(-zero);
    const seen = forScreen(data, zero); return { w: g.w, h: g.h, bayer: g.bayer, canvas: g, covered, data: seen, f32: data, zero, gains: g.bayer ? backgroundGains(seen, g.w, g.h, g.bayer, ZERO) : null };      // (gains: the balance on the background, for the color view)
  };
  /** Whether the offset has been taken off (then the same amount is added back for the screen, so that the levels compare). */
  const taken = (cal, stage) => (stage > 0 && (cal.dark || cal.bias) ? 1 : 0);
  return (msg) => {
    if (msg.op === 'cancel') { dropped = Math.max(dropped, msg.upTo); return; }
    if (msg.op === 'setup') { queue = queue.then(() => lab.addSetup(msg.key, msg.setup)); return; }
    queue = queue.then(async () => {
      const gone = () => !msg.keep && msg.id <= dropped; if (gone()) { send({ id: msg.id, cancelled: true }); return; }
      const ctl = { pause: () => new Promise((r) => setTimeout(r)), cancelled: gone, progress: (share, words) => send({ id: msg.id, share, words }) };
      try { const r = await OPS[msg.op](msg.args, ctl); send({ id: msg.id, result: r }, [r.data.buffer, ...(r.f32 ? [r.f32.buffer] : [])]); }
      catch (e) { send(e instanceof Cancelled ? { id: msg.id, cancelled: true } : { id: msg.id, error: String((e && e.message) || e) }); }
    });
  };
}
if (typeof WorkerGlobalScope !== 'undefined' && self instanceof WorkerGlobalScope) { const serve = createService((m, move) => self.postMessage(m, move || [])); self.onmessage = (ev) => serve(ev.data); }
