// The "Watch it" version of the lunar-day figure. moonrise_figs.py puts this in mr_lunarday_watch.svg.html, with the geometry (LD) of
// the still figure. Everything is a function of the turn: the degrees the Earth has turned, from 0 to 360 + LD.step.
(function () {
  var LD = /*LD*/{}, D = Math.PI / 180, END = 360 + LD.step;
  // the parts of a run, in seconds: the full turn, a pause to look, the bit more
  var TURN = 8, HOLD = 2.6, MORE = 3, RUN = TURN + HOLD + MORE;
  function ease(x) { return (1 - Math.cos(Math.PI * x)) / 2; }
  function unease(y) { return Math.acos(1 - 2 * y) / Math.PI; }
  function turnAt(t) { return t < TURN ? 360 * ease(Math.max(0, t) / TURN) : t < TURN + HOLD ? 360 : 360 + LD.step * ease(Math.min(1, (t - TURN - HOLD) / MORE)); }
  function timeAt(turn) { return turn <= 360 ? TURN * unease(turn / 360) : TURN + HOLD + MORE * unease((turn - 360) / LD.step); }
  // screen angles in degrees, counterclockwise from the right
  function person(turn) { return LD.a1 + turn; }
  function moon(turn) { return LD.a1 + LD.step * turn / END; }
  // the real averages: 24 h for the full turn, 50 min for the rest (50 only at the very end); rounded, because the drawing is not a measurement
  function clock(turn) {
    if (turn < 7.5) return '0 h';
    if (turn <= 360) return 'about ' + Math.round(turn / 15) + ' h';
    var m = Math.floor(5 * (turn - 360) / LD.step + 1e-9) * 10; return 'about 24 h' + (m ? ' ' + m + ' min' : '');
  }
  function place(r, a) { return [LD.cx + r * Math.cos(a * D), LD.cy - r * Math.sin(a * D)]; }
  // the spiral arrow after a turn of t degrees
  function spiral(t) { return place(LD.r0 + (LD.r1 - LD.r0) * t / END, LD.a1 + t); }
  function line(from, to) {
    var n = Math.max(1, Math.ceil((to - from) / 3)), s = '';
    for (var i = 0; i <= n; i++) { var q = spiral(from + (to - from) * i / n); s += (i ? ' L' : 'M') + q[0].toFixed(1) + ',' + q[1].toFixed(1); }
    return s;
  }
  function moment(turn) { return turn >= END ? 2 : turn >= 360 ? 1 : 0; }
  if (typeof document === 'undefined') { globalThis.lunarDay = { LD: LD, END: END, RUN: RUN, turnAt: turnAt, timeAt: timeAt, person: person, moon: moon, clock: clock, spiral: spiral, moment: moment }; return; }

  var box = document.currentScript.closest('.ld'), fig = box.closest('figure');
  var q = function (s) { return box.querySelector(s); }, show = q('.ld-show'), svg = q('svg'), play = q('.ld-play'), again = q('.ld-again');
  var range = q('.ld-range'), say = q('.ld-say'), time = q('.ld-time'), steps = q('.ld-steps'), part = {};
  box.querySelectorAll('[data-p]').forEach(function (e) { part[e.dataset.p] = e; });
  var SAY = ['Start: the Moon is overhead. Then the Earth turns, and the Moon moves the same way along its orbit.',
    'One full turn: the person is back where they started, but the Moon has moved on. The Earth must turn a bit more.',
    'The Moon is overhead again: 1 lunar day later.'];
  var still = matchMedia('(prefers-reduced-motion: reduce)'), turn = 0, t = 0, last = 0, frame = 0, said = -1;
  function ramp(a, b, x) { return Math.max(0, Math.min(1, (x - a) / (b - a))); }
  function fade(name, v) { part[name].setAttribute('opacity', v.toFixed(2)); }

  function draw(v) {
    turn = v;
    var m = place(LD.R, moon(v)), done = ramp(END - 3, END, v);
    part.spin.setAttribute('transform', 'rotate(' + (-v).toFixed(2) + ' ' + LD.cx + ' ' + LD.cy + ')');
    part.moon.setAttribute('transform', 'translate(' + m[0].toFixed(1) + ',' + m[1].toFixed(1) + ')');
    // the sight line: full when the Moon is overhead; afterwards today's stays, faint, to compare with
    fade('sight1', 1 - 0.65 * ramp(0, 12, v)); fade('sight2', done);
    fade('now', ramp(150, 200, v) * (1 - done)); fade('later', done);
    fade('earthname', 1 - 0.9 * ramp(150, 170, v) * (1 - ramp(206, 226, v)));       // the person walks past this word
    part.turn.setAttribute('d', v > 4 ? line(3.4, Math.min(v, 360)) : ''); fade('full', ramp(300, 350, v));
    // the bit more: the line stops short of the tip of its head, as in the still figure
    var more = v > 361, tip = Math.min(v, END - 1.1), a = spiral(tip - 2), b = spiral(tip);
    part.extra.setAttribute('d', more ? line(360, Math.max(360.1, tip - 2.1)) : ''); fade('head', ramp(361, 364, v)); fade('more', ramp(364, 372, v));
    part.head.setAttribute('transform', 'translate(' + b[0].toFixed(1) + ',' + b[1].toFixed(1) + ') rotate(' + (Math.atan2(b[1] - a[1], b[0] - a[0]) / D).toFixed(1) + ')');
    time.textContent = clock(v); range.setAttribute('aria-valuetext', clock(v)); range.style.setProperty('--p', 100 * v / END + '%');
    if (moment(v) !== said) { said = moment(v); say.textContent = SAY[said]; }
  }
  function open() {
    if (!show.hidden) return;
    show.hidden = q('.ld-note').hidden = false; fig.classList.add('ld-on'); fit(); buttons();
  }
  function fit() {
    if (show.hidden) return;
    var small = show.clientWidth < 560; box.classList.toggle('ld-small', small);
    svg.setAttribute('viewBox', small ? '70 0 570 412' : '0 0 ' + LD.W + ' ' + LD.H);
  }
  function buttons() {
    play.hidden = still.matches; again.hidden = still.matches || show.hidden; steps.hidden = !still.matches; play.textContent = frame ? 'Pause' : 'Watch it';
  }
  function stop() { cancelAnimationFrame(frame); frame = 0; buttons(); }
  function tick(now) {
    t += Math.min(0.1, (now - last) / 1000); last = now; draw(turnAt(t)); range.value = turn;
    if (t >= RUN) stop(); else frame = requestAnimationFrame(tick);
  }
  function run(from) { open(); cancelAnimationFrame(frame); t = from; last = performance.now(); draw(turnAt(t)); frame = requestAnimationFrame(tick); buttons(); }
  // t is kept while paused by the button (so the pause in the middle goes on where it was); the slider sets it from the turn
  play.addEventListener('click', function () { if (frame) stop(); else run(t >= RUN ? 0 : t); });
  again.addEventListener('click', function () { run(0); });
  range.addEventListener('input', function () { stop(); draw(+range.value); t = turn >= END ? RUN : timeAt(turn); });
  steps.querySelectorAll('button').forEach(function (b, i) { b.addEventListener('click', function () { open(); draw([0, 360, END][i]); range.value = turn; t = turn >= END ? RUN : timeAt(turn); }); });
  still.addEventListener('change', stop);
  new ResizeObserver(fit).observe(show);
  range.max = END; draw(0); buttons(); box.hidden = false;
})();
