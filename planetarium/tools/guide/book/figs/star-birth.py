"""Still figures of the chapter 'How stars are born and live' (tools/guide/book/star-birth.html). Run by the build.
collapse: four panels, from a cold dark cloud to a young star: the cloud, a dense core falling in and heating up, a spinning
          disk with jets round a protostar, and the young star with what is left of its disk. Symbols, not to scale.
lifetimes: main-sequence lifetime against mass, as bars on a logarithmic time axis, with rounded textbook values (masses chosen
           apart from the class-25 table's rows)."""
import math
from bookfig import Figs, B, C

F = Figs('star-birth')
f = B.f

# ---------------------------------------------------------------- the collapse, in four panels
W, H = 600, 540
k = F.kit('collapse')
s = []
PW, PH = 282, 222
boxes = [(10, 30), (308, 30), (10, 290), (308, 290)]
titles = ['1  A cold, dark cloud', '2  A dense core falls in', '3  A disk and jets', '4  A young star']
subs = [['gas and dust at about 10 K;', 'it blocks the stars behind it'], ['gravity wins; squeezed,', 'the gas heats up'],
        ['spinning faster, it flattens;', 'the protostar glows but does not fuse'], ['fusion switches on;', 'planets may form in the leftover disk']]
for (bx, by), t, sub in zip(boxes, titles, subs):
    s.append(C.sky_box(k, bx, by, PW, PH - 52, rx=8, stars=26, seed=bx + by))
    s.append(k.label(bx, by - 10, t, size='md'))
    s.append(k.label(bx, by + PH - 30, sub[0], size='sm', color='ink') + k.label(bx, by + PH - 13, sub[1], size='sm', color='ink'))
gid = k.id('cloud')
s.append(f'<defs><radialGradient id="{gid}"><stop offset="0" stop-color="#020203" stop-opacity="1"/><stop offset="0.7" stop-color="#05050a" stop-opacity="0.97"/>'
         f'<stop offset="1" stop-color="#1c1712" stop-opacity="0"/></radialGradient></defs>')
# 1: the cloud, a lumpy dark blot hiding the stars behind it
cx, cy = 10 + PW / 2, 30 + (PH - 52) / 2
for dx, dy, r in ((0, 0, 70), (-46, 14, 46), (50, -10, 50), (10, 30, 44), (-20, -30, 40)):
    s.append(f'<circle cx="{f(cx + dx)}" cy="{f(cy + dy)}" r="{r}" fill="url(#{gid})"/>')
# 2: a dense core with inward arrows, warming in the middle
cx, cy = 308 + PW / 2, 30 + (PH - 52) / 2
s.append(f'<circle cx="{f(cx)}" cy="{f(cy)}" r="62" fill="url(#{gid})"/>')
hid = k.id('warm')
s.append(f'<defs><radialGradient id="{hid}"><stop offset="0" stop-color="#ff9a52" stop-opacity="0.9"/><stop offset="1" stop-color="#ff9a52" stop-opacity="0"/></radialGradient></defs>'
         f'<circle cx="{f(cx)}" cy="{f(cy)}" r="22" fill="url(#{hid})"/>')
for a in range(0, 360, 45):
    t = math.radians(a); x1, y1 = cx + 72 * math.cos(t), cy - 72 * math.sin(t); x2, y2 = cx + 34 * math.cos(t), cy - 34 * math.sin(t)
    s.append(f'<line x1="{f(x1)}" y1="{f(y1)}" x2="{f(x2 + 6 * math.cos(t))}" y2="{f(y2 - 6 * math.sin(t))}" stroke="#e9e4d6" stroke-width="1.6"/>'
             + k.head(x2, y2, t + math.pi, 'onbody').replace('fill="#ffffff"', 'fill="#e9e4d6"'))
# 3: a disk seen almost edge-on, a protostar, two jets
cx, cy = 10 + PW / 2, 290 + (PH - 52) / 2
did = k.id('disk')
s.append(f'<defs><radialGradient id="{did}"><stop offset="0" stop-color="#c98a52" stop-opacity="0.95"/><stop offset="0.7" stop-color="#7a5030" stop-opacity="0.8"/>'
         f'<stop offset="1" stop-color="#7a5030" stop-opacity="0"/></radialGradient></defs>')
for sgn in (1, -1):
    s.append(f'<path d="M{f(cx)},{f(cy)}L{f(cx - 7)},{f(cy - sgn * 74)}L{f(cx + 7)},{f(cy - sgn * 74)}Z" fill="#9fc3ff" fill-opacity="0.55"/>')
