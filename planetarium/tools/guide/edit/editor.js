/* edit/editor.js: the Edit switch on a page of the book. Added only by edit/serve.py (this Mac), never by build.py.
   Edit mode shows the page SOURCE (pages/NN.html), not the built page: sims, videos and textbook boxes appear as small
   labelled rows, equations are drawn by MathJax and open as LaTeX when clicked. Anything the editor does not understand
   (a drawing, an interactive figure, a stacked-fraction equation) is shown as it looks but kept as one block that can be
   moved or removed, never changed. Save writes the source back: every part nobody edited goes back byte for byte as it
   was read (each element and stretch of text remembers its own source text), so an edit to one paragraph changes only
   that paragraph's lines. window.__hwEdit.roundtrip checks that a page comes back unchanged.
   History: every save is a commit; a version is shown as the page, with what changed marked word by word in red and
   green, either in that save or in all of Seth's saves since the version before them. Restore puts an earlier version
   back as a new save. */
(() => {
  // which page this is and how its site is laid out comes from the server (window.__EDIT), so one editor serves both courses
  const C = window.__EDIT; if (!C) return;
  const NN = C.key, main = document.querySelector('main');
  const $ = (tag, attrs = {}, html = '') => { const e = document.createElement(tag); for (const k in attrs) e.setAttribute(k, attrs[k]); e.innerHTML = html; return e; };
  const api = (path, body) => fetch('/_edit/' + path, body ? { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Homework-Edit': '1' }, body: JSON.stringify(body) } : {}).then((r) => r.json());
  const TEX = C.math !== false;           // pages with MathJax: \( \) and \[ \] are equations

  // ---------- reading a page source ----------
  // The source is read here, not by the browser, so that every element and stretch of text knows exactly which characters
  // of the source it came from: anything left alone is written back as those characters.
  const VOIDS = new Set('area base br col embed hr img input link meta source track wbr'.split(' '));
  const KNOWN = new Set('section p h1 h2 h3 h4 h5 h6 ul ol li b i em strong a sup sub span br img figure figcaption details summary div aside table thead tbody tfoot tr td th caption colgroup col code kbd dl dt dd blockquote hr small u s mark abbr cite q var samp ins del'.split(' '));
  const INLINE = new Set('a b i em strong sup sub span code kbd small u s mark abbr cite q var samp ins del img br svg math input button select canvas label'.split(' '));
  const BLOCK = new Set('address article aside blockquote details div dl fieldset figcaption figure footer form h1 h2 h3 h4 h5 h6 header hr main nav ol p pre section table ul summary li dt dd tr thead tbody tfoot'.split(' '));
  const CLOSES_P = new Set('address article aside blockquote details div dl fieldset figcaption figure footer form h1 h2 h3 h4 h5 h6 header hr main nav ol p pre section table ul summary'.split(' '));
  // the kinds of thing kept whole: shown, movable, never edited inside
  function opaqueKind(tag, attrs) {
    const cls = (attrs.class || '').split(/\s+/);
    if (tag === 'svg' || tag === 'math' || tag === 'canvas') return 'Drawing';
    if ('data-ix' in attrs || cls.includes('ix')) return /^(figure|div)$/.test(tag) && cls.includes('ix') ? null : 'Interactive figure';   // a guide.js figure: only its "Try it" text is edited (lockIx)
    if (cls.includes('eq')) return 'Equation';
    if (cls.includes('frac')) return 'Fraction';
    if (!KNOWN.has(tag)) return tag === 'script' || tag === 'style' ? 'Page workings' : 'Special block';
    return null;
  }
  const decoder = document.createElement('textarea');
  const decode = (s) => s.indexOf('&') < 0 ? s : (decoder.innerHTML = s.replace(/</g, '&lt;'), decoder.value);
  const ATTR = /\s+([^\s"'>\/=]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g;
  const START = /<([a-zA-Z][\w:-]*)((?:\s+[^\s"'>\/=]+(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s"'=<>`]+))?)*)\s*(\/?)>/y;
  const END = /<\/([a-zA-Z][\w:-]*)\s*>/y;
  class Unreadable extends Error {}
  function lineOf(src, i) { return src.slice(0, i).split('\n').length; }
  // the source as a list of pieces: text, notes (comments), start and end tags, and whole blocks kept as they are
  function tokens(src) {
    const T = []; let i = 0;
    const text = (raw) => { const l = T[T.length - 1]; if (l && l.t === 'text') l.raw += raw; else T.push({ t: 'text', raw }); };
    while (i < src.length) {
      const lt = src.indexOf('<', i);
      if (lt < 0) { text(src.slice(i)); break; }
      if (lt > i) { text(src.slice(i, lt)); i = lt; }
      if (src.startsWith('<!--', i)) {
        const e = src.indexOf('-->', i + 4); if (e < 0) throw new Unreadable(`a note that never ends (line ${lineOf(src, i)})`);
        T.push({ t: 'comment', raw: src.slice(i, e + 3), data: src.slice(i + 4, e) }); i = e + 3; continue;
      }
      END.lastIndex = i; let m = END.exec(src);
      if (m) { T.push({ t: 'end', raw: m[0], tag: m[1].toLowerCase() }); i = END.lastIndex; continue; }
      START.lastIndex = i; m = START.exec(src);
      if (m) {
        const tag = m[1].toLowerCase(), attrs = [], obj = {};
        for (const a of m[2].matchAll(ATTR)) { const v = decode(a[2] ?? a[3] ?? a[4] ?? ''); attrs.push([a[1].toLowerCase(), v]); obj[a[1].toLowerCase()] = v; }
        const kind = opaqueKind(tag, obj);
        if (kind) {
          const e = m[3] || VOIDS.has(tag) ? START.lastIndex : closing(src, START.lastIndex, tag);
          T.push({ t: 'opaque', raw: src.slice(i, e), tag, attrs: obj, kind }); i = e; continue;
        }
        T.push({ t: 'start', raw: m[0], tag, attrs, self: !!m[3] }); i = START.lastIndex; continue;
      }
      if (/^<[a-zA-Z\/!?]/.test(src.slice(i, i + 2))) throw new Unreadable(`a tag the editor cannot read (line ${lineOf(src, i)})`);
      text('<'); i++;
    }
    return T;
  }
  // where an element kept whole ends: its own closing tag, counting others of the same name inside it
  function closing(src, from, tag) {
    if (tag === 'script' || tag === 'style') { const e = src.toLowerCase().indexOf('</' + tag, from); if (e < 0) throw new Unreadable(`a <${tag}> that never ends`); return src.indexOf('>', e) + 1; }
    const re = /<!--[\s\S]*?-->|<(\/?)([a-zA-Z][\w:-]*)((?:[^>"']|"[^"]*"|'[^']*')*)>/g; re.lastIndex = from; let depth = 1, m;
    while ((m = re.exec(src))) {
      if (!m[2] || m[2].toLowerCase() !== tag) continue;
      if (m[1]) { if (--depth === 0) return re.lastIndex; } else if (!/\/\s*$/.test(m[3])) depth++;
    }
    throw new Unreadable(`a <${tag}> that never ends (line ${lineOf(src, from)})`);
  }
  // text: equations become drawn equations; every piece keeps its own source characters
  const TEXRE = /(\\\([\s\S]*?\\\)|\\\[[\s\S]*?\\\])/;
  function addText(parent, raw) {
    const bits = TEX ? raw.split(TEXRE) : [raw];
    bits.forEach((b, i) => {
      if (!b) return;
      if (i % 2) { const s = mkTex(decode(b.slice(2, -2)), b[1] === '['); s._raw = b; s._tex0 = s.dataset.tex; s._dd0 = s.dataset.d; parent.append(s); return; }
      const t = document.createTextNode(decode(b)); t._raw = b; t._d0 = t.data; parent.append(t);
    });
  }
  function opq(k) {
    const inline = INLINE.has(k.tag) && !/\bix\b/.test(k.attrs.class || '');
    const e = document.createElement(inline ? 'span' : 'div'); e.className = 'ed-opq' + (inline ? ' ed-inl' : ''); e.contentEditable = 'false'; e._opq = k.raw;
    e.dataset.edKind = k.kind + (k.attrs['data-ix'] ? ': ' + k.attrs['data-ix'] : '');
    e.title = `${k.kind}: kept exactly as it is (it can be moved or removed, not changed here)`;
    if (!/^(script|style)$/.test(k.tag)) e.innerHTML = k.raw;           // looks as students see it, but is not live
    e.querySelectorAll('[id]').forEach((x) => x.removeAttribute('id'));
    return e;
  }
  // a page source -> a fragment of elements that each remember their source (_st start tag, _et end tag, _raw everything)
  function parse(src) {
    const toks = tokens(src), root = document.createDocumentFragment(), st = [root]; let pos = 0;
    const top = () => st[st.length - 1], tt = () => st.length > 1 ? top().localName : '';
    const shut = (at) => { const e = st.pop(); e._et = ''; e._raw = src.slice(e._s, at); };
    for (const k of toks) {
      const a = pos; pos += k.raw.length;
      if (k.t === 'text') addText(top(), k.raw);
      else if (k.t === 'comment') top().append(document.createComment(k.data));
      else if (k.t === 'opaque') top().append(opq(k));
      else if (k.t === 'start') {
        if (tt() === 'p' && CLOSES_P.has(k.tag)) shut(a);
        if (k.tag === 'li' && tt() === 'li') shut(a);
        if (/^d[td]$/.test(k.tag) && /^d[td]$/.test(tt())) shut(a);
        if (/^t[dh]$/.test(k.tag) && /^t[dh]$/.test(tt())) shut(a);
        if (k.tag === 'tr') { if (/^t[dh]$/.test(tt())) shut(a); if (tt() === 'tr') shut(a); }
        let el; try { el = document.createElement(k.tag); for (const [n, v] of k.attrs) el.setAttribute(n, v); } catch (e) { throw new Unreadable(`a tag the editor cannot read (line ${lineOf(src, a)})`); }
        el._st = k.raw; el._s = a; top().append(el);
        if (VOIDS.has(k.tag) || k.self) { el._et = ''; el._raw = k.raw; } else st.push(el);
      } else {
        let i = st.length - 1; while (i > 0 && st[i].localName !== k.tag) i--;
        if (i === 0) throw new Unreadable(`a closing </${k.tag}> with nothing to close (line ${lineOf(src, a)})`);
        while (st.length - 1 > i) shut(a);
        const e = st.pop(); e._et = k.raw; e._raw = src.slice(e._s, pos);
      }
    }
    while (st.length > 1) shut(src.length);
    return root;
  }
  // after a parse: what each element looked like, to tell later whether anything in it changed
  function remember(root) { const els = root.nodeType === 1 ? [root, ...root.querySelectorAll('*')] : [...root.querySelectorAll('*')]; for (const e of els) if (e._st !== undefined) { e._a0 = attrs(e); e._c0 = canon(e); } }

  // ---------- page -> source text ----------
  let gtEsc = false;        // a page is written back the way it was written: with '>' as &gt; if that is how its source has it
  const DROP = new Set(['contenteditable', 'spellcheck', 'style', 'open', 'data-open', 'draggable', 'title-ed']);
  const escText = (s) => s.replace(/ /g, ' ').replace(/&(?=[A-Za-z#\s])/g, '&amp;').replace(/<(?=[A-Za-z\/!?<]|$)/g, '&lt;').replace(/>/g, gtEsc ? '&gt;' : '>');
  const escAttr = (s) => escText(s).replace(/"/g, '&quot;');
  const empty = (n) => !n.textContent.trim() && !n.querySelector('img, .ed-tex, .ed-chip, .ed-opq');
  function attrs(n) {
    let a = '';
    for (const at of n.attributes) if (!DROP.has(at.name) && !at.name.startsWith('data-ed') && !(at.name === 'class' && !at.value)) a += ` ${at.name}="${escAttr(at.value)}"`;
    if (n.localName === 'details' && n.dataset.open === '1') a += ' open';
    return a;
  }
  // the canonical way of writing a node: used for what is new, and to notice what changed
  function canon(n) {
    if (n.nodeType === 3) return escText(n.data);
    if (n.nodeType === 8) return `<!--${n.data}-->`;
    if (n.nodeType !== 1 || n.classList.contains('ed-ui')) return '';
    if (n._opq !== undefined) return n._opq;
    if (n.classList.contains('ed-tex')) return n.dataset.d === '1' ? `\\[${escText(n.dataset.tex)}\\]` : `\\(${escText(n.dataset.tex)}\\)`;
    if (n.classList.contains('ed-chip')) return `<!--${chipText(n)}-->`;
    const tag = n.localName, kids = () => [...n.childNodes].map(canon).join('');
    if (tag === 'br') return n.nextSibling ? '<br>' : '';                       // the browser's own filler at the end of a line
    if (tag === 'tbody' && !n.attributes.length && n._st === undefined) return kids();   // the browser adds it to tables; the sources do not write it
    if (tag === 'font' || (tag === 'span' && !n.className && n.hasAttribute('style'))) return kids();      // wrappers the browser adds while typing
    if (n.dataset.new && /^(p|li|h3)$/.test(tag) && empty(n)) return '';
    if (/^(p|h3)$/.test(tag) && empty(n) && n.querySelector('br') && (n._raw === undefined || /\S/.test(n._raw.replace(/<[^>]*>/g, '')))) return '';   // a paragraph emptied while editing
    const a = attrs(n);
    return VOIDS.has(tag) ? `<${tag}${a}>` : `<${tag}${a}>${kids()}</${tag}>`;
  }
  // text: the source's own spelling (entities and all) of whatever did not change at its start and end
  function encText(t) {
    const d = t.data; if (d === t._d0) return t._raw;
    if (!t._u) { t._u = t._raw.match(/&(?:#\d+|#x[0-9a-f]+|[a-z][a-z0-9]*);|[\s\S]/gi) || []; t._ud = t._u.map(decode); }
    const U = t._u, D = t._ud; let p = 0, pos = 0;
    while (p < U.length && d.startsWith(D[p], pos)) { pos += D[p].length; p++; }
    let q = U.length, end = d.length;
    while (q > p && end - D[q - 1].length >= pos && d.slice(end - D[q - 1].length, end) === D[q - 1]) { end -= D[q - 1].length; q--; }
    return U.slice(0, p).join('') + escText(d.slice(pos, end)) + U.slice(q).join('');
  }
  const isBlockEl = (k) => k.nodeType === 1 && (BLOCK.has(k.localName) && !k.classList.contains('ed-chip') || (k._opq !== undefined && k.localName === 'div'));
  // write a node back: untouched -> its own source text; changed -> its own tags around its children, each written the same way
  function out(n) {
    if (n.nodeType === 3) return n._raw !== undefined ? encText(n) : escText(n.data);
    if (n.nodeType !== 1 || n._st === undefined) {
      if (n.nodeType === 1 && n.classList.contains('ed-tex') && n._raw && n.dataset.tex === n._tex0 && n.dataset.d === n._dd0) return n._raw;
      if (n.nodeType === 1 && n._st === undefined && !n.classList.contains('ed-chip') && n._opq === undefined && !n.classList.contains('ed-tex') && !n.classList.contains('ed-ui') && n.childNodes.length) {
        // a new element can hold old pieces (a paragraph split in two, a step moved into a new list): those keep their text too
        const c = canon(n); if (!c) return c;
        const tag = n.localName; if (/^(font)$/.test(tag) || (tag === 'span' && !n.className && n.hasAttribute('style')) || (tag === 'tbody' && !n.attributes.length)) return kids(n);
        return `<${tag}${attrs(n)}>${kids(n)}</${tag}>`;
      }
      return canon(n);
    }
    if (canon(n) === n._c0) return n._raw;
    const tag = n.localName, a = attrs(n), st = a === n._a0 ? n._st : `<${tag}${a}>`;
    if (VOIDS.has(tag)) return st;
    return st + kids(n) + (n._et || `</${tag}>`);
  }
  // children; a new block right after another block goes on its own line, indented like its neighbours
  function kids(n) {
    let s = '', ws = null, prev = null;
    for (const k of n.childNodes) {
      const o = out(k); if (!o) continue;
      if (prev && isBlockEl(k) && isBlockEl(prev) && ws !== null && (k._st === undefined || prev._st === undefined)) s += ws;
      if (k.nodeType === 3 && !k.data.trim()) { if (k.data.includes('\n')) ws = k.data.slice(k.data.lastIndexOf('\n')); prev = null; }
      else prev = k.nodeType === 1 ? k : null;
      s += o;
    }
    return s;
  }

  // sims, videos, textbook boxes and notes are comments in the source; here they are rows with boxes to type in
  const KIND = { SIM: 'Sim or drill', VIDEO: 'Video', OPENSTAX: 'Textbook box (OpenStax section)', DRILL: 'Drill', FIG: 'Drawn figure', GAME: 'Game' };
  function chip(data) {
    const m = data.match(/^(SIM|VIDEO|OPENSTAX|DRILL|FIG|GAME):([\s\S]*)$/);
    const c = $('span', { class: 'ed-chip' + (m ? '' : ' note'), contenteditable: 'false' }); c._raw = data;
    if (!m) { c.append($('b', {}, 'Note (never shown to students)'), Object.assign($('span', { class: 'ed-note' }), { textContent: data.trim() })); return c; }
    c.dataset.kind = m[1]; c.append($('b', {}, KIND[m[1]]));
    const box = (v, ph, cls) => { const i = $('input', { placeholder: ph, class: cls || '' }); i.value = v; i._was = v; c.append(i); return i; };
    if (m[1] === 'VIDEO') { const [id, ...t] = m[2].split('|'); box(id === 'todo' ? '' : id, 'YouTube link (empty = “Video to come”)', 'id'); box(t.join('|'), 'Title shown above the video'); }
    else {
      const i = box(m[2], { SIM: 'sim name and options', OPENSTAX: 'section number, such as 3.4', DRILL: 'drill name', FIG: 'figure name', GAME: 'game name' }[m[1]]);
      if (m[1] === 'FIG' && C.figs) {        // a drawn figure: shown as it looks; its name is not changed here
        i.readOnly = true; i.hidden = true;
        const pv = $('span', { class: 'ed-figprev' }); c.append(pv);
        const tryAt = (bases) => bases.length && fetch(bases[0] + m[2].trim() + '.svg.html').then((r) => r.ok ? r.text() : Promise.reject()).then((t) => { pv.innerHTML = t; pv.querySelectorAll('[id]').forEach((x) => x.removeAttribute('id')); }).catch(() => tryAt(bases.slice(1)));
        tryAt([].concat(C.figs));       // the folders drawn figures may live in, in order
      }
    }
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
    if (!TEX) return;
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, { acceptNode: (t) => t.parentElement.closest('.ed-tex, .ed-chip, .ed-opq, .ed-ui') ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT });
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
    root.querySelectorAll('figure.ix, div.ix').forEach(lockIx);
    root.querySelectorAll('aside.dig').forEach(digUI);
    texify(root);
  }
  function lockIx(f) { f.contentEditable = 'false'; f.dataset.edKind = 'Interactive figure' + (f.dataset.ix ? ': ' + f.dataset.ix : ''); f.querySelectorAll('.ix-ask, .ix-fallback').forEach((p) => { p.contentEditable = 'true'; }); }
  function lockFigure(f) { f.contentEditable = 'false'; const c = f.querySelector('figcaption'); if (c) c.contentEditable = 'true'; }
  // a Dig deeper block: its title is a box at its top (the title is part of its tag in the source)
  function digUI(a) {
    if (a.querySelector(':scope > .ed-digt')) return;
    const t = $('span', { class: 'ed-ui ed-digt', contenteditable: 'false' }, '<b>Dig deeper</b>');
    if (a.dataset.edWas !== undefined) t.append($('span', { class: 'ed-digv' }, `<del>${plain(a.dataset.edWas)}</del> <ins>${plain(a.dataset.title || '')}</ins>`));
    else { const i = $('input', { class: 'ed-digin', placeholder: 'Title of the Dig deeper block' }); i.value = a.dataset.title || ''; t.append(i); }
    a.prepend(t);
  }

  // ---------- edit mode ----------
  let parts = null, qComment = null, qBox = null, metaC = null, metaBoxes = [], dirty = false, lastRange = null, bar, statusEl, warnEl, pop = null;
  let stack = [], at = 0, saved = '', snapT = 0, viewing = null, restored = null;      // undo: the page source after each change; 'saved' is what is on disk
  const sections = () => parts.filter((p) => p.nodeType === 1);
  const source = () => { if (qBox) syncQuestion(); syncMeta(); return parts.map(out).join(''); };
  function syncQuestion() {
    const q = [...qBox.childNodes].map(canon).join('').trim();
    if (qComment) { if (qComment._q !== q) { qComment.data = 'QUESTION:' + q; qComment._q = q; } }
    else if (q) { qComment = document.createComment('QUESTION:' + q); qComment._q = q; const at = parts.findIndex((p) => p.nodeType === 1); parts.splice(at, 0, qComment, document.createTextNode('\n')); }
  }
  // the title and the lede of a lab guide live in the note at the top of its source ("title: ..." and "lede: ..." lines)
  const metaLine = (key) => new RegExp('^([ \\t]*' + key + ':[ \\t]*)(.*)$', 'm');
  function loadMeta() {
    metaBoxes = []; metaC = C.meta ? parts.find((p) => p.nodeType === 8 && /^\s*title:/m.test(p.data)) : null;
    if (!metaC) return;
    for (const [key, sel] of [['title', 'header h1'], ['lede', 'header p.lede']]) {
      const el = document.querySelector(sel), m = metaC.data.match(metaLine(key)); if (!el || !m) continue;
      el.innerHTML = m[2]; el.contentEditable = viewing ? 'false' : 'true'; el.spellcheck = true; el.classList.add('ed-meta'); el._key = key;
      el._s0 = [...el.childNodes].map(canon).join(''); metaBoxes.push(el);
    }
  }
  function syncMeta() {
    for (const el of metaBoxes) {
      const s = [...el.childNodes].map(canon).join('');
      if (s !== el._s0) { el._s0 = s; metaC.data = metaC.data.replace(metaLine(el._key), (all, pre) => pre + s.replace(/\s*\n\s*/g, ' ').trim()); }
    }
  }
  // every change (typing, an equation, a picture, a removed row) lands here; a moment later the page is remembered for Undo
  function setDirty() { if (viewing) return; dirty = true; show(); clearTimeout(snapT); snapT = setTimeout(snap, 400); }
  function snap() {
    clearTimeout(snapT); snapT = 0; if (!parts || viewing) return;
    const s = source(); if (s !== stack[at]) { stack.length = at + 1; stack.push(s); at++; }
    dirty = s !== saved; show(); place();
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
  // a source, read and made ready to edit, off the page (load puts it on the page; roundtrip only writes it back)
  function ready(src) {
    gtEsc = src.includes('&gt;');
    const f = parse(src), ps = [...f.childNodes];
    for (const p of ps) if (p.nodeType === 1) prepare(p);
    remember(f);
    return ps;
  }
  // put a page source on the screen, ready to edit
  function load(src) {
    const ps = ready(src);
    if (parts) parts.forEach((p) => p.nodeType === 1 && p.remove()); else main.querySelectorAll(':scope > section').forEach((s) => s.remove());
    parts = ps; qComment = null; lastRange = null; setCur(null);
    const end = C.end ? main.querySelector(':scope > ' + C.end) : null;
    for (const p of parts) {
      if (p.nodeType === 8 && /^QUESTION:/.test(p.data)) { qComment = p; p._q = p.data.slice(9).trim(); }
      if (p.nodeType !== 1) continue;
      p.contentEditable = 'true'; p.spellcheck = true; main.insertBefore(p, end);
    }
    loadMeta();
    // the question at the top of the page
    qBox = null; if (!C.q) return;
    let bq = document.querySelector('p.' + C.q.cls); if (!bq) { bq = $('p', { class: C.q.cls }); const go = document.querySelector(C.q.before); go.parentNode.insertBefore(bq, go); }
    bq.innerHTML = '<b>The question</b> '; qBox = $('span', { contenteditable: 'true', class: 'ed-q', 'data-ph': 'One fundamental question this page helps answer' }); qBox.innerHTML = qComment ? qComment._q : ''; texify(qBox); bq.append(qBox);
  }
  // can this page be edited safely? It must come back exactly as it was when nothing is changed.
  function check(src) {
    try { const out_ = ready(src).map(out).join(''); if (out_ === src) return ''; let i = 0; while (out_[i] === src[i]) i++; return `it would not be written back exactly as it is (line ${lineOf(src, i)})`; }
    catch (e) { if (e instanceof Unreadable) return 'it has ' + e.message; throw e; }
  }

  async function enter() {
    const r = await api('source/' + NN);
    if (r.error) { sw.querySelector('input').checked = false; note(r.error + ' Ask Claude to write it first.'); return; }
    if (window.MathJax && MathJax.startup) await MathJax.startup.promise;
    const why = check(r.source);
    if (why) { sw.querySelector('input').checked = false; note(`This page cannot be edited here yet: ${why}. Nothing was changed. Tell Claude.`); return; }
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
    const skip = [...(C.math ? [] : ['eq']), ...(C.math && !C.supsub ? ['sup', 'sub'] : []), ...(C.calc === false || !C.math ? ['calc'] : []), ...(C.skip || [])];
    for (const [id, label, title] of BUTTONS.filter((b) => !skip.includes(b[0]))) bar.append(id === '|' ? $('i', { class: 'ed-sep' }) : $('button', { type: 'button', 'data-cmd': id, title }, label));
    statusEl = $('span', { class: 'ed-status' });
    bar.append($('span', { class: 'ed-grow' }), statusEl, $('button', { type: 'button', 'data-cmd': 'undo', title: 'Undo the last change (⌘Z)' }, '↶ Undo'), $('button', { type: 'button', 'data-cmd': 'redo', title: 'Redo (⇧⌘Z)' }, '↷ Redo'), $('button', { type: 'button', 'data-cmd': 'history', title: 'Earlier versions of this page, with what changed in each' }, 'History'), $('button', { type: 'button', 'data-cmd': 'discard', title: 'Throw away everything since the last save' }, 'Discard'), $('button', { type: 'button', 'data-cmd': 'save', class: 'ed-save', title: 'Save (⌘S)' }, 'Save'));
    warnEl = $('div', { class: 'ed-warn' }); warnEl.hidden = true;
    document.body.append(bar, warnEl); fitBar();
    bar.addEventListener('mousedown', (e) => { if (e.target.closest('button')) e.preventDefault(); });   // keep the cursor where it is
    bar.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) cmd(b.dataset.cmd); });
  }
  // the page starts below the bar, however many rows its buttons take (a phone: three or four)
  function fitBar() { const h = Math.max(bar ? bar.offsetHeight : 0, pbar ? pbar.offsetHeight : 0); if (h) document.documentElement.style.setProperty('--ed-bar-h', h + 'px'); }
  addEventListener('resize', fitBar);
  const file = Object.assign($('input', { type: 'file', accept: 'image/*' }), { hidden: true }); document.body.append(file);
  file.addEventListener('change', () => { if (file.files[0]) addFigure(file.files[0]); file.value = ''; });

  const inEdit = (n) => n && (n.nodeType === 1 ? n : n.parentElement) && (n.nodeType === 1 ? n : n.parentElement).closest('main > section, .ed-q, .ed-meta');
  document.addEventListener('selectionchange', () => {
    const s = getSelection(); if (!parts || viewing || !s.rangeCount || !inEdit(s.anchorNode)) return;
    lastRange = s.getRangeAt(0).cloneRange(); const b = blockOf(s.anchorNode); if (b) setCur(b);
  });
  function restore() { if (!lastRange) { const s = sections()[0]; lastRange = document.createRange(); lastRange.selectNodeContents(s); lastRange.collapse(false); } const s = getSelection(); s.removeAllRanges(); s.addRange(lastRange); return lastRange; }
  // the block the cursor is in, at the level where a new block can go after it
  function blockAt() {
    let n = restore().startContainer; n = n.nodeType === 1 ? n : n.parentElement;
    if (n.closest('.ed-q, .ed-meta')) return sections()[0].firstElementChild;
    while (n.parentElement && !n.parentElement.matches('main > section, details > div, aside.dig')) n = n.parentElement;
    return n;
  }
  function insertAfterBlock(node) { const b = blockAt(); if (b.matches('main > section')) b.append(node); else b.after(node); node.before(document.createTextNode('\n  ')); setDirty(); return node; }

  // ---------- moving and removing whole blocks: paragraphs, steps, folds, figures, anything kept whole ----------
  const MOV = 'p, li, ul, ol, aside, details, figure, table, h3, h4, dl, blockquote, div, .ed-chip';
  const NAMES = [['.ix', 'Interactive figure'], ['li', 'Step or list item'], ['p', 'Paragraph'], ['ul, ol', 'List'], ['aside.dig', 'Dig deeper block'], ['details', 'Fold'], ['figure', 'Figure'], ['table', 'Table'], ['h3, h4', 'Heading'], ['.ed-chip', 'Row'], ['.ed-opq', '']];
  function blockOf(n) {
    let e = n && (n.nodeType === 1 ? n : n.parentElement);
    while (e && !e.matches('main > section') && e !== document.body) {
      if (e.matches('.ed-ui, .ed-ui *')) return null;
      if (e.matches(MOV) && e.parentElement && !e.matches('.ed-opq *, .ed-chip *, .ed-figprev *, details > div, .ed-inl') && e.closest('main > section')) return e;
      e = e.parentElement;
    }
    return null;
  }
  let handle = null, cur = null;
  function setCur(b) {
    if (cur && cur !== b) delete cur.dataset.edCur;
    cur = b; if (!handle) { handle = $('div', { class: 'ed-handle' }); document.body.append(handle); handle.addEventListener('mousedown', (e) => e.preventDefault()); handle.addEventListener('click', (e) => { const x = e.target.closest('button'); if (x) block(x.dataset.h); }); }
    if (!b || viewing || !b.isConnected) { handle.hidden = true; return; }
    b.dataset.edCur = '1';
    const name = (NAMES.find(([s]) => b.matches(s)) || [, 'Block'])[1] || b.dataset.edKind || 'Block', outer = blockOf(b.parentElement);
    handle.innerHTML = `<button type="button" data-h="out" ${outer ? '' : 'disabled'} title="${outer ? 'Choose the larger block around it' : ''}">${plain(name)}${outer ? ' ▸' : ''}</button><button type="button" data-h="up" title="Move it up">↑</button><button type="button" data-h="down" title="Move it down">↓</button><button type="button" data-h="rm" title="Remove it (Undo brings it back)">Remove</button>`;
    handle.hidden = false; place();
  }
  function place() {
    if (!cur || !handle || handle.hidden) return;
    const r = cur.getBoundingClientRect(), w = handle.offsetWidth;
    handle.style.top = Math.max(0, r.top + scrollY - handle.offsetHeight - 2) + 'px';
    handle.style.left = Math.max(4, Math.min(innerWidth - w - 4, r.right + scrollX - w)) + 'px';
  }
  addEventListener('resize', place);
  const sib = (e, d) => { let s = d < 0 ? e.previousSibling : e.nextSibling; while (s && s.nodeType === 3 && !s.data.trim()) s = d < 0 ? s.previousSibling : s.nextSibling; return s && s.nodeType === 1 ? s : null; };
  function block(h) {
    if (!cur || viewing) return;
    if (h === 'out') return setCur(blockOf(cur.parentElement));
    if (h === 'rm') { const p = cur.previousSibling; if (p && p.nodeType === 3 && !p.data.trim()) p.remove(); cur.remove(); setCur(null); return setDirty(); }
    const other = sib(cur, h === 'up' ? -1 : 1);
    if (!other || other.matches('h2, summary, .ed-ui')) return note(h === 'up' ? 'It is already at the top.' : 'It is already at the bottom.');
    const m = document.createComment(''); cur.replaceWith(m); other.replaceWith(cur); m.replaceWith(other);      // the two swap places; the line breaks between them stay put
    setDirty(); place(); cur.scrollIntoView({ block: 'nearest' });
  }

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
    else if ((id === 'deeper' && C.dig === 'aside')) {        // the lab guides' form: an aside the build folds away
      const d = $('aside', { class: 'dig', 'data-title': 'Title' }, '<p>Text</p>'); digUI(d);
      insertAfterBlock(d); const i = d.querySelector('.ed-digin'); i.focus(); i.select();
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
  const plain = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
  const what = (v) => (v.what.startsWith(C.label + ': ') ? v.what.slice(C.label.length + 2) : v.what.replace(/^.{1,200}?: (?=(edited|restored) )/, '')).replace(/^./, (c) => c.toUpperCase());
  // split a page source into pieces that are compared whole: tags, notes, equations, blocks kept whole, words, spaces
  let OPQ = new Map();
  function pieces(s) {
    let T; try { T = tokens(s); } catch (e) { return s.match(/<!--[\s\S]*?-->|\\\([\s\S]*?\\\)|\\\[[\s\S]*?\\\]|<\/?[a-zA-Z][^>]*>|\s+|[^\s<\\]+|[<\\]/g) || []; }
    const P = [];
    for (const k of T) {
      if (k.t === 'text') P.push(...(k.raw.match(/\\\([\s\S]*?\\\)|\\\[[\s\S]*?\\\]|\s+|&#?\w+;|[\p{L}\p{N}_’'-]+|[^\s\\]|\\/gu) || []));      // words, with punctuation apart
      else { if (k.t === 'opaque') OPQ.set(k.raw, { kind: k.kind, inline: INLINE.has(k.tag) && !/\bix\b/.test(k.attrs.class || '') }); P.push(k.raw); }
    }
    return P;
  }
  // which pieces two versions share (longest common subsequence); returns 'e' (same), 'd' (taken out), 'i' (put in) for each
  function lcsOps(a, b) {
    const n = a.length, m = b.length;
    if (!n || !m || n * m > 3e7) return [...Array(n).fill('d'), ...Array(m).fill('i')];
    const W = m + 1, L = new Uint32Array((n + 1) * W);
    for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) L[i * W + j] = a[i] === b[j] ? L[(i + 1) * W + j + 1] + 1 : Math.max(L[(i + 1) * W + j], L[i * W + j + 1]);
    const ops = []; let i = 0, j = 0;
    while (i < n || j < m) {
      if (i < n && j < m && a[i] === b[j]) { ops.push('e'); i++; j++; }
      else if (j < m && (i === n || L[i * W + j + 1] >= L[(i + 1) * W + j])) { ops.push('i'); j++; }
      else { ops.push('d'); i++; }
    }
    return ops;
  }
  // line by line first (fast on long pages), then word by word inside the lines that changed
  function diff(A, B) {
    let p = 0, q = 0;
    while (p < A.length && p < B.length && A[p] === B[p]) p++;
    while (q < A.length - p && q < B.length - p && A[A.length - 1 - q] === B[B.length - 1 - q]) q++;
    const a = A.slice(p, A.length - q), b = B.slice(p, B.length - q);
    const lines = (T) => { const L = []; let c = []; for (const t of T) { c.push(t); if (!t.trim() && t.includes('\n')) { L.push(c); c = []; } } if (c.length) L.push(c); return L; };
    const la = lines(a), lb = lines(b), lo = lcsOps(la.map((l) => l.join('')), lb.map((l) => l.join('')));
    const ops = A.slice(0, p).map((t) => ['e', t]); let i = 0, j = 0, da = [], db = [];
    const hunk = () => { if (da.length || db.length) { let x = 0, y = 0; for (const o of lcsOps(da, db)) ops.push(o === 'e' ? (x++, ['e', db[y++]]) : o === 'd' ? ['d', da[x++]] : ['i', db[y++]]); } da = []; db = []; };
    for (const o of lo) {
      if (o === 'e') { hunk(); for (const t of lb[j]) ops.push(['e', t]); i++; j++; }
      else if (o === 'd') da.push(...la[i++]); else db.push(...lb[j++]);
    }
    hunk(); ops.push(...B.slice(B.length - q).map((t) => ['e', t]));
    // a lone space between two changes belongs to the change ("the cat" -> "a dog" reads as one change, not two)
    for (let k = 1; k < ops.length - 1; k++) if (ops[k][0] === 'e' && !ops[k][1].trim() && !ops[k][1].includes('\n') && ops[k - 1][0] !== 'e' && ops[k + 1][0] !== 'e') { ops.splice(k, 1, ['d', ops[k][1]], ['i', ops[k][1]]); k++; }
    return ops;
  }
  function redline(before, after) {
    OPQ = new Map();
    const ops = diff(pieces(before), pieces(after));
    const isTag = (t) => /^<\/?[a-zA-Z]/.test(t) && !OPQ.has(t), isNote = (t) => t.startsWith('<!--'), blank = (t) => !t.trim();
    let out = '', changes = 0, del = [], ins = [];
    const flush = () => {
      // a Dig deeper title changed: the new tag remembers the old title, and the title shows both
      const was = del.map((t) => /^<aside\b[^>]*\bdata-title="([^"]*)"/.exec(t)).find(Boolean);
      if (was) ins = ins.map((t) => /^<aside\b[^>]*\bdata-title="/.test(t) && !t.includes(`data-title="${was[1]}"`) ? (changes++, t.replace(/^<aside\b/, `<aside data-ed-was="${was[1]}"`)) : t);
      if (del.length) {                                             // what was taken out: shown struck through, tags dropped
        const words = del.filter((t) => !isTag(t) && !/^<!--QUESTION:/.test(t)), block = del.some(isTag);
        let text = '';
        for (const t of words) {
          if (OPQ.has(t)) { const o = OPQ.get(t); if (text.trim()) { out += `<del${block ? ' class="ed-blk"' : ''}>${text.trim()}</del>`; changes++; } text = ''; out += `<del class="${o.inline ? '' : 'ed-blk '}ed-gone">${o.kind} removed</del>`; changes++; }
          else text += blank(t) ? ' ' : t;
        }
        if (text.trim()) { out += `<del${block || words.some(isNote) ? ' class="ed-blk"' : ''}>${text.trim()}</del>`; changes++; }
        del = [];
      }
      if (ins.length) {                                             // what was put in: marked, with its tags kept so the page is still well formed
        let run = '';
        const end = () => { if (run.trim()) { out += `<ins>${run}</ins>`; changes++; } else out += run; run = ''; };
        for (const t of ins) {
          if (OPQ.has(t)) { end(); out += `<ins${OPQ.get(t).inline ? '' : ' class="ed-blk"'}>${t}</ins>`; changes++; }
          else if (isTag(t)) { end(); out += t; } else if (/^<!--QUESTION:/.test(t)) { end(); out += t; changes++; } else if (isNote(t)) { end(); out += `<ins class="ed-blk">${t}</ins>`; changes++; } else run += t;
        }
        end(); ins = [];
      }
    };
    for (const [o, t] of ops) { if (o === 'e') { flush(); out += t; } else (o === 'd' ? del : ins).push(t); }
    flush();
    return { html: out, changes };
  }
  // the note at the top of a lab guide (title, lede) is compared on its own, and shown in the page's own header
  const splitMeta = (s) => { const m = C.meta && s.match(/^\s*<!--([\s\S]*?)-->/); return m && /^\s*title:/m.test(m[1]) ? [m[0], s.slice(m[0].length)] : ['', s]; };
  const metaOf = (s, key) => ((splitMeta(s)[0].match(metaLine(key)) || [])[2] || '');

  // the version before Seth's run of saves that includes version i: the newest older version someone else made
  const baseOf = (vs, i) => { if (i < 0) return -1; let j = i; while (j < vs.length && vs[j].who === 'You') j++; return j > i && j < vs.length ? j : -1; };
  async function openHistory() {
    if (snapT) snap();
    const r = await api('history/' + NN), vs = r.versions || [];
    const b0 = baseOf(vs, 0);
    const top = (dirty ? `<button type="button" class="ed-ver ed-now" data-a="unsaved"><b>Your unsaved changes</b><span>What you have changed since the last save, marked</span></button>` : '')
      + (b0 > 1 ? `<button type="button" class="ed-ver ed-now" data-a="all"><b>All your changes since ${when(vs[b0].when)}</b><span>Every save of yours since ${plain(vs[b0].who)}’s version, marked together</span></button>` : '');
    const rows = vs.map((v, i) => `<button type="button" class="ed-ver" data-a="v${i}"><b>${when(v.when)}${i === 0 ? ' · the saved page now' : ''}</b><span>${plain(v.who)}: ${plain(what(v))}${v.uploaded ? '' : ' · not uploaded to GitHub yet'}</span></button>`).join('');
    openPop(bar.querySelector('[data-cmd=history]').getBoundingClientRect(), `<b>History of ${plain(C.label)}</b><div class="ed-vers">${top}${rows || '<p class="ed-hint">No versions yet.</p>'}</div><p class="ed-hint">Choose a version to see the page as it was then, with what changed marked: <del>taken out</del> <ins>put in</ins>. Nothing is replaced unless you choose Restore.</p>`, (a) => {
      if (a === 'unsaved') view(vs, -1, 'save'); else if (a === 'all') view(vs, 0, 'all'); else if (/^v\d+$/.test(a)) view(vs, +a.slice(1), 'save');
    });
    pop.style.position = 'fixed'; pop.style.top = bar.offsetHeight + 6 + 'px'; pop.style.left = ''; pop.style.right = '12px';
  }
  // look at one version: the page as it was, read-only, with that save's changes (or all of Seth's since the version before them) marked
  let pbar = null;
  async function view(vs, i, mode) {
    if (!viewing && snapT) snap();
    let x;
    if (i < 0) x = { source: stack[at], before: saved };
    else { x = await api('version/' + NN + '/' + vs[i].id); if (x.error) return show(x.error); }
    const j = baseOf(vs, i);
    if (mode === 'all' && j >= 0) { const y = await api('version/' + NN + '/' + vs[j].id); if (y.error) return show(y.error); x.before = y.source; }
    else mode = 'save';
    const [mb, bb] = splitMeta(x.before || ''), [ma, ba] = splitMeta(x.source);
    let d; try { d = x.before ? redline(bb, ba) : { html: ba, changes: 0 }; d.html = ma + d.html; } catch (e) { return show('That version could not be shown.'); }
    const yy = scrollY; viewing = { vs, i, mode, source: x.source }; document.querySelectorAll('.ed-toast').forEach((n) => n.remove());
    try { load(d.html); } catch (e) { viewing = null; load(stack[at]); return show('That version could not be shown.'); }
    parts.forEach((p) => { if (p.nodeType === 1) p.contentEditable = 'false'; }); if (qBox) qBox.contentEditable = 'false';
    for (const el of metaBoxes) {               // the title and lede, marked too
      el.contentEditable = 'false'; const A = metaOf(x.before || '', el._key), B = metaOf(x.source, el._key);
      if (x.before && A !== B) { const r = redline(A, B); el.innerHTML = r.html; d.changes += r.changes; }
    }
    document.querySelectorAll('.ed-chip input, .ed-chip .ed-x, .ed-digin').forEach((e) => { e.disabled = true; });
    setCur(null);
    if (!pbar) { pbar = $('div', { class: 'ed-bar ed-pbar' }); document.body.append(pbar); pbar.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; const c = b.dataset.c; if (c === 'older') view(viewing.vs, viewing.i + 1, 'save'); else if (c === 'newer') view(viewing.vs, viewing.i - 1, 'save'); else if (c === 'all' || c === 'save') view(viewing.vs, viewing.i, c); else if (c === 'back') leave(); else if (c === 'restore') restore_(); }); }
    const v = vs[i], since = j >= 0 ? `since ${when(vs[j].when)}` : '';
    const head = i < 0 ? '<b>Your unsaved changes</b>' : `<b>${when(v.when)}</b> · ${plain(v.who)}: ${plain(what(v))}`;
    const sub = !x.before ? 'This is the first version of the page.' : !d.changes ? 'Only spacing changed.' : `${d.changes} change${d.changes > 1 ? 's' : ''} ${i < 0 ? 'since the last save' : mode === 'all' ? `in all your saves ${since}, before your edits` : 'in this save'}: <ins>put in</ins> <del>taken out</del>`;
    const toggle = i >= 0 && j > i + 1 ? `<button type="button" data-c="${mode === 'all' ? 'save' : 'all'}" title="${mode === 'all' ? 'Mark only what this one save changed' : `Mark everything your saves changed since the version of ${plain(vs[j].when ? when(vs[j].when) : '')}, before your edits`}">${mode === 'all' ? 'Only this save' : 'All your changes'}</button>` : '';
    pbar.innerHTML = `<span class="ed-vlabel"><span>${head}</span><small>${sub}</small></span><span class="ed-grow"></span>${toggle}`
      + (i < 0 ? '' : `<button type="button" data-c="older" ${i >= vs.length - 1 ? 'disabled' : ''} title="The version before this one">← Older</button><button type="button" data-c="newer" ${i === 0 ? 'disabled' : ''} title="The version after this one">Newer →</button>`
      + `<button type="button" data-c="restore" title="Put the page back the way it was in this version. You can still Undo, and nothing is saved until you press Save.">Restore this version</button>`) + `<button type="button" data-c="back" class="ed-save">Back to editing</button>`;
    document.body.classList.add('ed-viewing'); fitBar();
    const first = document.querySelector('main ins, main del, .ed-meta ins, .ed-meta del'); if (first) first.scrollIntoView({ block: 'center' }); else scrollTo(0, yy);
  }
  function leave() { if (!viewing) return; viewing = null; document.body.classList.remove('ed-viewing'); if (pbar) { pbar.remove(); pbar = null; } fitBar(); const y = scrollY; load(stack[at]); scrollTo(0, y); setTimeout(() => scrollTo(0, y), 120); show(); }
  function restore_() {
    const v = viewing.vs[viewing.i], src = viewing.source; leave();
    const y = scrollY; load(src); snap(); restored = { src: stack[at], label: new Date(v.when * 1000).toLocaleString([], { month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' }) }; scrollTo(0, y); setTimeout(() => scrollTo(0, y), 120);
    show(dirty ? `The page is now as it was on ${when(v.when)}. Press Save to keep it (a new version: nothing is lost), or Undo to go back.` : 'That version is the same as the saved page.');
  }
  // what a save changed, in words, for the history: the headings of the parts that differ
  function summary(before, after) {
    if (restored && restored.src === after) return `${C.label}: restored the version from ${restored.label}`;
    const cut = (s) => { const o = {}; s.replace(/<section id="([^"]+)">\s*<h2>([\s\S]*?)<\/h2>[\s\S]*?<\/section>/g, (all, id, h) => { o[id] = [h.replace(/<[^>]+>|\\[()]/g, '').trim(), all]; }); return o; };
    const A = cut(before), B = cut(after), names = [];
    if ((before.match(/<!--QUESTION:[\s\S]*?-->/) || [''])[0] !== (after.match(/<!--QUESTION:[\s\S]*?-->/) || [''])[0]) names.push('the question at the top');
    if (splitMeta(before)[0] !== splitMeta(after)[0]) names.push('the title and summary at the top');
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
    if ((C.skip || []).includes('fig')) return note('Pictures cannot be added to this page here yet.');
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
    const x = e.target.closest('.ed-x'); if (x) { x.closest('.ed-chip').remove(); setCur(null); return setDirty(); }
    const bl = blockOf(e.target); if (bl && e.target.closest('.ed-opq, .ed-chip, figure')) setCur(bl);
    if (e.target.closest('.ed-opq')) e.preventDefault();
    const im = e.target.closest('figure.fig img'); if (im) return openFig(im.closest('figure'));
    if (e.target.closest('summary') && e.detail) e.preventDefault();          // folds stay open while editing
    if (e.target.closest('a') && !e.metaKey) e.preventDefault();              // a click edits a link; ⌘-click follows it
  });
  document.addEventListener('click', (e) => { const t = e.target.closest('.ed-q .ed-tex'); if (t && parts && !viewing) openTex(t); });
  document.addEventListener('input', (e) => {
    if (!parts || viewing) return;
    const di = e.target.closest && e.target.closest('.ed-digin'); if (di) di.closest('aside').setAttribute('data-title', di.value);
    if (inEdit(e.target) || e.target.closest('.ed-chip')) setDirty();
  });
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
    if (!parts || viewing) return;
    if (e.key === 'Enter' && e.target.closest && e.target.closest('.ed-meta')) { e.preventDefault(); return; }      // a title or lede is one line
    if (!(e.metaKey || e.ctrlKey)) return;
    if (e.key === 's') { e.preventDefault(); save(); }
    else if (e.key.toLowerCase() === 'z' && !e.target.closest('.ed-chip input, .ed-url, .ed-alt, .ed-latex, .ed-digin')) { e.preventDefault(); step(e.shiftKey ? 1 : -1); }   // our own undo: it also covers equations, pictures and boxes
  }, true);
  addEventListener('beforeunload', (e) => { if (dirty) { e.preventDefault(); e.returnValue = ''; } });

  function toast(text) { document.querySelectorAll('.ed-toast').forEach((n) => n.remove()); const n = $('div', { class: 'ed-toast' }); n.textContent = text; document.body.append(n); setTimeout(() => n.remove(), Math.min(30000, 6000 + 60 * text.length)); }
  function note(text) { if (bar) show(text); else toast(text); }
  async function save() {
    if (viewing) return;
    if (pop) { const f = pop._act; f('ok'); closePop(); }
    sections().forEach(texify); if (qBox) texify(qBox); snap();
    const src = stack[at]; show('Saving…');
    let r; try { r = await api('save/' + NN, { source: src, base: saved, summary: summary(saved, src) }); } catch (e) { r = { error: 'Not saved: the editing program on this Mac is not running.' }; }
    if (r.error) { show(r.error); return; }
    if (r.merged) {           // the page had changed on disk meanwhile (Claude, another window): both sets of changes were kept
      const y = scrollY; load(r.merged); stack = [source()]; at = 0; saved = r.merged; scrollTo(0, y);
    } else saved = src;
    snap(); show((r.changed ? 'Saved ' : 'Nothing to save ') + new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }));
    if (r.merged) toast('Saved. This page had also been changed elsewhere while you were editing (by Claude, or in another window); those changes were in other places, so both theirs and yours are kept.' + (r.note ? ' ' + r.note : ''));
    else if (r.note) toast(r.note); else if (!r.uploaded) toast('Saved on this Mac, but it could not be uploaded to GitHub (no internet?). It will go up with your next save.');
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
  // for checking: does every page come back exactly as it was when nothing is edited? ('same', or why not)
  window.__hwEdit = { source: () => source(), save: () => save(), roundtrip: async (nn) => { const r = await api('source/' + (nn || NN)); if (r.error) return 'none'; return check(r.source) || 'same'; } };
})();
