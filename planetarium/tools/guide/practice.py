"""tools/guide/practice.py: made-up numbers for the guides whose real numbers arrive only weeks later (telescope pictures, sunny days).
Opened with ?practice=1 a guide fills in what a student would MEASURE or be GIVEN; every worked-out box stays empty, so the class can rehearse the
analysis. Practice is kept apart from the student's own work, and every part, the sheet and the spreadsheet say "Practice: not your data" (the
code is in sync_shell.py). SETS[guide] = {about, v: {field: value}}; the build stops when a field is not in the guide.

ALL INVENTED, with scatter, from a model that is NOT quite the real sky: the last digits are never the accepted ones (the au comes out 2% long, Jupiter
4% heavy, the Moon's orbit a little too oval). So a practice answer copied into a real sheet does not match, and nobody learns the real answer here.
python3 tools/guide/practice.py lists the sets."""
import math, random
SETS = {}
def n(x, d=0): s = f'{x:.{d}f}'; return s[1:] if float(s) == 0 and s[0] == '-' else s
def hms(h): s = round(h * 3600); return f'{s // 3600:02d}:{s // 60 % 60:02d}:{s % 60:02d}'
def grid(g_, rows, **cols):
    """{field: value} of a table: grid('m', rows, a=fn(i, row)...); None leaves the cell empty."""
    return {f'{g_}_{c}_{i}': str(fn(r)) for i, r in enumerate(rows, 1) for c, fn in cols.items() if fn(r) is not None}
def add(gid, about, v): SETS[gid] = dict(about=about, v={k: str(x) for k, x in v.items()})
sin = lambda d: math.sin(math.radians(d)); tan = lambda d: math.tan(math.radians(d)); asin = lambda x: math.degrees(math.asin(x))
INV = 'The numbers in the boxes are invented, with the scatter of real measurements. '

# ---------------------------------------------------------------- telescope guides, this term
R = random.Random(1)
add('skynet-first-images', INV + 'They stand in for pictures that have not come back yet.', dict(mfov=1240, mpx=1024, mp=1531, jfov=1240, jpx=2048, jp=71.5, jq=67))
R = random.Random(2); moon = lambda t: 31.2 * (1 + 0.060 * math.sin(2 * math.pi * (t - 9.5) / 28.3))
def night(t):
    s = R.choice([1.18, 1.21, 1.34]); a = moon(t) + R.gauss(0, .10); D = a * 60 / s; c = D * R.uniform(.62, .8); return dict(t=t, s=s, p=D, c=c, h=D / 2 - math.sqrt(D * D / 4 - c * c / 4))
m = [night(t) for t in (2, 5, 6, 21)]; first = [t for t in range(1, 28) if t not in (3, 8, 9, 10, 11, 12, 13, 14, 15, 24)]; both = first + [t for t in range(28, 60) if t not in (31, 32, 36, 37, 38, 39, 40, 41, 42, 43, 50, 55)]
pts = [(t, moon(t) + R.gauss(0, .13)) for t in sorted(both + [4, 19, 33])]; one = [p for p in pts if p[0] < 28]
add('skynet-moon-size', INV + 'They belong to no real night of the Moon.', {'grp': 'practice group', 'nm': 4,
    **grid('m', m, d=lambda r: f'day {r["t"]}', s=lambda r: r['s'], p=lambda r: n(r['p']), c=lambda r: n(r['c']), h=lambda r: n(r['h'])),
    **grid('cl', one, t=lambda r: r[0], a=lambda r: n(r[1], 2)), **grid('cm', pts, t=lambda r: r[0], a=lambda r: n(r[1], 2))})
R = random.Random(3); ven = [(0, .78, 53, .60), (12, .89, 60, .60), (27, 1.03, 68, .58), (41, 1.15, 75, .60), (54, 1.26, 80, .58)]
add('skynet-venus-phases', INV + 'The planetarium’s values are invented too: with your own images you look them up.', {'n': 5,
    **grid('p', ven, d=lambda r: f'day {r[0]}', l=lambda r: r[2], s=lambda r: n(17.1 / r[1], 1), r=lambda r: r[1]),
    **grid('m', [(*r, (w := (17.1 / r[1]) * (1 + R.gauss(.03, .02)) / r[3]), w * (r[2] / 100 + R.gauss(0, .015))) for r in ven], d=lambda r: f'day {r[0]}', t=lambda r: r[0], k=lambda r: r[3], f=lambda r: n(r[4], 1), w=lambda r: n(r[5], 1), r=lambda r: r[1])})
