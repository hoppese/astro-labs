"""Still figures of the chapter 'Matter in motion' (tools/guide/book/motion.html). Run by the build.
spin:  a person on a swivel chair seen from above, holding two water bottles, arms out and then arms in (bottles at half
       the distance). The bottles' speed arrows double; the turn arrow shows the spin rate going up four times (the body's own
       share of the spin is ignored, said in the note).
cloud: a collapsing cloud of gas in three steps: big and slowly turning, smaller and faster, a flat spinning disc with a
       young star in the middle. A cartoon, not to scale."""
import math
from bookfig import Figs, B

F = Figs('motion')
f = B.f
INK = 'stroke="#2a323d" style="stroke:var(--f-ink,#2a323d)"'
BOTTLE = '#3a7bd5'

# ---------------------------------------------------------------- spin
W, H = 600, 366
k = F.kit('spin')


def person(cx, cy, arm, v, title, rate, span):
    """From above: shoulders, head, two arms out to distance arm, a bottle on each, speed arrows of length v."""
    o = [k.label(cx, 30, title, size='lg', anchor='middle'),
         k.arc(cx, cy, 104, 80, 80 - span, kind='ink', head=True),
         k.arc(cx, cy, 104, 260, 260 - span, kind='ink', head=True),
         f'<path d="M{f(cx - arm)},{cy} H{f(cx + arm)}" {INK} stroke-width="5" stroke-linecap="round"/>',
         f'<ellipse cx="{cx}" cy="{cy}" rx="24" ry="13" fill="#8c6d52" stroke="#4a3626" stroke-width="1"/>',
         f'<circle cx="{cx}" cy="{cy}" r="10" fill="#5b4330"/>']
    for sg in (-1, 1):
        bx = cx + sg * arm
        o.append(f'<circle cx="{f(bx)}" cy="{cy}" r="8" fill="{BOTTLE}" stroke="#1d4a85" stroke-width="1"/>')
        o.append(k.arrow(bx, cy + sg * 12, bx, cy + sg * (12 + v), 'key'))
    o.append(k.label(cx, cy + 136, rate, size='md', anchor='middle'))
    return o


s = []
s += person(150, 166, 84, 34, 'Arms out', 'slow spin', 30)
s += person(450, 166, 42, 68, 'Arms in', 'four times the spin rate', 90)
s += [k.label(150 + 84 + 10, 166 + 12 + 34 - 4, 'speed', size=15, weight=400, color='muted'),
      k.label(450 + 42 + 10, 166 + 12 + 68 - 10, 'twice the', size=15, weight=400, color='muted'), k.label(450 + 42 + 10, 166 + 12 + 68 + 6, 'speed', size=15, weight=400, color='muted'),
      k.label(150, 166 + 156, 'bottles at distance r', size=15, weight=400, color='muted', anchor='middle'),
      k.label(450, 166 + 156, 'bottles at half the distance', size=15, weight=400, color='muted', anchor='middle'),
      f'<path d="M300,60 V320" stroke="#66717d" style="stroke:var(--f-muted,#66717d)" stroke-width="1" stroke-dasharray="2 4"/>',
      k.note(W, H, 'seen from above · only the bottles counted')]
F.save('spin', k, W, H, 'Pulling the arms in',
       'Two views from above of a person spinning on a swivel chair with a water bottle in each hand. Left, arms out: the bottles '
       'are at distance r from the middle, moving at some speed, and the person spins slowly. Right, arms in, the bottles at '
       'half the distance: angular momentum (mass times speed times distance) stays the same, so the bottles move twice as fast, '
       'and since they also go round a circle half the size, the spin rate is four times as fast. Only the bottles are counted.', s)

# ---------------------------------------------------------------- cloud
W, H = 600, 300
k = F.kit('cloud')
gid = k.id('gas')
s = [f'<defs><radialGradient id="{gid}"><stop offset="0" stop-color="#b98a6a" stop-opacity="0.85"/>'
     f'<stop offset="0.7" stop-color="#8a6a5a" stop-opacity="0.45"/><stop offset="1" stop-color="#8a6a5a" stop-opacity="0"/></radialGradient></defs>']


def blob(cx, cy, r, lump, seed):
    pts = []
    for i in range(48):
        a = 2 * math.pi * i / 48
        rr = r * (1 + lump * (0.5 * math.sin(3 * a + seed) + 0.35 * math.sin(5 * a + 2 * seed) + 0.2 * math.cos(7 * a + seed)))
        pts.append((cx + rr * math.cos(a), cy + rr * math.sin(a) * 0.9))
    return f'<path d="M' + ' L'.join(f'{f(x)},{f(y)}' for x, y in pts) + f' Z" fill="url(#{gid})"/>'


Y, LY = 120, 236
def cap(x, a, b): return [k.label(x, LY, a, size=16, anchor='middle'), k.label(x, LY + 20, b, size=15, weight=400, anchor='middle', color='muted')]
s += [blob(92, Y, 74, 0.12, 1.3), k.arc(92, Y, 84, 200, 250, kind='ink', head=True)] + cap(92, '1  a big cloud,', 'turning slowly')
s += [blob(300, Y, 42, 0.06, 0.4), k.arc(300, Y, 54, 200, 300, kind='ink', head=True), k.arc(300, Y, 54, 20, 120, kind='ink', head=True)] + cap(300, '2  it shrinks,', 'spins faster')
X3 = 500
s += [f'<ellipse cx="{X3}" cy="{Y}" rx="90" ry="21" fill="url(#{gid})"/>',
      f'<ellipse cx="{X3}" cy="{Y}" rx="56" ry="13" fill="#b98a6a" fill-opacity="0.35"/>',
      k.sun(X3, Y, 8),
      k.path(f'M{X3 - 60},{Y + 30} Q{X3},{Y + 46} {X3 + 60},{Y + 30}', 'ink', end=(X3 + 60, Y + 30, 18))] + cap(X3, '3  a flat disc,', 'a young star in the middle')
s += [k.arrow(180, Y, 236, Y, 'line'), k.arrow(366, Y, 404, Y, 'line'),
      k.note(W, H, 'a cartoon · not to scale')]
F.save('cloud', k, W, H, 'A spinning cloud collapses and flattens',
       'Three stages. 1: a big, lumpy cloud of gas and dust, turning slowly. 2: gravity pulls it in; smaller, it spins faster, '
       'with more turning arrows. 3: it has flattened into a thin spinning disc, seen a little from above, with a young star '
       'glowing in the middle. A cartoon, not to scale.', s)
