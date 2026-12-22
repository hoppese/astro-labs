// observe/saveworker.js: makes picture files off the page's main thread, then is thrown away (with its memory): of a whole frame,
// from the camera's numbers, or of a small picture already made (pixels, w, h), in each of the types asked for.
import { renderTo } from './picture.js';

self.onmessage = async (ev) => {
  const { pixels, w, h, types, frame, color, tables, type, quality } = ev.data;
  try {
    const cv = new OffscreenCanvas(pixels ? w : frame.w, pixels ? h : frame.h);
    if (pixels) cv.getContext('2d', { alpha: false }).putImageData(new ImageData(new Uint8ClampedArray(pixels.buffer), w, h), 0, 0);
    else await renderTo(cv, frame, color, tables, async (done) => self.postMessage({ done }));
    self.postMessage({ files: await Promise.all((types || [type]).map((t) => cv.convertToBlob({ type: t, quality }))) });
  } catch (e) { self.postMessage({ error: String((e && e.message) || e) }); }
};