R = random.Random(4); DJ = 6.71e8; P = dict(Io=1.80, Europa=3.61, Ganymede=7.05, Callisto=16.4); ph = dict(Io=.4, Europa=2.1, Ganymede=1.3, Callisto=-2.2)
amp = {k: (330 * (p / 27.3) ** 2) ** (1 / 3) * 384400 / DJ * 206265 for k, p in P.items()}; fr = []
for d in (0, 1, 2, 4, 5, 6, 8, 9, 10, 11, 13):
    t = d + R.choice([.03, .08, .14, .21, .27]); s = sorted((x for x in (amp[k] * math.sin(2 * math.pi * (t - ph[k]) / P[k]) + R.gauss(0, 2.5) for k in P) if abs(x) > 24), reverse=True); fr.append((t, s))
dot = lambda i: lambda r: n(r[1][i]) if i < len(r[1]) else '-'
add('skynet-jupiter-moons', INV + 'The moons follow made-up orbits, not the real ones. Pick your moon out of the table yourself, as you would from real pictures.', {'nf': len(fr), 'dist': '4.485', 'zero': 'day 0, 0 h UTC',
    **grid('t', fr, d=lambda r: f'day {int(r[0])}, {hms(r[0] % 1 * 24)[:5]}', k=lambda r: .6, a=dot(0), b=dot(1), c=dot(2), e=dot(3))})
R = random.Random(5); au = 153.2e6; k = .81; shift = 7140 / (au * .617) * 206265 / k; v = {}; put = lambda x: n(x, 1)
at = lambda h: (612.0 + 21.4 * (h - 1), 540.0 - 9.3 * (h - 1))      # the asteroid's track in site 2's frames, pixels, hours
for i, (h, a, b) in enumerate(((1.2, .031, .042), (1.55, .022, .051), (2.05, .040, .033)), 1):
    x, y = at(h); xa, ya = at(h - a); xb, yb = at(h + b); e = lambda: R.gauss(0, .2)
    v.update({f't{i}': hms(h), f'xs{i}': put(x + shift * .28 + e()), f'ys{i}': put(y - shift * .96 + e()), f'ta{i}': hms(h - a), f'xa{i}': put(xa + e()), f'ya{i}': put(ya + e()), f'tb{i}': hms(h + b), f'xb{i}': put(xb + e()), f'yb{i}': put(yb + e())})
add('skynet-asteroid-parallax', INV + 'No real asteroid was here.', {'where': 'practice asteroid', 'k': k, 'b': 7140, 'dau': .617, 'site': 'Chapel Hill', **v})
add('skynet-observing-project', INV + 'The practice project is the separation of a double star; the request is a sample one.', {'ex2': '0', 'np2': '0', 'names': 'practice group', 'kind': 'a double star', 'mp': 90, 'ms': 40, 'fi': 'practice: one filter', 'ex': 4, 'np': 5, 'nf': 1, 'ng': 3, 'nt': 1,
    **grid('m', [(w, x) for w, x in zip('AABBCC', ('13.8″', '14.3″', '14.1″', '14.6″', '13.9″', '14.0″'))], w=lambda r: 'person ' + r[0], t=lambda r: 'practice star', v=lambda r: r[1])})

# ---------------------------------------------------------------- telescope guides, second semester
R = random.Random(6)
RT = [(1.24, 4.0), (1.15, 3.2), (1.06, 2.5), (.97, 1.7), (.90, 1.0), (.83, .2), (.77, -.4), (.71, -1.1), (.65, -1.8), (.60, -2.3), (.54, -2.9), (.50, -3.4), (.46, -3.8), (.41, -4.4)]     # true ratio, brightness (magnitudes above a middle star)
def star(q, m, corr, z, t=(6, 90, 4, 60)):
    """Counts of one star on the pair that suits it: (B, V, pair, B time, V time)."""
    vs = z * 10 ** (.4 * m); bs = vs * q / corr; p = 2 if vs * t[3] > 6e5 else 1; tb, tv = (t[1], t[3]) if p == 1 else (t[0], t[2])
    e = lambda c: c + R.gauss(0, math.sqrt(c) + .006 * c); return round(e(bs * tb)), round(e(vs * tv)), p, tb, tv
