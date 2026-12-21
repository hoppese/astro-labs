#!/usr/bin/env python3
"""Builds the deep-sky "truth" pictures of Observe, the telescope simulator (data/observe/): for each target, the real sky of
a 44' square around it from the Sloan Digital Sky Survey (SDSS DR9, g, r and i), calibrated in nanomaggies per square
arcsecond, without the stars bright enough to have saturated the survey (the simulator draws those from Gaia itself), with the
survey's own noise pressed to zero where nothing is there. js/observe/model.js turns these into photons for the C14.

Why SDSS only (checked 2026-12-21; see data/observe/CREDITS.md):
  * SDSS: "All SDSS data released in our public data releases are considered in the public domain"; its images are CC BY
    (sdss.org/collaboration/image-use-policy). Read through the CDS hips2fits service from the CDS HiPS "SDSS9" (g, r, i),
    whose own licence is ODbL-1.0 (attribution, share-alike for derived databases). Pixel values are nanomaggies per original
    0.396" pixel: confirmed against Gaia stars in every field (the zero point is printed and stored).
  * Pan-STARRS1 (public, MAST) was tried first: the CDS PS1 HiPS holds the stacks' asinh-compressed numbers, with a different
    softening and zero point per sky cell, averaged at the lower orders, so it cannot be turned back into light. Not used.
  * DSS2 (CC BY-NC-SA, already used for the planetarium's pictures) is photographic and not linear. Not used.
So targets outside SDSS DR9 (M 57, M 27, M 1, M 16, M 17, M 11, NGC 891, NGC 7662, ...) are not bundled.

For each target:
  1. Gaia DR3 stars within 0.45 deg (GAVO's TAP service, gaia.dr3lite), cached as CSV.
  2. The survey's g, r and i: hips2fits, 1761 x 1761 pixels of 1.5", gnomonic (TAN) about the field centre, north up, cached.
  3. Calibration check: aperture photometry of isolated Gaia stars (G 14.5 to 17.5) against Gaia G and BP-RP turned into SDSS
     g, r, i (Riello et al. 2021, A&A 649, A3, table C.2); star centroids against Gaia places; the stars' FWHM.
  4. Stars of G < 14 that are stars (5- or 6-parameter Gaia solutions, a normal BP/RP excess), are cut out (a disc growing with
     brightness, plus any bright spike or halo joined to it) and filled from their surroundings; they are listed in the index
     so that the simulator draws them itself. Gaia sources that are knots of a galaxy are left in the picture.
     In the middle of globular clusters such stars are subtracted instead, and in bright nebulae the discs are kept small. The
     survey's seams across M 31 are leveled and two satellite trails across M 78 taken out (SEAMS, TRAILS below).
  5. Noise: a pixel keeps its value only where a lightly smoothed copy stands 8 sigma above the sky (plus one pixel round it), or
     takes the value of a broadly smoothed copy where that stands 5 sigma above it (faint outer light, only within the object's reach); the rest is 0. The survey's noise is far below a single C14 frame's (see OBSERVE.md).
  6. Stored as two PNG files: the sum L = g + r + i at 1.5" (16-bit, q = round(B asinh(L / A))), and the color, g/L and i/L at
     6" (8-bit, the two halves of one picture), like a JPEG's luminance and chroma. data/observe/fields.json lists everything.

    python3 -I tools/build_observe_fields.py CACHE_DIR [target id ...]       (numpy only; curl; reruns use the cache)
"""
import sys, os, json, csv, subprocess, time, zlib, struct, multiprocessing as mp
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, '..', 'data', 'observe')
CACHE = sys.argv[1] if len(sys.argv) > 1 else sys.exit(__doc__)
ONLY = set(sys.argv[2:])
os.makedirs(CACHE, exist_ok=True); os.makedirs(OUT, exist_ok=True)

N = 1761                      # pixels a side (odd: the centre is a pixel)
SCALE = 1.5                   # arcsec per pixel
SDSS_PIX = 0.396127           # arcsec: the SDSS pixel (the unit of the HiPS values: nanomaggies per SDSS pixel)
BLANK_MAX = 0.04              # a field with more than this share of it outside the survey is not bundled
STAR_CUT = 14.0               # Gaia G: brighter stars are taken out of the picture and drawn by the simulator
BANDS = {'g': 468.6, 'r': 616.5, 'i': 748.1}       # nm, SDSS effective wavelengths (Fukugita et al. 1996)
HIPS = 'CDS/P/SDSS9/'
D2R = np.pi / 180

