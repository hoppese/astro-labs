// observe/nightui.js: the "Night" tab: a night left to itself. The student chooses a night, reads its forecast and the altitude chart, works through the checklist, presses
// "Start and leave it" and finds a report in the morning. Everything that can happen, and why, is imaging/night.js; the job is the Plan tab's.
// The whole night is worked out the moment the student leaves (runNight), then played back while the planetarium's clock runs to morning in PLAY_S seconds.
// Its frames are descriptions like all others in Observe, so they open, calibrate and stack like all others.
// The page shows facts (the forecast, the curve, the Moon's distance, the room on the disk). It never says what will go wrong: that is the student's to see.
import { state } from '../state.js';
import { setRate, setTime } from '../clock.js';
import { esc, toast, download } from '../xui.js';
import { wallParts, wallToMs, fmtClock } from '../timeutil.js';
import { NIGHTS, MAX_NIGHT, NIGHT_DEFAULTS, CHECKS, MORNING, RULES, runNight, reportOf, logText, poseAt, apart, fluxOf, nightFrom } from '../imaging/night.js';
import { SITES, FILTERS, siteById, telescopeById, filterById, nightRule } from '../imaging/sites.js';
import { realForecast, CREDIT } from './weather.js';
import { dso } from '../catalog.js';
import { vecOf } from '../imaging/plan.js';
import { MODEL, cameraBasis } from './model.js';
import { moonFrom, nightAt, noonAt, todayAt, eveningOf } from './nightsky.js';
import { cameraById, optics } from './equipment.js';
import { planSeries } from './series.js';
import { createPlanMount } from './planmount.js';

const PLAY_S = 24, HOUR = 3600e3, D2R = Math.PI / 180, GRAVE = ['', 'frames', 'risk', 'grave'];
const lookGood = (c) => `<div class="obn-lg"><b>Look at</b> ${esc(c.look)}<br><b>Good:</b> ${esc(c.good)}</div>`;
const onOff = (key, words) => `<button type="button" class="btn ob-small" data-on="${key}" aria-pressed="false">${words}</button>`;
const CONTROLS = {
  rain: onOff('watch', 'Weather watch'),
  clouds: `<label class="obn-t">Start <input type="time" class="field" id="obnStart" title="Empty: at once"></label><label class="obn-t">Stop <input type="time" class="field" id="obnStop" title="Empty: when the job is done"></label>`,
  height: onOff('limits', 'Mount limits'),
  flip: `<select class="field" id="obnFlip" aria-label="Meridian flip"><option value="none">No flip planned</option><option value="auto">Flip when it is needed</option></select>${onOff('recenter', 'Center again')}${onOff('recalibrate', 'Recalibrate guiding')}`,
  camera: `<select class="field" id="obnCool" aria-label="Cooler"><option value="off">Cooler off</option><option value="on">Cooler on, start at once</option><option value="wait">Cooler on, wait until steady</option></select>`,
  focus: `<select class="field" id="obnFocus" aria-label="Focus"><option value="never">No focus run</option><option value="start">Once, at the start</option><option value="panel">At each panel</option><option value="frames">Every so many lights</option></select><label class="obn-t" id="obnEveryL">every <input class="field" id="obnEvery" inputmode="numeric" autocomplete="off"></label>`,
  field: `<span id="obnField"></span>`,
  filter: `<div class="obn-chips" role="group" aria-label="Filters the plan uses">${FILTERS.map((f) => `<button type="button" class="btn ob-small" data-filter="${f.id}" aria-pressed="false" title="${esc(f.title)}">${f.label}</button>`).join('')}</div><span id="obnWheel"></span>`,
  dew: onOff('dewHeater', 'Dew heater'),
  disk: `<span id="obnDisk"></span><button type="button" class="btn ob-small" id="obnRoom" title="Deletes old test frames">Make room</button>`,
  cal: `<button type="button" class="btn ob-small" id="obnToPlan">Open the Plan tab</button><span id="obnCal"></span>`,
  end: `<select class="field" id="obnEnd" aria-label="End of the night"><option value="no">Nothing set</option><option value="yes">Park and close</option></select>`,
};
const item = (c, i, group) => `<div class="obn-ck" id="obnCk-${c.id}"><label class="check"><input type="checkbox" data-tick="${group}:${c.id}"> <b>${i + 1}. ${esc(c.title)}</b></label>${lookGood(c)}${group === 'pre' && CONTROLS[c.id] ? `<div class="obn-ctl">${CONTROLS[c.id]}</div>` : ''}</div>`;
export const nightHtml = `
  <label class="ob-row obn-pick"><span class="obn-w">Observatory</span><select class="field" id="obnSite">${SITES.map((s) => `<option value="${s.id}">${esc(s.name)}, ${esc(s.region)}</option>`).join('')}</select></label>
  <label class="ob-row obn-pick"><span class="obn-w">Telescope</span><select class="field" id="obnTel"></select></label>
  <div class="obn-facts ob-muted" id="obnTelF"></div>
  <div class="ob-row obn-pick"><span class="obn-w">Night</span><select class="field" id="obnPick" aria-label="Night"><option value="">Choose a night</option><option value="real">Tonight, real forecast</option><option value="clear" hidden>Tonight, clear</option>${NIGHTS.map((n) => `<option value="${n.no}">${n.no}. ${esc(n.name)}</option>`).join('')}<option value="other">Another night</option></select>
    <label class="obn-t" title="The same number is the same night for everybody">Number <input class="field" id="obnNo" inputmode="numeric" autocomplete="off"></label></div>
  <div id="obnNone" class="ob-muted">Choose a night to leave the telescope running until morning. Everybody who chooses the same number gets the same night.</div>
  <div id="obnSays" class="obn-facts" aria-live="polite" hidden></div>
  <div id="obnPre" hidden>
    <div id="obnFacts" class="obn-facts" aria-live="polite"></div>
    <div class="ob-row"><button type="button" class="btn ob-small" id="obnPlan">Change the job</button><button type="button" class="btn ob-small" id="obnSheetB">Charts</button></div>
    <div id="obnHere"></div>
    <div class="obf-h">Before you leave: tick what you have checked</div>
    ${CHECKS.map((c, i) => item(c, i, 'pre')).join('')}
    <details class="ob-dig"><summary>Dig deeper: why these checks</summary>${CHECKS.map((c) => `<p><b>${esc(c.title)}.</b> ${esc(c.more)}</p>`).join('')}<p><b>The real Earlham observatory</b> has no rain sensor and no motor on its roof that a computer can use. There, a person closes up before the rain. Weather watch and Park and close exist only here.</p></details>
  </div>
  <div id="obnRun" class="obn-facts" hidden></div>
  <div id="obnPost" hidden>
    <div class="obn-facts" id="obnSaid"></div>
    <div class="ob-row"><button type="button" class="btn ob-small" id="obnSheetB2">Morning report</button></div>
    <div id="obnHere2"></div>
    <div class="obf-h">In the morning</div>${MORNING.map((c, i) => item(c, i, 'post')).join('')}
  </div>`;
