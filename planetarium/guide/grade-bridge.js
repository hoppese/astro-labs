/* guide/grade-bridge.js: the page side of the thin SCORM shell (intro-physics-i/shell/). A page that is graded in
   Moodle loads this plain script; Moodle shows the page inside a tiny SCORM package (the "shell"), and this script
   passes the page's score and saved work to that shell, which hands them to Moodle.

     GradeBridge.embedded        true when the page is inside a frame of an allowed site (Moodle, or localhost for testing)
     GradeBridge.start({ onInit(state, score), onSaved(), onSaveFailed(reason, why) })
                                 onInit gets the saved state (a string, or null the first time) and the score so far
                                 ({raw, max: 100} or null)
     GradeBridge.save({ raw, max, state, done })   -> true if it was sent; state must be a string (JSON is fine),
                                 at most 4095 characters; done: every question finished
   The page's height is reported to the shell by itself, so the shell's frame has no inner scrollbar.
   Opened on its own (not in a frame), nothing is sent anywhere: embedded is false and save() returns false.
   Messages go only to an allowed origin; messages are read only from the parent window of an allowed origin. */
(function (root) {
  'use strict';
  var EXACT = ['https://moodle.earlham.edu'];
  var LOCAL = /^http:\/\/(localhost|127\.0\.0\.1)(:\d{1,5})?$/;
  function allowed(origin) { return typeof origin === 'string' && (EXACT.indexOf(origin) >= 0 || LOCAL.test(origin)); }

  /** The origin of the frame around this page, if the browser says (Chrome and Safari: ancestorOrigins; all: the
   *  referrer, which the shell sends as its origin). */
  function parentOrigin(win, doc) {
    try { if (win.location.ancestorOrigins && win.location.ancestorOrigins.length) return win.location.ancestorOrigins[0]; } catch (e) { /* */ }
    try { if (doc.referrer) return new URL(doc.referrer).origin; } catch (e) { /* */ }
    return '';
  }

  function make(win, doc) {
    var framed = false;
    try { framed = win.parent && win.parent !== win; } catch (e) { framed = true; }
    var guess = framed ? parentOrigin(win, doc) : '';
    // where messages may go: the parent's origin if it is allowed; if the browser does not say, Moodle's own
    // (postMessage drops the message unless the parent really is that origin)
    var targets = !framed ? [] : guess ? (allowed(guess) ? [guess] : []) : EXACT.slice();
    var shellOrigin = '';     // known for certain once the shell has answered
    var hooks = {}, started = false, lastH = 0, raf = 0;

    function send(msg) {
      var to = shellOrigin ? [shellOrigin] : targets;
      for (var i = 0; i < to.length; i++) { try { win.parent.postMessage(msg, to[i]); } catch (e) { /* */ } }
      return to.length > 0;
    }
    function height() {
      var de = doc.documentElement, b = doc.body;
      var h = Math.max(de ? de.getBoundingClientRect().height : 0, b ? b.getBoundingClientRect().height : 0);
      return Math.ceil(h);
    }
    function reportHeight() {
      raf = 0;
      var h = height();
      if (h && Math.abs(h - lastH) >= 1) { lastH = h; send({ type: 'height', px: h }); }
    }
    function soon() { if (!raf) raf = (win.requestAnimationFrame || function (f) { return setTimeout(f, 16); })(reportHeight); }

    function onMessage(e) {
      if (e.source !== win.parent || !allowed(e.origin)) return;
      if (shellOrigin && e.origin !== shellOrigin) return;
      var d = e.data;
      if (!d || typeof d !== 'object') return;
      if (d.type === 'init') {
        shellOrigin = e.origin; api.connected = true;
        if (hooks.onInit) hooks.onInit(typeof d.state === 'string' ? d.state : null, d.score || null);
        lastH = 0; soon();
      } else if (d.type === 'saved') { if (hooks.onSaved) hooks.onSaved(); }
      else if (d.type === 'save-failed') { if (hooks.onSaveFailed) hooks.onSaveFailed(String(d.reason || ''), String(d.why || '')); }
    }

    // Inside Moodle the site's own top band is clutter: pages hide it with html.in-moodle (see guide.css)
    if (targets.length > 0) document.documentElement.classList.add('in-moodle');

    var api = {
      embedded: targets.length > 0,
      connected: false,          // true once the shell has answered (Moodle's saved work has arrived)
      allowed: allowed,
      start: function (h) {
        hooks = h || {};
        if (started || !api.embedded) return api.embedded;
        started = true;
        win.addEventListener('message', onMessage);
        send({ type: 'ready' });
        if (typeof win.ResizeObserver === 'function') {
          var ro = new win.ResizeObserver(soon);
          ro.observe(doc.documentElement); if (doc.body) ro.observe(doc.body);
        } else { win.addEventListener('resize', soon); setInterval(soon, 1000); }
        win.addEventListener('load', soon);
        soon();
        return true;
      },
      save: function (s) {
        if (!api.embedded || !api.connected || !s) return false;
        return send({ type: 'save', score: { raw: Number(s.raw), max: Number(s.max) }, state: String(s.state == null ? '' : s.state), done: s.done === true });
      },
    };
    return api;
  }

  if (typeof module === 'object' && module.exports) module.exports = { make: make, allowed: allowed, parentOrigin: parentOrigin };
  if (root && root.document) root.GradeBridge = make(root, root.document);
})(typeof window !== 'undefined' ? window : this);
