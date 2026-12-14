// Section 35 of tools/check.mjs: the state that Undo and "Back to this step" put back (js/labs/snapshot.js), the stack of
// jumps (js/undo.js) and the step's memory (js/labs/stepback.js). A failure throws.
export async function checkUndo({ line }) {
  const need = (ok, what) => { if (!ok) throw new Error('undo: ' + what); };
  const { state, emit } = await import('../js/state.js');
  const { cam, update } = await import('../js/camera.js');
  const { getFrame } = await import('../js/skyframe.js');
  const Ck = await import('../js/clock.js'), nav = await import('../js/nav.js'), C = await import('../js/catalog.js');
  const Sn = await import('../js/labs/snapshot.js'), U = await import('../js/undo.js'), SB = await import('../js/labs/stepback.js'), H = await import('../js/labs/hidden.js');
  const { cmp } = await import('../js/labs/compare.js'), { trail } = await import('../js/labs/trails.js');
  await C.loadAllTiers();
  const was = Sn.capture();
  state.ephemeral = true;            // (nothing is written to storage by the checks)

  // ---- round trip: every field back exactly (camera angles to 1e-9 degree), from a state unlike the one it replaces
  const setA = () => {
    state.timeMs = Date.UTC(2026, 11, 20, 12, 0, 0) + 0.123; state.rate = 1000; state.playing = false;
    state.loc = { name: 'Cape Town', region: 'South Africa', lat: -33.9249, lon: 18.4241, elev: 12, tz: 'Africa/Johannesburg' };
    state.vantage = null; state.surface = null; state.mount = 'eq';
    Object.assign(state.show, { ecliptic: true, eqGrid: true, conLines: false, atmosphere: false }); state.fx.aberration = false; state.lightTime = false; state.land = 'flat'; state.bortle = 2;
    cmp.obs2 = { name: 'Oslo', region: '', lat: 59.91, lon: 10.75, elev: 0, tz: 'Europe/Oslo' }; cmp.align = 'sun';
    Object.assign(trail, { on: true, body: 'Venus', step: 5 * 86400000, before: 30, after: 30, frame: 'stars', t0: state.timeMs });
    const ref = { kind: 'body', id: 'Venus' }; nav.select(ref); nav.track(ref); cam.fov = 3.21; update(getFrame()); nav.setOffset([0.4, -0.3, 12]); nav.stepNav(performance.now(), getFrame());
  };
  setA();
  const A = Sn.capture();
  need(A.hold && A.tracking, 'the offset of the followed object is captured');
  // somewhere else entirely: the solar-system view, now, another place, other switches, nothing followed
  state.vantage = 'Above'; state.aboveAU = 3; state.aboveLat = 20; state.aboveLon = 100; state.abovePan = [0.1, 0.2, 0]; state.aboveTarget = 'Mars';
  Ck.setNow(); state.loc = { name: 'Paris', region: 'France', lat: 48.86, lon: 2.35, elev: 0, tz: 'Europe/Paris' }; state.mount = 'altaz';
  Object.assign(state.show, { ecliptic: false, eqGrid: false, conLines: true, atmosphere: true }); state.fx.aberration = true; state.lightTime = true; state.land = 'meadow'; state.bortle = 7;
  cmp.obs2 = null; trail.on = false; nav.stopTracking(); nav.select(null); cam.lon = 33; cam.lat = -10; cam.fov = 80; cam.roll = 5;
  need(Sn.differences(A, Sn.capture()).length >= 15, 'the second state differs in most fields: ' + Sn.differences(A, Sn.capture()));
  Sn.restore(A);
  const B = Sn.capture(), dif = Sn.differences(A, B);
  need(dif.length === 0 && Sn.same(A, B), 'round trip differs in ' + dif.join(', '));
  need(B.timeMs === A.timeMs && B.loc.lat === A.loc.lat && B.loc.tz === A.loc.tz && B.mount === 'eq' && B.show.eqGrid && !B.show.conLines && !B.fx.aberration && B.trail.body === 'Venus' && B.obs2.name === 'Oslo', 'fields');
  // and the solar-system view itself, exactly (distance, direction, target)
  state.vantage = 'Above'; state.aboveAU = 3; state.aboveLat = 20; state.aboveLon = 100; state.abovePan = [0.1, 0.2, 0]; state.aboveTarget = null; nav.stopTracking(); cam.lon = 12.5; cam.lat = -40.25; cam.fov = 80; cam.roll = 0; update(getFrame());
  const O = Sn.capture(); setA(); Sn.restore(O); const O2 = Sn.capture();
  need(Sn.same(O, O2) && O2.vantage === 'Above' && O2.above.au === 3 && O2.above.pan[1] === 0.2, 'solar-system view: ' + Sn.differences(O, O2));
  need(JSON.parse(JSON.stringify(Sn.forStorage(O2))).above.lon === 100, 'stored form');
  line(`  capture -> elsewhere (${Sn.differences(A, O).length} fields differ) -> restore: identical, date to the millisecond, place, view mode (sky / solar-system view), direction, zoom and roll to 1e-9 deg, offset of the followed object, switches, effects, tools`);

  // ---- the stack of jumps
  U.setSnapshots({ capture: Sn.capture, restore: Sn.restore, same: Sn.same });
  setA(); nav.stopTracking(); state.vantage = null; update(getFrame());
  const s0 = Sn.capture();
  await U.jump('Jumped to the current time', Ck.setNow);
  await U.jump('Moved to Paris', () => { state.loc = { name: 'Paris', region: '', lat: 48.86, lon: 2.35, elev: 0, tz: 'Europe/Paris' }; emit('loc'); });
  await U.jump('Switched to the solar-system view', () => { state.vantage = 'Above'; emit('loc'); });
  need(U.undoCount() === 3, 'three jumps ' + U.undoCount());
  await U.jump('Jumped to the current time', () => {});            // nothing moved: not kept
  need(U.undoCount() === 3, 'a jump that moves nothing is not kept');
  await U.undo(); need(state.vantage === null && state.loc.name === 'Paris', 'undo 1');
  await U.undo(); need(state.loc.name === s0.loc.name && Math.abs(state.timeMs - Date.now()) < 5000, 'undo 2');
  await U.undo(); need(Sn.same(Sn.capture(), s0), 'undo 3: ' + Sn.differences(s0, Sn.capture()));
  need(U.undoCount() === 0 && (await U.undo()) === false, 'empty');
  for (let k = 0; k < 13; k++) await U.jump('step ' + k, () => Ck.setTime(state.timeMs + 86400000 * 400));
  need(U.undoCount() === 10, 'at most 10 kept: ' + U.undoCount());
  while (U.undoCount()) await U.undo();
  need(Math.abs(state.timeMs - (s0.timeMs + 3 * 400 * 86400000)) < 1, 'ten undone, the three oldest stay done');
  Sn.restore(s0);
  for (const d of [1, 2, 3]) await U.jump('Changed the date', () => Ck.setTime(s0.timeMs + d * 86400000), { kind: 'progress', merge: 'date' });
  need(U.undoCount() === 1, 'a date typed box by box is one jump'); await U.undo(); need(state.timeMs === s0.timeMs, 'merged undo');
  line('  jumps: three undone one after another; one that moves nothing is not kept; at most 10 kept; a date typed box by box is one');

  // ---- Back to this step: where the step began, where the student was working, wandering off
  SB.initStepBack(); H.running.id = 'elongation';
  Sn.restore(s0); SB.stepEntered(1);
  const m = SB.stepMemory();
  need(m.here === m.begin, 'entered');
  Ck.stepTime(86400000 * 3);                                       // the student steps the clock (progress)
  const worked = state.timeMs;
  need(m.here !== m.begin && m.here.timeMs === worked && !m.wandered, 'a clock step is kept');
  cam.fov = 7; update(getFrame());                                 // then drags / zooms (not kept) ...
  const dragged = Sn.capture();
  await U.jump('Jumped to the current time', Ck.setNow);           // ... and presses "now" by mistake
  need(m.wandered && Sn.same(m.here, dragged), 'the state just before the jump is where the student was');
  Ck.stepTime(86400000);                                           // a step in the wrong year is not progress
  need(Sn.same(m.here, dragged), 'a clock step after wandering off is not kept');
  await SB.backToStep('here');
  need(Sn.same(Sn.capture(), dragged) && !m.wandered, 'Back to this step: ' + Sn.differences(dragged, Sn.capture()));
  await U.undo();                                                  // "Back" pressed by mistake: undone, wandered again
  need(m.wandered && Math.abs(state.timeMs - Date.now()) < 3 * 86400000, 'Back undone');
  await SB.backToStep('here');
  emit('progress', 'measure');                                     // a measurement: kept
  need(Sn.same(m.here, Sn.capture()), 'a measurement is kept');
  await SB.backToStep('begin');
  need(Sn.same(Sn.capture(), m.begin) && m.here === m.begin && state.timeMs === s0.timeMs, 'Start of step');
  // a drag or a time run that ends far off: Back puts back the last kept state
  Ck.stepTime(3600000); const k2 = Sn.capture(); state.timeMs += 86400000 * 40; cam.lon += 50; update(getFrame());
  await SB.backToStep('here'); need(Sn.same(Sn.capture(), k2), 'after a time run');
  H.running.id = null; SB.stepLeft();
  line('  Back to this step: clock steps and measurements kept; the state before a jump kept, steps after it not; Back, Undo of Back, Start of step, a time run undone');

  Sn.restore(was); state.ephemeral = false;
}
