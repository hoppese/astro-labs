// tools/guide/moon_windows.cjs: when can Skynet's telescopes photograph the Moon for the Moon project?  node tools/guide/moon_windows.cjs
// Writes skynet-moon-windows.json. An evening counts when the Moon is at least 30 degrees up with the Sun at least 12 degrees down for 45 minutes or
// more of that night (the settings of the request: Min Target Elevation 30, Min Visible Hours 0.75, Max Sun Elevation -12). Weeks: from class 1 to
// the day after class 16 (tuth_map.py).
const A = require('../../vendor/astronomy.js'), fs = require('fs'), path = require('path');
const cl = [...fs.readFileSync(path.join(__dirname, 'tuth_map.py'), 'utf8').matchAll(/^  \((\d+), '(\d{4}-\d\d-\d\d)'/gm)].map((m) => m[2]);
const day = 864e5, from = cl[0], to = new Date(Date.parse(cl[15]) + day).toISOString().slice(0, 10), out = { from, to, sites: {} };
for (const [name, lat, lon, h] of [['Chile (the Prompt telescopes)', -30.17, -70.81, 2207], ['Canada (PROMPT-USASK)', 52.13, -106.63, 480]]) {
  const o = new A.Observer(lat, lon, h), alt = (b, t) => { const e = A.Equator(b, t, o, true, true); return A.Horizon(t, o, e.ra, e.dec, 'normal').altitude; }, runs = []; let run = null;
  for (let d = Date.parse(from); d <= Date.parse(to); d += day) {      // the night that begins on this date, at the telescope
    let min = 0; for (let m = 0; m < 1440; m += 5) { const t = new Date(d + 12 * 36e5 - lon / 15 * 36e5 + m * 6e4); if (alt('Sun', t) <= -12 && alt('Moon', t) >= 30) min += 5; }
    const s = new Date(d).toISOString().slice(0, 10); if (min < 45) run = null; else if (run) run[1] = s; else runs.push(run = [s, s]);
  }
  out.sites[name] = runs;
}
fs.writeFileSync(path.join(__dirname, 'skynet-moon-windows.json'), JSON.stringify(out, null, 1) + '\n'); console.log(JSON.stringify(out));
