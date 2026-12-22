// observe/worker.js: makes a simulated frame (observe/model.js) off the page's main thread, so the sky keeps moving meanwhile.
// It reads the bundled deep-sky pictures the frame needs (observe/fields.js) and the planets' maps (observe/discs.js), this site's own files, and keeps them for later frames.
import { makeFrame } from './model.js';
import { loadTruth } from './fields.js';
import { loadMaps } from './discs.js';

self.onmessage = async (ev) => {
  const { id, job, fields } = ev.data;
  try {
    job.truth = fields && fields.length ? await Promise.all(fields.map((m) => loadTruth(m))) : [];
    await loadMaps(job.bodies);
    const f = makeFrame(job);
    self.postMessage({ id, frame: f }, [f.data.buffer]);
  } catch (e) {
    self.postMessage({ id, error: String((e && e.message) || e) });
  }
};
