"""Still figures of the chapter 'The Sun' (tools/guide/book/sun.html). Run by the build.
layers: a cut-away Sun: core, radiative zone, convection zone, photosphere, chromosphere, corona. Zone radii to scale; the
        chromosphere drawn far thicker than it is (said in the note).
ppchain: the proton-proton chain in three steps, nuclei as clusters of protons and neutrons (symbols, not to scale)."""
import math
from bookfig import Figs, B

F = Figs('sun')
f = B.f
PROTON, NEUTRON = '#c8553d', '#9aa5b1'

# ---------------------------------------------------------------- layers
W, H = 600, 416
k = F.kit('layers')
cx, cy, R = 172, 190, 126
a0, a1 = 32, -32                                   # the cut-away wedge, degrees (0 = right)
def P(r, a): return (cx + r * math.cos(math.radians(a)), cy - r * math.sin(math.radians(a)))
def wedge(r, fill, extra=''):
    p0, p1 = P(r, a0), P(r, a1)
    return f'<path d="M{cx},{cy} L{f(p0[0])},{f(p0[1])} A{r},{r} 0 0,1 {f(p1[0])},{f(p1[1])} Z" fill="{fill}" {extra}/>'
gid = k.id('corona')
s = [f'<defs><radialGradient id="{gid}"><stop offset="0.74" stop-color="#f7d58a" stop-opacity="0.55"/><stop offset="1" stop-color="#f7d58a" stop-opacity="0"/></radialGradient></defs>'
     f'<circle cx="{cx}" cy="{cy}" r="{f(R * 1.36)}" fill="url(#{gid})"/>',          # the corona, a faint glow
     k.sun(cx, cy, R, glow=False),
     wedge(R + 4, '#e8a0a8'),                                                                         # chromosphere (exaggerated)
     wedge(R, '#f39a2e'), wedge(0.7 * R, '#ffd166'), wedge(0.25 * R, '#fff4cf')]
# convection: rising and sinking loops; radiation: a zigzag photon path
for r_, a_ in ((0.85 * R, 18), (0.85 * R, -2), (0.85 * R, -22)):
    x, y = P(r_, a_)
    s.append(f'<path d="M{f(x - 9)},{f(y + 7)} a10,10 0 1,1 {f(16)},{f(2)}" fill="none" stroke="#7a3410" stroke-width="1.6"/>' + k.head(x + 7, y + 9, math.radians(-80), 'oncut'))
zz, r_, a_ = [], 0.28 * R, 6
for i in range(13):
    zz.append(P(r_, a_)); r_ += 0.033 * R; a_ = 10 if i % 2 else -6
s.append('<path d="M' + ' L'.join(f'{f(x)},{f(y)}' for x, y in zz) + '" fill="none" stroke="#7a3410" stroke-width="1.3"/>')
# labels on the right, with leaders
L = [(1.2, 40, 'corona', 'more than a million K'), (1.02, 26, 'chromosphere', 'thin, about 10,000 K'),
     (1.0, 12, 'photosphere', 'the visible surface: about 5,800 K'), (0.86, -8, 'convection zone', 'hot gas rises, cool gas sinks'),
     (0.5, -22, 'radiative zone', 'light works its way out, slowly'), (0.1, -26, 'core', '15 million K: fusion happens here')]
ys = [48, 104, 160, 216, 272, 328]
for (fr, ang, name, txt), y in zip(L, ys):
    x0, y0 = P(fr * R, ang)
    s.append(k.leader(344, y - 5, x0, y0))
    s.append(k.label(350, y - 4, name, size='md') + k.label(350, y + 14, txt, size='sm'))
s.append(k.label(W - 8, H - 26, 'zone sizes to scale; the chromosphere is drawn far thicker,', size='sm', anchor='end') + k.label(W - 8, H - 8, 'and the corona reaches much farther out', size='sm', anchor='end'))
F.save('layers', k, W, H, 'Inside the Sun',
       'A cut-away of the Sun. A wedge is removed to show three zones inside: the core in the middle (out to a quarter of the '
       'radius, about 15 million kelvin, where fusion happens), the radiative zone (to about 70% of the radius, where light works '
       'its way out slowly, drawn as a zigzag path) and the convection zone (the outer 30%, where hot gas rises and cool gas sinks, '
       'drawn as loops). Outside: the photosphere, the visible surface at about 5,800 K; the thin chromosphere at about 10,000 K; '
       'and the faint corona, at more than a million kelvin.', s)

# ---------------------------------------------------------------- the proton-proton chain
W, H = 760, 444
k = F.kit('ppchain')
r = 11
def proton(x, y): return f'<circle cx="{f(x)}" cy="{f(y)}" r="{r}" fill="{PROTON}" stroke="#5a1f12" stroke-width="1"/>' + k.label(x, y + 4.5, '+', size=13, anchor='middle', color='white', halo=False, weight=700)
def neutron(x, y): return f'<circle cx="{f(x)}" cy="{f(y)}" r="{r}" fill="{NEUTRON}" stroke="#3d4650" stroke-width="1"/>'
def nucleus(x, y, kinds):
    """kinds: 'p'/'n' in a small cluster."""
    spots = {1: [(0, 0)], 2: [(-9, 0), (9, 0)], 3: [(-9, 5), (9, 5), (0, -10)], 4: [(-9, -9), (9, -9), (-9, 9), (9, 9)]}[len(kinds)]
    return ''.join((proton if c == 'p' else neutron)(x + dx, y + dy) for c, (dx, dy) in zip(kinds, spots))
