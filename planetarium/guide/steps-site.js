// guide/steps-site.js: old addresses keep working on a stepped guide. Loaded before steps/guide.js (the shell, a copy).
// The Bridges and class pages link to sections of the long guides (…/parallax.html#triangle). A part of the stepped guide with that
// name opens if it is open already; a section that is now an activity of its own goes there; a part that is not open yet is shown to READ:
// its words and figures, without its boxes and quick checks. Nothing is filled in, opened or saved. (A how-to step named in another guide.)
(function () {
  'use strict';
  const main = document.querySelector('main[data-guide]'); if (!main) return;
  const moved = JSON.parse(main.dataset.moved || '{}'), old = JSON.parse(main.dataset.old || '{}'), steps = [...main.querySelectorAll('section.step')].map((s) => s.id);
  const to = () => {
    let h = decodeURIComponent(location.hash.slice(1)); if (!h || h.includes('=')) return;
    if (moved[h] && moved[h] !== location.pathname.split('/').pop()) { location.replace(moved[h]); return; }
    if (old[h]) h = old[h]; const s = part(h), G = window.labGuide; if (s && G && steps.indexOf(s.id) > G.M.f) read(h, s); else { unread(); inside(h); }
  };
  const part = (h) => { const n = document.getElementById(h); return n && n.closest('section.step'); };
  // reading one part of a guide that has not got that far
  const unread = () => { document.body.classList.remove('sg-read'); document.querySelectorAll('.readbar').forEach((b) => b.remove()); document.querySelectorAll('.step.reading').forEach((s) => s.classList.remove('reading')); };
  const read = (h, s) => {
    const G = window.labGuide; unread(); if (!document.getElementById('sg-read')) { const c = document.createElement('style'); c.id = 'sg-read'; c.textContent = 'body.sg-read .step{display:none!important}body.sg-read .step.reading{display:block!important}body.sg-read main>:not(.step):not(header):not(.readbar),body.sg-read header .first,body.sg-read .reading :is(.only-boxes,.rc,.flds,.gridw,.grid,.wr,.shot,.plot,.sl,.st-foot,.send-it,.skip,.mini,.csv,.sheet,.sheetbar,#sheet){display:none!important}.readbar{margin:14px 0;padding:12px 16px;border:2px solid var(--link);border-radius:10px;font:16px/1.45 var(--sans)}.readbar p{margin:0 0 8px}@media print{body.sg-read .step.reading{display:block!important}}'; document.head.append(c); }
    history.replaceState(null, '', location.pathname + location.search); document.body.classList.add('sg-read'); s.classList.add('reading');
    const b = document.createElement('div'), p = document.createElement('p'), t = document.createElement('b'), g = document.createElement('button'); b.className = 'readbar'; b.setAttribute('role', 'note'); t.textContent = 'To read only. ';
    p.append(t, `This is part ${steps.indexOf(s.id) + 1} of this guide, “${s.dataset.title}”, without its boxes and questions. Read what you need, close this tab, and go on in your own guide.`); g.type = 'button'; g.className = 'st-btn'; g.textContent = `Work through this guide itself (part ${G.cur + 1})`; g.onclick = () => { unread(); G.go(G.cur); };
    b.append(p, g); s.before(b); scrollTo(0, 0); const n = document.getElementById(h); if (n !== s) n.scrollIntoView({ block: 'center' });
  };
  // a link inside the guide to something in another part: go to that part, show it, and offer the way back. A part not open yet is only named.
  const inside = (h) => {
    const G = window.labGuide, n = document.getElementById(h), s = n && n.closest('section.step'); if (!G || !s) return false;
    const k = steps.indexOf(s.id), from = G.cur; document.querySelectorAll('.st-return').forEach((b) => b.remove());
    history.replaceState(null, '', location.pathname + location.search); if (k === from) { n.scrollIntoView({ block: 'center' }); return true; }
    const b = document.createElement(k > G.M.f ? 'p' : 'button'); b.className = 'st-return'; b.setAttribute('role', 'status');
    if (k > G.M.f) { b.textContent = `That is in part ${k + 1}, “${s.dataset.title}”. It opens when you get there.`; document.body.append(b); setTimeout(() => b.remove(), 9000); return true; }
    b.type = 'button'; b.textContent = `‹ Back to part ${from + 1}`; b.onclick = () => { b.remove(); G.go(from); if (last) last.scrollIntoView({ block: 'center' }); }; const last = clicked;
    G.go(k); (n === s ? s : n).scrollIntoView({ block: n === s ? 'start' : 'center' }); document.body.append(b); return true;
  };
  let clicked = null; document.addEventListener('click', (e) => { const a = e.target.closest && e.target.closest('main a[href^="#"]'); if (!a) return; clicked = a; e.preventDefault(); if (document.body.classList.contains('sg-read')) { const h = a.getAttribute('href').slice(1), s = part(old[h] || h); if (s) { s.classList.contains('reading') ? document.getElementById(old[h] || h).scrollIntoView({ block: 'center' }) : read(old[h] || h, s); return; } } if (!inside(a.getAttribute('href').slice(1))) location.hash = a.getAttribute('href'); });
  addEventListener('DOMContentLoaded', () => {
    to();
  }); addEventListener('hashchange', to);
})();

