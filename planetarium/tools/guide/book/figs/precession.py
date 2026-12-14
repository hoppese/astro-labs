"""Still figures of the chapter 'The wandering pole' (tools/guide/book/precession.html). Run by the build.
cone: the tilted, spinning Earth with its equatorial bulge (much exaggerated); the axis sweeps a cone round the line
      perpendicular to the Earth's orbit, once in about 26,000 years, the opposite way to the spin. The tilt is drawn
      but not labelled (it is the obliquity lab's answer)."""
import math
from bookfig import Figs, B

F = Figs('precession')
f = B.f
D2R = math.pi / 180

W, H = 600, 440
k = F.kit('cone')
C, R, T, L = (230, 280), 66, 28, 210           # the Earth; its radius; the tilt drawn; the length of the axis above the centre
top = (C[0] + L * math.sin(T * D2R), C[1] - L * math.cos(T * D2R))
cy, rx, ry = C[1] - L * math.cos(T * D2R), L * math.sin(T * D2R), 22   # the circle the axis tip sweeps, seen at a slant
s = []
# the cone: from the centre to the circle's two sides; the circle (back half dashed, front half solid)
s.append(f'<path d="M{C[0]},{C[1]} L{f(C[0] - rx)},{f(cy)} L{f(C[0] + rx)},{f(cy)} Z" fill="#c98a12" fill-opacity="0.08"/>')
s.append(f'<path d="M{f(C[0] - rx)},{f(cy)} A{f(rx)},{ry} 0 0,1 {f(C[0] + rx)},{f(cy)}" fill="none" stroke="#c98a12" stroke-width="1.4" stroke-dasharray="4 4"/>')
s.append(f'<path d="M{f(C[0] + rx)},{f(cy)} A{f(rx)},{ry} 0 0,1 {f(C[0] - rx)},{f(cy)}" fill="none" stroke="#c98a12" stroke-width="2"/>')
s.append(k.head(C[0] - 8, cy + ry - 0.3, math.pi, 'key'))                 # the axis tip moves clockwise seen from above (westward)
# the perpendicular to the orbit (straight up), and the orbit plane
s.append(k.ray(C[0], C[1] + R + 40, C[0], cy - 50, 'guide', head='none'))
s.append(k.label(C[0] - 6, cy - 58, 'perpendicular to the Earth’s orbit', size='sm', anchor='middle'))
s.append(k.ray(C[0] - 200, C[1], C[0] + 200, C[1], 'guide', head='none') + k.label(C[0] - 196, C[1] - 8, 'plane of the orbit', size='sm'))
# the Earth, tilted, with its bulge exaggerated as an outline round the equator
s.append(f'<ellipse cx="{C[0]}" cy="{C[1]}" rx="{R + 9}" ry="{R}" transform="rotate({T} {C[0]} {C[1]})" fill="none" stroke="#6b7280" stroke-width="1.2" stroke-dasharray="3 3"/>')
s.append(k.earth(*C, R, lat=12, lon=-30, rot=-T))
bot = (C[0] - (R + 34) * math.sin(T * D2R), C[1] + (R + 34) * math.cos(T * D2R))
s.append(k.ray(*bot, *top, 'line', head='none', width=2))
s.append(f'<circle cx="{f(top[0])}" cy="{f(top[1])}" r="4" fill="#d2691e"/>')
# the spin arrow round the axis, near the top of the Earth
sp = (C[0] + (R + 22) * math.sin(T * D2R), C[1] - (R + 22) * math.cos(T * D2R))
s.append(f'<path d="M{f(sp[0] - 18)},{f(sp[1] + 2)} A20,7 {-T} 1,0 {f(sp[0] + 18)},{f(sp[1] - 6)}" fill="none" stroke="currentColor" style="stroke:var(--f-ink,#1f2937)" stroke-width="1.4"/>')
s.append(k.head(sp[0] + 18, sp[1] - 6, 0.5, 'ink'))
s.append(k.label(sp[0] + 28, sp[1] + 6, 'spins once a day', size='sm'))
# labels
s.append(k.label(top[0] + 10, top[1] - 6, 'the axis, toward Polaris today', size='md'))
s.append(k.label(C[0] - rx - 10, cy + 4, 'the axis sweeps', size='sm', anchor='end') + k.label(C[0] - rx - 10, cy + 20, 'round this circle', size='sm', anchor='end') + k.label(C[0] - rx - 10, cy + 36, 'in about 26,000 years', size='sm', anchor='end', color='key'))
s.append(k.leader(C[0] + R + 60, C[1] + 66, C[0] + R + 6, C[1] + 20))
s.append(k.label(C[0] + R + 62, C[1] + 70, 'equatorial bulge', size='md') + k.label(C[0] + R + 62, C[1] + 87, '(much exaggerated): the Sun’s', size='sm') + k.label(C[0] + R + 62, C[1] + 103, 'and Moon’s pull on it', size='sm') + k.label(C[0] + R + 62, C[1] + 119, 'makes the axis swing', size='sm'))
s.append(k.note(W, H, 'not to scale'))
F.save('cone', k, W, H, 'Precession: the Earth\'s axis sweeps a cone',
       'The Earth, tilted, with its axis drawn through it and pointing toward Polaris today. The Earth spins once a day round this '
       'axis. A slight bulge round the Earth\'s equator, much exaggerated, is drawn as a dashed outline: the Sun\'s and Moon\'s pull '
       'on the bulge makes the axis swing slowly round a cone, about the line perpendicular to the Earth\'s orbit, keeping the same '
       'tilt. The tip of the axis goes round the circle once in about 26,000 years. Not to scale.', s)