# id, label, kind, ra, dec (field centre, J2000 deg), note. Positions: OpenNGC (data/dso.json) for the object clicked on;
# for a pair or group, a point between its members.
TARGETS = [
    ('m31', 'M 31 (core)', 'galaxy', 10.6848, 41.2691, 'too big: 3 degrees across; only the core fits (M 32 lies just outside)'),
    ('m51', 'M 51 and NGC 5195', 'galaxy pair', 202.4840, 47.2300, 'interacting pair'),
    ('m81', 'M 81', 'galaxy', 148.8882, 69.0653, '26\' long: framing and camera angle matter'),
    ('m82', 'M 82', 'galaxy', 148.9697, 69.6794, 'edge-on starburst'),
    ('m101', 'M 101', 'galaxy', 210.8023, 54.3489, 'face-on, low surface brightness, about the size of the widest field'),
    ('m63', 'M 63', 'galaxy', 198.9555, 42.0293, 'flocculent spiral'),
    ('m64', 'M 64', 'galaxy', 194.1818, 21.6830, 'dust lane over a bright core'),
    ('m65m66', 'M 65 and M 66 (Leo Triplet)', 'galaxy group', 169.8980, 13.1400, 'group: NGC 3628 lies just outside'),
    ('m87', 'M 87', 'galaxy', 187.7059, 12.3911, 'giant elliptical'),
    ('m106', 'M 106', 'galaxy', 184.7396, 47.3040, 'spiral'),
    ('m77', 'M 77', 'galaxy', 40.6696, -0.0133, 'Seyfert galaxy, bright core'),
    ('n4565', 'NGC 4565', 'galaxy', 189.0866, 25.9877, 'edge-on, 16\' long and thin'),
    ('n7331', 'NGC 7331', 'galaxy', 339.2667, 34.4155, 'spiral with small companions'),
    ('hcg92', "Stephan's Quintet", 'galaxy group', 339.0000, 33.9600, 'compact group, faint (V 13 to 14)'),
    ('m97', 'M 97 (Owl Nebula)', 'planetary nebula', 168.6988, 55.0190, 'large faint planetary nebula'),
    ('m76', 'M 76 (Little Dumbbell)', 'planetary nebula', 25.5820, 51.5755, 'planetary nebula'),
    ('n6210', 'NGC 6210', 'planetary nebula', 251.1230, 23.7998, 'small, bright planetary nebula'),
    ('m42', 'M 42 (Orion Nebula)', 'emission nebula', 83.8187, -5.3897, 'too big, very bright core'),
    ('m78', 'M 78', 'reflection nebula', 86.6909, 0.0793, 'reflection nebula'),
    ('n2264', 'NGC 2264 (Christmas Tree Cluster)', 'emission nebula', 100.2427, 9.8955, 'too big: the Cone Nebula lies just outside, to the south'),
    ('ic5146', 'IC 5146 (Cocoon Nebula)', 'emission nebula', 328.3698, 47.2669, 'emission and reflection'),
    ('m13', 'M 13', 'globular cluster', 250.4235, 36.4613, 'bright globular'),
    ('m3', 'M 3', 'globular cluster', 205.5468, 28.3754, 'globular'),
    ('m2', 'M 2', 'globular cluster', 323.3625, -0.8233, 'globular'),
    ('n2419', 'NGC 2419', 'globular cluster', 114.5331, 38.8800, 'distant, faint globular'),
    ('m67', 'M 67', 'open cluster', 132.8339, 11.8119, 'old open cluster, bigger than the field'),
    ('m35', 'M 35', 'open cluster', 92.2711, 24.3386, 'open cluster, bigger than the field'),
]

# fields filled by their object (its light would be taken for the sky): SDSS's own sky subtraction is kept as it is
SDSS_SKY = {'m31', 'm42', 'n2264', 'm78'}
# fields where the object's own light covers most of the picture: its photon noise in the survey (incompressible) is smoothed a
# little (Gaussian sigma in pixels) to keep the files small; the field's FWHM grows to match (stored, so the simulator knows)
SMOOTH = {'m31': 0.4, 'm42': 0.3, 'n2264': 0.4, 'm78': 0.4, 'ic5146': 0.3}
# how far from the field's centre (arcmin) the object's faint outer light reaches: beyond it only stars and small galaxies are kept
# (what is faint and broad out there is the survey's own sky, which differs a little from strip to strip, and halos of cut stars).
# 0: a cluster of separate stars, no faint light at all. Fields not listed: the object fills the picture.
REACH = {'m51': 11, 'm81': 17, 'm82': 9, 'm101': 17, 'm63': 10, 'm64': 8, 'm65m66': 19, 'm87': 13, 'm106': 14, 'm77': 7, 'n4565': 11, 'n7331': 5,
         'hcg92': 3.5, 'm97': 4, 'm76': 4, 'n6210': 1.5, 'ic5146': 9, 'm13': 11, 'm3': 9, 'm2': 8, 'n2419': 2.2, 'm67': 0, 'm35': 0}
# bright nebulosity: the disc cut out round a bright star is kept to this many pixels (the nebula shows through beyond it)
MAX_CUT = {'m42': 12, 'n2264': 30, 'm78': 25, 'ic5146': 25}
# globular clusters: within this many arcmin of the middle, stars of G 11 to 14 are subtracted (a star's profile of their Gaia
# brightness) rather than cut out, so that the cluster's own light between them stays
SUBTRACT = {'m13': 9, 'm3': 8, 'm2': 7}
# a bright star's cut disc touches the object here: it is left empty, not filled with the star's halo
NO_FILL = {'n2419'}
# seams between the survey's strips across M 31 (its sky subtraction took different amounts of the galaxy away on each side): straight
# lines from (x, row 0) to (x, last row); the outer side is brought to the inner side's level along each
SEAMS = {'m31': [(-473, 941, 'left'), (-1096, 314, 'left'), (820, 2221, 'right')]}
# satellite trails in the survey (and near M 97 a moving object, seen in g alone): (x, y, x, y) in pixels, cut out and filled from beside them
TRAILS = {'m78': [(1288.5, 85, 1304, 565), (1320.5, 1045, 1336, 1520)], 'm97': [(1216, 1089, 1237, 1094)]}

# Gaia G - SDSS band as a polynomial in BP-RP (Riello et al. 2021, A&A 649, A3, table C.2; also the Gaia EDR3 documentation 5.5.1)
TR = {'g': [0.2199, -0.6365, -0.1548, 0.0064], 'r': [-0.09837, 0.08592, 0.1907, -0.1701, 0.02263], 'i': [-0.293, 0.6404, -0.09609, -0.002104]}


