/* edit/editor.js: the Edit switch on a page of the book. Added only by edit/serve.py (this Mac), never by build.py.
   Edit mode shows the page SOURCE (pages/NN.html), not the built page: sims, videos and textbook boxes appear as small
   labelled rows, equations are drawn by MathJax and open as LaTeX when clicked. Save writes the source back, unchanged
   wherever nothing was edited (window.__hwEdit.roundtrip checks that), and the server rebuilds the site. */
(() => {
  // which page this is and how its site is laid out comes from the server (window.__EDIT), so one editor serves both courses
  const C = window.__EDIT; if (!C) return;
  const NN = C.key, main = document.querySelector('main');
  const $ = (tag, attrs = {}, html = '') => { const e = document.createElement(tag); for (const k in attrs) e.setAttribute(k, attrs[k]); e.innerHTML = html; return e; };
  const api = (path, body) => fetch('/_edit/' + path, body ? { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Homework-Edit': '1' }, body: JSON.stringify(body) } : {}).then((r) => r.json());

  // ---------- source text <-> page ----------
  const VOID = new Set(['br', 'img', 'hr']);
  let gtEsc = false;        // a page is written back the way it was written: with '>' as &gt; if that is how its source has it
  const DROP = new Set(['contenteditable', 'spellcheck', 'style', 'open', 'data-open', 'draggable']);
  const escText = (s) => s.replace(/\u00a0/g, ' ').replace(/&(?=[A-Za-z#\s])/g, '&amp;').replace(/<(?=[A-Za-z\/!?<]|$)/g, '&lt;').replace(/>/g, gtEsc ? '&gt;' : '>');
  const escAttr = (s) => escText(s).replace(/"/g, '&quot;');
  const empty = (n) => !n.textContent.trim() && !n.querySelector('img, .ed-tex, .ed-chip');
  function ser(n) {
    if (n.nodeType === 3) return escText(n.data);
    if (n.nodeType === 8) return `<!--${n.data}-->`;
    if (n.nodeType !== 1) return '';
    if (n.classList.contains('ed-tex')) return n.dataset.d === '1' ? `\\[${escText(n.dataset.tex)}\\]` : `\\(${escText(n.dataset.tex)}\\)`;
    if (n.classList.contains('ed-chip')) return `<!--${chipText(n)}-->`;
    const tag = n.localName, kids = () => [...n.childNodes].map(ser).join('');
    if (tag === 'br') return n.nextSibling ? '<br>' : '';                       // the browser's own filler at the end of a line
    if (tag === 'tbody' && !n.attributes.length) return kids();                 // the browser adds it to every table; the sources do not write it
    if (tag === 'font' || (tag === 'span' && !n.className && n.hasAttribute('style'))) return kids();      // wrappers the browser adds while typing
    if (n.dataset.new && /^(p|li|h3)$/.test(tag) && empty(n)) return '';
    if (/^(p|h3)$/.test(tag) && n.isContentEditable && empty(n) && n.querySelector('br')) return '';
    let a = '';
    for (const at of n.attributes) if (!DROP.has(at.name) && !at.name.startsWith('data-ed') && !(at.name === 'class' && !at.value)) a += ` ${at.name}="${escAttr(at.value)}"`;
    if (tag === 'details' && n.dataset.open === '1') a += ' open';
    return VOID.has(tag) ? `<${tag}${a}>` : `<${tag}${a}>${kids()}</${tag}>`;
  }

  // sims, videos, textbook boxes and notes are comments in the source; here they are rows with boxes to type in
  const KIND = { SIM: 'Sim or drill', VIDEO: 'Video', OPENSTAX: 'Textbook box (OpenStax section)', DRILL: 'Drill', FIG: 'Drawn figure' };
  function chip(data) {
    const m = data.match(/^(SIM|VIDEO|OPENSTAX|DRILL|FIG):([\s\S]*)$/);
    const c = $('span', { class: 'ed-chip' + (m ? '' : ' note'), contenteditable: 'false' }); c._raw = data;
    if (!m) { c.append($('b', {}, 'Note (never shown to students)'), Object.assign($('span', { class: 'ed-note' }), { textContent: data.trim() })); return c; }
    c.dataset.kind = m[1]; c.append($('b', {}, KIND[m[1]]));
    const box = (v, ph, cls) => { const i = $('input', { placeholder: ph, class: cls || '' }); i.value = v; i._was = v; c.append(i); return i; };
    if (m[1] === 'VIDEO') { const [id, ...t] = m[2].split('|'); box(id === 'todo' ? '' : id, 'YouTube link (empty = “Video to come”)', 'id'); box(t.join('|'), 'Title shown above the video'); }
    else box(m[2], { SIM: 'sim name and options', OPENSTAX: 'section number, such as 3.4', DRILL: 'drill name', FIG: 'figure name' }[m[1]]);
    c.append($('button', { type: 'button', class: 'ed-x', title: 'Remove this from the page' }, 'Remove'));
    return c;
  }
  function chipText(c) {
    const ins = [...c.querySelectorAll('input')];
    if (!ins.length || ins.every((i) => i.value === i._was)) return c._raw;
    if (c.dataset.kind !== 'VIDEO') return `${c.dataset.kind}:${ins[0].value.trim()}`;
    const v = ins[0].value.trim(), id = (v.match(/(?:v=|youtu\.be\/|embed\/|shorts\/)([\w-]{6,})/) || [, v])[1].replace(/[^\w-]/g, '');
    return `VIDEO:${id || 'todo'}|${ins[1].value.trim().replace(/[<>]/g, '')}`;
  }

  // equations: \( ... \) and \[ ... \] become drawn equations that remember their LaTeX
  let mjCss = 0;
  function draw(span) {
    const tex = span.dataset.tex.trim(), display = span.dataset.d === '1';
    span.classList.toggle('ed-display', display);
    if (!window.MathJax || !MathJax.tex2chtmlPromise) { span.textContent = tex; return; }
    MathJax.tex2chtmlPromise(tex || '\\square', { display }).then((node) => {
      span.replaceChildren(node);
      clearTimeout(mjCss); mjCss = setTimeout(() => { try { MathJax.startup.document.clear(); MathJax.startup.document.updateDocument(); } catch (e) {} }, 30);   // MathJax's own way to bring its styles up to date, also on a page that had no equations
    }).catch(() => { span.textContent = tex; });
  }
  function mkTex(raw, display) { const s = $('span', { class: 'ed-tex', contenteditable: 'false', title: 'Click to edit the LaTeX' }); s.dataset.tex = raw; s.dataset.d = display ? '1' : '0'; draw(s); return s; }
  function texify(root) {
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, { acceptNode: (t) => t.parentElement.closest('.ed-tex, .ed-chip') ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT });
    const texts = []; while (w.nextNode()) texts.push(w.currentNode);
    for (const t of texts) {
      const bits = t.data.split(/(\\\([\s\S]*?\\\)|\\\[[\s\S]*?\\\])/); if (bits.length < 2) continue;
      const f = document.createDocumentFragment();
      bits.forEach((b, i) => f.append(i % 2 ? mkTex(b.slice(2, -2), b[1] === '[') : document.createTextNode(b)));
      t.replaceWith(f);
    }
  }
  function prepare(root) {
    root.querySelectorAll('details').forEach((d) => { d.dataset.open = d.open ? '1' : '0'; d.open = true; });
    const w = document.createTreeWalker(root, NodeFilter.SHOW_COMMENT); const cs = []; while (w.nextNode()) cs.push(w.currentNode);
    cs.forEach((c) => c.replaceWith(chip(c.data)));
    root.querySelectorAll('figure.fig').forEach(lockFigure);
    texify(root);
  }
  function lockFigure(f) { f.contentEditable = 'false'; const c = f.querySelector('figcaption'); if (c) c.contentEditable = 'true'; }

  // ---------- edit mode ----------
  let parts = null, qComment = null, qBox = null, dirty = false, lastRange = null, bar, statusEl, warnEl, pop = null;
  let stack = [], at = 0, saved = '', snapT = 0, viewing = null, restored = null;      // undo: the page source after each change; 'saved' is what is on disk
  const sections = () => parts.filter((p) => p.nodeType === 1);
  const source = () => { if (qBox) syncQuestion(); return parts.map(ser).join(''); };
  function syncQuestion() {
    const q = [...qBox.childNodes].map(ser).join('').trim();
    if (qComment) { if (qComment._q !== q) { qComment.data = 'QUESTION:' + q; qComment._q = q; } }
    else if (q) { qComment = document.createComment('QUESTION:' + q); qComment._q = q; const at = parts.findIndex((p) => p.nodeType === 1); parts.splice(at, 0, qComment, document.createTextNode('\n')); }
  }
  // every change (typing, an equation, a picture, a removed row) lands here; a moment later the page is remembered for Undo
  function setDirty() { if (viewing) return; dirty = true; show(); clearTimeout(snapT); snapT = setTimeout(snap, 400); }
  function snap() {
    clearTimeout(snapT); snapT = 0; if (!parts || viewing) return;
    const s = source(); if (s !== stack[at]) { stack.length = at + 1; stack.push(s); at++; }
    dirty = s !== saved; show();
  }
  function show(text) {
    if (!bar) return;
    if (text && text.length > 26) { toast(text); text = ''; }      // long messages go below the bar, so the buttons never move
    statusEl.textContent = text || (dirty ? 'Unsaved changes' : 'No unsaved changes'); bar.classList.toggle('dirty', dirty);
    bar.querySelector('[data-cmd=undo]').disabled = at === 0 && !snapT; bar.querySelector('[data-cmd=redo]').disabled = at >= stack.length - 1;
  }
  function step(d) {
    if (viewing) return;
    if (pop) { const f = pop._act; f('ok'); closePop(); }
    if (snapT) snap();
    if (at + d < 0 || at + d >= stack.length) return;
    at += d; const y = scrollY; load(stack[at]); dirty = stack[at] !== saved; show();
    scrollTo(0, y); setTimeout(() => scrollTo(0, y), 120);
  }
  // put a page source on the screen, ready to edit
  function load(src) {
    if (parts) parts.forEach((p) => p.nodeType === 1 && p.remove()); else main.querySelectorAll(':scope > section').forEach((s) => s.remove());
    gtEsc = src.includes('&gt;');
    const tpl = document.createElement('template'); tpl.innerHTML = src; parts = [...tpl.content.childNodes]; qComment = null; lastRange = null;
    const end = main.querySelector(':scope > ' + C.end);
    for (const p of parts) {
      if (p.nodeType === 8 && /^QUESTION:/.test(p.data)) { qComment = p; p._q = p.data.slice(9).trim(); }
      if (p.nodeType !== 1) continue;
      prepare(p); p.contentEditable = 'true'; p.spellcheck = true; main.insertBefore(p, end);
    }
    // the question at the top of the page
    qBox = null; if (!C.q) return;
    let bq = document.querySelector('p.' + C.q.cls); if (!bq) { bq = $('p', { class: C.q.cls }); const go = document.querySelector(C.q.before); go.parentNode.insertBefore(bq, go); }
    bq.innerHTML = '<b>The question</b> '; qBox = $('span', { contenteditable: 'true', class: 'ed-q', 'data-ph': 'One fundamental question this page helps answer' }); qBox.innerHTML = qComment ? qComment._q : ''; texify(qBox); bq.append(qBox);
  }

  async function enter() {
    const r = await api('source/' + NN);
    if (r.error) { sw.querySelector('input').checked = false; note(r.error + ' Ask Claude to write it first.'); return; }
    if (window.MathJax && MathJax.startup) await MathJax.startup.promise;
    load(r.source); saved = r.source; stack = [source()]; at = 0;
    document.body.classList.add('ed-on'); buildBar(); dirty = stack[0] !== saved; show(dirty ? '' : 'Editing: nothing changed yet');
    try { document.execCommand('defaultParagraphSeparator', false, 'p'); document.execCommand('styleWithCSS', false, false); } catch (e) {}
  }

  const BUTTONS = [
    ['b', '<b>B</b>', 'Bold (⌘B)'], ['i', '<i>I</i>', 'Italic (⌘I)'], ['|'],
    ['p', 'Text', 'Plain paragraph'], ['h3', 'Heading', 'Small heading'], ['ul', '• List', 'Bulleted list'], ['ol', '1. List', 'Numbered list'], ['key', 'Key box', 'Turn a bulleted list into the tinted “know this” box, or back'], ['|'],
    ['eq', '∑ Equation', 'Insert an equation (LaTeX)'], ['sup', 'x²', 'Raised: powers and exponents'], ['sub', 'x₂', 'Lowered: subscripts'], ['fig', 'Figure', 'Insert a picture from this computer'], ['vid', 'Video', 'Insert a video space'], ['link', 'Link', 'Make the selected words a link'],
    ['deeper', 'Dig deeper', 'Insert a folded “Dig deeper” box'], ['calc', '∫ Calculus', 'Insert a folded Calculus box'],
  ];
  function buildBar() {
    bar = $('div', { class: 'ed-bar' });
    const skip = [...(C.math ? [] : ['eq']), ...(C.math && !C.supsub ? ['sup', 'sub'] : []), ...(C.calc === false || !C.math ? ['calc'] : [])];
    for (const [id, label, title] of BUTTONS.filter((b) => !skip.includes(b[0]))) bar.append(id === '|' ? $('i', { class: 'ed-sep' }) : $('button', { type: 'button', 'data-cmd': id, title }, label));
    statusEl = $('span', { class: 'ed-status' });
    bar.append($('span', { class: 'ed-grow' }), statusEl, $('button', { type: 'button', 'data-cmd': 'undo', title: 'Undo the last change (⌘Z)' }, '↶ Undo'), $('button', { type: 'button', 'data-cmd': 'redo', title: 'Redo (⇧⌘Z)' }, '↷ Redo'), $('button', { type: 'button', 'data-cmd': 'history', title: 'Earlier versions of this page, with what changed in each' }, 'History'), $('button', { type: 'button', 'data-cmd': 'discard', title: 'Throw away everything since the last save' }, 'Discard'), $('button', { type: 'button', 'data-cmd': 'save', class: 'ed-save', title: 'Save (⌘S)' }, 'Save'));
    warnEl = $('div', { class: 'ed-warn' }); warnEl.hidden = true;
    document.body.append(bar, warnEl);
    bar.addEventListener('mousedown', (e) => { if (e.target.closest('button')) e.preventDefault(); });   // keep the cursor where it is
    bar.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) cmd(b.dataset.cmd); });
  }
  const file = Object.assign($('input', { type: 'file', accept: 'image/*' }), { hidden: true }); document.body.append(file);
  file.addEventListener('change', () => { if (file.files[0]) addFigure(file.files[0]); file.value = ''; });

  const inEdit = (n) => n && (n.nodeType === 1 ? n : n.parentElement) && (n.nodeType === 1 ? n : n.parentElement).closest('main > section, .ed-q');
  document.addEventListener('selectionchange', () => { const s = getSelection(); if (parts && s.rangeCount && inEdit(s.anchorNode)) lastRange = s.getRangeAt(0).cloneRange(); });
  function restore() { if (!lastRange) { const s = sections()[0]; lastRange = document.createRange(); lastRange.selectNodeContents(s); lastRange.collapse(false); } const s = getSelection(); s.removeAllRanges(); s.addRange(lastRange); return lastRange; }
  // the block the cursor is in, at the level where a new block can go after it
  function blockAt() {
    let n = restore().startContainer; n = n.nodeType === 1 ? n : n.parentElement;
    if (n.closest('.ed-q')) return sections()[0].firstElementChild;
    while (n.parentElement && !n.parentElement.matches('main > section, details > div')) n = n.parentElement;
    return n;
  }
  function insertAfterBlock(node) { const b = blockAt(); if (b.matches('main > section')) b.append(node); else b.after(node); node.before(document.createTextNode('\n  ')); setDirty(); return node; }

  function cmd(id) {
    if (viewing) return;
    if (id === 'save') return save();
    if (id === 'discard') { dirty = false; return location.reload(); }
    if (id === 'undo') return step(-1);
    if (id === 'redo') return step(1);
    if (id === 'history') return openHistory();
    closePop(); restore();
    if (id === 'b' || id === 'i') document.execCommand(id === 'b' ? 'bold' : 'italic');
    else if (id === 'sup' || id === 'sub') document.execCommand(id === 'sup' ? 'superscript' : 'subscript');
    else if (id === 'p' || id === 'h3') document.execCommand('formatBlock', false, id);
    else if (id === 'ul' || id === 'ol') document.execCommand(id === 'ul' ? 'insertUnorderedList' : 'insertOrderedList');
    else if (id === 'key') { const n = getSelection().anchorNode, ul = (n.nodeType === 1 ? n : n.parentElement).closest('ul'); if (ul) ul.classList.toggle(C.keyClass); else note('Put the cursor in a bulleted list first.'); }
    else if (id === 'eq') {
      const r = restore(), picked = r.toString(); const s = mkTex(` ${picked.trim() || 'x'} `, false);
      r.deleteContents(); r.insertNode(s); s.after(document.createTextNode(' ')); openTex(s, true);
    }
    else if (id === 'fig') return file.click();
    else if (id === 'vid') { const c = insertAfterBlock(chip('VIDEO:todo|')); c._raw = ''; c.querySelectorAll('input')[1].focus(); }
    else if (id === 'link') {
      const r = restore(); if (r.collapsed) return note('Select the words that should become the link first.');
      const n = r.commonAncestorContainer, old = (n.nodeType === 1 ? n : n.parentElement).closest('a');
      openPop(r.getBoundingClientRect(), `<label>Web address<input class="ed-url" placeholder="https://…" value="${old ? escAttr(old.getAttribute('href')) : ''}"></label><div class="ed-row"><button type="button" data-a="unlink">Remove link</button><span class="ed-grow"></span><button type="button" data-a="ok" class="ed-save">Done</button></div>`, (a) => {
        const u = pop.querySelector('.ed-url').value.trim(); const s = getSelection(); s.removeAllRanges(); s.addRange(r);
        if (a === 'unlink' || !u) document.execCommand('unlink');
        else { document.execCommand('createLink', false, /^(https?:|mailto:|#|\.\.?\/|[\w-]+\.html)/.test(u) ? u : 'https://' + u); sections().forEach((x) => x.querySelectorAll('a[href^="http"]:not([target])').forEach((l) => { l.target = '_blank'; l.rel = 'noopener'; })); }
        setDirty();
      });
      pop.querySelector('.ed-url').focus(); return;
    }
    else if (id === 'deeper' || id === 'calc') {
      const d = $('details', { class: id }, `<summary>${id === 'calc' ? 'Calculus' : 'Dig deeper'}: title</summary><div><p>Text</p></div>`); d.dataset.open = '0'; d.open = true;
      insertAfterBlock(d); const r = document.createRange(); r.selectNodeContents(d.querySelector('p')); const s = getSelection(); s.removeAllRanges(); s.addRange(r);
    }
    setDirty();
  }

  // ---------- small pop-up boxes (equation, link, figure) ----------
  function openPop(rect, html, onAction) {
    closePop(); pop = $('div', { class: 'ed-pop' }, html); document.body.append(pop);
    const w = pop.offsetWidth, x = Math.max(8, Math.min(rect.left, innerWidth - w - 8));
    pop.style.left = x + scrollX + 'px'; pop.style.top = rect.bottom + scrollY + 8 + 'px';
    pop._act = onAction;
    pop.addEventListener('click', (e) => { const b = e.target.closest('button[data-a]'); if (!b) return; const f = pop._act, a = b.dataset.a; if (f(a) !== false) closePop(); });
    pop.addEventListener('keydown', (e) => { if (e.key === 'Escape' || (e.key === 'Enter' && !e.shiftKey && e.target.tagName !== 'TEXTAREA') || (e.key === 'Enter' && (e.metaKey || e.ctrlKey))) { e.preventDefault(); const f = pop._act; if (f('ok') !== false) closePop(); } });
  }
  function closePop() { if (pop) { const p = pop; pop = null; if (p._close) p._close(); p.remove(); } }
  document.addEventListener('mousedown', (e) => { if (pop && !e.target.closest('.ed-pop, .ed-bar')) { const f = pop._act; f('ok'); closePop(); } }, true);

  function openTex(span, fresh) {
    const was = span.dataset.tex, wasD = span.dataset.d;
    openPop(span.getBoundingClientRect(), `<label>LaTeX<textarea class="ed-latex" rows="3" spellcheck="false"></textarea></label><div class="ed-row"><label class="ed-check"><input type="checkbox" class="ed-disp"> On its own line, centered</label><span class="ed-grow"></span><button type="button" data-a="remove">Remove</button><button type="button" data-a="ok" class="ed-save">Done</button></div><p class="ed-hint">The equation above changes as you type. ⌘Return when done.</p>`, (a) => {
      if (a === 'remove') { span.remove(); setDirty(); }
    });
    const ta = pop.querySelector('.ed-latex'), cb = pop.querySelector('.ed-disp'); ta.value = was.trim(); cb.checked = wasD === '1';
    const upd = () => {
      const v = ta.value.trim(), d = cb.checked ? '1' : '0';
      span.dataset.tex = v === was.trim() ? was : ` ${v} `; span.dataset.d = d; draw(span);
      if (v !== was.trim() || d !== wasD || fresh) setDirty();
    };
    ta.addEventListener('input', upd); cb.addEventListener('change', upd);
    pop._close = () => { if (!span.dataset.tex.trim() && span.isConnected) { span.remove(); setDirty(); } };
    ta.focus(); ta.select();
  }

  // ---------- history: every save is a commit; here they read as dated versions, with what changed marked ----------
  const when = (t) => { const d = new Date(t * 1000), days = Math.round((new Date().setHours(0, 0, 0, 0) - new Date(d).setHours(0, 0, 0, 0)) / 864e5);
    return (days === 0 ? 'Today' : days === 1 ? 'Yesterday' : d.toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' })) + ', ' + d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }); };
  const plain = (s) => s.replace(/</g, '&lt;');
  const what = (v) => (v.what.startsWith(C.label + ': ') ? v.what.slice(C.label.length + 2) : v.what).replace(/^./, (c) => c.toUpperCase());
  // split a page source into pieces that are compared whole: tags, equations, sims and videos, words, spaces
  const pieces = (s) => s.match(/<!--[\s\S]*?-->|\\\([\s\S]*?\\\)|\\\[[\s\S]*?\\\]|<\/?[a-zA-Z][^>]*>|\s+|[^\s<\\]+|[<\\]/g) || [];
  function redline(before, after) {
    const A = pieces(before), B = pieces(after); let p = 0, q = 0;
    while (p < A.length && p < B.length && A[p] === B[p]) p++;
    while (q < A.length - p && q < B.length - p && A[A.length - 1 - q] === B[B.length - 1 - q]) q++;
    const a = A.slice(p, A.length - q), b = B.slice(p, B.length - q), n = a.length, m = b.length, W = m + 1;
    const L = new Uint16Array((n + 1) * W);                       // longest run of pieces the two versions share
    for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) L[i * W + j] = a[i] === b[j] ? L[(i + 1) * W + j + 1] + 1 : Math.max(L[(i + 1) * W + j], L[i * W + j + 1]);
    const isTag = (t) => /^<\/?[a-zA-Z]/.test(t), isNote = (t) => t.startsWith('<!--'), blank = (t) => !t.trim();
    let out = B.slice(0, p).join(''), i = 0, j = 0, changes = 0, del = [], ins = [];
    const flush = () => {
      if (del.length) {                                             // what was taken out: shown struck through, tags dropped
        const words = del.filter((t) => !isTag(t) && !/^<!--QUESTION:/.test(t)), block = del.some(isTag);
        const text = words.map((t) => blank(t) ? ' ' : t).join('').trim();
        if (text) { out += `<del${block || words.some(isNote) ? ' class="ed-blk"' : ''}>${text}</del>`; changes++; }
        del = [];
      }
      if (ins.length) {                                             // what was put in: marked, with its tags kept so the page is still well formed
        let run = '';
        const end = () => { if (run.trim()) { out += `<ins>${run}</ins>`; changes++; } else out += run; run = ''; };
        for (const t of ins) { if (isTag(t)) { end(); out += t; } else if (/^<!--QUESTION:/.test(t)) { end(); out += t; changes++; } else if (isNote(t)) { end(); out += `<ins class="ed-blk">${t}</ins>`; changes++; } else run += t; }
        end(); ins = [];
      }
    };
    while (i < n || j < m) {
      if (i < n && j < m && a[i] === b[j]) { flush(); out += b[j]; i++; j++; }
      else if (j < m && (i === n || L[i * W + j + 1] >= L[(i + 1) * W + j])) ins.push(b[j++]);
      else del.push(a[i++]);
    }
    flush();
    return { html: out + B.slice(B.length - q).join(''), changes };
  }

  async function openHistory() {
    if (snapT) snap();
    const r = await api('history/' + NN), vs = r.versions || [];
    const rows = vs.map((v, i) => `<button type="button" class="ed-ver" data-a="v${i}"><b>${when(v.when)}${i === 0 ? ' · the saved page now' : ''}</b><span>${plain(v.who)}: ${plain(what(v))}${v.uploaded ? '' : ' · not uploaded to GitHub yet'}</span></button>`).join('');
    openPop(bar.querySelector('[data-cmd=history]').getBoundingClientRect(), `<b>History of ${C.label}</b><div class="ed-vers">${rows || '<p class="ed-hint">No versions yet.</p>'}</div><p class="ed-hint">Choose a version to see the page as it was then, with what that save changed marked in <ins>green</ins> and <del>red</del>. Nothing is replaced unless you choose Restore.</p>`, (a) => { if (/^v\d+$/.test(a)) view(vs, +a.slice(1)); });
    pop.style.position = 'fixed'; pop.style.top = bar.offsetHeight + 6 + 'px'; pop.style.left = ''; pop.style.right = '12px';
  }
  // look at one version: the page as it was, read-only, with that save's changes marked
  let pbar = null;
  async function view(vs, i) {
    const v = vs[i], x = await api('version/' + NN + '/' + v.id); if (x.error) return show(x.error);
    if (!viewing && snapT) snap();
    const d = x.before ? redline(x.before, x.source) : { html: x.source, changes: 0 };
    viewing = { vs, i, source: x.source }; const y = scrollY;
    load(d.html); parts.forEach((p) => { if (p.nodeType === 1) p.contentEditable = 'false'; }); if (qBox) qBox.contentEditable = 'false';
    document.querySelectorAll('.ed-chip input, .ed-chip .ed-x').forEach((e) => { e.disabled = true; });
    if (!pbar) { pbar = $('div', { class: 'ed-bar ed-pbar' }); document.body.append(pbar); pbar.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; const c = b.dataset.c; if (c === 'older') view(viewing.vs, viewing.i + 1); else if (c === 'newer') view(viewing.vs, viewing.i - 1); else if (c === 'back') leave(); else if (c === 'restore') restore_(); }); }
    pbar.innerHTML = `<span class="ed-vlabel"><span><b>${when(v.when)}</b> · ${plain(v.who)}: ${plain(what(v))}</span><small>${!x.before ? 'This is the first version of the page.' : d.changes ? `${d.changes} change${d.changes > 1 ? 's' : ''} in this save: <ins>added</ins> <del>removed</del>` : 'Only spacing changed in this save.'}</small></span><span class="ed-grow"></span>`
      + `<button type="button" data-c="older" ${i >= vs.length - 1 ? 'disabled' : ''} title="The version before this one">← Older</button><button type="button" data-c="newer" ${i === 0 ? 'disabled' : ''} title="The version after this one">Newer →</button>`
      + `<button type="button" data-c="restore" title="Put the page back the way it was in this version. You can still Undo, and nothing is saved until you press Save.">Restore this version</button><button type="button" data-c="back" class="ed-save">Back to editing</button>`;
    document.body.classList.add('ed-viewing');
    const first = main.querySelector('ins, del'); if (first) first.scrollIntoView({ block: 'center' }); else scrollTo(0, y);
  }
  function leave() { if (!viewing) return; viewing = null; document.body.classList.remove('ed-viewing'); if (pbar) { pbar.remove(); pbar = null; } const y = scrollY; load(stack[at]); scrollTo(0, y); setTimeout(() => scrollTo(0, y), 120); show(); }
  function restore_() {
    const v = viewing.vs[viewing.i], src = viewing.source; leave();
    const y = scrollY; load(src); snap(); restored = { src: stack[at], label: new Date(v.when * 1000).toLocaleString([], { month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' }) }; scrollTo(0, y); setTimeout(() => scrollTo(0, y), 120);
    show(dirty ? `The page is now as it was on ${when(v.when)}. Press Save to keep it, or Undo to go back.` : 'That version is the same as the saved page.');
  }
  // what a save changed, in words, for the history: the headings of the parts that differ
  function summary(before, after) {
    if (restored && restored.src === after) return `${C.label}: restored the version from ${restored.label}`;
    const cut = (s) => { const o = {}; s.replace(/<section id="([^"]+)">\s*<h2>([\s\S]*?)<\/h2>[\s\S]*?<\/section>/g, (all, id, h) => { o[id] = [h.replace(/<[^>]+>|\\[()]/g, '').trim(), all]; }); return o; };
    const A = cut(before), B = cut(after), names = [];
    if ((before.match(/<!--QUESTION:[\s\S]*?-->/) || [''])[0] !== (after.match(/<!--QUESTION:[\s\S]*?-->/) || [''])[0]) names.push('the question at the top');
    for (const id in B) if (!A[id] || A[id][1] !== B[id][1]) names.push(`“${B[id][0]}”`);
    const pics = (after.match(/<figure class="fig/g) || []).length - (before.match(/<figure class="fig/g) || []).length;
    return `${C.label}: edited ${names.length ? names.slice(0, -1).join(', ') + (names.length > 1 ? ' and ' : '') + names[names.length - 1] : 'the page'}${pics > 0 ? ` (added ${pics > 1 ? pics + ' pictures' : 'a picture'})` : ''}`;
  }

  function openFig(fig) {
    const img = fig.querySelector('img'), size = () => (fig.className.match(/\b(small|medium)\b/) || [, 'full'])[1];
    openPop(img.getBoundingClientRect(), `<label>Describe the picture (read aloud to students who cannot see it)<input class="ed-alt"></label><div class="ed-row"><span>Size</span><button type="button" data-a="small">Small</button><button type="button" data-a="medium">Medium</button><button type="button" data-a="full">Full width</button><span class="ed-grow"></span><button type="button" data-a="remove">Remove</button><button type="button" data-a="ok" class="ed-save">Done</button></div>`, (a) => {
      if (a === 'remove') { fig.remove(); setDirty(); return; }
      const alt = pop.querySelector('.ed-alt').value.trim(); if (alt !== (img.getAttribute('alt') || '')) { img.setAttribute('alt', alt); setDirty(); }
      if (a !== 'ok') { fig.className = 'fig' + (a === 'full' ? '' : ' ' + a); setDirty(); mark(); return false; }
    });
    const mark = () => pop.querySelectorAll('button[data-a]').forEach((b) => b.classList.toggle('on', b.dataset.a === size()));
    pop.querySelector('.ed-alt').value = img.getAttribute('alt') || ''; mark();
  }

  async function addFigure(f) {
    if (!/^image\//.test(f.type)) return note('That file is not a picture.');
    note('Adding the picture…');
    const data = await new Promise((res) => { const fr = new FileReader(); fr.onload = () => res(fr.result.split(',')[1]); fr.readAsDataURL(f); });
    const r = await api('upload/' + NN, { name: f.name, type: f.type, data });
    if (r.error) return note(r.error);
    const fig = $('figure', { class: 'fig medium' }, `<img src="${r.src}" alt=""><figcaption>Caption</figcaption>`); lockFigure(fig); insertAfterBlock(fig);
    note('Picture added. Click it to describe it or change its size; click the caption to edit it.');
  }

  // ---------- events on the page being edited ----------
  main.addEventListener('click', (e) => {
    if (!parts) return;
    if (viewing) { if (e.target.closest('a, summary, .ed-x')) e.preventDefault(); return; }
    const t = e.target.closest('.ed-tex'); if (t) { e.preventDefault(); return openTex(t); }
    const x = e.target.closest('.ed-x'); if (x) { x.closest('.ed-chip').remove(); return setDirty(); }
    const im = e.target.closest('figure.fig img'); if (im) return openFig(im.closest('figure'));
    if (e.target.closest('summary') && e.detail) e.preventDefault();          // folds stay open while editing
    if (e.target.closest('a') && !e.metaKey) e.preventDefault();              // a click edits a link; ⌘-click follows it
  });
  document.addEventListener('click', (e) => { const t = e.target.closest('.ed-q .ed-tex'); if (t && parts && !viewing) openTex(t); });
  document.addEventListener('input', (e) => { if (parts && (inEdit(e.target) || e.target.closest('.ed-chip'))) setDirty(); });
  document.addEventListener('focusout', (e) => { const s = e.target.closest && e.target.closest('main > section, .ed-q'); if (parts && s && !pop && e.target === s) texify(s); });
  document.addEventListener('paste', (e) => {
    if (!parts || !inEdit(e.target) || e.target.closest('input, textarea')) return;
    e.preventDefault();
    const img = [...e.clipboardData.files].find((f) => /^image\//.test(f.type)); if (img) return addFigure(img);
    document.execCommand('insertText', false, e.clipboardData.getData('text/plain'));     // plain text: no fonts or colours from elsewhere
  });
  document.addEventListener('dragover', (e) => { if (parts && [...e.dataTransfer.types].includes('Files')) e.preventDefault(); });
  document.addEventListener('drop', (e) => {
    if (!parts || !e.dataTransfer.files.length) return; e.preventDefault();
    const r = document.caretRangeFromPoint && document.caretRangeFromPoint(e.clientX, e.clientY); if (r && inEdit(r.startContainer)) lastRange = r;
    [...e.dataTransfer.files].forEach(addFigure);
  });
  document.addEventListener('keydown', (e) => {
    if (!parts || viewing || !(e.metaKey || e.ctrlKey)) return;
    if (e.key === 's') { e.preventDefault(); save(); }
    else if (e.key.toLowerCase() === 'z' && !e.target.closest('.ed-chip input, .ed-url, .ed-alt, .ed-latex')) { e.preventDefault(); step(e.shiftKey ? 1 : -1); }   // our own undo: it also covers equations, pictures and boxes
  }, true);
  addEventListener('beforeunload', (e) => { if (dirty) { e.preventDefault(); e.returnValue = ''; } });

  function toast(text) { document.querySelectorAll('.ed-toast').forEach((n) => n.remove()); const n = $('div', { class: 'ed-toast' }); n.textContent = text; document.body.append(n); setTimeout(() => n.remove(), 7000); }
  function note(text) { if (bar) show(text); else toast(text); }
  async function save() {
    if (pop) { const f = pop._act; f('ok'); closePop(); }
    sections().forEach(texify); if (qBox) texify(qBox); snap();
    const src = stack[at]; show('Saving…');
    let r; try { r = await api('save/' + NN, { source: src, summary: summary(saved, src) }); } catch (e) { r = { error: 'Not saved: the editing program on this Mac is not running.' }; }
    if (r.error) { show(r.error); return; }
    saved = src; snap(); show((r.changed ? 'Saved ' : 'Nothing to save ') + new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }));
    if (r.note) toast(r.note); else if (!r.uploaded) toast('Saved on this Mac, but it could not be uploaded to GitHub (no internet?). It will go up with your next save.');
    warnEl.hidden = !r.warnings.length;
    warnEl.innerHTML = r.warnings.length ? '<b>Saved, but the house style check noticed:</b><ul>' + r.warnings.map((w) => `<li>${w.replace(/^homework \d+: /, '').replace(/</g, '&lt;')}</li>`).join('') + '</ul>' : '';
  }

  // ---------- the switch ----------
  const sw = $('label', { class: 'ed-switch', title: 'Only on this Mac: students never see this switch' }, '<input type="checkbox"><span class="ed-track"></span>Edit');
  document.body.append(sw);
  sw.querySelector('input').addEventListener('change', (e) => {
    if (e.target.checked) return enter();
    if (viewing) leave();
    if (dirty) { e.target.checked = true; return note('Save or discard your changes first.'); }
    location.reload();
  });
  // for checking: does every page come back exactly as it was when nothing is edited?
  window.__hwEdit = { source: () => source(), roundtrip: async (nn) => { const r = await api('source/' + nn); if (r.error) return 'none'; gtEsc = r.source.includes('&gt;'); const t = document.createElement('template'); t.innerHTML = r.source; const ps = [...t.content.childNodes]; ps.forEach((p) => { if (p.nodeType === 1) prepare(p); }); const out = ps.map(ser).join(''); if (out === r.source) return 'same'; let i = 0; while (out[i] === r.source[i]) i++; return `differs at ${i}: was «${r.source.slice(i - 30, i + 40)}» now «${out.slice(i - 30, i + 40)}»`; } };
})();
