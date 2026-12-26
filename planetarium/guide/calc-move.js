// guide/calc-move.js: the calculator (calc.js, astro-book's) can be put anywhere (Seth, 2026-12-26: "something that we can drag around so it isn't
// on top of the text"). A layer over calc.js, which is not changed: drag it by its title bar (mouse, finger, pen, or the arrow keys on the bar's
// handle); it stays there while the page scrolls and from part to part (kept per guide, in this browser); it cannot leave the window, also not
// when the window becomes smaller. First place: beside the text where there is room, else along the bottom. "–" and Escape make it a small
// button, which can be dragged too; "✕" closes it. The cursor goes back to the box it came from. What is typed in it is never touched.
(function () {
  'use strict';
  /** Where a thing of size w × h may be: inside the window W × H, a little away from the edges. */
  function inside(x, y, w, h, W, H, m = 6) { return { x: Math.round(Math.max(m, Math.min(x, W - w - m))), y: Math.round(Math.max(m, Math.min(y, H - h - m))) }; }
  /** Its first place. right: where the text ends. null: along the bottom (no room beside the text). */
  function beside(right, W, H, h, want = 340, least = 250) { const free = W - right - 20; return free < least ? null : { x: Math.round(right + 10), y: Math.max(6, Math.round(H - h - 74)), w: Math.min(want, free) }; }
  if (typeof module !== 'undefined' && module.exports) { module.exports = { inside, beside }; return; }

  const doc = document, start = () => {
    const panel = doc.getElementById('pc-panel'), btn = doc.querySelector('.pc-btn'); if (!panel || !btn) return;
    const main = doc.querySelector('main'), KEY = 'astro-calc:' + ((main && main.dataset.guide) || location.pathname.split('/').pop()), bar = panel.querySelector('.pc-bar'), shut = panel.querySelector('.pc-x');
    let S = {}; try { S = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { /* private mode */ }
    const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* private mode, full */ } };
    const W = () => { const r = doc.body.classList.contains('roomy') && parseInt(doc.documentElement.style.getPropertyValue('--room'), 10); return Math.min(doc.documentElement.clientWidth, r || Infinity); }, H = () => innerHeight;
    const put = (n, p) => { n.style.left = p.x + 'px'; n.style.top = p.y + 'px'; n.style.right = n.style.bottom = 'auto'; };
    let from = null, last = null; doc.addEventListener('focusin', (e) => { if (e.target.matches('.fld')) last = e.target; });

    const grip = doc.createElement('button'), mini = doc.createElement('button');
    Object.assign(grip, { type: 'button', className: 'pc-grip', textContent: '⠿ Move' }); grip.setAttribute('aria-label', 'Move the calculator: drag this bar, or use the arrow keys');
    Object.assign(mini, { type: 'button', className: 'pc-x pc-mini', textContent: '–', title: 'Make it small (Esc)' }); mini.setAttribute('aria-label', 'Make the calculator small');
    const end = doc.createElement('span'); end.className = 'pc-end'; end.append(mini, shut); bar.append(end); bar.before(grip); const head = doc.createElement('div'); head.className = 'pc-head'; grip.before(head); head.append(grip, end); shut.title = 'Close';

    let dragging = false;
    function place() {
      if (dragging) return;
      if (!panel.hidden) {
        panel.classList.remove('pc-dock'); panel.style.width = ''; const h = Math.min(panel.offsetHeight, H() - 12), t = main && main.getBoundingClientRect(), pad = main ? parseFloat(getComputedStyle(main).paddingRight) || 0 : 0;
        if (S.p) { const w = Math.min(S.w || 340, W() - 12); panel.style.width = w + 'px'; put(panel, inside(S.p.x, S.p.y, w, Math.min(panel.offsetHeight, H() - 12), W(), H())); }
        else { const b = t && beside(t.right - pad, W(), H(), h); if (b) { panel.style.width = b.w + 'px'; put(panel, inside(b.x, H() - Math.min(panel.offsetHeight, H() - 12) - 74, b.w, Math.min(panel.offsetHeight, H() - 12), W(), H())); } else { panel.classList.add('pc-dock'); panel.style.left = panel.style.right = panel.style.top = panel.style.bottom = ''; panel.style.width = W() + 'px'; } }
      }
      const free = main ? W() - main.getBoundingClientRect().right + (parseFloat(getComputedStyle(main).paddingRight) || 0) : 0; doc.body.classList.toggle('pc-tight', free < 66); btn.classList.toggle('pc-small', !!S.s);
      if (S.b) put(btn, inside(S.b.x, S.b.y, 46, 46, W(), H())); else btn.style.left = btn.style.top = btn.style.right = btn.style.bottom = '';
      doc.body.classList.toggle('pc-docked', !panel.hidden && panel.classList.contains('pc-dock')); if (panel.classList.contains('pc-dock')) doc.documentElement.style.setProperty('--pc-h', panel.offsetHeight + 'px');
    }
    /** The box it is opened for is not left under it: the page scrolls, the box does not change. */
    function clear(i) {
      if (!i || !i.isConnected) return; const a = i.getBoundingClientRect(), b = panel.getBoundingClientRect(); if (a.right < b.left || a.left > b.right || a.bottom < b.top - 8 || a.top > b.bottom + 8) return;
      scrollBy({ top: b.top > 170 ? a.bottom - b.top + 60 : a.top - b.bottom - 60 });
    }
    function open(i) { from = i || last; if (panel.hidden) btn.click(); else (panel.querySelector('.pc-pane:not([hidden]) .pc-in') || grip).focus({ preventScroll: true }); place(); clear(from); }
    const back = () => { if (from && from.isConnected && from.offsetParent) from.focus({ preventScroll: true }); else (getComputedStyle(btn).display !== 'none' ? btn : doc.querySelector('.pc-nav') || btn).focus({ preventScroll: true }); };
    function away(small) { const r = panel.getBoundingClientRect(); S.s = small; if (small && S.p && !S.b) S.b = { x: r.right - 52, y: r.top }; if (!small) delete S.b; if (!panel.hidden) btn.click(); save(); place(); back(); }
    new MutationObserver(() => { if (!panel.hidden) { if (!from) from = last; S.s = false; place(); clear(from); } else place(); }).observe(panel, { attributes: true, attributeFilter: ['hidden'] });
    mini.addEventListener('click', () => away(true)); shut.addEventListener('click', (e) => { e.stopImmediatePropagation(); away(false); }, true);
    doc.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !panel.hidden && !e.defaultPrevented) { e.preventDefault(); e.stopImmediatePropagation(); away(true); } }, true);

    function drags(handle, thing, done) {
      let d = null; handle.addEventListener('pointerdown', (e) => { if (e.button || (handle !== btn && e.target.closest('.pc-x'))) return; const r = thing.getBoundingClientRect(); d = { x: e.clientX - r.left, y: e.clientY - r.top, w: r.width, h: r.height, x0: e.clientX, y0: e.clientY, on: false, id: e.pointerId }; });
      addEventListener('pointermove', (e) => { if (!d || e.pointerId !== d.id) return; if (!d.on) { if (Math.hypot(e.clientX - d.x0, e.clientY - d.y0) < 5) return; d.on = dragging = true; try { handle.setPointerCapture(d.id); } catch (x) { /* gone */ } if (thing === panel && panel.classList.contains('pc-dock')) { const w = Math.min(340, W() - 12); d.x = Math.min(d.x / d.w * w, w - 20); panel.classList.remove('pc-dock'); panel.style.width = w + 'px'; d.w = w; d.h = panel.offsetHeight; doc.body.classList.remove('pc-docked'); } } const p = inside(e.clientX - d.x, e.clientY - d.y, d.w, d.h, W(), H()); put(thing, p); d.p = p; });
      const up = (e) => { if (!d || e.pointerId !== d.id) return; const q = d; d = null; dragging = false; if (q.on) { done(q.p, q.w); handle.dragged = Date.now(); } }; addEventListener('pointerup', up); addEventListener('pointercancel', up);
    }
    const moved = (p, w) => { S.p = p; S.w = Math.round(w); save(); }; drags(head, panel, moved);
    drags(btn, btn, (p) => { S.b = p; save(); }); btn.addEventListener('click', (e) => { if (Date.now() - (btn.dragged || 0) < 400 && e.isTrusted) { e.preventDefault(); e.stopImmediatePropagation(); } else if (panel.hidden && e.isTrusted) from = last; }, true);
    grip.addEventListener('keydown', (e) => { const q = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (!q) return; e.preventDefault(); const r = panel.getBoundingClientRect(), w = Math.min(r.width, 340), s = e.shiftKey ? 60 : 20; moved(inside(r.left + q[0] * s, r.top + q[1] * s, w, Math.min(r.height, H() - 12), W(), H()), w); place(); });
    addEventListener('resize', place); new MutationObserver(() => requestAnimationFrame(place)).observe(doc.body, { attributes: true, attributeFilter: ['class'] }); if (window.ResizeObserver) new ResizeObserver(() => { if (!panel.hidden) place(); }).observe(panel);
    // where there is no margin, the small button would lie on the text: the guide's own bar has one instead, until the student makes the calculator small
    const nav = doc.querySelector('.st-nav'); if (nav) { const b = doc.createElement('button'); b.type = 'button'; b.className = 'mini pc-nav'; b.textContent = 'Calculator'; b.addEventListener('click', () => open(null)); nav.append(b); doc.body.classList.add('pc-hasnav'); }
    place(); window.calcMove = { open, get state() { return S; } };
  };
  start();
})();
