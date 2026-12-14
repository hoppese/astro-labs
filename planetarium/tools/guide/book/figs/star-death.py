"""Still figures of the chapter 'How stars die' (tools/guide/book/star-death.html). Run by the build.
paths: the two ways a star's life ends, as two rows of stages: a star like the Sun (main sequence, red giant, planetary nebula,
       white dwarf) and a massive star (main sequence, red supergiant, supernova, neutron star or black hole). Symbols, not to scale.
onion: the core of a massive star just before it collapses: shells of fusion around an iron core. Shell widths are schematic."""
import math
from bookfig import Figs, B, C

F = Figs('star-death')
f = B.f


def nebula(k, x, y, r, name):
    """A planetary nebula: a soft glowing ring of cast-off gas with the hot leftover core at its center."""
    gid = k.id(name)
    return (f'<defs><radialGradient id="{gid}"><stop offset="0.45" stop-color="#5fb7c9" stop-opacity="0"/>'
            f'<stop offset="0.72" stop-color="#6cc3cf" stop-opacity="0.55"/><stop offset="0.86" stop-color="#e0735a" stop-opacity="0.6"/>'
            f'<stop offset="1" stop-color="#e0735a" stop-opacity="0"/></radialGradient></defs>'
            f'<ellipse cx="{f(x)}" cy="{f(y)}" rx="{f(r)}" ry="{f(r * 0.86)}" fill="url(#{gid})"/>'
            + k.star(x, y, 2.2, temp=40000, glow=3))


def burst(k, x, y, r, name):
    """A supernova: a brilliant point with a wide glow and a faint expanding shell (no spikes)."""
    gid = k.id(name)
    return (f'<defs><radialGradient id="{gid}"><stop offset="0" stop-color="#ffffff" stop-opacity="1"/><stop offset="0.18" stop-color="#fff3c4" stop-opacity="0.95"/>'
            f'<stop offset="0.5" stop-color="#ffc067" stop-opacity="0.45"/><stop offset="1" stop-color="#ff9a4a" stop-opacity="0"/></radialGradient></defs>'
            f'<circle cx="{f(x)}" cy="{f(y)}" r="{f(r)}" fill="url(#{gid})"/>'
            f'<circle cx="{f(x)}" cy="{f(y)}" r="{f(r * 0.92)}" fill="none" stroke="#e8894a" stroke-opacity="0.55" stroke-width="1.4" stroke-dasharray="3 4"/>')


def hole(x, y, r):
    """A black hole as a symbol: a black disc with a thin bright ring of light bent round it."""
    return (f'<circle cx="{f(x)}" cy="{f(y)}" r="{f(r + 2.5)}" fill="none" stroke="#f0b35a" stroke-opacity="0.8" stroke-width="1.6"/>'
            f'<circle cx="{f(x)}" cy="{f(y)}" r="{f(r)}" fill="#050608" stroke="#000"/>')


# ---------------------------------------------------------------- the two paths
W, H = 600, 540
k = F.kit('paths')
X = [62, 210, 372, 526]


def lane(y0, title, sub):
    return k.label(12, y0, title, size='lg') + k.label(12, y0 + 20, sub, size='sm')


def names(y, items):
    out = ''
    for x, (a, b) in zip(X, items):
        out += k.label(x, y, a, size='md', anchor='middle')
        for i, line in enumerate(b): out += k.label(x, y + 19 + 17 * i, line, size='sm', anchor='middle')
    return out


s = []
# lane 1: a star like the Sun
y1 = 128
s.append(lane(30, 'Less than about 8 times the Sun’s mass', 'the Sun’s own future'))
s += [C.star_disc(k, X[0], y1, 15, 5800), k.arrow(X[0] + 24, y1, X[1] - 54, y1, 'ink'),
      C.star_disc(k, X[1], y1, 46, 3400), k.arrow(X[1] + 54, y1, X[2] - 42, y1, 'ink'),
      nebula(k, X[2], y1, 38, 'pn'), k.arrow(X[2] + 44, y1, X[3] - 22, y1, 'ink'),
      k.star(X[3], y1, 2.6, temp=30000, glow=3.4)]
s.append(names(y1 + 70, [('main sequence', ['hydrogen fuses', 'in the core']), ('red giant', ['the core shrinks,', 'the outside swells']),
                         ('planetary nebula', ['the outer layers', 'drift away']), ('white dwarf', ['Earth-sized, no fusion:', 'cools for billions of years'])]))
