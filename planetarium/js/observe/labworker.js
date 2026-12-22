// observe/labworker.js: runs the darkroom (observe/lab.js) off the page's main thread. One request at a time; a request the page no longer wants
// (it sends 'cancel' with the number of the last such one) stops at the next frame.
import { createLab, forScreen, Cancelled, ZERO } from './lab.js';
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
  /** Whether the offset has been taken off (then the same amount is added back for the screen, so that the levels compare). */
  const taken = (cal, stage) => (stage > 0 && (cal.dark || cal.bias) ? 1 : 0);
  return (msg) => {
    if (msg.op === 'cancel') { dropped = Math.max(dropped, msg.upTo); return; }
    if (msg.op === 'setup') { queue = queue.then(() => lab.addSetup(msg.key, msg.setup)); return; }
    queue = queue.then(async () => {
      const gone = () => msg.id <= dropped; if (gone()) { send({ id: msg.id, cancelled: true }); return; }
      const ctl = { pause: () => new Promise((r) => setTimeout(r)), cancelled: gone, progress: (share, words) => send({ id: msg.id, share, words }) };
      try { const r = await OPS[msg.op](msg.args, ctl); send({ id: msg.id, result: r }, [r.data.buffer, ...(r.f32 ? [r.f32.buffer] : [])]); }
      catch (e) { send(e instanceof Cancelled ? { id: msg.id, cancelled: true } : { id: msg.id, error: String((e && e.message) || e) }); }
    });
  };
}
if (typeof WorkerGlobalScope !== 'undefined' && self instanceof WorkerGlobalScope) { const serve = createService((m, move) => self.postMessage(m, move || [])); self.onmessage = (ev) => serve(ev.data); }