s.append(f'<ellipse cx="{f(cx)}" cy="{f(cy)}" rx="96" ry="18" fill="url(#{did})"/>')
s.append(k.star(cx, cy, 6, temp=3600, glow=3.5))
s.append(f'<path d="M{f(cx + 60)},{f(cy + 26)}a64,14 0 0,1 -40,6" fill="none" stroke="#e9e4d6" stroke-width="1.4"/>' + k.head(cx + 20, cy + 32, math.radians(175), 'onbody').replace('fill="#ffffff"', 'fill="#e9e4d6"'))
s.append(k.label(cx + 104, cy - 46, 'jet', size='sm', color='onsky', halo=False, anchor='end'))
s.append(k.label(cx - 100, cy - 24, 'disk', size='sm', color='onsky', halo=False))
# 4: the young star, a thin leftover disk
cx, cy = 308 + PW / 2, 290 + (PH - 52) / 2
s.append(f'<ellipse cx="{f(cx)}" cy="{f(cy)}" rx="90" ry="12" fill="url(#{did})" fill-opacity="0.45"/>')
s.append(k.star(cx, cy, 8, temp=5800, glow=4))
s.append(k.note(W, H, 'symbols, not to scale: the cloud is light-years across, the disk a few hundred au'))
F.save('collapse', k, W, H, 'How a star is born',
       'Four panels. 1: a cold, dark cloud of gas and dust, at about 10 kelvin, hiding the stars behind it. 2: a dense core of the '
       'cloud falls in under its own gravity, shown with arrows pointing inward; squeezed, the gas heats up, shown as a warm glow in the '
       'middle. 3: the collapsing core spins faster and flattens into a disk around a glowing protostar, with two narrow jets shooting '
       'out from its poles; the protostar shines from the heat of the collapse, not from fusion. 4: fusion switches on in the core and '
       'a young star shines, with the thin remains of its disk, where planets may form.', s)

# ---------------------------------------------------------------- lifetimes against mass
W, H = 600, 356
k = F.kit('lifetimes')
rows = [(40, 5e6, 'about 5 million years', 38000), (15, 1.2e7, 'about 12 million years', 30000), (5, 1e8, 'about 100 million years', 16000),
        (2, 1.2e9, 'about a billion years', 9000), (1, 1e10, '10 billion years: the Sun', 5800), (0.1, 3e12, 'trillions of years', 3000)]
c = C.Chart(k, 108, 34, 586, 280, (1e6, 1e13), (0, len(rows)), xlog=True)
s = [c.axes(left=False)]
s.append(c.xticks([1e6, 1e8, 1e10, 1e12], ['1 million', '100 million', '10 billion', '1 trillion'], size='sm'))
s.append(c.xtitle('time on the main sequence (years); each step is a factor of 100', dy=40, color='ink'))
s.append(k.label(100, 22, 'mass', size='sm', anchor='end', color='ink'))
for i, (m, t, txt, T) in enumerate(rows):
    y0, y1 = c.Y(len(rows) - i - 0.2), c.Y(len(rows) - i - 0.8)
    x1 = c.X(t)
    s.append(f'<rect x="{f(c.x0)}" y="{f(y0)}" width="{f(x1 - c.x0)}" height="{f(y1 - y0)}" fill="{B.star_colour(T)}" stroke="#2a323d" stroke-opacity="0.35"/>')
    s.append(k.label(c.x0 - 10, (y0 + y1) / 2 + 5, f'{m:g} Sun' + ('' if m == 1 else 's'), size='md', anchor='end', color='ink'))
    inside = x1 - c.x0 > 300
    s.append(k.label(x1 - 8 if inside else x1 + 8, (y0 + y1) / 2 + 5, txt, size='sm', anchor='end' if inside else 'start', color='dark' if inside else 'ink', halo=False if inside else True))
s.append(k.note(W, H, 'rounded; bar colors show each star’s color'))
F.save('lifetimes', k, W, H, 'How long stars live',
       'Horizontal bars: the time a star spends on the main sequence, on a logarithmic scale from a million to ten trillion years. '
       'A star of 40 Suns: about 5 million years. 15 Suns: about 12 million. 5 Suns: about 100 million. 2 Suns: about a billion. '
       '1 Sun: about 10 billion years. 0.1 Suns: trillions of years. The heavier the star, the shorter its life.', s)