s.append(f'<line x1="12" x2="{W - 12}" y1="278" y2="278" {C.RULE} stroke-width="1"/>')
# lane 2: a massive star
y2 = 392
s.append(lane(306, 'More than about 8 times the Sun’s mass', 'a few million to a few tens of millions of years in all'))
s += [C.star_disc(k, X[0], y2, 22, 22000), k.arrow(X[0] + 30, y2, X[1] - 64, y2, 'ink'),
      C.star_disc(k, X[1], y2, 56, 3500), k.arrow(X[1] + 64, y2, X[2] - 38, y2, 'ink'),
      burst(k, X[2], y2, 40, 'sn')]
yn, yb = y2 - 30, y2 + 22
s += [k.arrow(X[2] + 42, y2 - 6, X[3] - 16, yn + 2, 'ink'), k.arrow(X[2] + 42, y2 + 6, X[3] - 16, yb - 2, 'ink'),
      k.star(X[3], yn, 2.4, temp=40000, glow=3.4), hole(X[3], yb, 7),
      k.label(X[3], yn - 14, 'neutron star', size='md', anchor='middle'),
      k.label(X[3], yb + 26, 'or a black hole', size='md', anchor='middle')]
s.append(names(y2 + 80, [('main sequence', ['hot and blue,', 'hydrogen fuses fast']), ('red supergiant', ['fusion all the', 'way up to iron']),
                         ('supernova', ['the core collapses,', 'the star explodes']), ('', [])]))
s.append(k.note(W, H, 'symbols, not to scale'))
F.save('paths', k, W, H, 'Two ways for a star to die',
       'Two rows of pictures. Top row, a star of less than about 8 times the Sun\'s mass, like the Sun: a main-sequence star fusing '
       'hydrogen in its core becomes a red giant (the core shrinks and the outside swells), then puffs off its outer layers as a '
       'planetary nebula, leaving a white dwarf: the size of the Earth, with no fusion, cooling for billions of years. Bottom row, a '
       'star of more than about 8 times the Sun\'s mass, whose whole life lasts a few million to a few tens of millions of years: a '
       'hot blue main-sequence star becomes a red supergiant that fuses elements all the way up to iron; its core collapses and the '
       'star explodes as a supernova, leaving a neutron star about 20 km across or, for the most massive stars, a black hole. '
       'The sizes are symbols, not to scale.', s)

# ---------------------------------------------------------------- the onion
W, H = 600, 416
k = F.kit('onion')
cx, cy = 178, 200
# (outer radius, fill, element, what it does)
SH = [(166, '#f6d2a4', 'hydrogen', 'fuses to helium'), (136, '#f1b98c', 'helium', 'fuses to carbon and oxygen'),
      (108, '#e69f7d', 'carbon', 'fuses to neon and magnesium'), (82, '#cf8a80', 'neon', 'fuses to oxygen and magnesium'),
      (60, '#b17c8c', 'oxygen', 'fuses to silicon and sulfur'), (40, '#8b7896', 'silicon', 'fuses to iron'), (22, '#5d6470', 'iron core', 'no fusion: iron gives no energy')]
s = []
for r, c, _, _ in SH:
    s.append(f'<circle cx="{cx}" cy="{cy}" r="{r}" fill="{c}" stroke="#4a3a30" stroke-opacity="0.35" stroke-width="1"/>')
ys = [44, 96, 148, 200, 252, 304, 356]
for i, ((r, c, name, txt), y) in enumerate(zip(SH, ys)):
    rin = SH[i + 1][0] if i + 1 < len(SH) else 0
    rm = (r + rin) / 2
    a = math.radians(35)                                # every leader ends on one ray from the center, so none cross
    px, py = cx + rm * math.cos(a), cy - rm * math.sin(a)
    s.append(k.leader(372, y - 5, px, py))
    s.append(k.label(380, y - 4, name, size='md', color='key' if name == 'iron core' else 'ink') + k.label(380, y + 14, txt, size='sm'))
s.append(k.note(W, H - 0, 'the inner core only: shells drawn far wider than they are'))
F.save('onion', k, W, H, 'Inside a massive star near the end',
       'A cut through the middle of a massive star just before its core collapses, like the layers of an onion. From the outside in: '
       'a shell where hydrogen fuses to helium; helium fusing to carbon and oxygen; carbon fusing to neon and magnesium; neon fusing '
       'to oxygen and magnesium; oxygen fusing to silicon and sulfur; silicon fusing to iron; and at the center an iron core, where '
       'fusion stops, because fusing iron gives no energy. The drawing shows only the inner core of the star, with the shells drawn '
       'much wider than they are; the hydrogen envelope around it is far larger.', s)