// Paste a block of cells (from a spreadsheet or the class table) into a table: it fills from the box you paste into, down and to the right.
document.addEventListener('paste', (e) => {
  const i = e.target.closest && e.target.closest('.grid .fld'), t = e.clipboardData && e.clipboardData.getData('text/plain'); if (!i || !t || !/[\t\n]/.test(t.replace(/\s+$/, ''))) return;
  e.preventDefault(); const trs = [...i.closest('tbody').rows], cols = (r) => [...r.querySelectorAll('.fld')], r0 = trs.indexOf(i.closest('tr')), c0 = cols(trs[r0]).indexOf(i);
  t.replace(/\r/g, '').replace(/\n+$/, '').split('\n').forEach((l, r) => l.split('\t').forEach((v, c) => { const f = trs[r0 + r] && cols(trs[r0 + r])[c0 + c]; if (f && !f.readOnly) { f.value = v.trim(); f.dispatchEvent(new Event('input', { bubbles: true })); } }));
});

// A table wider than the window (a phone) says so: a table cut off at the edge looks complete.
(function () {
  const mark = () => document.querySelectorAll('section.step.cur .gridw, .sheet .keep').forEach((b) => {
    const o = b.closest('.at') || b; o.style.margin = ''; let more = b.scrollWidth - b.clientWidth;      // on a wide window the table first takes the empty margins of the page
    if (more > 0 && b.matches('.gridw') && !document.body.classList.contains('roomy')) { const r = o.getBoundingClientRect(), free = Math.min(r.left - 16, document.documentElement.clientWidth - r.right - 80); if (free > 20) { const m = Math.min(free, Math.ceil(more / 2) + 2); o.style.margin = `0 -${m}px`;      // (with the bar it stands in)
      more = b.scrollWidth - b.clientWidth; } }
    b.classList.toggle('wide', more > 4);
  });
  let t = 0; const soon = () => { clearTimeout(t); t = setTimeout(mark, 120); };
  addEventListener('load', soon); addEventListener('resize', soon); document.addEventListener('click', soon); document.addEventListener('input', soon);
})();

// A part that takes readings but has no button of its own gets the one of the part before it: the planetarium comes to the front as it was left.
(function () {
  let last = null; document.querySelectorAll('section.step').forEach((s) => {
    const a = s.querySelector('a.go.beside'); if (a) { last = a; return; } if (!last || !s.querySelector('.fld[data-get], .send-it') && !/Notebook|activity panel/i.test((s.querySelector('.steps') || {}).textContent)) return;
    const p = document.createElement('p'), b = last.cloneNode(true); b.textContent = 'Back to the planetarium ↗'; p.append(b); (s.querySelector('h2 + .will') || s.querySelector('h2')).after(p);
  });
})();

// The planetarium on a phone: its panels cover the sky.
(function () { if (Math.min(screen.width, innerWidth) > 700) return; document.querySelectorAll('a.go.beside').forEach((a) => { const p = document.createElement('p'); p.className = 'small-screen'; p.textContent = 'Use a laptop or a large tablet for this. On a phone the panels cover most of the picture, and measuring is hard.'; a.closest('p').after(p); }); })();

// A guide with nothing to upload (stepped_build.py, uploaded): its last part is "Your finished sheet", and the button that leads there says so.
addEventListener('load', () => { const h = document.getElementById('handin'); if (h && h.dataset.title === 'Your finished sheet') document.querySelectorAll('.st-go').forEach((b) => { if (/hand-in sheet/.test(b.textContent)) b.textContent = b.textContent.replace('the hand-in sheet', 'your finished sheet'); }); });
