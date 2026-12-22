// observe/fits.js: a minimal, correct FITS file of a simulated frame (16-bit, as ZWO cameras write; masters, calibrated lights and stacks in 32-bit floating point), with the keywords camera
// software (NINA, SharpCap, ASIStudio) writes and a TAN world-coordinate system, so the file opens in DS9, Siril, AstroImageJ.
// Pure (no DOM). Rows are written top row first with ROWORDER = 'TOP-DOWN', as ZWO's and NINA's files are; the WCS describes
// exactly those pixel numbers, so tools that follow the WCS put north and east in the right places whatever they do with rows.

/** Headers hold plain ASCII only. */
const plain = (t) => String(t).replace(/×/g, 'x').replace(/ ?°C/g, ' C').replace(/−/g, '-').replace(/ · /g, ', ').replace(/′/g, "'").replace(/″/g, '"').replace(/[^\x20-\x7e]/g, '?');
const card = (key, value, comment = '') => {
  if (typeof value === 'string') value = plain(value);
  let v;
  if (typeof value === 'string') v = ("'" + value.replace(/'/g, "''").padEnd(8) + "'").padEnd(20);
  else if (typeof value === 'boolean') v = (value ? 'T' : 'F').padStart(20);
  else if (Number.isInteger(value)) v = String(value).padStart(20);
  else v = fmtReal(value).padStart(20);
  return (key.padEnd(8) + '= ' + v + (comment ? ' / ' + comment : '')).slice(0, 80).padEnd(80);
};
const text = (key, s) => (key.padEnd(8) + s).slice(0, 80).padEnd(80);
function fmtReal(x) { const s = x.toPrecision(12); return /[.eE]/.test(s) ? s.replace('e', 'E') : s + '.'; }

/** The WCS matrix (degrees per pixel) for a frame whose top side points to position angle pa (deg, north through east), east
 *  left when pa = 0, pixels `scale` arcsec, pixel axis 2 counting DOWN the picture (TOP-DOWN rows). */
export function cdMatrix(pa, scale) {
  const s = scale / 3600, c = Math.cos(pa * Math.PI / 180), n = Math.sin(pa * Math.PI / 180);
  // a step right on the picture goes toward position angle pa - 90; a step down, toward pa + 180. (xi = east, eta = north)
  return { cd11: -c * s, cd12: -n * s, cd21: n * s, cd22: -c * s };
}

/** Bytes of a FITS file. f = {w, h, data (Uint16Array, top row first) or f32 (Float32Array: written as it is, 32-bit floating point), bayer, meta: { imageType ('Light Frame'),
 *  history: [what was done, a line each], stack: frames combined, noSky: true for frames that are not of the sky (no coordinates), and: {object, dateObs (ISO), exposure, gain, bin,
 *  pixUm, focal, aperture, camera, telescope, raJ (deg), decJ (deg), pa, scale (arcsec per pixel, binned), pierSide, lat, lon, ePerAdu16, crval1, crval2 (J2000 deg of the reference pixel), crpix1, crpix2 (FITS pixel numbers, 1 = first)}} */
export function fitsBytes(f) {
  const m = f.meta, H = [];
  H.push(card('SIMPLE', true, 'conforms to FITS standard'), f.f32 ? card('BITPIX', -32, '32-bit floating point') : card('BITPIX', 16, '16-bit numbers'), card('NAXIS', 2), card('NAXIS1', f.w, 'pixels across'), card('NAXIS2', f.h, 'pixels down'));
  if (!f.f32) H.push(card('BZERO', 32768, 'unsigned 16-bit data'), card('BSCALE', 1));
  H.push(card('ROWORDER', 'TOP-DOWN', 'first row is the top of the picture'));
  H.push(card('IMAGETYP', m.imageType || 'Light Frame'), card('OBJECT', m.object || 'Unknown'));
  if (m.stack) H.push(card('STACKCNT', m.stack, 'frames combined'));
  H.push(card('DATE-OBS', m.dateObs, 'UTC start of exposure'), card('EXPTIME', m.exposure, 'seconds'), card('EXPOSURE', m.exposure, 'seconds'));
  H.push(card('GAIN', Math.round(m.gain), 'ZWO gain setting (0.1 dB)'), card('EGAIN', +m.ePerAdu16.toPrecision(6), 'electrons per ADU of this file'));
  if (Number.isFinite(m.tempC)) { H.push(card('CCD-TEMP', +m.tempC.toFixed(1), 'sensor temperature (C)')); if (m.cooled) H.push(card('SET-TEMP', +m.tempC.toFixed(1), 'cooler set point (C)')); }
  H.push(card('XBINNING', m.bin), card('YBINNING', m.bin), card('XPIXSZ', +(m.pixUm * m.bin).toPrecision(6), 'microns, binned'), card('YPIXSZ', +(m.pixUm * m.bin).toPrecision(6), 'microns, binned'));
  if (f.bayer) H.push(card('BAYERPAT', f.bayer, 'color filter pattern of the top-left pixels'), card('XBAYROFF', 0), card('YBAYROFF', 0));
  H.push(card('INSTRUME', m.camera), card('TELESCOP', m.telescope), card('FOCALLEN', +m.focal.toFixed(1), 'mm'), card('APTDIA', m.aperture, 'mm'));
  if (m.filter) H.push(card('FILTER', m.filter));
  if (!m.noSky) H.push(card('RA', +m.raJ.toFixed(6), 'J2000 degrees, frame center'), card('DEC', +m.decJ.toFixed(6), 'J2000 degrees, frame center'));
  if (!m.noSky) H.push(card('OBJCTRA', hms(m.raJ / 15)), card('OBJCTDEC', dms(m.decJ)), card('EQUINOX', 2000.0));
  if (m.pierSide) H.push(card('PIERSIDE', m.pierSide, 'tube side of the pier'));
  H.push(card('SITELAT', +m.lat.toFixed(4)), card('SITELONG', +m.lon.toFixed(4)));
  const cd = m.noSky ? null : cdMatrix(m.pa, m.scale);
  if (cd) H.push(card('CTYPE1', 'RA---TAN'), card('CTYPE2', 'DEC--TAN'), card('CUNIT1', 'deg'), card('CUNIT2', 'deg'));
  if (cd) H.push(card('CRVAL1', +m.crval1.toFixed(8)), card('CRVAL2', +m.crval2.toFixed(8)), card('CRPIX1', +m.crpix1.toFixed(3)), card('CRPIX2', +m.crpix2.toFixed(3)));
  if (cd) H.push(card('CD1_1', cd.cd11), card('CD1_2', cd.cd12), card('CD2_1', cd.cd21), card('CD2_2', cd.cd22));
  for (const line of (m.history || []).map(plain)) for (let k = 0; k < line.length; k += 70) H.push(text('HISTORY', '  ' + line.slice(k, k + 70)));
  H.push(text('COMMENT', '  SYNTHETIC IMAGE made by the astro-labs planetarium observing simulator.'));
  H.push(text('COMMENT', '  Not a real observation: stars from Gaia DR3 and HYG, camera and sky modeled.'));
  if (m.truthCover) H.push(text('COMMENT', '  Deep-sky light redrawn from the Sloan Digital Sky Survey (SDSS DR9 g r i).'));
  H.push(card('CREATOR', 'astro-labs planetarium, Observe'));
  H.push('END'.padEnd(80));
  while (H.length % 36) H.push(' '.repeat(80));
  const head = H.join(''), dataBytes = f.w * f.h * (f.f32 ? 4 : 2), pad = (2880 - (dataBytes % 2880)) % 2880;
  const out = new Uint8Array(head.length + dataBytes + pad);
  for (let i = 0; i < head.length; i++) out[i] = head.charCodeAt(i) & 0x7f;
  const dv = new DataView(out.buffer, head.length);
  if (f.f32) for (let i = 0; i < f.w * f.h; i++) dv.setFloat32(4 * i, f.f32[i], false);
  else for (let i = 0; i < f.w * f.h; i++) dv.setInt16(2 * i, f.data[i] - 32768, false);
  return out;
}
const p2 = (n) => String(n).padStart(2, '0');
function hms(h) { let s = Math.round((((h % 24) + 24) % 24) * 36000) / 10; if (s >= 86400) s -= 86400; const a = Math.floor(s / 3600), b = Math.floor((s - a * 3600) / 60); return `${p2(a)} ${p2(b)} ${(s - a * 3600 - b * 60).toFixed(1).padStart(4, '0')}`; }
function dms(d) { const t = Math.round(Math.abs(d) * 3600), a = Math.floor(t / 3600), b = Math.floor((t - a * 3600) / 60); return `${d < 0 ? '-' : '+'}${p2(a)} ${p2(b)} ${p2(t - a * 3600 - b * 60)}`; }

/** Read back the header of FITS bytes (for the checks): {KEY: value}. */
export function readHeader(bytes) {
  const out = {};
  for (let o = 0; o < bytes.length; o += 80) {
    const c = String.fromCharCode(...bytes.subarray(o, o + 80)), k = c.slice(0, 8).trim();
    if (k === 'END') { out._dataStart = Math.ceil((o + 80) / 2880) * 2880; break; }
    if (c[8] !== '=') continue;
    let v = c.slice(10).split(' / ')[0].trim();
    out[k] = v.startsWith("'") ? v.slice(1, v.lastIndexOf("'")).replace(/''/g, "'").trim() : v === 'T' ? true : v === 'F' ? false : +v;
  }
  return out;
}
