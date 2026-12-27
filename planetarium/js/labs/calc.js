// labs/calc.js: the course calculator (guide/calc.js, the copy of astro-book's calc.js that tools/guide/build.py makes) inside the
// planetarium: a button in the activity panel and in the Activities menu opens it beside the panel. It can be dragged anywhere, and made
// small. Loaded the first time it is
// asked for. It reads angles as this program writes them (40° 27′ 05″), clock times and dates, and answers with six figures.

let api = null, loading = null;
function load() {
  if (!loading) loading = new Promise((ok, no) => {
    const base = new URL('../../guide/', import.meta.url).href;
    const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = base + 'calc.css'; document.head.appendChild(l);
    const s = document.createElement('script'); s.src = base + 'calc.js'; s.onload = ok; s.onerror = no; document.head.appendChild(s);
  });
  return loading;
}
/** Open the calculator, or close it when it is open. */
export async function toggleCalc() {
  if (!api) {
    try { await load(); } catch (e) { loading = null; return; }
    if (!api) {
      api = globalThis.phys115Calc.mount({ figs: 6, body: 'pl-calc', home: document.getElementById('sky') });
      if (!api) return;
      // what is typed here must not drive the sky (Escape makes it small: its own handler)
      api.panel.addEventListener('keydown', (e) => e.stopPropagation());
    }
  }
  if (api.isOpen()) api.close(false); else api.open();
}
