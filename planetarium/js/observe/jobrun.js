// observe/jobrun.js: carrying out a job (imaging/plan.js) against a clock. The steps come from the planner's own generator; what each one DOES is the
// caller's `drive`, so this file knows no mount, no camera and no page. In the simulator the clock is the planetarium's (real time, ×10, ×100, ×1000, or
// moved to the end) and the drive is observe/planui.js. It never looks at the wall clock except to stop working after `msBudget`, so that the page can
// draw in between.
//
// drive: { begin(step, t) -> { seconds (how long it will really take; absent: as planned), refused: [reasons] (a slew the safety gate stopped) },
//          end(step, t), over(why, t) (once: 'done' or 'stopped') }
import { jobSteps, timeBudget } from '../imaging/plan.js';

export function createRun({ job, mount, start, from, drive }) {
  const plan = timeBudget(job, mount, { t: start, from }), lost = [], steps = jobSteps(job, mount, { t: start, from, lost });
  const R = { job, plan, lost, start, t: start, now: null, count: 0, over: null, planned: plan.steps.length, lights: 0 };
  function open(q) {
    if (q.done) { R.now = null; R.over = 'done'; drive.over('done', R.t); return; }
    const s = { ...q.value, start: R.t }, did = drive.begin(s, R.t) || {};
    s.refused = did.refused || null; s.end = R.t + (s.refused ? 0 : did.seconds ?? s.seconds) * 1000; R.now = s;
  }
  /** Carry on to time t. Returns true when it got there (or the job is over), false when msBudget ran out first: call it again. */
  R.advance = (t, msBudget = Infinity) => {
    const t0 = performance.now();
    while (R.now && R.now.end <= t) {
      const s = R.now; R.t = s.end; if (!s.refused) drive.end(s, s.end); R.count++; if (s.kind === 'expose' && s.panel) R.lights++;
      open(steps.next({ t: s.end, refused: s.refused }));
      if (performance.now() - t0 > msBudget) return !R.now || R.now.end > t;
    }
    return true;
  };
  /** Seconds to go at time t: the plan's, moved by as much as the run is ahead of it or behind. */
  R.left = (t) => { if (!R.now) return 0; const p = plan.steps[R.count]; return Math.max(0, (plan.end + (p ? R.now.start - p.start : 0) - t) / 1000); };
  R.stop = (t) => { if (R.over) return; const s = R.now; steps.return(); R.now = null; R.over = 'stopped'; R.t = t; drive.over('stopped', t, s); };
  open(steps.next());
  return R;
}
