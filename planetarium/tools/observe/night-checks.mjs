// The checks of unattended nights (js/imaging/night.js, sites.js, js/observe/weather.js, nightsky.js, planmount.js configFor), called by tools/check-observe.mjs.
import '../check-env.mjs';
import * as P from '../../js/imaging/plan.js';
import * as M from '../../js/observe/model.js';
import * as SI from '../../js/imaging/sites.js';
import { optics, cameraById } from '../../js/observe/equipment.js';
import { createPlanMount, configFor } from '../../js/observe/planmount.js';
import { loadConfig } from '../../js/observe/vendor/config.js';

export async function checkNight(ok, near) {
  console.log('== a night left to itself ==');
  const N = await import('../../js/imaging/night.js'), NS = await import('../../js/observe/nightsky.js'), W = await import('../../js/observe/weather.js'), HOUR = 3600e3;
  const placeOf = (siteId, telId) => { const site = SI.siteById(siteId), tel = SI.telescopeById(telId || site.telescopes[0]), mount = createPlanMount(configFor(site, tel, loadConfig)); return { site, tel, mount, moon: NS.moonFrom({ latitude: site.lat, longitude: site.lon, elevationM: site.elev }) }; };
  const HOME = placeOf('earlham'), clockOf = (tz) => { const f = new Intl.DateTimeFormat('en-GB', { timeZone: tz, hour: '2-digit', minute: '2-digit' }); return (t) => f.format(t); };
  const SIZE = { 'M 81': [21.6, 11.3], 'M 82': [11, 5.1], 'M 101': [24, 23.1], 'M 13': [16.5, 16.5], 'M 67': [33, 33], 'M 64': [10.5, 5.3], 'M 78': [4.5, 4.5] };
  const GOOD = { watch: true, flip: 'auto', recenter: true, recalibrate: true, limits: true, cooler: 'wait', dewHeater: true, close: true }, CAL = { dark: 10, flat: 10, bias: 10 };
  /** A run at a place. job: changes to the night's; set: changes to the careful settings; from, to: "22:30" for Start and Stop. */
  function go(no, { pl = HOME, night = NS.nightAt(no, pl.site.tz), target = night.job, job = {}, set = {}, from = null, to = null, filters = ['color'], freeGB, dark = pl.site.sky, seeing = pl.site.seeing } = {}) {
    const cam = pl.tel.home ? 'asi071' : pl.tel.camera.id, o = optics(cam, pl.tel.home ? 'edge07' : pl.tel.id, 1), at = (s) => { if (!s) return null; const [h, m] = s.split(':').map(Number); return night.noon + ((h + 12) % 24) * HOUR + m * 60e3; }, start = NS.eveningOf(night, pl.mount.sunAltitude);
    const J = P.makeJob({ target: { name: target.name, ra: target.ra, dec: target.dec }, camera: { id: cam, reducer: pl.tel.home ? 'edge07' : pl.tel.id, label: 'x', field: [o.wDeg, o.hDeg] }, cols: 1, rows: 1, angle: 0, frames: { count: target.count || 20, exposure: target.exposure || 120, gain: 0, bin: 1, ...job.frames }, dither: true, refocus: { rule: 'frames', every: 10 }, calibration: CAL, start: at(from), ...job, ...(job.frames ? { frames: { count: target.count || 20, exposure: target.exposure || 120, gain: 0, bin: 1, ...job.frames } } : {}) });
    const run = N.runNight({ job: J, night, set: { ...GOOD, endBy: at(to), ...set }, mount: pl.mount, moon: pl.moon, start, camera: { cooled: true, setC: -10, frameMB: o.wPx * o.hPx * 2 / 1e6 }, dark, seeing, filters, wheel: pl.tel.filters, field: { field: [o.wDeg, o.hDeg], scale: o.scale, size: target.size || SIZE[target.name] || null }, freeGB, clock: clockOf(pl.site.tz) });
    const r = N.reportOf(run); return { run, r, ids: r.problems.map((p) => p.id), night, start };
  }
  const M101 = { name: 'M 101', ra: 14.0535, dec: 54.3489, count: 60, exposure: 120 }, M81 = { name: 'M 81', ra: 9.9259, dec: 69.0653, count: 60, exposure: 120 };

  // ---- the same number, the same night
  { const a = go(3), b = go(3); ok(JSON.stringify([a.run.frames, a.run.log, a.night]) === JSON.stringify([b.run.frames, b.run.log, b.night]), 'the same night, job and settings give exactly the same frames, log and weather'); }
  { let same = 0; for (let k = 100; k < 200; k++) same += JSON.stringify(NS.nightAt(k, HOME.site.tz)) === JSON.stringify(NS.nightAt(k + 1, HOME.site.tz)); ok(same === 0, 'a hundred neighboring numbers are all different nights'); }

  // ---- a careful plan on every named night
  const CAREFUL = { 1: { from: '21:00', want: 60 }, 2: { from: '22:20', to: '00:00', want: 28 }, 3: { from: '21:30', to: '00:00', want: 45 }, 4: { from: '00:45', want: 45 }, 5: { from: '22:20', want: 100 }, 6: { target: M101, from: '22:00', want: 60 }, 7: { from: '21:40', want: 75 }, 8: { from: '20:30', to: '23:00', want: 45 } };
  for (const n of N.NIGHTS) {
    const { want, ...plan } = CAREFUL[n.no], x = go(n.no, plan), few = x.r.wanted - x.r.good; ok(x.ids.length === 0 && x.r.flawed + x.r.lost === 0 && Math.abs(x.r.good - want) <= 3 && x.run.closed, `night ${n.no}, ${n.name}, planned with care: ${x.r.good} good lights${few ? ` (${few} left out by the Stop time)` : ' of ' + x.r.wanted}, nothing wrong, telescope closed${x.ids.length ? ' BUT ' + x.ids.join() : ''}`);
  }
  { // the same night left without a look: what each night teaches
    const LESSON = { 1: ['sunrise'], 2: ['cloud'], 3: ['rain'], 4: ['wind'], 5: ['dew'], 6: ['moon'], 7: ['limit'], 8: ['low'] };
    for (const n of N.NIGHTS) { const x = go(n.no, { set: { ...N.NIGHT_DEFAULTS, cooler: 'wait' }, job: { calibration: {}, refocus: { rule: 'never', every: 20 } } }); ok(LESSON[n.no].every((id) => x.ids.includes(id)), `night ${n.no}, ${n.name}, left as it comes: ${x.ids.join(', ')}`); }
  }

  // ---- each thing that can go wrong: there when its cause is there, gone when only that cause is taken away
  const pair = (words, id, bad, good) => { const a = go(...bad), b = go(...good); ok(a.ids.includes(id) && !b.ids.includes(id), `${words}${a.ids.includes(id) ? '' : ` MISSING (${a.ids})`}${b.ids.includes(id) ? ` STILL THERE (${b.ids})` : ''}`); return [a, b]; };
  { const [a, b] = pair('rain: on the open telescope without Weather watch and with a run to the morning; not with Weather watch', 'rain', [3, { set: { watch: false, close: false } }], [3, { set: { close: false } }]); ok(a.r.problems[0].grave === 3 && !a.run.closed && b.run.closed && b.run.closed - b.night.truth.rain.from <= 180e3, 'with Weather watch the roof is closed within three minutes of the first drops'); }
  pair('rain: not when the run stops and closes before it', 'rain', [3, { set: { watch: false, close: false } }], [3, { to: '00:00', set: { watch: false } }]);
  pair('clouds: only when the run goes on into them', 'cloud', [2, { from: '22:20' }], [2, { from: '22:20', to: '00:00' }]);
  pair('wind: only in the windy hours', 'wind', [4, {}], [4, { from: '00:45' }]);
  pair('dew: only with the heater off', 'dew', [5, { from: '22:20', set: { dewHeater: false } }], [5, { from: '22:20' }]);
  { const x = go(1, { from: '21:00', set: { dewHeater: false } }); ok(!x.ids.includes('dew') && x.run.fog === 0, 'a dry night needs no dew heater'); }
  pair('twilight: only when started before dark', 'twilight', [1, { set: { cooler: 'on' } }], [1, { from: '21:00' }]);
  pair('Moon: only near the target', 'moon', [6, { from: '21:00' }], [6, { from: '22:00', target: M101 }]);
  { const lim = go(7, { from: '21:40', set: { flip: 'none' } }), last = lim.run.frames[lim.run.frames.length - 1], cross = HOME.mount.crossing(lim.night.job, lim.start).t, stop = lim.run.events.find((e) => e.kind === 'limit').t; ok(lim.ids.includes('limit') && !lim.ids.includes('collision') && near((stop - cross) / 60e3, 20, 1), `no flip planned, limits on: the mount stops ${((stop - cross) / 60e3).toFixed(0)} minutes past the meridian and nothing is hit (${lim.r.notTaken} lights not taken)`); void last; }
  { const long = { job: { frames: { count: 100 } }, from: '21:40' }, x = go(7, { ...long, set: { flip: 'none', limits: false } }), y = go(7, { ...long, set: { limits: false } }), hit = x.run.events.find((e) => e.kind === 'collision'); ok(hit && x.run.frames.every((f) => f.end <= hit.t) && x.r.problems[0].id === 'collision' && x.r.problems[0].check === 'flip' && !y.ids.includes('collision'), 'no flip and limits off: the camera meets the pier; with the flip planned it does not'); }
  pair('off target after the flip: only without centering again', 'offtarget', [7, { from: '21:40', set: { recenter: false } }], [7, { from: '21:40' }]);
  pair('trailed after the flip: only without calibrating the guider again', 'guide', [7, { from: '21:40', set: { recalibrate: false } }], [7, { from: '21:40' }]);
  { const x = go(7, { from: '21:40' }), t = x.run.flips[0], next = x.run.frames.find((f) => f.start > t); ok(x.run.flips.length === 1 && (next.start - t) / 1000 > 150, `a planned flip with centering and calibration costs ${((next.start - t) / 60e3).toFixed(1)} minutes before the next light`); }
  pair('below the limit: only when the job runs on after the target has sunk', 'low', [8, { from: '20:30' }], [8, { from: '20:30', to: '23:00' }]);
  pair('trees: only with the limits off', 'trees', [8, { from: '20:30', set: { limits: false } }], [8, { from: '20:30' }]);
  pair('camera not cold: only when it did not wait', 'warm', [1, { from: null, set: { cooler: 'on' } }], [1, { from: null }]);
  pair('out of focus: only without focus runs', 'focus', [1, { from: '21:00', job: { refocus: { rule: 'never', every: 20 } } }], [1, { from: '21:00' }]);
  pair('full disk: only without the room', 'disk', [1, { from: '21:00', freeGB: 3 }], [1, { from: '21:00' }]);
  pair('calibration frames: missed only when none were planned', 'cal', [1, { from: '21:00', job: { calibration: {} } }], [1, { from: '21:00' }]);
  pair('left open at sunrise: only with no end set', 'sunrise', [1, { from: '21:00', set: { close: false } }], [1, { from: '21:00' }]);
  pair('the night too short: only for a job longer than the night', 'dawn', [1, { from: '21:00', target: { ...M81, count: 300 }, job: { frames: { count: 300 } }, set: {} }], [1, { from: '21:00' }]);

  // ---- fairness, over many nights: nothing the forecast did not show; the forecast's chances are kept
  {
    const by = new Map(); let dry = 0, shift = 0, clear = 0, off = 0; for (let k = 9; k < 40000; k++) {
      const x = NS.nightAt(k, HOME.site.tz), c = Math.max(...x.hours.map((h) => h.rain)), R = x.truth.rain; by.set(c, [(by.get(c) || [0, 0])[0] + 1, (by.get(c) || [0, 0])[1] + !!R]); if (R && c === 0) dry++;
      if (R) { const wet = x.hours.filter((h) => h.rain > 0); shift = Math.max(shift, wet[0].t - R.from, R.to - (wet[wet.length - 1].t + HOUR)); }
      if (k < 400) for (let t = x.hours[0].t + HOUR; t < x.hours[15].t; t += 600e3) { const w = N.weatherAt(x, t), near3 = Array.from({ length: 13 }, (_, i) => (i - 6) / 12).map((d) => N.forecastAt(x, 'cloud', t + d * HOUR)); if (Math.max(...near3) <= 10 && !w.rain && w.mag > 0) clear++; if (!w.rain && (w.cloud > Math.max(...near3) + 10.01 || w.cloud < Math.min(...near3) - 10.01)) off++; }
    }
    const far = [...by].filter(([, [n]]) => n >= 100).map(([c, [n, r]]) => Math.abs(100 * r / n - c) / Math.sqrt(Math.max(1, c * (100 - c)) / n)); ok(dry === 0 && Math.max(...far) < 3.3, `rain falls as often as forecast (${[...by].filter(([, [n]]) => n >= 100).sort((a, b) => a[0] - b[0]).map(([c, [n, r]]) => `${c}%: ${(100 * r / n).toFixed(0)}`).join(', ')}), and never on a 0 % night`);
    ok(shift <= 30 * 60e3 + 1, `rain comes at most half an hour outside the hours forecast (${(shift / 60e3).toFixed(0)} min)`); ok(clear === 0 && off === 0, 'clouds: never where 10 % or less was forecast, always within half an hour and 10 % of the forecast');
  }
  { // whatever the weather, a careful student's telescope is safe
    let bad = 0, n = 0; for (let k = 100; k < 400; k++) { const x = go(k, { target: M81, from: null }); n++; if (x.r.problems.some((p) => p.grave > 1) || !x.run.closed) bad++; } ok(bad === 0, `${n} random nights with Weather watch, limits, flip and Park and close: the telescope is safe on every one`);
  }
  { const c = N.CHECKS.map((x) => x.id), used = new Set(); for (let k = 1; k <= 60; k++) for (const p of go(k, { target: k > 8 ? M81 : undefined, set: { ...N.NIGHT_DEFAULTS, limits: k % 2 === 0 }, job: { calibration: {}, refocus: { rule: 'never', every: 20 } } }).r.problems) used.add(p.check); ok([...used].every((x) => c.includes(x)) && N.CHECKS.every((x) => x.look && x.good && x.title), `every problem names a check of the list (${c.length} checks, ${N.MORNING.length} in the morning)`); }

  // ---- other observatories
  {
    // when a target crosses the meridian and sets, by textbook formulas, against the mount the simulator uses there
    const SID = 0.9972696; for (const s of SI.SITES) {
      const pl = placeOf(s.id), night = NS.nightAt(1, s.tz), t0 = NS.eveningOf(night, pl.mount.sunAltitude), tg = { ra: 12, dec: s.lat > 0 ? 10 : -10 }, gmst = (t) => { const d = t / 864e5 + 2440587.5 - 2451545; return (18.697374558 + 24.06570982441908 * d) % 24; }, yrs = (t0 / 864e5 + 2440587.5 - 2451545) / 36525, ra = tg.ra + (3.07496 + 1.33621 * Math.tan(tg.dec * Math.PI / 180) * Math.sin(tg.ra * Math.PI / 12)) / 3600 * 100 * yrs, dec = tg.dec + 20.0431 * Math.cos(tg.ra * Math.PI / 12) / 3600 * 100 * yrs;
      const ha = ((gmst(t0) + s.lon / 15 - ra) % 24 + 36) % 24 - 12, cross = t0 + (ha > 0 ? 24 - ha : -ha) * SID * HOUR, r = Math.PI / 180, fl = pl.tel.mount.floor, H = Math.acos((Math.sin(fl * r) - Math.sin(s.lat * r) * Math.sin(dec * r)) / (Math.cos(s.lat * r) * Math.cos(dec * r))) / r / 15, got = pl.mount.crossing(tg, t0), side = pl.mount.sides(tg, got.t - HOUR)[0], down = pl.mount.limits({ ...tg, side }, got.t - HOUR).find((l) => l.kind === 'altitude').at;
      ok(Math.abs(got.t - cross) < 60e3 && Math.abs(down - (got.t + H * SID * HOUR)) < 90e3, `${s.name}: a target crosses the meridian at ${clockOf(s.tz)(got.t)} and sinks below ${fl}° at ${clockOf(s.tz)(down)}, as the textbook formulas say`);
    }
    const n = (id) => { const pl = placeOf(id), night = NS.nightAt(1, pl.site.tz), t = NS.eveningOf(night, pl.mount.sunAltitude, 18); return { pl, t, up: (tg) => pl.mount.altitude(tg, t + 3 * HOUR) }; }, c = n('ctio'), e = n('earlham'); ok(c.up(M81) < 0 && e.up(M81) > 40 && c.up({ ra: 13.4467, dec: -47.4795 }) > 40 && e.up({ ra: 13.4467, dec: -47.4795 }) < 5, 'M 81 is up at Earlham and never at Cerro Tololo; Omega Centauri the other way round');
    const hour = SI.SITES.map((s) => { const pl = placeOf(s.id); return NS.eveningOf(NS.nightAt(1, s.tz), pl.mount.sunAltitude); }); ok(Math.max(...hour) - Math.min(...hour) > 12 * HOUR && new Set(hour).size === SI.SITES.length, 'night falls at six different moments, spread over more than twelve hours');
    const cen = { name: 'Omega Centauri', ra: 13.4467, dec: -47.4795, count: 40, exposure: 60, size: [36, 36] }, chile = go(1, { pl: placeOf('ctio', 'wide106'), night: NS.nightAt(1, 'America/Santiago'), target: cen, filters: ['L', 'R', 'G', 'B'], from: '23:30' }); ok(chile.ids.length === 0 && chile.r.good === 40 && ['L', 'R', 'G', 'B'].every((f) => chile.run.frames.filter((x) => x.filter === f).length === 10), `Omega Centauri from Cerro Tololo, planned with care: ${chile.r.good} of 40 good, ten in each filter${chile.ids.length ? ' BUT ' + chile.ids : ''}`);
    const fork = go(7, { pl: placeOf('lapalma', 'fork14'), night: NS.nightAt(1, 'Atlantic/Canary'), target: { ...M81, size: [10, 10], count: 200, exposure: 90 }, filters: ['Ha'], from: '21:00', set: { flip: 'none', recenter: false, recalibrate: false } }), cr = fork.run.frames.some((f) => f.start > placeOf('lapalma', 'fork14').mount.crossing(M81, fork.start).t); ok(cr && fork.run.flips.length === 0 && !fork.ids.includes('limit') && fork.r.good === 200, `a fork mount goes over the meridian without a flip (${fork.r.good} of 200 good${fork.ids.length ? ', ' + fork.ids : ''})`);
    ok(SI.TELESCOPES.every((t) => t.filters.every(SI.filterById)) && SI.SITES.every((s) => s.telescopes.every((t) => SI.TELESCOPES.some((x) => x.id === t))) && new Set(SI.SITES.map((s) => s.id)).size === SI.SITES.length, 'the tables of sites, telescopes and filters fit together');
    ok(near(60 * optics('ccd47', 'rc16', 1).wDeg, 9.97, 0.05) && near(optics('ccd47', 'rc16', 1).scale, 0.584, 0.01) && near(optics('cmos1600', 'wide106', 1).wDeg, 1.913, 0.01) && near(60 * optics('asi071', 'edge07', 1).wDeg, 29.68, 0.02), 'fields: 10.0′ for the 16-inch, 1.91° for the 4-inch, 29.7′ still for the C14');
  }
  { // field and filter mismatches: reported when there, and only then
    const at = (tel, size, filters, site = 'ctio') => go(1, { pl: placeOf(site, tel), night: NS.nightAt(1, SI.siteById(site).tz), target: { name: 'x', ra: 13.4467, dec: -47.4795, count: 24, exposure: 60, size }, filters, from: '23:30' });
    const big = at('rc16', [36, 36], ['jV']), fits = at('rc16', [8, 6], ['jV']), dot = at('wide106', [0.8, 0.6], ['L']), star = at('wide106', null, ['L']);
    ok(big.ids.join() === 'field' && big.run.misfit === 'small' && big.r.flawed === 24, 'a 36′ target in a 10′ field: reported, its lights flawed'); ok(!fits.ids.length && fits.r.good === 24, 'an 8′ target in the same field: nothing reported'); ok(dot.ids.join() === 'field' && dot.run.misfit === 'large', 'a target 32 pixels across: reported as a dot'); ok(!star.ids.length, 'a star has no size: nothing reported');
    const half = at('rc16', [8, 6], ['jV', 'Ha']), none = at('rc16', [8, 6], ['color']); ok(half.ids.join() === 'filter' && half.r.good === 12 && half.r.notTaken === 12, 'half the plan in a filter the wheel lacks: 12 good, 12 never taken, one problem'); ok(none.ids.includes('filter') && none.r.notTaken === 24 && none.run.closed, 'nothing but a missing filter: no lights, and the telescope is still put to bed');
  }

  // ---- the real forecast, and what happens without it
  {
    const site = SI.siteById('ctio'), noon = NS.noonAt([2027, 3, 10], site.tz), H = 72, t0 = noon - 24 * HOUR, make = (more = {}) => ({ hourly: { time: Array.from({ length: H }, (_, i) => (t0 + i * HOUR) / 1000), cloud_cover: Array(H).fill(23), precipitation_probability: Array(H).fill(4), wind_speed_10m: Array(H).fill(11.4), temperature_2m: Array.from({ length: H }, (_, i) => i / 10), dew_point_2m: Array(H).fill(-3), relative_humidity_2m: Array(H).fill(40), ...more } }), says = (body, status = 200) => async (u) => { url = u; return { ok: status === 200, status, json: async () => body }; }; let url = '';
    const good = await W.realForecast(site, noon, { get: says(make()) }), h = good.hours; ok(h && h.length === 17 && h[0].t === noon + 5 * HOUR && h[0].cloud === 25 && h[0].rain === 0 && h[0].wind === 11 && near(h[0].temp, 2.9, 1e-9), 'a real forecast becomes the seventeen hours of the night');
    const q = new URL(url).searchParams; ok([...q.keys()].join() === 'latitude,longitude,hourly,timeformat,timezone,past_days,forecast_days' && q.get('latitude') === '-30.169' && url.startsWith('https://api.open-meteo.com/'), 'the request holds the site’s coordinates and the list of quantities, nothing else');
    const n2 = noon + 24 * HOUR, bad = [['no network', async () => { throw new TypeError('Failed to fetch'); }], ['an error from the service', says({}, 503)], ['an empty answer', says({})], ['missing numbers', says(make({ cloud_cover: Array(H).fill(null) }))], ['the wrong days', says({ hourly: { ...make().hourly, time: make().hourly.time.map((x) => x + 1e7) } })], ['no answer', (u, o) => new Promise((_, no) => o.signal.addEventListener('abort', () => no(new Error('aborted'))))]];
    for (const [words, get] of bad) { const r = await W.realForecast(site, n2, { get, wait: 50 }); ok(!r.hours && r.problem, `${words}: said in words (${r.problem}), no crash`); }
    const night = N.nightFrom({ no: 123456, name: 'Tonight', date: [2027, 3, 10], noon, hours: h }), a = go(0, { pl: placeOf('ctio', 'wide106'), night, target: { name: 'x', ra: 13.4467, dec: -47.4795, count: 10, exposure: 60 }, filters: ['L'], from: '23:30' }); ok(a.run.frames.length === 10 && !night.truth.rain, `a night runs on a real forecast${a.run.frames.length === 10 ? '' : JSON.stringify([a.run.log, a.r.problems])}`);
  }
  { // the instructor's link
    const R = SI.nightRule, j = JSON.stringify; ok(R('?observe=1', 'ctio') === null && R('?night=clear', 'ctio').kind === 'clear' && R('?night=3', 'earlham').no === 3 && R('?night=real', 'sso').kind === 'real', 'night=clear, night=3 and night=real hold for every site');
    ok(R('?night=ctio:clear', 'earlham') === null && R('?night=ctio:clear', 'ctio').kind === 'clear' && j(R('?night=real,earlham:2', 'earlham')) === j({ kind: 'no', no: 2 }) && R('?night=real,earlham:2', 'sso').kind === 'real', 'night=ctio:clear holds for that site alone; a plain entry is for the others'); ok(R('?night=banana', 'ctio') === null && R('?night=0', 'ctio') === null && R('?night=ctio:9999999', 'ctio') === null, 'an override that makes no sense is ignored');
    const c = NS.nightAt(1, 'America/Santiago', { date: [2027, 4, 20], name: 'Clear tonight' }); ok(c.job === null && c.date.join() === '2027,4,20' && c.hours.every((h) => h.cloud === 0 && h.rain === 0) && !c.truth.rain, 'a clear night on another date is clear');
  }

  // ---- the frames
  {
    const cam = { ...cameraById('asi071'), w: 400, h: 300 }, tel = optics('asi071', 'edge07', 1).tel, focal = optics('asi071', 'edge07', 1).focal, c = [1, 0, 0], base = { cam, tel, focal, reducerT: 0.95, bin: 1, gain: 90, exposure: 60, pa: 0, centre: c, stars: { n: 0, vec: [], v: [], bv: [] }, skyMu: 19.5, seeing: 3, airmass: 1.2, seed: 7 };
    const green = (f) => { const v = []; for (let y = 0; y < 300; y += 2) for (let x = 1; x < 400; x += 2) v.push((f.data[y * 400 + x] - M.MODEL.BIAS16) / 4 * k); const m = v.reduce((a, b) => a + b) / v.length; return [m, v.reduce((a, b) => a + (b - m) ** 2, 0) / v.length]; }, k = cam.fullWell / 16383 * 10 ** (-90 / 200);
    const a = green(M.makeFrame(base)), b = green(M.makeFrame({ ...base, skyMu: 17 })), rate = M.skyRate(cam, 17, optics('asi071', 'edge07', 1).scale, { tel, reducerT: 0.95 })[1] * 60; ok(near(b[0] / a[0], 10, 0.4) && near(b[0] / rate, 1, 0.03), `a sky 2.5 magnitudes brighter puts ten times the electrons in a pixel (${(b[0] / a[0]).toFixed(1)})`);
    const rn = 2.7; ok(near(b[1] / (b[0] + rn * rn), 1, 0.05) && near(a[1] / (a[0] + rn * rn), 1, 0.07), `its noise is the photons' own plus the read noise (variance over mean ${(b[1] / b[0]).toFixed(2)}; ${b.map((x) => x.toFixed(0))}, ${a.map((x) => x.toFixed(0))})`);
    let lone = 0; const star = (more) => { const f = M.makeFrame({ ...base, stars: { n: 1, vec: c, v: [12], bv: [0.6] }, ...more }), g = M.makeFrame({ ...base, ...more }); let s = 0; for (let i = 0; i < f.data.length; i++) s += f.data[i] - g.data[i]; return s; }; lone = star({}); ok(near(star({ dimMag: 2.5 }) / lone, 0.1, 0.012), 'cloud or dew that takes 2.5 magnitudes leaves a tenth of a star’s light');
    ok(near(star({ blurArc: 4 }) / lone, 1, 0.03), 'a star out of focus is spread out, not dimmed');
    const same = M.makeFrame(base), again = M.makeFrame({ ...base }); ok(same.data.every((x, i) => x === again.data[i]), 'a frame made twice is the same in every pixel');
    const mono = cameraById('cmos1600'), glass = (id) => { const f = SI.filterById(id); return { ...mono, filter: { id, band: f.band, peak: f.peak } }; }, open = M.bandIntegrals(mono, 0.6)[0], got = Object.fromEntries(['L', 'R', 'Ha', 'jV'].map((id) => [id, M.bandIntegrals(glass(id), 0.6)[0] / open])); ok(got.L < 0.95 && got.L > 0.6 && got.R < 0.4 && got.R > 0.2 && got.Ha < 0.02 && got.Ha > 0.008, `through a filter a star gives less: L ${(100 * got.L).toFixed(0)} %, R ${(100 * got.R).toFixed(0)} %, Hα ${(100 * got.Ha).toFixed(1)} % of the light without one`);
    const nm = [477, 623, 762], plain = M.bandWeights(mono, nm, true)[0], ha = M.bandWeights(glass('Ha'), nm, true)[0], o3 = M.bandWeights(glass('OIII'), nm, true)[0]; ok(ha[1] / plain[1] > 0.85 && ha[0] === 0 && o3[0] / plain[0] > 0.85 && o3[1] === 0, 'glowing hydrogen passes Hα and not O III; glowing oxygen the other way round');
  }
  { // the sky's light: published numbers
    const full = (sep) => N.skyOf({ dark: 21.7, moon: N.moonFlux({ sep, moonAlt: 50, alt: 50, phase: 0 }) }).mu; ok(near(full(60), 18.2, 0.3) && full(20) < full(60) && full(60) < full(90), `full Moon 60° away on a dark site: ${full(60).toFixed(1)} mag per square arcsecond (Krisciunas and Schaefer 1991)`); ok(N.twilightFlux(-18) === 0 && near(N.muOf(N.twilightFlux(-12)), 19.7, 0.3) && N.moonFlux({ sep: 30, moonAlt: -1, alt: 50, phase: 0 }) === 0, 'no twilight with the Sun 18° down, no moonlight with the Moon down');
  }
}