def plus(x, y): return k.label(x, y + 6, '+', size=20, anchor='middle', color='ink', halo=False, weight=400)
def name(x, y, t): return k.label(x, y, t, size='sm', anchor='middle')
def positron(x, y): return f'<circle cx="{f(x)}" cy="{f(y)}" r="7" fill="#f2c46d" stroke="#8a5a10" stroke-width="1"/>' + k.label(x, y + 4, '+', size=11, anchor='middle', color='#5a3a00', halo=False, weight=700)
def neutrino(x, y): return k.label(x, y + 6, 'ν', size=20, anchor='middle', color='ink', italic=True, halo=False)
def gamma(x, y):
    d = f'M{f(x - 22)},{f(y)}' + ''.join(f' q4,{-7 if i % 2 == 0 else 7} 8,0' for i in range(5))
    return k.path(d, 'light', end=(x + 22, y, 0)) + k.label(x, y - 12, 'γ', size=17, anchor='middle', color='light', italic=True)
def arrow(x, y): return k.arrow(x - 18, y, x + 18, y, 'ink')
def step(y, n, t, twice): return k.label(18, y - 30, f'Step {n}', size='lg') + k.label(80, y - 30, t + (' · happens twice' if twice else ''), size='sm')

s = []
y = 72                                                    # 1: p + p -> deuterium + positron + neutrino
s += [step(y, 1, 'two protons meet; one turns into a neutron', True),
      nucleus(60, y, 'p'), plus(95, y), nucleus(130, y, 'p'), arrow(185, y),
      nucleus(250, y, 'pn'), plus(292, y), positron(325, y), plus(358, y), neutrino(390, y),
      name(60, y + 32, 'proton'), name(130, y + 32, 'proton'), name(250, y + 32, 'deuterium'), name(325, y + 32, 'positron'), name(390, y + 32, 'neutrino')]
y = 200                                                   # 2: deuterium + p -> helium-3 + gamma
s += [step(y, 2, 'a proton joins the deuterium', True),
      nucleus(60, y, 'pn'), plus(100, y), nucleus(135, y, 'p'), arrow(190, y),
      nucleus(255, y, 'ppn'), plus(300, y), gamma(345, y),
      name(60, y + 32, 'deuterium'), name(135, y + 32, 'proton'), name(255, y + 34, 'helium-3'), name(345, y + 32, 'gamma ray')]
y = 328                                                   # 3: He-3 + He-3 -> He-4 + 2 p
s += [step(y, 3, 'two helium-3 nuclei meet', False),
      nucleus(60, y, 'ppn'), plus(100, y), nucleus(140, y, 'ppn'), arrow(200, y),
      nucleus(268, y, 'ppnn'), plus(312, y), nucleus(342, y, 'p'), plus(372, y), nucleus(402, y, 'p'),
      name(60, y + 34, 'helium-3'), name(140, y + 34, 'helium-3'), name(268, y + 34, 'helium-4'), name(372, y + 32, 'two protons')]
# the totals, in a box on the right
bx, by, bw, bh = 482, 44, 262, 300
s.append(f'<rect x="{bx}" y="{by}" width="{bw}" height="{bh}" rx="10" fill="#fffdf8" stroke="#e2ddd2" style="fill:var(--paper,#fffdf8);stroke:var(--rule,#e2ddd2)"/>')
s.append(k.label(bx + 16, by + 30, 'Add it up', size='lg'))
lines = [('In:', 'six protons'), ('Out:', 'one helium-4,'), ('', 'two protons (used again),'), ('', 'two positrons, two neutrinos,'), ('', 'gamma rays'),
         ('Net:', 'four protons become'), ('', 'one helium-4 nucleus'), ('', 'and energy')]
for i, (a, b) in enumerate(lines):
    yy = by + 64 + i * 27 + (12 if i >= 5 else 0)
    if a: s.append(k.label(bx + 16, yy, a, size='md', color='key' if a == 'Net:' else 'ink'))
    s.append(k.label(bx + 62, yy, b, size='md' if i >= 5 else 'sm', color='ink'))
s.append(nucleus(40, 424, 'p') + k.label(60, 429, 'proton', size='sm') + nucleus(150, 424, 'n') + k.label(170, 429, 'neutron', size='sm'))
s.append(k.note(W, H, 'symbols, not to scale'))
F.save('ppchain', k, W, H, 'The proton-proton chain',
       'Three steps of nuclear fusion in the Sun\'s core. Step 1, which happens twice: two protons meet, one turns into a neutron, '
       'and they make deuterium (one proton and one neutron), giving off a positron and a neutrino. Step 2, also twice: a proton '
       'joins the deuterium to make helium-3 (two protons and one neutron), giving off a gamma ray. Step 3: two helium-3 nuclei meet '
       'and make helium-4 (two protons and two neutrons), giving back two protons. Adding up: six protons in; one helium-4, two '
       'protons, two positrons, two neutrinos and gamma rays out. Net: four protons become one helium-4 nucleus and energy.', s)