sc = [(('Ref 1', .82), star(.82, .6, 1.31, 900)), (('Ref 2', .64), star(.64, .3, 1.31, 900))] + [((str(i), q), star(q, m, 1.31, 900)) for i, (q, m) in enumerate(RT[:10], 3)]
add('skynet-star-colors', INV + 'The stars are in no real cluster.', {'r1': .82, 'r2': .64, **grid('s', sc, n=lambda r: r[0][0], b=lambda r: r[1][0], bt=lambda r: r[1][3], v=lambda r: r[1][1], vt=lambda r: r[1][4])})
hr = [star(q + R.gauss(0, .012), m + R.gauss(0, .16), 1.27, 900) for q, m in RT for _ in range(2)] + [star(.42, 3.6, 1.27, 900), star(.46, 3.1, 1.27, 900), star(.88, -2.2, 1.27, 900)]
add('skynet-cluster-hr', INV + 'The stars are in no real cluster.', {'bs': 6, 'bl': 90, 'vs': 4, 'vl': 60, **grid('r', [(.82, star(.82, .6, 1.27, 900)), (.64, star(.64, .3, 1.27, 900))], t=lambda r: r[0], b=lambda r: r[1][0], v=lambda r: r[1][1], p=lambda r: r[1][2]),
    **grid('s', hr, n=lambda r: hr.index(r) + 1, b=lambda r: r[0], v=lambda r: r[1], p=lambda r: r[2])})
add('skynet-color-images', INV + 'There are no practice pictures: read parts 5 to 8, and do them when yours have come back. ', {'tl': 1, 'tr': 2, 'tg': 3.5, 'tb': 9, 'gap': 3.4, 'rad': 20.6, 'sc': .62})
def cmd(turn, top, Z, E, tip):
    """A cluster's stars, counts per second: a main sequence from its turnoff (color, v) down, a bend above it, and red giants."""
    pts = [(turn + .02 + .055 * i ** 1.05 + R.gauss(0, .012), top + .28 * i + .02 * i * i + R.gauss(0, .07)) for i in range(13)] + [(turn + d + R.gauss(0, .01), top - u + R.gauss(0, .05)) for d, u in ((.0, .3), (.05, .65), (.14, .85), (.24, .9))] + tip
    out = []
    for c, v in pts: V = 10 ** (-.4 * v); B = V * 10 ** (-.4 * (c + E - Z)); out.append((V, B))
    return out
sig = lambda x: n(x, 0) if x >= 1000 else f'{x:.4g}' if x >= 1 else f'{x:.3f}'
refs = lambda Z: [(c, V := 10 ** (-.4 * v), V * 10 ** (-.4 * (c - Z + R.gauss(0, .012)))) for c, v in ((.41, -8.1), (.78, -7.7), (1.12, -8.4))]
A = cmd(.51, -6.0, .37, .05, [(.93, -6.6), (1.02, -7.1), (1.11, -7.6), (1.18, -8.1), (1.05, -7.0)]); G = cmd(.43, -4.4, .42, .03, [(.72, -6.1), (.80, -7.0), (.92, -8.0), (1.08, -8.9), (.02, -7.6), (.09, -7.8), (.17, -7.9), (.26, -7.85)])
EXP = [(8, 90, 5, 45), (15, 210, 10, 110)]; pair = lambda v: 2 if v > 10 ** (.4 * 6.4) else 1       # seconds: B short, long, V short, long; the bright stars from the short pair
raw = lambda c, v, s, k_: n(10 * c * EXP[s == 'g2'][k_ + 2 - pair(v)], 0)
add('skynet-cluster-ages', INV + 'The stars are in no real cluster.', {'y': 'practice, young', 'o': 'practice, older', 'g': 'practice, globular', 'E': .05, 'Eg': .03, **grid('x', EXP, bs=lambda r: r[0], bl=lambda r: r[1], vs=lambda r: r[2], vl=lambda r: r[3]), 't_c_1': -.09, 't_r_1': .04,
    **{x: y for g, s, Z in (('ra', 'a', .37), ('rg', 'g2', .42)) for x, y in grid(g, refs(Z), t=lambda r: r[0], p=lambda r: pair(r[1]), v=lambda r: raw(r[1], r[1], s, 2), b=lambda r: raw(r[2], r[1], s, 0)).items()},
    **{x: y for s, S in (('a', A), ('g2', G)) for x, y in grid(s, S, n=lambda r: S.index(r) + 1, p=lambda r: pair(r[0]), v=lambda r: raw(r[0], r[0], s, 2), b=lambda r: raw(r[1], r[0], s, 0)).items()}})
