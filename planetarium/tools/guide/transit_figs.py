"""Figures for guide/venus-transit-1769.html (with the 2012 transit and the transit of Mercury as sections).
tv_side: two observers far apart on the Earth see Venus against two different places on the Sun (side view).
tv_chords: the Sun's face: the two observers see Venus cross on two slightly different chords.
tv_square: the square-on baseline: only the part of the line between two places that is square-on to the Sun counts.
None is to scale and none shows a measured angle, time or distance: the diagrams must not hand over an answer.
square() is shared with marspar_figs.py."""
import math, os
def f(x): return f"{x:.1f}"
HERE = os.path.dirname(os.path.abspath(__file__))
NORTH, SOUTH = '#c98a12', '#3f78c4'
SKY = '#0d1420'
MARK = ('<defs><marker id="tvh" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">'
        '<path d="M0,0 L10,5 L0,10 z" class="ahead"/></marker></defs>')

def svg(W, H, tid, title, desc):
    return [f'<svg class="fig" viewBox="0 0 {W} {H}" role="img" aria-labelledby="{tid}t {tid}d"><title id="{tid}t">{title}</title><desc id="{tid}d">{desc}</desc>' + MARK]

def side():
    W, H = 760, 320
    ex, ey, er = 150, 160, 52
    vx, vy = 330, 160
    fx = 610                                   # the plane of the Sun's face
    aN, aS = math.radians(55), math.radians(-35)
    N = (ex + er * math.cos(aN), ey - er * math.sin(aN)); S = (ex + er * math.cos(aS), ey - er * math.sin(aS))
    s = svg(W, H, 'tv1', 'Two observers see Venus against two different places on the Sun',
            'A side view, north up. On the left the Earth with a northern and a southern observer. In the middle Venus. On the right the Sun. '
            'The line of sight from the northern observer through Venus lands low on the Sun; the line from the southern observer lands high. '
            'So the two observers see Venus at two different places on the Sun’s face, and cross it on two different paths.')
    s.append(f'<defs><clipPath id="tv1c"><rect x="0" y="0" width="{W}" height="{H - 24}"/></clipPath></defs>')
    s.append(f'<circle class="sun" cx="{fx + 160}" cy="{ey}" r="160" clip-path="url(#tv1c)"/>')
    s.append(f'<text class="lbl" x="{fx + 110}" y="{ey - 80}" text-anchor="middle">Sun</text>')
    s.append(f'<circle class="earth" cx="{ex}" cy="{ey}" r="{er}"/><text class="lbl sm" x="{ex}" y="{ey + er + 22}" text-anchor="middle">Earth</text>')
    s.append(f'<line class="dim" x1="{ex}" y1="{ey - er - 18}" x2="{ex}" y2="{ey - er - 2}" marker-start="url(#tvh)"/><text class="lbl sm" x="{ex + 8}" y="{ey - er - 8}">north</text>')
    hits = []
    for (ox, oy), col in ((N, NORTH), (S, SOUTH)):
        ty = oy + (vy - oy) * (fx - ox) / (vx - ox)
        hits.append(ty)
        s.append(f'<line x1="{f(ox)}" y1="{f(oy)}" x2="{fx}" y2="{f(ty)}" style="stroke:{col};stroke-width:1.6"/>')
        s.append(f'<circle cx="{fx}" cy="{f(ty)}" r="6" style="fill:#1b2230;stroke:{col};stroke-width:2"/>')
        s.append(f'<circle cx="{f(ox)}" cy="{f(oy)}" r="5" style="fill:{col}"/>')
    s.append(f'<text class="lbl sm" x="{ex - er - 8}" y="{ey - 30}" text-anchor="end">northern</text><text class="lbl sm" x="{ex - er - 8}" y="{ey - 14}" text-anchor="end">observer</text>')
    s.append(f'<text class="lbl sm" x="{ex - er - 8}" y="{ey + 34}" text-anchor="end">southern</text><text class="lbl sm" x="{ex - er - 8}" y="{ey + 50}" text-anchor="end">observer</text>')
    s.append(f'<line class="guide-l" x1="{ex - er - 4}" y1="{ey - 26}" x2="{f(N[0])}" y2="{f(N[1])}"/><line class="guide-l" x1="{ex - er - 4}" y1="{ey + 38}" x2="{f(S[0])}" y2="{f(S[1])}"/>')
    s.append(f'<circle cx="{vx}" cy="{vy}" r="8" style="fill:#1b2230;stroke:var(--f-ink);stroke-width:1.2"/><text class="lbl" x="{vx}" y="{vy - 16}" text-anchor="middle">Venus</text>')
    s.append(f'<text class="lbl sm" x="{fx - 12}" y="{f(hits[0] + 4)}" text-anchor="end" style="fill:{NORTH}">seen from the north</text>')
    s.append(f'<text class="lbl sm" x="{fx - 12}" y="{f(hits[1] + 4)}" text-anchor="end" style="fill:{SOUTH}">seen from the south</text>')
    s.append(f'<path class="brk" d="M{fx + 26},{f(hits[1])} h8 V{f(hits[0])} h-8"/><text class="lbl" x="{fx + 42}" y="{f((hits[0] + hits[1]) / 2 + 5)}">shift</text>')
    s.append(f'<text class="lbl sm" x="8" y="{H - 8}">side view, north up · not to scale: the shift is really a tiny fraction of the Sun’s width</text>')
    s.append('</svg>')
    return '\n'.join(s)

