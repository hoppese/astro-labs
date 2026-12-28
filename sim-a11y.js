/* sim-a11y.js: what every sim in this folder does for a student who uses the keyboard or a screen reader.
   A student with a mouse sees no difference. Loaded by each <sim>/index.html after its own script.
     - names: a slider is called by the words of its row, and says its value as the row prints it; a canvas is described;
     - the menu and the dialogs: said to be open or closed, Escape closes, Tab stays inside a dialog, the focus goes back;
     - the lit button of a row of choices says so (aria-pressed);
     - results: half a second after the last change the results and the note are said once (never while the sim runs);
     - "reduce motion" on the computer: a sim that would start running by itself starts paused.
   Everything said is read from the page's own text, so nothing the page hides is given away. */
(function () {
  'use strict';
  const d = document, SIM = location.pathname.replace(/\/(index\.html)?$/, '').split('/').pop();
  // what each picture is (the sims whose canvas has no description of its own)
  const PICTURES = {
    'blackbody-spectrum': { plot: 'Graph: brightness against wavelength for a glowing object at the chosen temperature, with the band of visible light marked' },
    'cosmic-distance-ladder': { ladder: 'Chart: the range of distances each method can measure, as bars on a scale from the Solar System to the edge of the observable universe, with a line at the chosen distance' },
    'eclipsing-binary': { orbit: 'Picture: the two stars on their orbit as seen from Earth', lc: 'Graph: the total light of the two stars against orbital phase; it dips when one star covers the other' },
    'exoplanet-transit': { scene: 'Picture: the planet crossing in front of its star', lc: 'Graph: the brightness of the star against time; it dips while the planet is in front' },
    'hr-diagram-cluster': { hr: 'H-R diagram of a star cluster: luminosity upward, temperature along the bottom with hot stars on the left' },
    'hr-diagram-evolution': { hr: 'H-R diagram with the path of one star through its life: luminosity upward, temperature along the bottom with hot stars on the left' },
    'hr-diagram-full': { hr: 'H-R diagram with the bands of the luminosity classes and the chosen star: hot stars on the left, bright stars at the top' },
    'hubble-law': { space: 'Picture: galaxies moving apart as space expands', graph: 'Graph: the speed of each galaxy against its distance; the points lie on a straight line' },
    'inverse-square-brightness': { scene: 'Picture: light spreading out from a star and reaching an observer', graph: 'Graph: brightness against distance; it falls with the square of the distance' },
    'keplers-laws': { orbit: 'Picture: a planet on its orbit with the Sun at one focus, and the areas swept in equal times', speed: 'Graph: the speed of the planet against time' },
    'radial-velocity': { orbit: 'Picture: the star and its planet circling their balance point', spectrum: 'Picture: the spectrum of the star, whose lines shift to blue and to red', rv: 'Graph: the radial velocity of the star against time' },
    'retrograde-motion': { orbits: 'Picture: Earth and the planet on their orbits seen from above, with the line of sight from one to the other', sky: 'Picture: the path of the planet against the background stars' },
    seasons: { ground: 'Picture: the Sun at noon seen from the ground, or the graph chosen with the tabs below' },
    'spectroscopic-binary': { orbit: 'Picture: the two stars circling their balance point', spec: 'Picture: the spectrum, with the lines of the two stars shifting to and fro', rv: 'Graph: the radial velocities of the two stars against phase' },
    'stellar-parallax': { sky: 'Picture: the small ellipse the star seems to trace against distant stars in a year' },
    tides: { earth: 'Picture: Earth seen from above its pole, with the two tidal bulges and the directions of the Moon and the Sun', curve: 'Graph: the height of the tide against time in one day' },
    'celestial-sphere': { alt: 'Graph: the altitude of the star against time in one day' },
  }[SIM] || {};
  const css = d.createElement('style');
  css.textContent = '.sim-sr{position:absolute;width:1px;height:1px;margin:-1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}';
  d.head.appendChild(css);

  const clean = (s) => String(s).replace(/\s+/g, ' ').trim();
  /** The words of an element; a formula once (KaTeX writes it twice), without buttons. */
  function words(el) {
    const c = el.cloneNode(true);
    c.querySelectorAll('.katex-html, annotation, button, script, style').forEach((x) => x.remove());
    return clean(c.textContent).replace(/☉/g, ' Sun').replace(/⊕/g, ' Earth');
  }
  const shown = (el) => !!(el && el.getClientRects().length);

  // ---- names -----------------------------------------------------------------------------
  const heads = [...d.querySelectorAll('.starcols .hd')].map((h) => clean(h.textContent));
  function nameSliders() {
    for (const inp of d.querySelectorAll('input[type=range]')) {
      const row = inp.closest('.slider-row') || inp.parentElement, lbl = row && row.querySelector('.lbl > span:first-child'), val = row && row.querySelector('.val');
      if (!inp.hasAttribute('aria-label') && lbl) {
        const cols = inp.closest('.starcols'), rows = cols ? [...cols.querySelectorAll('.slider-row')] : [];
        inp.setAttribute('aria-label', (cols && heads.length ? heads[rows.indexOf(row) % heads.length] + ', ' : '') + words(lbl));
      }
      if (val) { const v = words(val); if (v && inp.getAttribute('aria-valuetext') !== v) inp.setAttribute('aria-valuetext', v); }
    }
  }
  const nm = d.querySelector('.header .name'); if (nm && !d.querySelector('h1')) { nm.setAttribute('role', 'heading'); nm.setAttribute('aria-level', '1'); }
  d.querySelectorAll('.section-label').forEach((s) => { s.setAttribute('role', 'heading'); s.setAttribute('aria-level', '2'); });
  const card = d.querySelector('.wrap'); if (card && !d.querySelector('main, [role=main]')) card.setAttribute('role', 'main');
  for (const id in PICTURES) { const c = d.getElementById(id); if (c && !c.getAttribute('aria-label')) { c.setAttribute('role', 'img'); c.setAttribute('aria-label', PICTURES[id] + '. The numbers are in the results.'); } }
  d.querySelectorAll('canvas[aria-label]:not([role])').forEach((c) => c.setAttribute('role', 'img'));

  // ---- rows of choices: which one is lit ----------------------------------------------------
  // (a row marked as tabs without tab buttons in it is a plain group)
  d.querySelectorAll('[role=tablist]').forEach((t) => { if (!t.querySelector('[role=tab]')) { t.setAttribute('role', 'group'); t.querySelectorAll('[aria-selected]').forEach((b) => b.removeAttribute('aria-selected')); } });
  const groups = [...d.querySelectorAll('.chips, .seg, .tabs, [role=group]')];
  function pressed() {
    for (const g of groups) for (const b of g.querySelectorAll('button')) {
      if (b.getAttribute('role') === 'tab') continue;
      if (b.hasAttribute('aria-selected')) b.removeAttribute('aria-selected');
      const own = b.hasAttribute('aria-pressed') && !b.hasAttribute('data-lit'); if (own) continue;      // the sim says it itself
      if (!g.querySelector('button.on, button.active, button.sel') && !b.hasAttribute('data-lit')) continue;
      b.setAttribute('data-lit', ''); const v = String(/(^|\s)(on|active|sel)(\s|$)/.test(b.className)); if (b.getAttribute('aria-pressed') !== v) b.setAttribute('aria-pressed', v);
    }
  }

  // ---- menu and dialogs -----------------------------------------------------------------------
  let keys = false, opener = null;
  const FOCUS = 'a[href], button:not([disabled]), input:not([disabled]), select, textarea, [tabindex="0"]';
  addEventListener('pointerdown', () => { keys = false; }, true);
  const menu = d.getElementById('menu'), mb = d.getElementById('menuBtn');
  const dialogs = [...d.querySelectorAll('.modal-backdrop')];
  for (const m of dialogs) {
    const box = m.querySelector('.modal') || m, h = box.querySelector('h2');
    box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); if (h) box.setAttribute('aria-label', words(h)); box.tabIndex = -1;
    m.querySelectorAll('textarea, input').forEach((i) => { if (!i.getAttribute('aria-label') && i.placeholder) i.setAttribute('aria-label', i.placeholder); });
    m.querySelectorAll('.result').forEach((r) => r.setAttribute('role', 'status'));
    let open = m.classList.contains('show');
    new MutationObserver(() => {
      const now = m.classList.contains('show'); if (now === open) return; open = now;
      if (now) { if (keys) setTimeout(() => { if (!box.contains(d.activeElement)) (box.querySelector(FOCUS) || box).focus({ preventScroll: true }); }, 0); }
      else if (keys && opener && shown(opener)) opener.focus({ preventScroll: true });
    }).observe(m, { attributes: true, attributeFilter: ['class'] });
  }
  if (menu && mb) {
    mb.removeAttribute('aria-haspopup'); mb.setAttribute('aria-label', 'Menu'); mb.setAttribute('aria-controls', 'menu');
    const sync = () => mb.setAttribute('aria-expanded', String(!menu.hidden)); sync();
    new MutationObserver(sync).observe(menu, { attributes: true, attributeFilter: ['hidden'] });
  }
  addEventListener('keydown', (e) => {
    keys = true;
    const m = dialogs.find((x) => x.classList.contains('show'));
    if (menu && !menu.hidden) opener = mb; else if (!m) opener = d.activeElement;
    if (e.key === 'Escape') {
      if (m) m.classList.remove('show');
      else if (menu && !menu.hidden) { menu.hidden = true; mb.focus({ preventScroll: true }); }
    } else if (e.key === 'Tab' && m) {
      const f = [...m.querySelectorAll(FOCUS)].filter(shown), i = f.indexOf(d.activeElement);
      if (f.length && (e.shiftKey ? i <= 0 : i === f.length - 1 || i < 0)) { e.preventDefault(); f[e.shiftKey ? f.length - 1 : 0].focus(); }
    }
  }, true);

  // ---- results, said once they have settled ------------------------------------------------------
  const live = d.createElement('div'); live.className = 'sim-sr'; live.setAttribute('role', 'status'); live.setAttribute('aria-live', 'polite'); d.body.appendChild(live);
  const outs = [...d.querySelectorAll('.results, .note, .hero')].filter((x) => !x.closest('.modal-backdrop') && !x.closest('[aria-live]'));
  function read() {
    const parts = [];
    for (const o of outs) {
      if (!shown(o)) continue;
      const rows = o.classList.contains('results') ? [...o.children] : [];
      if (rows.length) for (const r of rows) { const k = r.querySelector('.k'), v = r.querySelector('.v'); parts.push(k && v ? words(k) + ': ' + words(v) : words(r)); } else parts.push(words(o));
    }
    return parts.filter(Boolean).join('. ').replace(/([.!?])\. /g, '$1 ');
  }
  let last = null, told = null, at = 0, wants = false;
  for (const t of ['input', 'change', 'click', 'keyup']) addEventListener(t, (e) => { if (e.isTrusted && !(e.target.closest && e.target.closest('.menuwrap, .modal-backdrop')) && !(t === 'keyup' && !/^(Arrow|Page|Home|End|Enter| )/.test(e.key))) wants = true; }, true);
  setInterval(() => {
    nameSliders(); pressed();
    const now = performance.now(), t = read();
    if (t !== last) { last = t; at = now; if (told === null) told = t; return; }
    if (now - at < 600 || !wants) return;
    wants = false; if (t === told) return;
    told = t; live.textContent = t;
  }, 250);
  nameSliders(); pressed();

  // ---- reduced motion -----------------------------------------------------------------------------
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const pb = d.getElementById('playBtn'); if (pb && /pause/i.test(pb.textContent)) pb.click();
  }
})();

/* In a frame of another site (the graded questions in Moodle), the page around it cannot measure the sim: tell it how tall the sim is, so
   that nothing is cut off, nothing scrolls inside and no empty band is left. Only this number is sent. (astro-book measures by itself.) */
(function () {
  if (window.parent === window) return;
  let last = 0;
  function tell() {
    const W = innerWidth, card = [...document.body.querySelectorAll('div')].filter((e) => parseFloat(getComputedStyle(e).borderTopLeftRadius) >= 10 && e.getBoundingClientRect().width > W * 0.6)
      .map((e) => e.getBoundingClientRect()).sort((a, b) => b.width * b.height - a.width * a.height)[0] || document.body.getBoundingClientRect();
    const h = Math.ceil(card.bottom + scrollY + Math.max(card.top + scrollY, 0));
    if (Math.abs(h - last) > 2) { last = h; parent.postMessage({ simHeight: h }, '*'); }
  }
  function start() { tell(); setTimeout(tell, 800); try { new ResizeObserver(tell).observe(document.body); } catch (e) { /* old browser */ } }
  if (document.readyState === 'complete') start(); else addEventListener('load', start);
})();