saw = lambda f, up=.18: (f / up if f < up else 1 - (f - up) / (1 - up))       # 0 faint, 1 bright: a quick rise and a slow fade
R = random.Random(8); fl = lambda m, m0, c: round(c * 10 ** (.4 * (m0 - m)) * (1 + R.gauss(0, .012))); rr = []
for d in range(7):
    for h in range(8):
        if d == 3 or R.random() < .16: continue
        t = d + (.1 + h * .0417 + R.uniform(-.004, .004)); m_ = 14.86 - .85 * saw(((t - .22) / .617) % 1); q = R.uniform(.8, 1); rr.append((t, fl(m_, 13.9, 52000 * q), fl(13.9, 13.9, 52000 * q), fl(14.35, 13.9, 52000 * q)))
add('skynet-rr-lyrae', INV + 'The star, the comparison stars and the cluster are not the real ones.', {'me': 'practice star', 'c1': 13.90, 'c2': 14.35, 'Av': .31, **grid('s', rr, t=lambda r: n(r[0], 3), n=lambda r: r[1], a=lambda r: r[2], b=lambda r: r[3])})
ce = [(t, fl(14.93 - 1.0 * saw(((t - 3) / 13.4) % 1), 13.2, 90000), fl(13.2, 13.2, 90000)) for t in (x + R.uniform(-.06, .06) if x else 0 for x in range(0, 56, 2) if x not in (10, 22, 24, 38))]
def sn(t, pk): x = t - 13; return pk + (.0115 * x * x if x < 0 else .72 * (x / 15) ** 1.5 if x < 24 else 1.46 + .045 * (x - 24))
s1, s2 = ([(t, fl(sn(t, pk), c, k_), fl(c, c, k_)) for t in ts] for pk, c, k_, ts in ((11.62, 12.4, 400000, (0, 2, 5, 7, 10, 12, 14, 17, 21, 25, 28, 34, 41, 50)), (15.31, 14.8, 60000, (0, 3, 6, 9, 11, 13, 16, 20, 24, 28, 35, 43))))
add('skynet-supernova', INV + 'The stars and galaxies are not the real ones.', {'cm': 13.2, 'Av': .28, 'c2': 12.4, 'c3': 14.8, **{x: y for g, S in (('c', ce), ('s', s1), ('z', s2)) for x, y in grid(g, S, t=lambda r: n(r[0], 1), n=lambda r: r[1], a=lambda r: r[2]).items()}})
add('skynet-nebula-color', INV, {'n': 'practice nebula', 'np': 5, 'nf': 3, 'es': 60, 'w': 'the whole glowing ring', 'k2': .73, 'p': 911, 'd': 2350})
add('skynet-spiral-galaxies', INV, {'n': 'practice galaxy', 'k': .73, 'd': 31000000, 'm_p_1': 966, 'm_p_2': 1004, 'm_p_3': 981})
R = random.Random(9); F0 = 1420.406; fq = lambda v_: F0 * (1 - v_ / 300000); rot = lambda r: 236 - 40 * math.exp(-r / 1.6)
def edge(l, k_): f_ = fq(rot(8.3 * sin(l)) - 236 * sin(l) - k_); return f_, f_ + .021, f_ - .018
E_ = [edge(35, 11), edge(55, 14)]
add('skynet-milky-way-rotation', INV + 'The curve is made up, too.', {'l1': 35, 'l2': 55, 'k1': 11, 'k2': 14, 'R0': 8.3, 'V0': 236, **grid('f', E_, f=lambda r: n(r[0], 3), a=lambda r: n(r[1], 3), b=lambda r: n(r[2], 3)),
    **grid('c', [(8.3 * sin(l), rot(8.3 * sin(l)) + R.gauss(0, 5)) for l in (15, 18, 21, 24, 28, 31, 36, 40, 43, 47, 50, 54, 60, 64, 69, 75)], R=lambda r: n(r[0], 1), V=lambda r: n(r[1]))})
