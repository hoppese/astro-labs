// observe/weather.js: the real forecast for a site, from Open-Meteo (free, no key, no account; data under CC BY 4.0, credited on the page). Only the site's coordinates are sent:
// no cookies, no referring page, nothing about the person. No DOM: tools/observe/night-checks.mjs runs it with a made-up service.
export const FORECAST_URL = 'https://api.open-meteo.com/v1/forecast', CREDIT = 'https://open-meteo.com/', HOUR = 3600e3;
const FIELDS = { cloud: 'cloud_cover', rain: 'precipitation_probability', wind: 'wind_speed_10m', temp: 'temperature_2m', dew: 'dew_point_2m', humidity: 'relative_humidity_2m' };
export const forecastUrl = (s) => `${FORECAST_URL}?latitude=${s.lat.toFixed(3)}&longitude=${s.lon.toFixed(3)}&hourly=${Object.values(FIELDS).join(',')}&timeformat=unixtime&timezone=GMT&past_days=1&forecast_days=3`;
/** The service's answer -> the seventeen hours of a night (from 5 hours after `noon`), as imaging/night.js keeps them; an error if any number is missing. */
export function hoursFrom(answer, noon) {
  const H = answer && answer.hourly; if (!H || !Array.isArray(H.time)) throw new Error('the answer holds no hours'); const at = new Map(H.time.map((t, i) => [t * 1000, i])), out = [];
  for (let h = 5; h <= 21; h++) {
    const i = at.get(noon + h * HOUR), v = {}; if (i === undefined) throw new Error('the answer does not cover the night');
    for (const [k, name] of Object.entries(FIELDS)) { const x = H[name] && H[name][i]; if (typeof x !== 'number' || !Number.isFinite(x)) throw new Error(`no ${name} for the night`); v[k] = x; }
    out.push({ t: noon + h * HOUR, h, cloud: 5 * Math.round(v.cloud / 5), rain: 10 * Math.round(v.rain / 10), wind: Math.round(v.wind), temp: Math.round(10 * v.temp) / 10, dew: Math.round(10 * Math.min(v.dew, v.temp)) / 10, humidity: Math.round(v.humidity) });
  }
  return out;
}
const kept = new Map();
/** The forecast of one night at one site: { hours } or { problem: words }. Never throws; asked once per site and night. */
export async function realForecast(site, noon, { get = globalThis.fetch, wait = 8000 } = {}) {
  const key = `${site.id}:${noon}`; if (kept.has(key)) return kept.get(key);
  const stop = new AbortController(), timer = setTimeout(() => stop.abort(), wait);
  try {
    const r = await get(forecastUrl(site), { signal: stop.signal, credentials: 'omit', referrerPolicy: 'no-referrer' }); if (!r.ok) throw new Error(`the service answered ${r.status}`);
    const out = { hours: hoursFrom(await r.json(), noon) }; kept.set(key, out); return out;
  } catch (e) { return { problem: stop.signal.aborted ? 'no answer in time' : e instanceof TypeError ? 'no connection' : e.message }; } finally { clearTimeout(timer); }
}