def curl(url, path, data=None):
    if os.path.exists(path) and os.path.getsize(path) > 200: return path
    tmp = path + '.part'
    for k in range(5):
        cmd = ['curl', '-sf', '-m', '300', '-o', tmp, url]
        if data: cmd = ['curl', '-sf', '-m', '300', '-o', tmp] + sum([['--data-urlencode', f'{a}={b}'] for a, b in data], []) + [url]
        if subprocess.run(cmd).returncode == 0 and os.path.getsize(tmp) > 200:
            os.replace(tmp, path); return path
        time.sleep(3 * (k + 1))
    raise SystemExit(f'could not fetch {url}')


def read_fits(p):
    b = open(p, 'rb').read(); h = {}; i = 0
    while True:
        card = b[i:i + 80].decode('ascii'); i += 80
        k = card[:8].strip()
        if k == 'END': break
        if card[8:10] == '= ': h[k] = card[10:].split('/')[0].strip().strip("'").strip()
    start = ((i + 2879) // 2880) * 2880
    w, hh = int(h['NAXIS1']), int(h['NAXIS2'])
    a = np.frombuffer(b, '>f4' if h['BITPIX'] == '-32' else '>f8', count=w * hh, offset=start).reshape(hh, w).astype(np.float64)
    return a, h


def png(path, a):
    """PNG, grayscale 8 or 16 bit, each row filtered with whichever of the five filters gives the smallest sum (as libpng does)."""
    a = np.ascontiguousarray(a); h, w = a.shape
    depth = 16 if a.dtype == np.uint16 else 8
    raw = (a.astype('>u2') if depth == 16 else a.astype(np.uint8)).view(np.uint8).reshape(h, -1).astype(np.int16)
    bpp = depth // 8; out = []; prev = np.zeros(raw.shape[1], np.int16)
    for y in range(h):
        x = raw[y]; left = np.concatenate([np.zeros(bpp, np.int16), x[:-bpp]]); ul = np.concatenate([np.zeros(bpp, np.int16), prev[:-bpp]])
        pa = np.abs(prev - ul); pb = np.abs(left - ul); pc = np.abs(left + prev - 2 * ul)
        paeth = np.where((pa <= pb) & (pa <= pc), left, np.where(pb <= pc, prev, ul))
        cands = [((c % 256).astype(np.uint8)) for c in (x, x - left, x - prev, x - ((left + prev) // 2), x - paeth)]
        k = int(np.argmin([np.sum(np.minimum(c, 256 - c.astype(np.int16))) for c in cands]))
        out.append(bytes([k]) + cands[k].tobytes()); prev = x
    ch = lambda t, d: struct.pack('>I', len(d)) + t + d + struct.pack('>I', zlib.crc32(t + d) & 0xffffffff)
    open(path, 'wb').write(b'\x89PNG\r\n\x1a\n' + ch(b'IHDR', struct.pack('>IIBBBBB', w, h, depth, 0, 0, 0, 0)) + ch(b'IDAT', zlib.compress(b''.join(out), 9)) + ch(b'IEND', b''))


def gblur(a, sig):
    if sig <= 0: return a.copy()
    h, w = a.shape; ph, pw = h + int(6 * sig) + 8, w + int(6 * sig) + 8
    p = np.zeros((ph, pw)); p[:h, :w] = a
    fy = np.fft.fftfreq(ph)[:, None]; fx = np.fft.rfftfreq(pw)[None, :]
    return np.fft.irfft2(np.fft.rfft2(p) * np.exp(-2 * (np.pi * sig) ** 2 * (fx ** 2 + fy ** 2)), s=p.shape)[:h, :w]


def dilate(m, r):
    out = m.copy()
    for dy in range(-r, r + 1):
        for dx in range(-r, r + 1):
            if dx * dx + dy * dy <= r * r and (dx or dy):
                out[max(0, dy):m.shape[0] + min(0, dy), max(0, dx):m.shape[1] + min(0, dx)] |= m[max(0, -dy):m.shape[0] - max(0, dy), max(0, -dx):m.shape[1] - max(0, dx)]
    return out


def tan_xy(ra, dec, ra0, dec0, cx, cy):
    """Pixel (x right, y down; north up, east left) of J2000 places in the field's gnomonic projection."""
    a, d, a0, d0 = ra * D2R, dec * D2R, ra0 * D2R, dec0 * D2R
    c = np.sin(d0) * np.sin(d) + np.cos(d0) * np.cos(d) * np.cos(a - a0)
    xi = np.cos(d) * np.sin(a - a0) / c; eta = (np.cos(d0) * np.sin(d) - np.sin(d0) * np.cos(d) * np.cos(a - a0)) / c
    s = SCALE / 3600 * D2R
    return cx - xi / s, cy - eta / s


def gaia(t):
    tid, _, _, ra, dec, _ = t
    p = os.path.join(CACHE, f'{tid}_gaia.csv')
    q = (f"SELECT source_id, ra, dec, pmra, pmdec, phot_g_mean_mag, phot_bp_mean_mag, phot_rp_mean_mag, astrometric_params_solved, "
         f"phot_bp_rp_excess_factor, ruwe FROM gaia.dr3lite WHERE 1=CONTAINS(POINT('ICRS', ra, dec), CIRCLE('ICRS', {ra}, {dec}, 0.45)) AND phot_g_mean_mag < 18")
    curl('https://dc.g-vo.org/tap/sync', p, [('REQUEST', 'doQuery'), ('LANG', 'ADQL'), ('FORMAT', 'csv'), ('MAXREC', '200000'), ('QUERY', q)])
    rows = list(csv.DictReader(open(p)))
    f = lambda k, d=np.nan: np.array([float(r[k]) if r[k] not in ('', None) else d for r in rows])
    return {'id': [r['source_id'] for r in rows], 'ra': f('ra'), 'dec': f('dec'), 'pmra': f('pmra', 0.0), 'pmdec': f('pmdec', 0.0), 'g': f('phot_g_mean_mag'),
            'col': f('phot_bp_mean_mag') - f('phot_rp_mean_mag'), 'sol': f('astrometric_params_solved', 3), 'exc': f('phot_bp_rp_excess_factor', 9), 'ruwe': f('ruwe', 1)}


def survey(t, band):
    tid, _, _, ra, dec, _ = t
    p = os.path.join(CACHE, f'{tid}_sdss_{band}.fits')
    url = (f'https://alasky.cds.unistra.fr/hips-image-services/hips2fits?hips={(HIPS + band).replace("/", "%2F")}&width={N}&height={N}'
           f'&fov={N * SCALE / 3600:.6f}&ra={ra}&dec={dec}&projection=TAN&format=fits')
    curl(url, p)
    a, h = read_fits(p)
    assert abs(float(h['CRVAL1']) - ra) < 1e-6 and abs(float(h['CRVAL2']) - dec) < 1e-6
    assert abs(abs(float(h['CDELT1'])) * 3600 - SCALE) < 1e-4 and float(h['CDELT1']) < 0 < float(h['CDELT2'])
    cx, cy = float(h['CRPIX1']) - 1, N - float(h['CRPIX2'])            # 0-based, after turning row 0 to the north
    return a[::-1].copy(), cx, cy


def level(im, xa, xb, side):
    """Takes away the step across a seam. The survey's level changes over about 60 pixels there. In stretches of 160 rows, straight
    lines fitted to the profile 40 to 100 pixels on each side of the seam and carried on to it give the step; the profile between
    them, over the whole seam, gives the shape of the change; step (a parabola along the seam) times shape is added to the outer side."""
    y = np.arange(N); x = xa + (xb - xa) * y / (N - 1); D = np.arange(N)[None, :] - x[:, None]
    d = np.arange(40, 101, 4); near = np.arange(-40, 41, 4)
    prof = lambda a, rows, ks: np.array([np.median(a[rows, np.round(x[rows]).astype(int) + k]) for k in ks])
    Lg = {b: gblur(im[b], 1.5) for b in im}; shapes = []; fits_ = {b: [] for b in im}; ys = []
    for y0 in range(0, N - 159, 80):
        rows = np.arange(y0, y0 + 160); rows = rows[(x[rows] > 102) & (x[rows] < N - 103)]
        if len(rows) < 100: continue
        ys.append(rows.mean()); tot = 0
        for b in im:
            lo, hi = np.polyfit(-d, prof(Lg[b], rows, -d), 1), np.polyfit(d, prof(Lg[b], rows, d), 1)
            fits_[b].append(hi[1] - lo[1]); mid = prof(Lg[b], rows, near); base = np.polyval(lo, near); tot = tot + np.array([mid - base, np.polyval(hi, near) - base])
        shapes.append(tot[0] / tot[1])
    S = np.maximum.accumulate(np.clip(np.median(shapes, axis=0), 0, 1)); S[0], S[-1] = 0, 1
    ramp = np.interp(D, near, S)
    for b in im:
        c = np.polyfit(ys, fits_[b], 2 if len(ys) > 5 else 0); fit = np.polyval(c, np.clip(y, min(ys), max(ys)))[:, None]
        print(f'   seam ({side}), {b}: step {np.median(fits_[b]):+.3f} nmgy/arcsec²; scatter along it after levelling {np.std(np.array(fits_[b]) - np.polyval(c, ys)):.3f}')
        im[b] = im[b] + (fit * (1 - ramp) if side == 'left' else -fit * ramp)


def build(t):
    tid, label, kind, ra0, dec0, note = t
    print(f'== {tid}: {label}', flush=True)
    G = gaia(t)
    im = {}; blank = 0
    for b in BANDS:
        a, cx, cy = survey(t, b); blank = max(blank, float(np.mean(~np.isfinite(a) | (a == 0))))
        im[b] = np.nan_to_num(a) / SDSS_PIX ** 2                           # nanomaggies per square arcsecond
    if blank > 0.002: print(f'   {blank:.1%} of the field has no SDSS data' + (': skipped' if blank > BLANK_MAX else ' (left dark)'))
    if blank > BLANK_MAX: return None
    # Gaia places at the survey's epoch (SDSS imaging 1998 to 2009: 2004 taken as typical) and at Gaia's (2016)
    yrs = 2004.0 - 2016.0
    ra_e = G['ra'] + yrs * G['pmra'] / 3.6e6 / np.cos(G['dec'] * D2R); de_e = G['dec'] + yrs * G['pmdec'] / 3.6e6
    x, y = tan_xy(ra_e, de_e, ra0, dec0, cx, cy)
    g, col = G['g'], G['col']
    isstar = (G['sol'] >= 31) & (G['exc'] < 1.6 + 0.12 * np.nan_to_num(col, nan=1) ** 2) & ((G['ruwe'] < 4) | (g < 11))
    # --- 3. calibration, places, FWHM from isolated stars of G 14.5 to 17.5
    pixA = SCALE ** 2; yy, xx = np.mgrid[-10:11, -10:11]
    zp = {b: [] for b in BANDS}; offs = []; fwhm = []; check = []
    near = lambda k, rad, dm: np.any((np.hypot((G['ra'] - G['ra'][k]) * np.cos(G['dec'][k] * D2R), G['dec'] - G['dec'][k]) * 3600 < rad) & (g < g[k] + dm) & (np.arange(len(g)) != k))
    for k in np.where((g > 14.5) & (g < 17.5) & isstar & (col > 0.3) & (col < 2.5))[0]:
        xi, yi = int(round(x[k])), int(round(y[k]))
        if not (12 <= xi < N - 12 and 12 <= yi < N - 12) or near(k, 12, 4): continue
        rr = np.hypot(xx - (x[k] - xi), yy - (y[k] - yi)); ok = True; F = {}
        for b in BANDS:
            cut = im[b][yi - 10:yi + 11, xi - 10:xi + 11]; ring = cut[(rr > 6) & (rr < 9.5)]
            sky = np.median(ring)
            if np.std(ring) > 3 * 1.4826 * np.median(np.abs(ring - sky)) + 1e-12: ok = False      # something else in the ring
            F[b] = np.sum(cut[rr < 4.5] - sky) * pixA
        if not ok or min(F.values()) <= 0: continue
        for b in BANDS:
            mp = g[k] - sum(c * col[k] ** n for n, c in enumerate(TR[b])); zp[b].append(mp + 2.5 * np.log10(F[b]) - 22.5)
        cut = im['r'][yi - 10:yi + 11, xi - 10:xi + 11]; w = np.maximum(cut - np.median(cut[(rr > 6) & (rr < 9.5)]), 0) * (rr < 3.5)
        mx, my = np.sum(w * xx) / w.sum(), np.sum(w * yy) / w.sum()
        if abs(G['pmra'][k]) < 10 and abs(G['pmdec'][k]) < 10: offs.append(((mx - (x[k] - xi)) * SCALE, (my - (y[k] - yi)) * SCALE))
        var = np.sum(w * ((xx - mx) ** 2 + (yy - my) ** 2)) / w.sum() / 2
        fwhm.append(2.3548 * np.sqrt(max(var, 0.01)) * SCALE)
        if 15 < g[k] < 17.5 and abs(G['pmra'][k]) < 10 and abs(G['pmdec'][k]) < 10 and not near(k, 20, 5) and 40 < xi < N - 40 and 40 < yi < N - 40:
            check.append([round(float(G['ra'][k]), 7), round(float(G['dec'][k]), 7), round(float(g[k]), 3), round(float(col[k]), 3)])
    zps = {b: float(np.median(v)) for b, v in zp.items()}
    scat = {b: float(1.4826 * np.median(np.abs(np.array(v) - zps[b]))) for b, v in zp.items()}
    o = np.array(offs); fw = float(np.median(fwhm))
    print(f'   {len(zp["r"])} calibration stars; Gaia minus SDSS (mag): ' + ', '.join(f'{b} {zps[b]:+.3f} (scatter {scat[b]:.3f})' for b in BANDS) +
          f'; centroids minus Gaia: {np.median(o[:, 0]):+.2f}", {np.median(o[:, 1]):+.2f}" (rms {np.std(o[:, 0]):.2f}", {np.std(o[:, 1]):.2f}"); star FWHM {fw:.2f}"')
    # --- background: SDSS's own sky subtraction leaves a small pedestal (faint galaxies, scattered light): the most common
    # level of each band is taken off (not in fields filled with nebulosity, where that level is the nebula: there SDSS's own sky
    # is kept). Noise: from the pixels below the most common level (sources only add light).
    def mode(a):
        v = a[::3, ::3].ravel(); lo_, hi_ = np.percentile(v, [1, 80])
        h, e = np.histogram(v, bins=400, range=(lo_, hi_)); k = int(np.argmax(gblur(h[None, :].astype(float), 3)[0]))
        return float((e[k] + e[k + 1]) / 2)
    def below(a):
        # noise: from differences of pixels 12 apart (beyond the reach of the smoothing; robust to the few sources), in 80-pixel
        # blocks, the quietest tenth (a big galaxy or nebula would otherwise count as noise). The survey's background is not
        # white (faint unresolved galaxies, its sky model), so a smoothed copy is not as quiet as white noise would be.
        d = a[:, 12:] - a[:, :-12]; m_ = (N - 12) // 80 * 80; d = d[:N // 80 * 80, :m_].reshape(N // 80, 80, m_ // 80, 80)
        med = np.median(d, axis=(1, 3), keepdims=True); s_ = 1.4826 * np.median(np.abs(d - med), axis=(1, 3)) / np.sqrt(2)
        return float(np.percentile(s_, 10))
    bg = {}
    for b in BANDS:
        bg[b] = 0.0 if t[0] in SDSS_SKY else mode(gblur(im[b], 2.0)); im[b] = im[b] - bg[b]
    for xa, xb, side in SEAMS.get(tid, []): level(im, xa, xb, side)
    L = im['g'] + im['r'] + im['i']
    Ls = gblur(L, 1.0); sigs = below(Ls); sig = below(L)
    print(f'   background taken off (nmgy/arcsec²): ' + ', '.join(f'{b} {bg[b]:.4f}' for b in BANDS) + f'; noise of L {sig:.4f}, smoothed {sigs:.4f}')
    # --- 4. bright stars out
    mask = np.zeros((N, N), bool); removed = []; knots = 0; subtracted = 0
    YY, XX = np.mgrid[0:N, 0:N]
    for k in np.argsort(g):
        if not g[k] < STAR_CUT: break
        if not isstar[k]: knots += 1; continue
        r0 = min(MAX_CUT.get(tid, 1e9), 4.0 * 10 ** ((STAR_CUT - g[k]) / 5.5))      # px: 4 at G 14, 15 at G 11, 70 at G 7 (the survey's halos)
        if -r0 * 3 < x[k] < N + r0 * 3 and -r0 * 3 < y[k] < N + r0 * 3:
            removed.append([G['id'][k], round(float(G['ra'][k]), 7), round(float(G['dec'][k]), 7), round(float(G['pmra'][k]), 2), round(float(G['pmdec'][k]), 2),
                            round(float(g[k]), 3), None if not np.isfinite(col[k]) else round(float(col[k]), 3)])
        if g[k] > 11 and np.isfinite(col[k]) and np.hypot(x[k] - cx, y[k] - cy) * SCALE / 60 < SUBTRACT.get(tid, 0):
            # its profile: a Moffat of beta 3 and the field's FWHM (a star's light in each band from Gaia, as in the calibration)
            R = 40; xi, yi = int(round(x[k])), int(round(y[k])); x0, x1, y0, y1 = max(0, xi - R), min(N, xi + R + 1), max(0, yi - R), min(N, yi + R + 1)
            al = fw / SCALE / (2 * np.sqrt(2 ** (1 / 3) - 1)); psf = 2 / (np.pi * al * al) * (1 + ((XX[y0:y1, x0:x1] - x[k]) ** 2 + (YY[y0:y1, x0:x1] - y[k]) ** 2) / al ** 2) ** -3
            for b in BANDS:
                F = 10 ** (-0.4 * (g[k] - sum(c * col[k] ** n for n, c in enumerate(TR[b])) - 22.5)) / pixA
                im[b][y0:y1, x0:x1] -= F * psf
            subtracted += 1; continue
        R = int(3 * r0) + 2; xi, yi = int(round(x[k])), int(round(y[k]))
        x0, x1, y0, y1 = max(0, xi - R), min(N, xi + R + 1), max(0, yi - R), min(N, yi + R + 1)
        if x0 >= x1 or y0 >= y1: continue
        rr = np.hypot(XX[y0:y1, x0:x1] - x[k], YY[y0:y1, x0:x1] - y[k])
        disc = rr < r0
        # the spikes and halo of the survey's own optics, joined to the disc: grow into bright smoothed pixels within 3 r0
        bright = (Ls[y0:y1, x0:x1] > 4 * sigs) & (rr < 3 * r0)
        grown = disc.copy()
        for _ in range(int(2 * r0) + 2):
            nxt = dilate(grown, 1) & (bright | disc)
            if nxt.sum() == grown.sum(): break
            grown = nxt
        # a star on a bright galaxy or nebula: everything there is "bright"; keep the cut to 1.6 r0 there
        if grown.sum() > 2.5 * disc.sum() or tid in MAX_CUT: grown &= rr < (1.0 if tid in MAX_CUT else 1.6) * r0
        mask[y0:y1, x0:x1] |= dilate(grown, 1)
    for xa, ya, xb, yb in TRAILS.get(tid, []):
        u = np.clip(((XX - xa) * (xb - xa) + (YY - ya) * (yb - ya)) / ((xb - xa) ** 2 + (yb - ya) ** 2), 0, 1)
        mask |= np.hypot(XX - xa - u * (xb - xa), YY - ya - u * (yb - ya)) < 3.5
    if tid in SUBTRACT:                     # where a subtracted star was brighter than its profile says nothing is left below zero
        for b in BANDS: im[b] = np.maximum(im[b], np.minimum(0, gblur(im[b], 4)))
    filled = {}
    w = (~mask).astype(float)
    for b in BANDS:
        img = im[b] * w; res = np.zeros_like(img); done = np.zeros((N, N), bool)
        for s in (3, 8, 20, 50, 120):
            num = gblur(img, s); den = gblur(w, s); good = (den > 0.25) & mask & ~done
            res[good] = num[good] / den[good]; done |= good
        res[mask & ~done] = 0
        filled[b] = np.where(mask, res, im[b])
    # --- 5. noise to zero away from anything, on two scales: a pixel keeps its own value where a lightly smoothed copy
    # (1 px) stands 8 sigma above the sky (stars, knots, the bright parts of objects); where only a broadly smoothed copy (4 px)
    # stands 5 sigma above it (faint outer light, tidal tails, faint nebulosity) it takes that smoothed value; elsewhere 0.
    L = filled['g'] + filled['r'] + filled['i']
    Ls = gblur(L, 1.0); sharp = dilate(Ls > 8 * sigs, 1)
    # the broad copy is made without the sharp parts (their own blur would otherwise spread round every star)
    w0 = (~sharp).astype(float); L4 = gblur(L * w0, 4.0) / np.maximum(gblur(w0, 4.0), 0.05); sig4 = below(L4)
    broad = dilate(L4 > 5 * sig4, 2) & ~sharp
    if tid in REACH:
        # out there: the level of the survey's own sky (medians of 64-pixel blocks, 32 apart) is taken off; what filled a cut
        # star's place (its halo) goes; and a star is kept, wings and all, only if its middle stands 26 sigma above the sky
        # (about magnitude 22: fainter ones do not show in a C14 frame)
        far = np.hypot(XX - cx, YY - cy) * SCALE / 60 > REACH[tid]
        c = np.arange(0, N + 32, 32); med = np.array([[np.median(L[max(0, v - 32):v + 32, max(0, u - 32):u + 32]) for u in c] for v in c])
        i = np.arange(N) / 32; i0 = i.astype(int); t_ = i - i0
        up = med[i0] * (1 - t_)[:, None] + med[i0 + 1] * t_[:, None]; up = up[:, i0] * (1 - t_)[None, :] + up[:, i0 + 1] * t_[None, :]
        # (more and more of it over the last third of the reach, so that there is no edge)
        up = up * np.clip(1 - (REACH[tid] - np.hypot(XX - cx, YY - cy) * SCALE / 60) / max(0.1, REACH[tid] / 3), 0, 1); w40 = np.maximum(gblur(L, 40), 1e-6)
        for b in BANDS: filled[b] = filled[b] - up * (gblur(filled[b], 40) / w40).clip(0, 1)
        L = L - up; Lf = gblur(L, 1.0)
        core = far & (Lf > 26 * sigs); wings = dilate(core, 3) & (Lf > 6 * sigs)
        if tid in NO_FILL: sharp &= ~dilate(mask, 2); broad &= ~dilate(mask, 2)
        sharp = np.where(far, dilate(wings, 1) & ~dilate(mask, 2), sharp); broad &= ~far
    keep = sharp | broad
    print(f"   kept sharp {sharp.mean():.1%} (undilated {np.mean(Ls > 8 * sigs):.1%}), broad {broad.mean():.1%} (undilated {np.mean(L4 > 5 * sig4):.1%}); median of L4 {np.median(L4):.4f}, sig4 {sig4:.4f}")
    sm0 = SMOOTH.get(tid, 0)
    if sm0: L = gblur(L, sm0); fw = float(np.hypot(fw, 2.3548 * sm0 * SCALE))
    # the faint light fades out over the last third of the object's reach, so that it has no edge
    fade = np.clip((REACH[tid] - np.hypot(XX - cx, YY - cy) * SCALE / 60) / max(0.1, REACH[tid] / 3), 0, 1) if tid in REACH else 1.0
    L = np.where(sharp, np.maximum(L, 0), np.where(broad, np.maximum(L4 * fade, 0), 0))
    # --- 6. encode
    A = 32 * sig; B = 26.0                 # steps of 1.2 sigma near 0 (rounding error 0.35 sigma), 4 % of the value in bright parts (1.1 %)
    q = np.round(B * np.arcsinh(L / A)); q = np.minimum(q, 65535).astype(np.uint16)
    CS = 4                                  # the color picture: one pixel per 4 x 4 (6")
    h2 = -(-N // CS)
    def coarse(a):
        p = np.zeros((CS * h2, CS * h2)); p[:N, :N] = a
        return p.reshape(h2, CS, h2, CS).sum(axis=(1, 3))
    sm = lambda a: np.where(sharp, a, np.where(broad, gblur(a * w0, 4.0) / np.maximum(gblur(w0, 4.0), 0.05), 0))
    Lh = coarse(np.maximum(sm(filled['g'] + filled['r'] + filled['i']), 0)); gh = coarse(sm(filled['g'])); ih = coarse(sm(filled['i']))
    # color = flux-weighted g/L and i/L of each 4 x 4 block where it holds enough light (20 sigma of one pixel), else that of the
    # light around it (smoothed), else the field's mean
    tot = Lh.sum(); dg, di = float(gh.sum() / tot), float(ih.sum() / tot)
    sg, si, sl = gblur(gh, 1.5), gblur(ih, 1.5), gblur(Lh, 1.5)
    strong = Lh > 20 * sig * CS
    cg = np.where(strong, gh / np.maximum(Lh, 1e-9), np.where(sl > 5 * sig * CS, sg / np.maximum(sl, 1e-9), dg))
    ci = np.where(strong, ih / np.maximum(Lh, 1e-9), np.where(sl > 5 * sig * CS, si / np.maximum(sl, 1e-9), di))
    chroma = (np.round(np.clip(np.vstack([cg, ci]), 0, 1) * 85) * 3).astype(np.uint8)        # steps of 3/255
    def half(a):
        h3 = N // 2 + 1; p = np.zeros((2 * h3, 2 * h3)); p[:N, :N] = a
        return p.reshape(h3, 2, h3, 2).mean(axis=(1, 3))
    png(os.path.join(OUT, f'{tid}.png'), q)
    png(os.path.join(OUT, f'{tid}-color.png'), chroma)
    # a look at the result (the cache folder only): asinh-stretched L at half size
    pv = np.arcsinh(half(L) / (3 * sig)); png(os.path.join(CACHE, f'{tid}_look.png'), np.round(255 * np.clip(pv / max(1e-9, np.percentile(pv, 99.9)), 0, 1)).astype(np.uint8))
    size = os.path.getsize(os.path.join(OUT, f'{tid}.png')) + os.path.getsize(os.path.join(OUT, f'{tid}-color.png'))
    print(f'   {len(removed)} stars of G < {STAR_CUT} cut out ({knots} Gaia sources kept as part of the object); {keep.mean():.1%} of pixels kept; files {size / 1e3:.0f} kB', flush=True)
    if subtracted: print(f'   {subtracted} of those stars subtracted rather than cut out')
    return {
        'id': tid, 'label': label, 'kind': kind, 'note': note, 'lines': kind in ('emission nebula', 'planetary nebula'), 'ra': ra0, 'dec': dec0, 'n': N, 'scale': SCALE, 'cx': cx, 'cy': cy,
        'file': f'{tid}.png', 'colorFile': f'{tid}-color.png', 'colorScale': CS,
        'encode': {'A': A, 'B': B, 'unit': 'L = g + r + i in nanomaggies per square arcsecond = A sinh(q / B)'},
        'bands': {b: {'nm': nm} for b, nm in BANDS.items()},
        'fwhm': round(fw, 2), 'sigma': sig, 'starCut': STAR_CUT,
        'calibration': {'gaiaMinusSurvey': {b: round(zps[b], 3) for b in BANDS}, 'scatter': {b: round(scat[b], 3) for b in BANDS}, 'stars': len(zp['r']),
                        'centroidOffset': [round(float(np.median(o[:, 0])), 3), round(float(np.median(o[:, 1])), 3)], 'centroidRms': [round(float(np.std(o[:, 0])), 3), round(float(np.std(o[:, 1])), 3)]},
        'blank': round(blank, 4), 'survey': 'SDSS DR9', 'epoch': 2004.0,
        'credit': 'Sloan Digital Sky Survey (SDSS DR9, g r i), via CDS hips2fits',
        'stars': removed, 'check': check[::max(1, len(check) // 40)][:40], 'bytes': size,
    }


CREDITS = """# Credits and terms of the pictures in this folder

Made by `tools/build_observe_fields.py` (which also writes this file); terms read on 2026-12-21. The pictures are **changed** from
the originals: resampled to 1.5″, bright stars and noise taken out, bands added together, stored in a compressed number scale.

**Survey: Sloan Digital Sky Survey, Data Release 9, bands g, r and i.** Credit: Sloan Digital Sky Survey, https://www.sdss.org/
- Terms (https://www.sdss.org/collaboration/image-use-policy/): "All SDSS data released in our public data releases are considered
  in the public domain"; images are provided "on a Creative Commons Attribution license (CC BY)", keeping the image credits.
- Acknowledgment: %s

**Service: hips2fits and the "SDSS9" image surveys (HiPS) of the CDS, Strasbourg** (`CDS/P/SDSS9/g`, `/r`, `/i`).
- Terms (https://alasky.cds.unistra.fr/SDSS/DR9/band-g/properties): copyright CNRS/Unistra, licence ODbL-1.0
  (https://opendatacommons.org/licenses/odbl/1-0/): attribution, and a database derived from it is offered under the same licence. **The
  files of this folder are therefore offered under ODbL-1.0.**
- Acknowledgment (https://alasky.cds.unistra.fr/hips-image-services/hips2fits): This research made use of hips2fits, a service
  provided by CDS.

**Stars in `fields.json`** (places, motions, brightness): Gaia DR3, ESA/Gaia/DPAC, CC BY-NC 3.0 IGO
(https://www.cosmos.esa.int/web/gaia-users/license), through GAVO's TAP service (https://dc.g-vo.org/). This work has made use of data
from the European Space Agency (ESA) mission Gaia, processed by the Gaia Data Processing and Analysis Consortium (DPAC).

**Object names and centers:** OpenNGC (CC BY-SA 4.0), as in `data/dso.json`.

| Files | Object | Center (RA, Dec, J2000) | Survey and bands | Terms |
|---|---|---|---|---|
"""
ACK = "Funding for SDSS-III has been provided by the Alfred P. Sloan Foundation, the Participating Institutions, the National Science Foundation, and the U.S. Department of Energy Office of Science. The SDSS-III web site is http://www.sdss3.org/. SDSS-III is managed by the Astrophysical Research Consortium for the Participating Institutions of the SDSS-III Collaboration including the University of Arizona, the Brazilian Participation Group, Brookhaven National Laboratory, Carnegie Mellon University, University of Florida, the French Participation Group, the German Participation Group, Harvard University, the Instituto de Astrofisica de Canarias, the Michigan State/Notre Dame/JINA Participation Group, Johns Hopkins University, Lawrence Berkeley National Laboratory, Max Planck Institute for Astrophysics, Max Planck Institute for Extraterrestrial Physics, New Mexico State University, New York University, Ohio State University, Pennsylvania State University, University of Portsmouth, Princeton University, the Spanish Participation Group, University of Tokyo, University of Utah, Vanderbilt University, University of Virginia, University of Washington, and Yale University."


def write_credits(fields):
    rows = [f"| `{f['file']}`, `{f['colorFile']}` | {f['label']} | {f['ra']:.4f}°, {f['dec']:+.4f}° | SDSS DR9 g, r, i, via CDS hips2fits | public domain / CC BY; ODbL-1.0 |" for f in fields]
    open(os.path.join(OUT, 'CREDITS.md'), 'w').write(CREDITS % ACK + '\n'.join(rows) + '\n')


def main():
    idx_path = os.path.join(OUT, 'fields.json')
    old = {f['id']: f for f in json.load(open(idx_path))['fields']} if os.path.exists(idx_path) else {}
    todo = [t for t in TARGETS if not ONLY or t[0] in ONLY]
    with mp.Pool(3) as pool: new = {f['id']: f for f in pool.imap(build, todo, chunksize=1) if f}
    fields = [f for f in (new.get(t[0]) or (old.get(t[0]) if ONLY and t[0] not in ONLY else None) for t in TARGETS) if f]
    meta = {'about': 'Deep-sky truth pictures for Observe (js/observe/). Built by tools/build_observe_fields.py; sources and terms in CREDITS.md.',
            'survey': 'SDSS DR9 g, r, i via CDS hips2fits (HiPS CDS/P/SDSS9)', 'fields': fields}
    json.dump(meta, open(idx_path, 'w'), separators=(',', ':'))
    write_credits(fields)
    tot = sum(os.path.getsize(os.path.join(OUT, f)) for f in os.listdir(OUT))
    print(f'{len(fields)} fields, data/observe/ holds {tot / 1e6:.2f} MB')


if __name__ == '__main__':
    main()