add('skynet-galaxy-mass', INV + 'The galaxy is not the real Andromeda.', {'i': .866, 'd': 1140, 'st': 61000000000, **grid('s', [(-402, .06), (-243, .11), (-88, .06)], f=lambda r: n(fq(r[0]), 2), u=lambda r: r[1]), 'w_R_1': 8.3, 'w_V_1': 236, 'w_R_2': 2.6, 'w_V_2': 205})
R = random.Random(10); K = .62; mid = (512.4 - 3.38 * .49 / K, 498.1 + .66 * .49 / K)
add('skynet-alpha-cen', INV + 'The star is not the real Alpha Centauri.', {**grid('im', [('day 0', 8), ('day 179', 8), ('day 363', 8)], t=lambda r: 'practice telescope', d=lambda r: 'practice ' + r[0], e=lambda r: r[1]), 'k': K, 'p_t_2': 179, 'p_t_3': 363, 'p_x_1': 512.4, 'p_y_1': 498.1, 'p_x_2': n(mid[0] + 2.1, 1), 'p_y_2': n(mid[1] + .8, 1), 'p_x_3': n(512.4 - 3.38 / K, 1), 'p_y_3': n(498.1 + .66 / K, 1), 'p_u_1': .3, 'p_u_2': .4, 'p_u_3': .3})

# ---------------------------------------------------------------- sunlight guides: a made-up place at 43.7 degrees north
LAT, SUN = 43.7, 'The board stood at a made-up place, not in Richmond: on a map it is at latitude 43.7° north and longitude 79.6° west. '
# The real spring Sun of 2027 over that place: day of the year, declination, minutes ahead (+) or behind (-) the clock (astronomy-engine)
YEAR = [(25, -18.9, -12.2), (32, -17.0, -13.5), (39, -14.9, -14.1), (46, -12.6, -14.1), (53, -10.1, -13.5), (60, -7.5, -12.3), (67, -4.8, -10.7), (74, -2.0, -8.9), (81, .75, -6.8), (88, 3.5, -4.7), (95, 6.2, -2.7), (102, 8.8, -.8), (109, 11.3, .8), (116, 13.6, 2.2), (123, 15.8, 3.1), (128, 17.2, 3.4)]
def year(d):
    for (p, *u), (q, *v) in zip(YEAR, YEAR[1:]):
        if p <= d <= q: return [x + (y - x) * (d - p) / (q - p) for x, y in zip(u, v)]
R = random.Random(11); MEAN = 12 + (79.6 - 75) * 4 / 60      # when a Sun that kept perfect time would cross the meridian there, standard time, in hours
def spot(h, dec, H):
    """Where the Sun's spot falls, H hours after local noon: (east, north) of the foot, in the units of h."""
    f, d, w = (math.radians(x) for x in (LAT, dec, 15 * H)); e, m, u = -math.cos(d) * math.sin(w), math.cos(f) * math.sin(d) - math.sin(f) * math.cos(d) * math.cos(w), math.sin(f) * math.sin(d) + math.cos(f) * math.cos(d) * math.cos(w); return -e / u * h, -m / u * h
def crossing(h, dec, r):
    """Hours from noon to the moment the spot is r from the foot."""
    lo, hi = 0, 5
    for _ in range(50): m = (lo + hi) / 2; lo, hi = (m, hi) if math.hypot(*spot(h, dec, m)) < r else (lo, m)
    return lo
D0 = 61; dec0, eot0 = year(D0); N0 = MEAN - eot0 / 60; r_ = lambda h, dec: math.hypot(*spot(h, dec, 0))
add('day-noon', INV + SUN, {'h': 30.0, 'h2': 30.1, 'date': 'March 2, 2027', 'zone': 'EST', 'dst': 0, 'r': n(r_(30, dec0), 1), 'mapL': LAT, 'dec': n(dec0, 1), 'comp': 6, 'compW': 'west', 'map': 79.6,
    **grid('c', [(r, crossing(30, dec0, r)) for r in (43, 45, 48, 50)], r=lambda c: c[0], a=lambda c: hms(N0 - c[1] + R.gauss(0, .006)), b=lambda c: hms(N0 + c[1] + R.gauss(0, .006)))})
