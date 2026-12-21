// observe/follow.js: the view following the telescope ("View follows"). It drives the camera through nav.js until anything else
// wants the view: a drag, a zoom, a search, a flight to an object. Then it lets go at once, leaving the picture where it is, and
// stays off until it is switched on again. `yields` tells input.js that a zoom (wheel, pinch, + and -) also takes the view back.
import { setDriver, driven, releaseDriver, takeView, stopTracking } from '../nav.js';
import { state } from '../state.js';
import { sameRef } from '../objects.js';

/** step(now, frame) -> moving: puts the camera on the telescope. aimedAt() -> the object the telescope is on (null while it slews). */
export function createFollow({ step, aimedAt = () => null, onChange = () => {} }) {
  const onTarget = () => { const r = aimedAt(); return !!(r && state.tracking && sameRef(r, state.trackRef)); };
  const f = {
    /** Should the next Go be followed? True at first; false once somebody has taken the view back. */
    wanted: true,
    active: () => driven() === driver,
    start() {
      f.wanted = true;
      if (state.tracking && !onTarget()) stopTracking();        // the telescope is followed now, not the object searched for before
      setDriver(driver); onChange();
    },
    stop() { if (f.active()) releaseDriver('view'); },
  };
  const driver = {
    step, yields: true, clampFov: (x) => x,
    release() {
      if (!f.active()) return;
      f.wanted = false; setDriver(null);
      // an object the planetarium itself follows stays followed, from where it is on the screen now: nothing jumps
      if (onTarget()) takeView(); else if (state.tracking) stopTracking();
      onChange();
    },
  };
  return f;
}
