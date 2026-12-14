"""Still figures of the chapter 'The Milky Way and other galaxies' (tools/guide/book/milky-way.html). Run by the build.
views: the Milky Way side-on (thin disk, central bulge, round halo with globular clusters) and face-on (bar and spiral arms),
       with the Sun's place: about 26,000 light-years from the center of a disk about 100,000 light-years across. Arms schematic."""
import math
from bookfig import Figs, B, C

F = Figs('milky-way')
f = B.f

W, H = 600, 560
k = F.kit('views')
RD = 190                                         # the disk's radius in drawing units (50,000 light-years)
SUN_F = 26 / 50
s = []
# ---------------- side-on
cx, cy = 230, 118
gid = k.id('halo'); did = k.id('disk'); bid = k.id('bulge')
s.append(f'<defs><radialGradient id="{gid}"><stop offset="0" stop-color="#8a93a8" stop-opacity="0.22"/><stop offset="1" stop-color="#8a93a8" stop-opacity="0"/></radialGradient>'
         f'<radialGradient id="{did}"><stop offset="0" stop-color="#fff2d0"/><stop offset="0.35" stop-color="#e9d3a4"/><stop offset="1" stop-color="#9fb0d8" stop-opacity="0.35"/></radialGradient>'
         f'<radialGradient id="{bid}"><stop offset="0" stop-color="#fffaf0"/><stop offset="0.6" stop-color="#f3d9a0"/><stop offset="1" stop-color="#e8c070" stop-opacity="0"/></radialGradient></defs>')
s.append(f'<ellipse cx="{cx}" cy="{cy}" rx="{RD * 0.78}" ry="{RD * 0.5}" fill="url(#{gid})"/>')
s.append(f'<ellipse cx="{cx}" cy="{cy}" rx="{RD}" ry="7" fill="url(#{did})"/>')
s.append(f'<path d="M{cx - RD + 8},{cy} L{cx + RD - 8},{cy}" stroke="#5b4a3a" stroke-opacity="0.55" stroke-width="1.6"/>')   # the dust lane
s.append(f'<ellipse cx="{cx}" cy="{cy}" rx="34" ry="22" fill="url(#{bid})"/>')
rnd = C.rng(5)
for i in range(26):                                    # globular clusters in the halo
    a = rnd() * 2 * math.pi; r = 30 + 110 * rnd() ** 0.7
    x, y = cx + r * math.cos(a) * 1.1, cy + r * math.sin(a) * 0.62
    if abs(y - cy) < 12: continue
    s.append(f'<circle cx="{f(x)}" cy="{f(y)}" r="2.2" fill="#f2e3b8" stroke="#6b5a2e" stroke-width="0.7"/>')
sx = cx + RD * SUN_F
s.append(k.marker(sx, cy, 4))
s.append(k.leader(sx + 20, cy + 40, sx, cy + 3) + k.label(sx + 24, cy + 46, 'the Sun', size='md'))
s.append(k.label(cx + RD + 12, cy - 4, 'disk', size='md') + k.label(cx + RD + 12, cy + 13, 'young stars, gas, dust', size='sm'))
s.append(k.leader(cx - 60, cy - 70, cx - 14, cy - 14) + k.label(cx - 64, cy - 74, 'bulge', size='md', anchor='end'))
s.append(k.label(cx - 128, cy - 48, 'halo: old stars and', size='sm', anchor='end') + k.label(cx - 128, cy - 32, 'globular clusters', size='sm', anchor='end'))
s.append(k.label(12, 22, 'Side-on', size='lg'))
s.append(k.bracket(cx - RD, cy + 66, cx + RD, cy + 66, off=0, label='', size='sm'))
s.append(k.label(cx, cy + 86, 'about 100,000 light-years', size='sm', anchor='middle'))
s.append(f'<line x1="12" x2="{W - 12}" y1="236" y2="236" {C.RULE} stroke-width="1"/>')
# ---------------- face-on
cx, cy = 230, 400
s.append(k.label(12, 262, 'Face-on', size='lg'))
s.append(f'<circle cx="{cx}" cy="{cy}" r="{RD * 0.78}" fill="url(#{did})" fill-opacity="0.55"/>')
arm = 'fill="none" stroke="#c9d5f2" stroke-linecap="round"'
for j, (w, op) in enumerate([(10, 0.85), (7, 0.55), (10, 0.85), (7, 0.55)]):
    pts = []
    for i in range(80):
        t = i / 79; r = 30 + t * (RD * 0.78 - 30); th = j * math.pi / 2 + 3.6 * math.log(r / 30) * 0.55
        pts.append((cx + r * math.cos(th), cy - r * math.sin(th)))
    s.append(f'<path d="{C.pp(pts)}" {arm} stroke-width="{w}" stroke-opacity="{op}"/>')
    s.append(f'<path d="{C.pp(pts)}" fill="none" stroke="#7a8fc4" stroke-opacity="{op * 0.6}" stroke-width="1.2" stroke-dasharray="1 5"/>')
s.append(f'<ellipse cx="{cx}" cy="{cy}" rx="34" ry="13" transform="rotate(-30 {cx} {cy})" fill="url(#{bid})"/>')
sa = math.radians(-118)                         # between two arms (the arms cross r_sun at 17, 107, 197, 287 degrees)
sxp, syp = cx + RD * 0.78 * SUN_F * math.cos(sa), cy - RD * 0.78 * SUN_F * math.sin(sa)
s.append(k.marker(sxp, syp, 4))
s.append(k.ray(cx, cy, sxp, syp, 'guide'))
lx = cx + RD * 0.78 + 14
s.append(k.leader(lx - 4, syp + 6, sxp + 4, syp + 1) + k.label(lx, syp + 11, 'the Sun: about 26,000', size='md') + k.label(lx, syp + 29, 'light-years from the center', size='sm'))
s.append(k.label(cx + RD * 0.78 + 14, cy - 92, 'spiral arms:', size='md') + k.label(cx + RD * 0.78 + 14, cy - 75, 'young bright stars', size='sm') + k.label(cx + RD * 0.78 + 14, cy - 58, 'and glowing gas', size='sm'))
s.append(k.label(cx + RD * 0.78 + 14, cy - 18, 'bar and bulge', size='md'))
s.append(k.leader(cx + RD * 0.78 + 10, cy - 23, cx + 30, cy - 12))
s.append(k.note(W, H, 'schematic: the arms are simplified'))
F.save('views', k, W, H, 'The Milky Way, side-on and face-on',
       'Two views of our galaxy. Side-on: a thin, flat disk of young stars, gas and dust about 100,000 light-years across, with a dark '
       'dust lane along it; a bulge of stars in the middle; and around both a faint, round halo of old stars and globular clusters. '
       'The Sun is in the disk, about halfway out. Face-on: a central bar and bulge, with spiral arms of young bright stars and '
       'glowing gas winding out from it. The Sun lies between two arms, about 26,000 light-years from the center. The arms are '
       'simplified.', s)