add('day-sun-climb', INV + SUN, {'lat': LAT, **grid('d', [('February 3', 33), ('February 18', 48), ('March 17', 75), ('April 16', 105), ('May 4', 123)], d=lambda x: x[0], n=lambda x: x[1], t=lambda x: n(MEAN - year(x[1] + 1)[1] / 60 + R.gauss(0, .008), 2), h=lambda x: 12, r=lambda x: n(r_(12, year(x[1] + 1)[0]) + R.gauss(0, .08), 1))})
def mark(name, d):
    dec, eot = year(d); (s, i), (u, _) = spot(205, dec, eot / 60), spot(205, dec, (eot + 10) / 60); return name, d - 26, i, s, u, math.hypot(s, i)
_AN = (('January 26', 26), ('February 2', 33), ('February 9', 40), ('February 23', 54), ('March 2', 61), ('March 16', 75), ('March 23', 82), ('April 6', 96), ('April 13', 103), ('April 20', 110), ('April 27', 117), ('May 4', 124))
add('day-analemma', INV + SUN + 'There a perfectly steady Sun would cross the north line at 12:18 pm standard time. ', {'time': '12:18 pm, standard time', 'H': 205, **grid('m', [mark(*x) for x in _AN],
    d=lambda x: x[0], n=lambda x: x[1], i=lambda x: n(x[2], 1), D=lambda x: n(x[5], 1)), **grid('e', [mark(*x) for x in _AN], s=lambda x: n(x[3], 1), u=lambda x: n(x[4], 1))})
_dec, _eot = year(40); _T = [14 + 35 / 60 + k / 6 - (MEAN - _eot / 60) for k in range(7)]; _P = [spot(30, _dec, h) for h in _T]; _way = lambda h: math.degrees(math.atan2(*spot(30, _dec, h)))
add('day-shadow-speed', INV + 'The marks were made on February 9 at a made-up place, latitude 43.7° north; the noon marks at 12:18 and 12:48. ', {**grid('m', [math.dist(p, q) * 10 for p, q in zip(_P, _P[1:])], g=lambda x: n(x + R.gauss(0, .5))),
    **grid('w', [('12:18 to 12:48', _way(.25) - _way(-.25)), ('2:35 to 3:05', _way(_T[3]) - _way(_T[0])), ('3:05 to 3:35', _way(_T[6]) - _way(_T[3]))], t=lambda x: x[0], a=lambda x: n(x[1], 1)), 'h': 30, 'phi': LAT})
add('day-latitude', INV + SUN, {**grid('q', [(44.6, 45.1), (44.1, 44.8), (45.0, 44.2), (44.3, 45.3), (44.8, 44.6)], y=lambda x: x[0], p=lambda x: x[1]), 'z1': 1.1, 'z2': .5, 'when': 'practice evening', 'nd': 'practice noon', 'a': 39.2, 'd': -7.1, 'map': 43.7})
add('day-eratosthenes', INV + 'Neither place is a real one.', {'err': .5, 'p_d_1': 'practice day', 'p_d_2': 'the same day', 'p_h_1': 12.0, 'p_r_1': 11.8, 'p_h_2': 15.0, 'p_r_2': 11.6, 'dist': 845})
R = random.Random(12); s_ = [(t, 68 * math.sin(math.radians(-58 + 12.35 * t)) + R.gauss(0, .5)) for t in (0, 1.1, 2.0, 3.9, 5.1, 6.0, 7.9, 9.0)]
add('day-solar-telescope', INV + 'The sunspot is not a real one.', {'w': 68, **grid('s', s_, d=lambda x: f'day {x[0]}', t=lambda x: x[0], x=lambda x: n(x[1], 1)), 'sd': 'practice day', 'sc': 'practice telescope', **{f'{g[0]}_{g[1]}_{i}': b + d for g, b, D3 in (('ja', 1423, (0, 3, -2, 1, -1)), ('jb', 1422, (2, -1, 1, 0, -2)), ('ya', 1387, (1, -2, 2, 0, -1)), ('yb', 1388, (-2, 0, 1, 2, -1))) for i, d in enumerate(D3, 1)}})
for S in SETS.values():
    for bad in ('nan', 'inf'): assert bad not in S['v'].values()
if __name__ == '__main__':
    for g, S in SETS.items(): print(f'{g:30}{len(S["v"]):4} boxes   {S["about"]}')
