// main.js: start-up. Loads the catalogues, then wires the modules together.

import './viewport.js';        // the visible part of the page is the app's window
import './focus.js';           // before everyone else's: its key listener
import { A } from './astro.js';
import { state, load, on, emit } from './state.js';
import { loadCore, stars, dso, constellations } from './catalog.js';
import { cam } from './camera.js';
import { drawOrbits, drawAuGrid } from './render/orbits.js';
import { initRenderer, perf, addOverlay, addUnderlay } from './renderer.js';
import { initInput } from './input.js';
import { initUI } from './ui.js';
import { initInfo } from './info.js';
import { initSearch } from './search.js';
import { getFrame } from './skyframe.js';
import { getBodies } from './ephem.js';
import { allPicks } from './picks.js';
import { setLabelInset } from './render/grids.js';
import { initMeasure, drawMeasures, measureClick } from './measure.js';
import { initExtras, extrasClick } from './extras.js';
import { ensure as ensureEphem } from './jpl.js';
import { loadSmallBodies } from './moons.js';
import { globesWork } from './render/globe.js';
import { initDiag } from './diag.js';
import { initSteady } from './steady.js';
import { initLayout } from './layout.js';
import { initLabsSuite } from './labs/index.js';
import { clustersClick } from './labs/clusters.js';
import { initDeepStars, deep } from './deepstars.js';
import { initPoint } from './point/index.js';
import { fieldAdjust } from './render/density.js';
import { drawScope } from './render/scope.js';
import { initTask } from './task.js';

// read before the labs suite tidies the address
const OBSERVE_ASKED = /^(1|true|on)$/i.test(new URLSearchParams(location.search).get('observe') || '');
// scope-link: the telescope link (js/scope-link/), only inside telescope-control's Sky page (?telescope=1)
const TELESCOPE_ASKED = new URLSearchParams(location.search).get('telescope') === '1';
let scopeLink = null;

async function start() {
  const loading = document.getElementById('loading');
  if (!A) { loading.textContent = 'The ephemeris library did not load. Check the connection and reload.'; loading.classList.add('err'); return; }
  load(); initTask();
  try {
    // the planets' positions for the date on the clock (and for a date in the address) come with the first picture
    const t = Date.parse(new URLSearchParams(location.search).get('t') || '');
    await Promise.all([loadCore(), ensureEphem((t || state.timeMs) / 86400000 - 10957.5)]);
  } catch (e) {
    console.error(e);
    loading.textContent = 'Could not load the star catalog (' + e.message + '). Reload to try again.';
    loading.classList.add('err');
    return;
  }
  loadSmallBodies();            // asteroids, dwarf planets, Phoebe, Halley: the app runs without them
  initDeepStars();              // faint stars (Gaia DR3): manifest and count map now, tiles on demand; the app runs without them
  const canvas = document.getElementById('sky');
  const search = initSearch(document.getElementById('search'));
  initInfo(document.getElementById('infoPanel'));
  initUI({ search });
  initMeasure(canvas, document.getElementById('measurePanel'));
  initInput(canvas, { onClickSky: (x, y, ref) => extrasClick(x, y, ref) || measureClick(x, y, ref) || clustersClick(x, y, ref) || !!(scopeLink && scopeLink.skyClick(x, y, ref)) });      // (scope-link: last)
  // keep grid labels clear of the top bar and the bottom bar
  const bar = document.querySelector('.bottombar');
  const pop = document.getElementById('timePop');
  const inset = () => {
    const strip = pop.offsetHeight && window.innerWidth <= 560 ? pop.offsetHeight : 0, h = bar.offsetHeight + strip, root = document.documentElement;      // (on a phone the date box is a strip between the sky and the bar)
    root.style.setProperty('--bar-only', bar.offsetHeight + 'px'); root.classList.toggle('timestrip', strip > 0);
    root.style.setProperty('--bar-h', h + 'px');      // panels sit just above the bar, however it wraps
    const c = canvas.getBoundingClientRect(), r = document.body.getBoundingClientRect();
    setLabelInset(4 + r.left - c.left, 50 + r.top - c.top, 4 + c.right - r.right, 4 + Math.max(0, strip ? c.bottom - r.bottom + h : h + Math.max(0, c.bottom - r.bottom)));
  };
  inset(); new ResizeObserver(inset).observe(bar); new ResizeObserver(inset).observe(canvas); new ResizeObserver(inset).observe(pop); window.addEventListener('resize', inset); window.addEventListener('app-viewport', inset);
  initRenderer(canvas);
  loading.classList.add('done');
  setTimeout(() => loading.remove(), 600);
  // handle for the console and for automated checks
  window.planetarium = { state, cam, perf, stars, deep, dso, constellations, getFrame, getBodies, allPicks, emit, A, fieldAdjust };
  initExtras({ canvas });       // teaching panels, pointer read-out, right-click menu, Milky Way, night mode (js/extras.js)
  initSteady();
  initDiag(canvas);
  setTimeout(() => globesWork(), 400);      // compile the shader before it is needed, not at the first moonrise (0.1 - 0.7 s)
  initLayout(canvas);           // the middle of the free sky, the "Tracking" chip (js/layout.js); before a lab or a link sets the view
  initLabsSuite();              // measuring tools, labs menu, URL parameters (js/labs/index.js)
  initPoint();                  // pointing a phone at the sky (js/point/)
  addUnderlay(drawAuGrid);      // the solar-system view's distance grid, under the orbits
  addUnderlay(drawOrbits);      // under the planets: a disc hides the lines behind it
  addOverlay(drawScope);        // the telescope and camera frame (js/scope.js), under the angle tool's lines
  addOverlay(drawMeasures);     // last: over the Earth's shadow and the second observer's circles
  initObserveEntry();           // Observe, the telescope simulator (js/observe/): loaded only when it is opened
  if (TELESCOPE_ASKED) import('./scope-link/index.js').then((m) => { if (m.initScopeLink()) scopeLink = m; }).catch((e) => console.error('The telescope link did not load', e));
}
/** The menu item for Observe, and ?observe=1 in the address. The simulator's code is fetched only when it is opened. */
function initObserveEntry() {
  const menu = document.getElementById('menu'), before = document.getElementById('mInfo');
  const b = document.createElement('button'); b.type = 'button'; b.id = 'mObserve'; b.className = 'xmenu-item';
  b.innerHTML = '<span class="ico">&#9673;</span><span>Observe: telescope simulator</span>';
  const open = () => import('./observe/index.js').then((m) => m.openObserve()).catch((e) => console.error('Observe did not load', e));
  b.addEventListener('click', () => { menu.hidden = true; open(); });
  menu.insertBefore(b, before);
  if (OBSERVE_ASKED) setTimeout(open, 0);
}
start();