/** The foot of the panel on the Night tab. */
export const nightFoot = `<div id="obnFoot" class="ob-row obn-foot" hidden><button type="button" class="btn primary" id="obnGo">Start and leave it</button><button type="button" class="btn" id="obnSkip">Skip to morning</button><button type="button" class="btn primary" id="obnAgain">Same night, new plan</button></div>`;

const dur = (s) => { const m = Math.round(s / 60); return m < 60 ? `${m} min` : `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, '0')} min`; };
/** A place moved by `deg` toward position angle pa. */
function moved(v, deg, pa) { const b = cameraBasis(v, pa), k = Math.tan(deg * D2R), w = v.map((x, i) => x + k * b.up[i]), n = Math.hypot(...w); return w.map((x) => x / n); }

/** ctx (observe/index.js): { S, body, site, render, save, showTab, newSet, describe, gatherSky, giveSky, fieldRadius, regionMiddle, exposureProblems, openFull, tempOf, arrive(t), config(), tz } */
export function createNightTab(ctx) {
  const { S, body } = ctx, $ = (id) => body.querySelector('#' + id) || sheet.querySelector('#' + id), O = S.set.night = { ...NIGHT_DEFAULTS, stop: '', filters: ['color'], ...S.set.night };
  const sheet = document.createElement('section'); sheet.className = 'obn-sheet'; sheet.hidden = true; sheet.setAttribute('aria-label', 'The night'); document.body.appendChild(sheet);
  let siteId = SITES[0].id, telId = SITES[0].telescopes[0], pick = '', asking = 0, says = '';
  const here = () => siteById(siteId), tel = () => telescopeById(telId), TZ = () => here().tz, rule = () => nightRule(location.search, siteId, MAX_NIGHT);
  let night = null, mount = null, moon = null, evening = 0, dawn = 0, room = 0, ticks = {}, run = null, play = null, shut = false, drawn = '', sums = '', placed = null, where = new Map();
  const clock = (t) => fmtClock(t, TZ()), P = () => S.planner._state().P, put = (id, h) => { const e = $(id); if (e.dataset.h !== h) { e.dataset.h = h; e.innerHTML = h; } }, camera = () => cameraById(S.set.cam);
  const frameMB = () => { const c = camera(), o = optics(S.set.cam, S.set.reducer, S.set.bin); return o.wPx * o.hPx * 2 / 1e6; };

  // ---------------------------------------------------------------- choosing
  /** The size of the plan's target, from the deep-sky list: [longer, shorter] in arcminutes, or null. */
  function sizeOf(t) { const o = dso.rows.find((r) => r.label === t.name || (r.names || []).includes(t.name)) || dso.rows.find((r) => Math.abs(r.dec - t.dec) < 0.02 && Math.abs(r.ra - t.ra * 15) < 0.03); return o && o.maj ? [o.maj, o.min || o.maj] : null; }
  /** The field of the whole job, and the target's size in it. */
  function fieldOf(j) { const o = optics(S.set.cam, S.set.reducer, S.set.bin), g = j.grid, k = 1 - g.overlap / 100; return { field: [o.wDeg * (1 + (g.cols - 1) * k), o.hDeg * (1 + (g.rows - 1) * k)], one: [o.wDeg, o.hDeg], grid: g, scale: o.scale, size: sizeOf(j.target) }; }
  /** Another observatory or telescope: the night begins again there, with the same choice of night. */
  function place(s, t) {
    if (play) return; siteId = s; const S0 = here(); telId = S0.telescopes.includes(t) ? t : S0.telescopes[0]; ctx.goPlace(siteId, telId); const r = rule(), want = r ? '' : pick === '' ? '' : pick; night = run = null; drawn = sums = '';
    if (r) pickNight(''); else if (want !== '') pickNight(want); else { fill(); ctx.render(); }
  }
  /** v: 'real', 'clear', 'other', a number, or ''. An instructor's choice (in the page's address) goes before it. */
  function pickNight(v) {
    const r = rule(); if (r) v = r.kind === 'no' ? r.no : r.kind; says = ''; asking++;
    if (v === '') { forget(); setRate(1); ctx.render(); return; } if (v === 'other') v = 100 + Math.floor(Math.random() * 9900); pick = v;
    if (v === 'clear') { choose(nightAt(1, TZ(), { date: todayAt(Date.now(), TZ()), name: 'Clear tonight' })); return; } if (v !== 'real') { choose(nightAt(+v, TZ())); return; }
    const mine = asking, s = here(), date = todayAt(Date.now(), s.tz), noon = noonAt(date, s.tz), no = 100000 + 10 * Math.round(Date.UTC(...date.map((x, i) => x - (i === 1))) / 86400e3 % 100000) + SITES.indexOf(s);
    night = run = null; drawn = sums = ''; says = 'Asking for the forecast…'; fill(); ctx.render();
    realForecast(s, noon).then((a) => {
      if (mine !== asking || !S.open) return;
      if (a.hours) { says = ''; choose(nightFrom({ no, name: 'Tonight, real forecast', date, noon, hours: a.hours })); return; }
      const made = 100 + no % 9900; says = `The real forecast could not be read (${a.problem}). This weather is made up instead.`; choose(nightAt(made, TZ(), { date, name: 'Tonight, made-up weather' }));
    });
  }
  function choose(what) {
    if (play) return; run = null; ticks = {}; shut = false; drawn = sums = ''; night = null; ctx.arrive(what.noon + 6 * HOUR, siteId, telId); const cfg = ctx.config();
    mount = createPlanMount(cfg); moon = moonFrom(cfg.site); night = siteId === SITES[0].id ? what : { ...what, job: null }; room = night.diskGB; evening = eveningOf(night, mount.sunAltitude);
    dawn = evening + 6 * HOUR; while (mount.sunAltitude(dawn) < -0.8) dawn += 60e3;
    ctx.arrive(evening, siteId, telId); if (night.job) { const { name, ra, dec, count, exposure } = night.job; S.planner.use({ name, ra, dec }, { cols: 1, rows: 1, count, exposure, start: '' }); O.stop = ''; } else if (!P().target) Object.assign(P(), { cols: 1, rows: 1, count: 20 });
    fill(); ctx.save(); ctx.render();
  }
  /** The same night again: the settings stay as they are, the ticks go. */
  function again() { if (play || !night) return; run = null; ticks = {}; shut = false; drawn = sums = ''; room = Math.max(room, night.diskGB); ctx.arrive(evening, siteId, telId); S.viewer.shrink(); fill(); ctx.render(); body.scrollTop = 0; }
  function forget() { if (play) stopPlay(); asking++; pick = ''; says = ''; if (S.place === null && state.loc.lat !== here().lat) { siteId = SITES[0].id; telId = SITES[0].telescopes[0]; } if (!night && !run) { fill(); return; } night = run = null; drawn = sums = ''; fill(); draw(); }
  const timeAt = (text) => { const m = /^(\d\d):(\d\d)/.exec(text || ''); if (!m || !night) return null; const w = wallParts(night.noon, TZ()), t = wallToMs(w.year, w.month, w.day, +m[1], +m[2], 0, TZ()); return t < night.noon ? t + 24 * HOUR : t; };
  const inNight = () => state.timeMs >= evening - 3 * HOUR && state.timeMs < dawn;
  /** When the run begins, and where the job's bar ends on paper (exposures and moves, nothing about the sky). */
  function span() {
    const j = S.planner.nightJob(); if (!j) return null; const now = inNight() ? state.timeMs : evening, at = timeAt(P().start), t0 = at !== null && at > now ? at : now, s = (j.job.start || 0), len = j.end - Math.max(state.timeMs, s > state.timeMs ? s : 0) + 1000 * RULES.calibrateSec, stop = timeAt(O.stop);
    return { job: { ...j.job, start: at !== null && at > now ? at : null }, now, from: t0, to: stop !== null && stop > t0 ? Math.min(stop, t0 + len) : t0 + len, full: t0 + len, stop: stop !== null && stop > t0 ? stop : null };
  }

  // ---------------------------------------------------------------- the night itself
  function go() {
    if (!night || play || S.planner.busy() || (S.exp && !S.exp.done)) return; const q = span(); if (!q) { toast('The job has no target yet: open the Plan tab and choose one.', { kind: 'warn' }); return; }
    const f = q.job.panels[0].frames, bad = ctx.exposureProblems(camera(), f.exposure, f.gain, f.bin); if (bad.length) { toast(bad.join(' '), { kind: 'warn' }); return; }
    const c = camera();
    run = runNight({ job: q.job, night, set: { ...O, endBy: q.stop }, mount, moon, start: q.now, camera: { cooled: !!c.cooled, setC: ctx.tempOf(c), frameMB: frameMB() }, dark: +S.set.sky, seeing: +S.set.seeing, freeGB: room, clock, filters: O.filters, wheel: tel().filters, field: fieldOf(q.job) });
    run.job = q.job; run.ruin = tel().ruin; run.place = `${here().name}, ${tel().label}`; run.ticked = { ...ticks }; run.report = reportOf(run); run.setup = { cam: S.set.cam, reducer: S.set.reducer, bin: f.bin, gain: f.gain, angle: +S.set.angle, bar: q }; ticks = {}; shut = false;
    S.viewer.shrink(); state.playing = false; play = { from: performance.now(), raf: 0 }; drawn = ''; ctx.render(); body.scrollTop = 0; tick();
  }
  function tick() {
    if (!play) return; const x = Math.min(1, (performance.now() - play.from) / 1000 / PLAY_S), t = run.start + x * (run.end - run.start);
    setTime(t, true); step(); draw(); ctx.redraw(); if (x >= 1) { morning(); return; } play.raf = requestAnimationFrame(tick);
  }
  function stopPlay() { if (play) cancelAnimationFrame(play.raf); play = null; }
  function skip() { if (play) play.from = -1e9; }
  function morning() {
    stopPlay(); setTime(run.end); step(true); setRate(1); drawn = ''; try { deliver(); } catch (e) { console.error(e); } fill(); ctx.render(); body.scrollTop = 0; sheet.scrollTop = 0;
  }
  /** The mount as the night's record has it now. */
  function step(last = false) {
    if (!run || (!play && !last)) return; const t = state.timeMs, m = poseAt(run, t), still = m.pos.parked || m.tracking, s = mount.stand(m.pos, still ? t : m.t); Object.assign(S.mount, s, { t, tracking: !m.pos.parked && m.tracking, target: null, lastRef: null, lastTarget: m.pos.parked ? '' : run.job.target.name, rule: S.set.rule });
  }

  // ---------------------------------------------------------------- its frames, for the Frames and Combine tabs
  function deliver() {
    where = new Map(); const { cam, reducer, bin, gain, angle } = run.setup, c = cameraById(cam), crop = ctx.regionMiddle(c), J = run.job, sets = new Map();
    for (const f of run.frames) { const key = `${f.panel}/${f.side}/${f.filter}`; if (!sets.has(key)) sets.set(key, []); sets.get(key).push(f); }
    const rad = ctx.fieldRadius(optics(cam, reducer, 1), true) + RULES.flipErrorDeg * D2R;
    for (const L of sets.values()) {
      const glass = filterById(L[0].filter), p = J.panels[L[0].panel - 1], F = ctx.newSet({ type: 'light', exposure: p.frames.exposure, gain, bin, camId: cam, reducer, filter: L[0].filter, name: `${J.target.name}${J.panels.length > 1 ? `, panel ${p.n}` : ''}${glass && glass.band ? `, ${glass.label}` : ''}`, dither: J.dither && L.length > 1 }), times = planSeries({ count: L.length, exposure: F.exposure, t0: L[0].start, seed: night.no * 1009 + p.n + 97 * FILTERS.indexOf(glass), dither: J.dither, satellites: S.set.satellites }).frames;
      L.forEach((f, k) => {
        const m = mount.stand({ ra: p.ra, dec: p.dec, side: f.side }, f.start); m.tracking = f.tracking; const d = ctx.describe(F, { ...times[k], k, start: f.start, end: f.end }, m, angle, crop), aim = f.off ? moved(d.centre, f.off, f.offAngle) : d.centre, glow = 1 - Math.min(1, fluxOf(run.dark) / fluxOf(f.mu));
        Object.assign(d, { centre: aim, centreEnd: f.trail > 0.3 && f.tracking ? moved(aim, f.trail / 3600, f.trailAngle) : f.tracking ? aim : d.centreEnd, dimMag: f.dim, skyMu: f.mu, skyBV: MODEL.SKY_BV - 0.55 * glow * (f.cloudMag > 1 ? 0 : 1), haloFrac: MODEL.HALO_FRAC + RULES.fogHalo * f.fog, blurArc: f.blur, tempC: f.tempC });
        if (f.obstacle > -0.8) d.tree = { up: mount.zenithAngle(p, f.start), above: f.obstacle };
        F.frames.push(d); where.set(f, [F, k]);
      });
      add(F, vecOf(p.ra, p.dec), rad);
    }
    for (const type of ['dark', 'flat', 'bias']) if (run.cal[type]) {
      const T = type === 'flat' ? J.calibration.flatExposure : type === 'bias' ? 0 : J.panels[0].frames.exposure, F = ctx.newSet({ type, exposure: T, gain, bin, camId: cam, reducer }), tempC = run.set.cooler === 'off' && c.cooled ? run.frames[run.frames.length - 1]?.tempC ?? F.tempC : F.tempC;
      F.frames = planSeries({ count: run.cal[type], exposure: T, t0: run.runEnd, seed: night.no * 7 + type.length }).frames.map((f) => ({ ...ctx.describe(F, f, mount.stand({ parked: true }, f.start), angle, crop), tempC })); add(F, null, 0);
    }
  }
  function add(F, mid, rad) {
    F.firstNo = S.frameNo + 1; S.frameNo += F.frames.length; S.frames.add(F);
    F.ready = (async () => { await ctx.giveSky(F, mid ? await ctx.gatherSky(F, mid, rad, 12000) : null, rad); })(); F.ready.catch((e) => console.error(e));
  }
  function open(f) { const w = where.get(f); if (!w || !S.frames.sets.includes(w[0])) { toast('This light is no longer in the list.'); return; } S.frames.choose(w[0]); ctx.openFull(w[0], w[1]); }

  // ---------------------------------------------------------------- the charts (one time axis for the forecast, the altitudes and, in the morning, the frames)
  const LEFT = 74, COLS = 16;
  const shade = (key, v) => (key === 'cloud' ? `rgba(190,205,225,${(0.05 + 0.55 * v / 100).toFixed(2)})` : key === 'rain' ? `rgba(70,140,240,${v ? (0.15 + 0.7 * v / 100).toFixed(2) : 0.03})` : key === 'wind' ? `rgba(120,200,170,${(0.04 + 0.6 * Math.min(1, v / 40)).toFixed(2)})` : 'rgba(255,255,255,0.03)');
  function charts(W, now) {
    const H0 = night.hours[0].t, w = (W - LEFT - 8) / COLS, X = (t) => LEFT + (t - H0) / HOUR * w, end = H0 + COLS * HOUR, F = night.hours.slice(0, COLS), out = [], T = (x, y, s, more = '') => out.push(`<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" ${more}>${s}</text>`), small = W < 620;
    // the forecast
    let y = 16; F.forEach((h, i) => { if (!small || i % 2 === 0) T(X(h.t), 11, clock(h.t).slice(0, small ? 2 : 5), 'class="ax" text-anchor="middle"'); });
    const row = small ? 19 : 21; for (const [key, name] of [['cloud', 'Clouds %'], ['rain', 'Rain %'], ['wind', 'Wind km/h'], ['temp', 'Air °C'], ['dew', 'Dew point'], ['humidity', 'Humidity %']]) {
      T(LEFT - 6, y + row / 2 + 4, name, 'class="ax" text-anchor="end"');
      F.forEach((h) => { const v = h[key]; out.push(`<rect x="${(X(h.t) + 0.5).toFixed(1)}" y="${y + 0.5}" width="${(w - 1).toFixed(1)}" height="${row - 1}" fill="${shade(key, v)}"/>`); T(X(h.t) + w / 2, y + row / 2 + 4, `${key === 'temp' || key === 'dew' ? String(Math.round(v)).replace('-', '−') : v}`, `class="v${key === 'rain' && v >= 20 ? ' hi' : ''}" text-anchor="middle"`); }); y += row;
    }
    // altitudes
    const j = run ? run.job : (S.planner.nightJob() || {}).job, top = y + 24, hgt = small ? 150 : Math.max(150, Math.min(250, window.innerHeight - 560)), Y = (a) => top + hgt * (1 - Math.max(0, a) / 90), n = 160, ts = Array.from({ length: n + 1 }, (_, i) => H0 + (end - H0) * i / n), sun = ts.map((t) => mount.sunAltitude(t));
    for (let i = 0; i < n; i++) { const s = sun[i], c = s > -0.8 ? '#5d7fa8' : s > -6 ? '#3d5a80' : s > -12 ? '#27405f' : s > -18 ? '#172a43' : '#0a1220'; out.push(`<rect x="${X(ts[i]).toFixed(1)}" y="${top}" width="${(w * COLS / n + 0.6).toFixed(1)}" height="${hgt}" fill="${c}"/>`); }
    for (const a of [30, 60, 90]) { out.push(`<line x1="${LEFT}" x2="${W - 8}" y1="${Y(a)}" y2="${Y(a)}" stroke="rgba(255,255,255,0.13)"/>`); T(LEFT - 6, Y(a) + (a === 90 ? 8 : 4), a + '°', 'class="ax" text-anchor="end"'); }
    T(LEFT - 6, Y(0) + 4, '0°', 'class="ax" text-anchor="end"');
    const line = (f, col, wd) => { let d = '', on = false; for (const t of ts) { const a = f(t); if (a < 0) { on = false; continue; } d += `${on ? 'L' : 'M'}${X(t).toFixed(1)} ${Y(a).toFixed(1)}`; on = true; } if (d) out.push(`<path d="${d}" fill="none" stroke="${col}" stroke-width="${wd}"/>`); };
    line((t) => moon(t).alt, '#e9e3c8', 1.6); const mt = ts.reduce((a, t) => (moon(t).alt > moon(a).alt ? t : a), ts[0]); if (moon(mt).alt > 4) T(Math.max(LEFT + 24, Math.min(W - 40, X(mt))), Y(moon(mt).alt) - 6, 'Moon', 'class="lb" fill="#e9e3c8" text-anchor="middle"');
    if (j) {
      line((t) => mount.altitude(j.target, t), '#82d7ff', 2.4); const bt = ts.reduce((a, t) => (t > evening && t < dawn && mount.altitude(j.target, t) > mount.altitude(j.target, a) ? t : a), evening); T(Math.max(LEFT + 34, Math.min(W - 50, X(bt))), Math.max(top + 24, Y(mount.altitude(j.target, bt)) - 8), esc(j.target.name), 'class="lb" fill="#82d7ff" text-anchor="middle"');
      for (let c = mount.crossing(j.target, H0); c.t < end; c = mount.crossing(j.target, c.t + 60e3)) if (mount.altitude(j.target, c.t) > 0) { out.push(`<line x1="${X(c.t)}" x2="${X(c.t)}" y1="${top}" y2="${top + hgt}" stroke="#d8b4ff" stroke-width="1.5" stroke-dasharray="5 4"/>`); const left = X(c.t) > W - 120; T(X(c.t) + (left ? -5 : 5), top + hgt - 7, `Meridian ${clock(c.t)}`, `class="lb" fill="#d8b4ff" text-anchor="${left ? 'end' : 'start'}"`); }
      out.push(`<line x1="${LEFT}" x2="${W - 8}" y1="${Y(mount.floor)}" y2="${Y(mount.floor)}" stroke="#ff7a7a" stroke-width="1.6"/>`); T(LEFT + 5, Y(mount.floor) - 5, `${mount.floor}° limit`, 'class="lb" fill="#ff9a9a"');
      const b = run ? run.setup.bar : span(); if (b) { const x0 = X(b.from), x1 = Math.min(W - 8, X(b.to)); out.push(`<rect x="${x0}" y="${top - 13}" width="${Math.max(2, x1 - x0)}" height="10" rx="3" fill="#ffaa50"/>`); T(LEFT - 6, top - 4, 'Job', 'class="ax" text-anchor="end"'); if (!run) T(Math.min(x1 + 5, W - 80), top - 4, `${clock(b.from)} to ${clock(b.to)}`, 'class="lb" fill="#ffc98a"'); }
    }
    let bottom = top + hgt;
    if (run) {      // the lights, as far as the clock has come
      bottom += 5; const COL = { good: '#7fd99a', flawed: '#f0cf6a', lost: '#e5735f' }; T(LEFT - 6, bottom + 11, 'Lights', 'class="ax" text-anchor="end"'); out.push(`<rect x="${LEFT}" y="${bottom}" width="${W - 8 - LEFT}" height="14" fill="rgba(255,255,255,0.05)"/>`);
      for (const f of run.frames) if (f.end <= now) out.push(`<rect x="${X(f.start).toFixed(1)}" y="${bottom}" width="${Math.max(0.8, (f.end - f.start) / HOUR * w).toFixed(1)}" height="14" fill="${COL[f.status]}"/>`); bottom += 14;
    }
    if (now >= H0 && now <= end) out.push(`<line x1="${X(now)}" x2="${X(now)}" y1="16" y2="${bottom}" stroke="#fff" stroke-width="1" opacity="0.75"/>`);
    F.forEach((h, i) => { if (!small || i % 2 === 0) T(X(h.t), bottom + 13, clock(h.t).slice(0, small ? 2 : 5), 'class="ax" text-anchor="middle"'); });
    return `<svg class="obn-svg${small ? ' sm' : ''}" width="${W}" height="${bottom + 18}" viewBox="0 0 ${W} ${bottom + 18}" role="img" aria-label="Forecast by the hour, and the altitudes of the target and the Moon through the night">${out.join('')}</svg>`;
  }
  const legend = (r) => (r ? '<div class="obn-key"><i style="background:#7fd99a"></i>good <i style="background:#f0cf6a"></i>flawed: usable with care <i style="background:#e5735f"></i>lost</div>' : '');
  /** The field box with the target in it, to scale. */
  function fieldCard(j) {
    const f = fieldOf(j), W = 150, H = 104, [w, h] = f.field.map((x) => x * 60), s = f.size, big = Math.max(w, s ? Math.min(s[0], 4 * w) : 0), tall = Math.max(h, s ? Math.min(s[1], 4 * h) : 0), k = Math.min((W - 12) / big, (H - 12) / tall), px = s ? s.map((x) => Math.round(x * 60 / f.scale)) : null, arc = (m) => (m >= 90 ? `${(m / 60).toFixed(1)}°` : `${m.toFixed(m < 10 ? 1 : 0)}′`), g = f.grid, [w1, h1] = f.one.map((x) => x * 60), lines = [];
    for (let c = 0; c < g.cols; c++) for (let r = 0; r < g.rows; r++) lines.push(`<rect x="${(W / 2 - k * w / 2 + k * c * w1 * (1 - g.overlap / 100)).toFixed(1)}" y="${(H / 2 - k * h / 2 + k * r * h1 * (1 - g.overlap / 100)).toFixed(1)}" width="${(k * w1).toFixed(1)}" height="${(k * h1).toFixed(1)}" fill="none" stroke="#ffaa50" stroke-width="1.8"/>`);
    return `<div class="obn-field"><svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="The camera’s field with the target in it, to scale"><rect width="${W}" height="${H}" rx="6" fill="#0a1220"/>${s ? `<ellipse cx="${W / 2}" cy="${H / 2}" rx="${Math.max(1, k * s[0] / 2).toFixed(1)}" ry="${Math.max(1, k * s[1] / 2).toFixed(1)}" fill="rgba(130,215,255,0.35)" stroke="#82d7ff"/>` : `<circle cx="${W / 2}" cy="${H / 2}" r="2" fill="#82d7ff"/>`}${lines.join('')}</svg>
      <div><div><b>Field:</b> ${arc(w)} × ${arc(h)}, ${f.scale.toFixed(2)}″ per pixel${g.cols * g.rows > 1 ? ` (${g.cols} × ${g.rows} panels)` : ''}.</div><div><b>${esc(j.target.name)}:</b> ${s ? `${arc(s[0])} × ${arc(s[1])}, ${px[0].toLocaleString('en-US')} × ${px[1].toLocaleString('en-US')} pixels.` : 'no size on the list: a point of light.'}</div>${moonLine(j)}</div></div>`;
  }
  function moonLine(j) {
    const m = moon((evening + dawn) / 2), up = []; let t = evening, was = moon(t).alt > 0; for (; t < dawn; t += 300e3) { const on = moon(t).alt > 0; if (on !== was) up.push(`${on ? 'rises' : 'sets'} ${clock(t)}`); was = on; } const all = up.length ? up.join(', ') : was ? 'up all night' : 'down all night';
    return `<div><b>Moon:</b> ${Math.round(100 * m.lit)}% lit, ${all}, ${Math.round(apart(m, j.target))}° from ${esc(j.target.name)}.</div>`;
  }

  // ---------------------------------------------------------------- the morning report
  function reportHtml() {
    const r = run.report, no = (id) => CHECKS.findIndex((c) => c.id === id) + 1, tile = (n, words, cls) => `<div class="obn-tile ${cls}"><b>${n}</b>${words}</div>`, F = run.frames, money = r.problems.some((p) => p.grave === 3);
    const cost = [r.lost + r.notTaken ? `${r.lost + r.notTaken} lights, ${dur(3600 * r.hoursLost)} of exposure${r.stoppedByPlan ? ` (${r.stoppedByPlan} of them left out when the run was ended early)` : ''}` : 'no lights', money ? 'and the equipment (see below)' : ''].filter(Boolean).join(', ');
    return `<div class="obn-tiles">${tile(`${r.good}<small> of ${r.wanted}</small>`, 'lights good', 'good')}${tile(r.flawed, 'flawed', 'flawed')}${tile(r.lost, 'lost', 'lost')}${tile(r.notTaken, 'not taken', '')}</div><div class="obn-cost"><b>What the night cost:</b> ${cost}.</div>
      ${F.length ? `<div class="ob-row obn-open"><span class="ob-l">Open a light:</span>${[['First', 0], ['Middle', F.length >> 1], ['Last', F.length - 1]].map(([w, k]) => `<button type="button" class="btn ob-small" data-frame="${k}">${w}</button>`).join('')}<button type="button" class="btn ob-small" id="obnLog">Save log</button></div>` : '<div class="ob-row obn-open"><button type="button" class="btn ob-small" id="obnLog">Save log</button></div>'}
      <div class="obn-two"><div><h3>What happened</h3><ol class="obn-line">${r.timeline.map((e) => `<li class="${GRAVE[e.grave]}"><time>${clock(e.t)}</time>${esc(e.text)}</li>`).join('')}</ol><details class="ob-dig"><summary>The night log</summary><pre class="obn-log">${esc(run.log.map((e) => `${clock(e.t)}  ${e.text}`).join('\n'))}</pre></details></div>
      <div><h3>${r.problems.length ? 'What would have caught it' : 'Nothing went wrong'}</h3>${r.problems.length ? r.problems.map((p) => { const c = CHECKS.find((x) => x.id === p.check), k = F.findIndex((f) => f.why[0] === p.id), worst = k < 0 ? -1 : F.reduce((a, f, i) => (f.why[0] === p.id && (f.status === 'lost') >= (F[a].status === 'lost') ? i : a), k); return `<div class="obn-prob ${GRAVE[p.grave]}"><b>${esc(p.title)}</b><p>${esc(p.text)}</p><p class="obn-catch"><b>Check ${no(p.check)}, ${esc(c.title)}</b> (${run.ticked['pre:' + p.check] ? 'you ticked it' : 'not ticked'}). Look at ${esc(c.look)} Good: ${esc(c.good)}</p>${worst >= 0 ? `<button type="button" class="btn ob-small" data-frame="${worst}">See one of these lights</button>` : ''}</div>`; }).join('') : '<p class="obn-fine">Every light that was planned came out as the sky allowed, and the telescope is safe.</p>'}</div></div>`;
  }

  // ---------------------------------------------------------------- drawing
  function draw() {
    const on = !!night && S.open && S.set.tab === 'night' && !S.viewer.isOpen(), inline = window.innerWidth < 900, spot = inline ? $(run && !play ? 'obnHere2' : 'obnHere') : document.body;
    if (placed !== spot) { placed = spot; spot.appendChild(sheet); drawn = ''; } sheet.classList.toggle('inline', inline); sheet.classList.toggle('playing', !!play); sheet.hidden = !on || (shut && !play); document.documentElement.classList.toggle('night-sheet', !sheet.hidden && !inline); if (sheet.hidden) return;
    const now = run && !play ? Infinity : state.timeMs, W = Math.max(300, sheet.clientWidth - (inline ? 0 : 28)), key = JSON.stringify([night.no, W, window.innerHeight, play ? Math.floor((now - run.start) / 120e3) : run ? 'done' : [Math.floor(now / 300e3), P(), O.stop, S.set.cam, S.set.reducer, S.set.bin, dso.rows.length]]); if (key === drawn) return; drawn = key;
    const date = new Date(Date.UTC(night.date[0], night.date[1] - 1, night.date[2])).toLocaleDateString('en-US', { timeZone: 'UTC', month: 'long', day: 'numeric', year: 'numeric' }), worst = run && run.report.problems.find((p) => p.grave > 1), title = play ? `${clock(state.timeMs)}. Nobody is at the telescope` : run ? `Morning report${worst ? `: ${esc(worst.title.replace(/^./, (c) => c.toLowerCase()))}` : ''}` : night.no > MAX_NIGHT || pick === 'clear' || pick === 'real' ? esc(night.name) : `Night ${night.no}${night.name.startsWith('Night') ? '' : `: ${esc(night.name)}`}`;
    const j = run ? run.job : (S.planner.nightJob() || {}).job, words = run ? (play ? `<pre class="obn-log" id="obnLive">${esc(run.log.filter((e) => e.t <= state.timeMs).slice(inline ? -4 : -6).map((e) => `${clock(e.t)}  ${e.text}`).join('\n'))}</pre>` : reportHtml())
      : `<div class="obn-notes">${j ? fieldCard(j) : ''}<div class="ob-muted">Clouds and rain may come up to half an hour earlier or later than forecast, and clouds 10% thicker or thinner. A 70% chance of rain means rain on 7 such nights in 10. Gusts are about 1.5 times the wind.${night.real ? ` Forecast: <a href="${CREDIT}" target="_blank" rel="noopener noreferrer">Open-Meteo.com</a>.` : ''}</div></div>`;
    const keep = sheet.scrollTop; sheet.innerHTML = `<header><h2>${title}</h2><span>${esc(here().name)}, ${date}</span>${play ? '' : '<button type="button" class="close" id="obnShut" aria-label="Close the charts">&times;</button>'}</header>${run && !play ? `${words}<h3>The forecast, and the night</h3>${legend(run)}${charts(W, now)}` : charts(W, now) + words}`; sheet.scrollTop = keep;
  }
  const CHECK_ON = ['watch', 'limits', 'recenter', 'recalibrate', 'dewHeater'];
  function render() {
    const tab = S.set.tab === 'night', foot = body.querySelector('#obnFoot'); foot.hidden = !tab || !night; if (tab || !sheet.hidden) draw(); if (!tab) return;
    const T = tel(), ot = optics(S.set.cam, S.set.reducer, 1), forced = rule(); $('obnSite').disabled = $('obnTel').disabled = !!play || !!run;
    put('obnTelF', `${(ot.tel.aperture / 25.4).toFixed(0)}-inch, ${ot.focal.toFixed(0)} mm. Field ${(60 * ot.wDeg).toFixed(0)}′ × ${(60 * ot.hDeg).toFixed(0)}′. Lowest altitude ${T.mount.floor}°. ${T.mount.fork ? 'Fork mount.' : 'German mount.'} Filters: ${T.filters.map((f) => filterById(f).label).join(', ')}.`);
    $('obnSays').hidden = !says && !forced; put('obnSays', `${forced ? 'Your instructor has set the night for this observatory. ' : ''}${esc(says)}`);
    $('obnNone').hidden = !!night || !!says; $('obnPre').hidden = !night || !!run; $('obnRun').hidden = !play; $('obnPost').hidden = !run || !!play; $('obnPick').disabled = $('obnNo').disabled = !!play || !!forced; if (!night) return;
    $('obnGo').hidden = !!run; $('obnSkip').hidden = !play; $('obnAgain').hidden = !run || !!play;
    if (play) { const n = run.frames.filter((f) => f.end <= state.timeMs).length; put('obnRun', `You have left. The night goes on by itself.<br>${n} light${n === 1 ? '' : 's'} taken.`); return; }
    for (const b of body.querySelectorAll('[data-tick]')) b.checked = !!ticks[b.dataset.tick];
    if (run) { const r = run.report; put('obnSaid', `<b>${r.good} of ${r.wanted} lights are good.</b> ${run.frames.length ? 'All that were taken are in the Frames tab.' : ''}`); return; }
    for (const b of body.querySelectorAll('[data-on]')) { const k = b.dataset.on, words = `${{ watch: 'Weather watch', limits: 'Mount limits', recenter: 'Center again', recalibrate: 'Recalibrate guiding', dewHeater: 'Dew heater' }[k]}: ${O[k] ? 'on' : 'off'}`; b.classList.toggle('on', O[k]); b.setAttribute('aria-pressed', O[k]); if (b.textContent !== words) b.textContent = words; if (k === 'recenter' || k === 'recalibrate') b.disabled = O.flip === 'none'; }
    for (const b of body.querySelectorAll('[data-filter]')) { const on = O.filters.includes(b.dataset.filter); b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); } put('obnWheel', `This telescope has: ${T.filters.map((f) => filterById(f).label).join(', ')}.`);
    $('obnEveryL').hidden = P().focus !== 'frames';
    const key = JSON.stringify([night.no, P(), O.stop, room, S.set.cam, S.set.bin, S.set.reducer, S.set.angle, Math.floor(state.timeMs / 60e3), ctx.tempOf(camera()), dso.rows.length]); if (key === sums) return; sums = key;
    const q = span(), p = P(); if (!q) { put('obnFacts', '<b>No job yet.</b> Press Change the job, then click a star or object on the sky, or search at the top.'); put('obnDisk', `${room} GB free.`); put('obnCal', ''); return; }
    const f = q.job.panels[0].frames, lights = q.job.panels.length * f.count, all = lights + p.dark + p.flat + p.bias;
    { const g = fieldOf(q.job), a = (m) => (m >= 90 ? `${(m / 60).toFixed(1)}°` : `${m.toFixed(m < 10 ? 1 : 0)}′`); put('obnField', `Field ${a(60 * g.field[0])} × ${a(60 * g.field[1])}; ${esc(q.job.target.name)}${g.size ? ` ${a(g.size[0])} × ${a(g.size[1])}` : ': a point'}.`); }
    put('obnFacts', `<b>The job:</b> ${esc(q.job.target.name)}, ${q.job.panels.length > 1 ? `${q.job.panels.length} panels, ` : ''}${lights} lights of ${+f.exposure} s: ${dur((q.full - q.from) / 1000)}, ${clock(q.from)} to ${clock(q.full)}${q.to < q.full ? `, stopped at ${clock(q.to)}` : ''}.`);
    put('obnDisk', `Disk: ${room} GB free; the job needs ${(all * frameMB() / 1000).toFixed(1)} GB.`); $('obnRoom').hidden = room > night.diskGB; put('obnCal', `${p.dark} darks, ${p.flat} flats, ${p.bias} biases`);
  }
  function fill() {
    $('obnSite').value = siteId; $('obnTel').innerHTML = here().telescopes.map((t) => `<option value="${t}">${esc(telescopeById(t).label)}</option>`).join(''); $('obnTel').value = telId;
    $('obnPick').querySelector('[value=clear]').hidden = pick !== 'clear'; $('obnPick').value = pick === 'real' || pick === 'clear' ? pick : night ? (NIGHTS.some((n) => n.no === night.no) ? String(night.no) : 'other') : ''; if (document.activeElement !== $('obnNo')) $('obnNo').value = night && night.no <= MAX_NIGHT && pick !== 'clear' && pick !== 'real' ? night.no : '';
    $('obnFlip').value = O.flip; $('obnCool').value = O.cooler; $('obnEnd').value = O.close ? 'yes' : 'no'; $('obnFocus').value = P().focus; $('obnStart').value = P().start; $('obnStop').value = O.stop; if (document.activeElement !== $('obnEvery')) $('obnEvery').value = P().every; sums = '';
  }
  function bind() {
    const changed = () => { ctx.save(); sums = drawn = ''; ctx.render(); };
    $('obnPick').addEventListener('change', (e) => pickNight(e.target.value));
    $('obnSite').addEventListener('change', (e) => place(e.target.value)); $('obnTel').addEventListener('change', (e) => place(siteId, e.target.value));
    for (const b of body.querySelectorAll('[data-filter]')) b.addEventListener('click', () => { const f = b.dataset.filter, on = O.filters.includes(f); if (on && O.filters.length === 1) { toast('The plan needs at least one filter, or Color.'); return; } O.filters = on ? O.filters.filter((x) => x !== f) : FILTERS.map((x) => x.id).filter((x) => x === f || O.filters.includes(x)); changed(); });
    $('obnNo').addEventListener('change', (e) => { const n = Math.round(+e.target.value); if (n >= 1 && n <= MAX_NIGHT) pickNight(n); else { toast(`A night's number is a whole number from 1 to ${MAX_NIGHT}.`, { kind: 'warn' }); e.target.value = night ? night.no : ''; } }); $('obnNo').addEventListener('keydown', (e) => { if (e.key === 'Enter') e.target.blur(); });
    for (const b of body.querySelectorAll('[data-on]')) b.addEventListener('click', () => { O[b.dataset.on] = !O[b.dataset.on]; changed(); });
    for (const b of body.querySelectorAll('[data-tick]')) b.addEventListener('change', () => { ticks[b.dataset.tick] = b.checked; });
    $('obnFlip').addEventListener('change', (e) => { O.flip = e.target.value; changed(); }); $('obnCool').addEventListener('change', (e) => { O.cooler = e.target.value; changed(); }); $('obnEnd').addEventListener('change', (e) => { O.close = e.target.value === 'yes'; changed(); });
    $('obnFocus').addEventListener('change', (e) => { P().focus = e.target.value; S.planner.touched(); changed(); }); $('obnEvery').addEventListener('change', (e) => { const n = Math.round(+e.target.value); if (n >= 1 && n <= 100) P().every = n; e.target.value = P().every; S.planner.touched(); changed(); });
    $('obnStart').addEventListener('change', (e) => { P().start = e.target.value; S.planner.touched(); changed(); }); $('obnStop').addEventListener('change', (e) => { O.stop = e.target.value; changed(); });
    $('obnRoom').addEventListener('click', () => { room += 60; toast('Old test frames deleted: 60 GB more.'); changed(); }); for (const id of ['obnPlan', 'obnToPlan']) $(id).addEventListener('click', () => { S.set.tab = 'plan'; ctx.save(); ctx.showTab(); });
    for (const id of ['obnSheetB', 'obnSheetB2']) $(id).addEventListener('click', () => { shut = !shut; if (!shut) S.viewer.shrink(); drawn = ''; ctx.render(); if (!shut && window.innerWidth < 900) sheet.scrollIntoView({ block: 'start' }); });
    $('obnGo').addEventListener('click', go); $('obnSkip').addEventListener('click', skip); $('obnAgain').addEventListener('click', again);
    sheet.addEventListener('click', (e) => {
      if (e.target.closest('#obnShut')) { shut = true; ctx.render(); return; } const b = e.target.closest('[data-frame]'); if (b && run) { open(run.frames[+b.dataset.frame]); return; }
      if (e.target.closest('#obnLog')) download(`night_log_${night.no}.txt`, logText(run, night, run.place), 'text/plain');
    });
    window.addEventListener('resize', () => { drawn = ''; if (S.open) draw(); }); fill();
  }
  return { bind, render, step, choose: pickNight, place, forget, /** The page's address names a night or a site: go there at once. */ begin() { const q = new URLSearchParams(location.search), s = SITES.find((x) => x.id === q.get('site')); if (s && s.id !== siteId) place(s.id); else if (rule()) pickNight(''); return !!s || !!rule(); }, busy: () => !!play, on: () => !!night, leave() { stopPlay(); night = run = null; sheet.hidden = true; document.documentElement.classList.remove('night-sheet'); pick = says = ''; asking++; siteId = SITES[0].id; telId = SITES[0].telescopes[0]; fill(); }, _state: () => ({ night, run, O, ticks, evening, dawn, room, siteId, telId, pick, says, span: night && span() }) };
}