def chords():
    W, H = 760, 330
    cx, cy, R, r = 380, 165, 140, 9
    yN, yS = cy + 52, cy + 26                  # made-up paths, the spacing hugely exaggerated
    s = svg(W, H, 'tv2', 'The Sun’s face: two paths, two durations',
            'The Sun’s face, north up. Venus, a small black disc, crosses it from left to right along two parallel chords: a lower one seen by the northern observer and a higher one seen by the southern observer. '
            'Venus is drawn at second and third contact on each chord. The two chords have different lengths, so the transit lasts a different time at each place.')
    s.append(f'<rect x="10" y="6" width="{W - 20}" height="{H - 34}" rx="10" style="fill:{SKY}"/>')
    s.append(f'<circle class="sun" cx="{cx}" cy="{cy}" r="{R}"/>')
    for y, col, lab in ((yS, SOUTH, 'path seen from the south'), (yN, NORTH, 'path seen from the north')):
        half = math.sqrt((R - r) ** 2 - (y - cy) ** 2)
        s.append(f'<line x1="{cx - R - 40}" y1="{y}" x2="{cx + R + 40}" y2="{y}" style="stroke:{col};stroke-width:1.4;stroke-dasharray:5 4"/>')
        for x, t in ((cx - half, 'II'), (cx + half, 'III')):
            s.append(f'<circle cx="{f(x)}" cy="{y}" r="{r}" style="fill:#111823;stroke:{col};stroke-width:1.5"/>')
        s.append(f'<line x1="{f(cx - half)}" y1="{y}" x2="{f(cx + half)}" y2="{y}" style="stroke:{col};stroke-width:3"/>')
        s.append(f'<text class="lbl sm" x="{cx + R + 44}" y="{y + 4}" style="fill:#c9d3e0">{lab}</text>')
    half = math.sqrt((R - r) ** 2 - (yS - cy) ** 2)
    s.append(f'<text class="lbl sm" x="{f(cx - half)}" y="{yS - 16}" text-anchor="middle" style="fill:#1b2230">II</text>')
    s.append(f'<text class="lbl sm" x="{f(cx + half)}" y="{yS - 16}" text-anchor="middle" style="fill:#1b2230">III</text>')
    s.append(f'<text class="lbl sm" x="{cx}" y="24" text-anchor="middle" style="fill:#c9d3e0">north</text>')
    s.append(f'<path class="arrow light" marker-end="url(#tvh)" d="M{cx - 60},{cy - 70} h120" style="stroke:#1b2230"/>')
    s.append(f'<text class="lbl sm" x="{cx}" y="{cy - 80}" text-anchor="middle" style="fill:#1b2230">Venus moves this way</text>')
    s.append(f'<text class="lbl sm" x="{W - 8}" y="{H - 8}" text-anchor="end">made-up paths · the gap between them hugely exaggerated</text>')
    s.append('</svg>')
    return '\n'.join(s)

