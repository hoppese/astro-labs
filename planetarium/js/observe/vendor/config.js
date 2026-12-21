// VENDORED COPY from telescope-control (Seth Hopper's private repo), version 0.0.1, commit 9035170 (2026-12-21):
//   RAW_CONFIG = telescope.config.json, unchanged (its "//" keys are notes for people);
//   stripNotes, merge, RANGES, validateConfig = server/config.js, unchanged;
//   loadConfig = server/config.js's, adapted for the browser: it reads RAW_CONFIG instead of the file (no node:fs, no env).
// Do not edit here: change it in telescope-control and copy it again. Tests: planetarium/tools/observe/tc-tests.
// The observing simulator (js/observe/) gives the safety gate this configuration with only the site replaced by the
// planetarium's place, so the gate behaves exactly as it does at the telescope.
// ----------------------------------------------------------------------------------------------------------------

export const RAW_CONFIG =
{
  "//": "Telescope control settings. Plain JSON: keys starting with // are notes for people and are ignored. Every limit is explained in docs/DESIGN.md (section 'Mount safety'). Defaults are deliberately cautious.",

  "allowRealHardware": false,
  "//allowRealHardware": "Leave this false. While false, the server refuses to talk to anything except the built-in simulator. Turning it on is a decision for the first night with real hardware (see docs/DESIGN.md, 'First night with real hardware').",

  "readOnly": false,
  "//readOnly": "true = the server reads the devices and offers Stop, but refuses every other command. Use it for the first connection to real hardware.",

  "alpaca": {
    "baseUrl": "simulator",
    "//baseUrl": "'simulator' starts the built-in simulated devices. Later: ASCOM Remote Server on the same Windows computer, http://127.0.0.1:11111",
    "timeoutMs": 2500,
    "devices": { "telescope": 0, "camera": 0, "focuser": 0, "filterwheel": 0, "switch": 0 }
  },

  "listen": {
    "host": "127.0.0.1",
    "port": 8742,
    "//host": "127.0.0.1 = the panel opens only on the telescope computer itself (stage 1, local only). Later, with IT's approval, this could be the computer's address on a private dome-only or campus-only network. Never 0.0.0.0. See docs/DESIGN.md, 'What IT must approve'."
  },

  "site": {
    "name": "Earlham College, Richmond, Indiana",
    "latitude": 39.8244,
    "longitude": -84.9142,
    "elevationM": 300,
    "//": "Coordinates of the historic Earlham College Observatory (39 49 28 N, 84 54 51 W, from Wikipedia). UNVERIFIED for the C14 dome: replace with a GPS reading at the pier. Elevation is a rough guess."
  },

  "limits": {
    "altitudeFloorDeg": 15,
    "//altitudeFloorDeg": "Never point lower than this above the horizon (dome wall, trees, buildings).",
    "decMinDeg": -35,
    "decMaxDeg": 90,
    "counterweightUpLimitDeg": 5,
    "//counterweightUpLimitDeg": "How far the counterweight bar may rise ABOVE horizontal (the tube past the meridian). The CGX-L manual says its own limit lets it track 20 degrees past the meridian; we stop well before that.",
    "trackingWarnMinutes": 30,
    "//trackingWarnMinutes": "Warn (but allow) a slew when the target will reach the counterweight limit within this many minutes of tracking.",
    "maxManualRateDegPerSec": 1.0,
    "//maxManualRateDegPerSec": "Fastest allowed hand-paddle (jog) speed from the panel.",
    "maxPlausibleRateDegPerSec": 8.0,
    "//maxPlausibleRateDegPerSec": "If two readings differ by more than this per second the position is treated as nonsense (the CGX-L's top speed is 4 degrees per second per axis, so up to about 5.7 degrees per second on the sky).",
    "positionToleranceDeg": 1.0,
    "//positionToleranceDeg": "The mount's own altitude/azimuth must agree with ours (computed from its RA/Dec, our clock and our site) within this angle.",
    "siderealTimeToleranceMin": 2.0,
    "siteToleranceDeg": 0.05,
    "slewMarginSec": 30,
    "//slewMarginSec": "A slew that takes this much longer than its distance needs at the mount's speed is aborted.",
    "assumedSlewRateDegPerSec": 2.0,
    "motionTripwireAltDeg": -10,
    "//motionTripwireAltDeg": "If the mount ever reports pointing below this altitude while moving, the server aborts the motion at once."
  },

  "sun": {
    "avoidanceEnabled": true,
    "avoidanceDeg": 30,
    "sunUpAltitudeDeg": -6,
    "//": "When the Sun is above sunUpAltitudeDeg, no slew may end or pass within avoidanceDeg of it. For the night telescope this stays on. A future solar-telescope profile (the Lunt) would turn it off deliberately."
  },

  "connection": {
    "pollMs": 1000,
    "staleAfterMs": 3000,
    "lostAfterMs": 10000,
    "jogTimeoutMs": 1200,
    "//jogTimeoutMs": "A hand-paddle move from the panel must be renewed this often or the server stops the axis (dead-man rule for a closed laptop).",
    "watchdogMs": 5000
  },

  "camera": { "maxExposureSec": 600, "maxBin": 4 },
  "focuser": { "maxStepPerMove": 5000 },

  "log": { "dir": "logs", "keep": 500 }
};

