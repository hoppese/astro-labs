// picks.js: every drawn object registers its screen position here each frame, so a click can be
// resolved to "the thing the user meant" without re-projecting the catalogs.

import { landHiddenAt } from './render/landscape.js';

const items = [];
export function beginPicks() { items.length = 0; }
/** r = drawn radius in px (bigger things are easier to hit), mag = brightness for tie-breaking. */
/** area (deep-sky objects): the drawn outline {rx, ry, rot}, an ellipse in px; a click inside it reaches the object. */
export function addPick(x, y, r, mag, ref, area) { items.push({ x, y, r, mag, ref, area }); }
const inside = (it, x, y) => {
  const a = it.area, dx = x - it.x, dy = y - it.y, c = Math.cos(a.rot), s = Math.sin(a.rot);
  const u = dx * c + dy * s, v = -dx * s + dy * c, rx = a.rx + 3, ry = Math.max(a.ry, 3) + 3;
  return (u / rx) ** 2 + (v / ry) ** 2 <= 1;
};

/** Nearest registered object to (x, y), or null. Bright objects win over faint neighbors. */
export function pickAt(x, y, slop = 12) {
  let best = null, bestScore = Infinity;
  // a star or deep-sky object behind the disc of the Sun, the Moon or a resolved planet cannot be seen, so it cannot be picked
  const discs = items.filter((it) => it.ref && it.ref.kind === 'body' && it.r >= 9);
  // nor can anything behind a hill or a tree of the landscape (render/landscape.js); a click on the land itself reaches no outline
  const onLand = landHiddenAt(x, y);
  for (const it of items) {
    const d = Math.hypot(it.x - x, it.y - y);
    if (d <= Math.max(slop, it.r + 4) && landHiddenAt(it.x, it.y)) continue;
    if (discs.length && it.ref.kind !== 'body') { let hidden = false; for (const b of discs) if (Math.hypot(it.x - b.x, it.y - b.y) < b.r - 0.5) { hidden = true; break; } if (hidden) continue; }
    const reach = Math.max(slop, it.r + 4);
    if (d > reach) continue;
    // distance in units of reach, nudged so that of two overlapping candidates the brighter wins
    const score = d / reach + 0.04 * (it.mag ?? 10) + (d <= it.r ? -0.5 : 0);
    if (score < bestScore) { bestScore = score; best = it; }
  }
  // inside the outline of a galaxy, nebula or globular cluster: the object, unless the click is right on a star's dot (the
  // stars inside a galaxy's outline are foreground stars; the faint field stars used to win every click there).
  // Of nested outlines (M32 inside M31) the smallest.
  const POINT = { star: 1, gaia: 1, tr: 1, con: 1 };       // things drawn as a dot or a label: they keep a click right on them
  if (!onLand && (!best || POINT[best.ref.kind] || best.ref.kind === 'dso')) {
    let inner = null;
    for (const it of items) if (it.area && it.ref.kind === 'dso' && inside(it, x, y) && (!inner || it.area.rx * it.area.ry < inner.area.rx * inner.area.ry)) inner = it;
    if (inner) {
      // a supernova in its galaxy, and a star in an open cluster (the clusters lab picks members one by one), keep their full reach
      const full = best && (best.ref.kind === 'tr' || inner.area.cls === 'oc');
      const onDot = best && POINT[best.ref.kind] && Math.hypot(best.x - x, best.y - y) <= (full ? Math.max(slop, best.r + 4) : best.ref.kind === 'gaia' ? Math.max(best.r + 2, 4) : Math.max(best.r + 3, 6));
      if (!onDot && !(best && best.ref.kind === 'dso' && Math.hypot(best.x - x, best.y - y) <= Math.max(slop, best.r + 4) && best.area && best.area.rx * best.area.ry <= inner.area.rx * inner.area.ry)) best = inner;
    }
  }
  // a moon in front of the disc: the small thing under the pointer, not the big one behind it
  if (best && best.ref.kind === 'body' && best.r >= 9) {
    let bd = Math.max(8, slop * 0.6);
    for (const it of items) if (it.ref && it.ref.kind === 'body' && it.r < best.r / 3) { const d = Math.hypot(it.x - x, it.y - y); if (d <= Math.max(bd, it.r)) { bd = d; best = it; } }
  }
  return best ? best.ref : null;
}
export const allPicks = () => items;
