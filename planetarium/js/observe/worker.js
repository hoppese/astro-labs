// observe/worker.js: makes a simulated frame (observe/model.js) off the page's main thread, so the sky keeps moving meanwhile.
import { makeFrame } from './model.js';

self.onmessage = (ev) => {
  const { id, job } = ev.data;
  try {
    const f = makeFrame(job);
    self.postMessage({ id, frame: f }, [f.data.buffer]);
  } catch (e) {
    self.postMessage({ id, error: String((e && e.message) || e) });
  }
};