function stripNotes(v) {
  if (Array.isArray(v)) return v.map(stripNotes);
  if (v && typeof v === 'object') {
    const out = {};
    for (const [k, x] of Object.entries(v)) if (!k.startsWith('//')) out[k] = stripNotes(x);
    return out;
  }
  return v;
}

function merge(base, over) {
  if (!over || typeof over !== 'object' || Array.isArray(over)) return over === undefined ? base : over;
  const out = { ...base };
  for (const [k, v] of Object.entries(over)) out[k] = (base && typeof base[k] === 'object' && !Array.isArray(base[k])) ? merge(base[k], v) : v;
  return out;
}

// [path, min, max]: every number the safety logic depends on, with the range it must fall in.
const RANGES = [
  ['site.latitude', -90, 90], ['site.longitude', -180, 180],
  ['limits.altitudeFloorDeg', 0, 60], ['limits.decMinDeg', -90, 90], ['limits.decMaxDeg', -90, 90],
  ['limits.counterweightUpLimitDeg', -30, 15], ['limits.trackingWarnMinutes', 0, 600],
  ['limits.maxManualRateDegPerSec', 0.01, 3], ['limits.maxPlausibleRateDegPerSec', 1, 20],
  ['limits.positionToleranceDeg', 0.05, 5], ['limits.siderealTimeToleranceMin', 0.1, 10],
  ['limits.siteToleranceDeg', 0.001, 1], ['limits.slewMarginSec', 5, 300],
  ['limits.assumedSlewRateDegPerSec', 0.1, 5], ['limits.motionTripwireAltDeg', -45, 10],
  ['sun.avoidanceDeg', 5, 90], ['sun.sunUpAltitudeDeg', -18, 5],
  ['connection.pollMs', 200, 5000], ['connection.staleAfterMs', 500, 30000], ['connection.lostAfterMs', 1000, 120000],
  ['connection.jogTimeoutMs', 300, 5000], ['connection.watchdogMs', 1000, 60000],
  ['camera.maxExposureSec', 0.001, 3600], ['camera.maxBin', 1, 8], ['focuser.maxStepPerMove', 1, 100000],
  ['alpaca.timeoutMs', 200, 30000], ['listen.port', 0, 65535],
];

function get(obj, path) { return path.split('.').reduce((o, k) => (o == null ? undefined : o[k]), obj); }

export function validateConfig(c) {
  const problems = [];
  for (const [path, min, max] of RANGES) {
    const v = get(c, path);
    if (typeof v !== 'number' || !Number.isFinite(v)) problems.push(`${path} must be a number (it is ${JSON.stringify(v)})`);
    else if (v < min || v > max) problems.push(`${path} = ${v} is outside the allowed range ${min} to ${max}`);
  }
  if (typeof c.allowRealHardware !== 'boolean') problems.push('allowRealHardware must be true or false');
  if (typeof c.readOnly !== 'boolean') problems.push('readOnly must be true or false');
  if (get(c, 'limits.decMinDeg') >= get(c, 'limits.decMaxDeg')) problems.push('limits.decMinDeg must be below limits.decMaxDeg');
  if (get(c, 'connection.staleAfterMs') >= get(c, 'connection.lostAfterMs')) problems.push('connection.staleAfterMs must be shorter than connection.lostAfterMs');
  if (typeof get(c, 'sun.avoidanceEnabled') !== 'boolean') problems.push('sun.avoidanceEnabled must be true or false');
  if (typeof get(c, 'alpaca.baseUrl') !== 'string') problems.push('alpaca.baseUrl must be text');
  return problems;
}

/** The configuration with `overrides` applied, validated (as server/config.js loadConfig, but from RAW_CONFIG). Throws with every problem listed. */
export function loadConfig({ overrides = {} } = {}) {
  const c = merge(stripNotes(RAW_CONFIG), stripNotes(overrides));
  const problems = validateConfig(c);
  if (problems.length) throw new Error('The configuration has problems:\n  - ' + problems.join('\n  - '));
  return c;
}