def square(tid='tv3', target='the Sun', places=('Tahiti', 'Vardø')):
    """The straight line between two places and the part of it that is square-on to the target (a cut through the Earth)."""
    W, H = 760, 300
    cx, cy, R = 250, 150, 112
    a1, a2 = math.radians(-28), math.radians(62)
    A = (cx + R * math.cos(a1), cy - R * math.sin(a1)); B = (cx + R * math.cos(a2), cy - R * math.sin(a2))
    px = 470                                   # a screen square-on to the target
    s = svg(W, H, tid, f'The baseline that counts: the part square-on to {target}',
            f'A cut through the Earth, with {target} far off to the right. Two places on the Earth, {places[0]} and {places[1]}, are joined by a straight line through the Earth. '
            f'Projected onto a screen square-on to the direction of {target}, that line becomes shorter: this projected length is the baseline that makes the shift.')
    s.append(f'<circle class="earth" cx="{cx}" cy="{cy}" r="{R}" style="opacity:.85"/>')
    s.append(f'<line x1="{f(A[0])}" y1="{f(A[1])}" x2="{f(B[0])}" y2="{f(B[1])}" style="stroke:#fff;stroke-width:2;stroke-dasharray:6 4"/>')
    mx, my = (A[0] + B[0]) / 2, (A[1] + B[1]) / 2
    s.append(f'<text class="lbl sm" x="{f(mx - 10)}" y="{f(my + 4)}" text-anchor="end" style="fill:#fff">straight line</text>')
    for (x, y), lab, dy in ((A, places[0], 20), (B, places[1], -10)):
        s.append(f'<circle cx="{f(x)}" cy="{f(y)}" r="6" style="fill:{NORTH};stroke:#fff;stroke-width:1.2"/>')
        s.append(f'<line class="guide-l" x1="{f(x)}" y1="{f(y)}" x2="{px}" y2="{f(y)}"/>')
        s.append(f'<text class="lbl sm" x="{f(x + 10)}" y="{f(y + dy)}">{lab}</text>')
    s.append(f'<line x1="{px}" y1="{f(B[1] - 30)}" x2="{px}" y2="{f(A[1] + 30)}" style="stroke:var(--f-muted);stroke-width:1"/>')
    s.append(f'<line x1="{px}" y1="{f(B[1])}" x2="{px}" y2="{f(A[1])}" style="stroke:{NORTH};stroke-width:4"/>')
    s.append(f'<text class="lbl" x="{px + 12}" y="{f((A[1] + B[1]) / 2 - 4)}">square-on</text><text class="lbl" x="{px + 12}" y="{f((A[1] + B[1]) / 2 + 14)}">baseline</text>')
    s.append(f'<path class="arrow" marker-end="url(#tvh)" d="M{px + 120},{cy} h{W - px - 140}"/><text class="lbl sm" x="{W - 12}" y="{cy - 10}" text-anchor="end">to {target}</text>')
    s.append(f'<text class="lbl sm" x="8" y="{H - 8}">a cut through the Earth · not to scale</text>')
    s.append('</svg>')
    return '\n'.join(s)

if __name__ == '__main__':
    for name, fn in (('tv_side', side), ('tv_chords', chords), ('tv_square', square)):
        open(os.path.join(HERE, name + '.svg.html'), 'w').write(fn())
    print('transit figures written')
