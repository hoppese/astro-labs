"""Still figures of the chapter 'Telescopes' (tools/guide/book/telescopes.html). Run by the build.
paths: two panels, one above the other. A refractor: parallel starlight through a lens, to a focus behind it. A reflector
       (Cassegrain): starlight past a small secondary mirror to a concave primary, back to the secondary, and through a hole in
       the primary to a focus behind it. Symbolic, not to scale."""
from bookfig import Figs

F = Figs('telescopes')
W, H = 600, 420
k = F.kit('paths')
s = []
TUBE = 'fill="none" stroke="#66717d" style="stroke:var(--f-muted,#66717d)" stroke-width="1.2" stroke-opacity="0.6"'
GLASS = 'fill="#bfe0f0" fill-opacity="0.55" stroke="#4f8aa8" stroke-width="1.3"'
MIRROR = 'fill="none" stroke="#4f8aa8" stroke-width="5" stroke-linecap="round"'
hs = (-42, -22, 22, 42)

# ---- refractor
c, LX, FX = 112, 210, 470
s.append(k.label(16, 28, 'Refractor: a lens', size='lg'))
s.append(f'<rect x="{LX - 6}" y="{c - 56}" width="{FX + 24 - LX}" height="112" rx="4" {TUBE}/>')
s.append(f'<path d="M{LX},{c - 52} Q{LX + 22},{c} {LX},{c + 52} Q{LX - 22},{c} {LX},{c - 52} Z" {GLASS}/>')
for h in hs:
    s.append(k.ray(24, c + h, LX, c + h, 'light', head='mid'))
    s.append(k.ray(LX, c + h, FX, c, 'light', head='none'))
s.append(f'<rect x="{FX}" y="{c - 14}" width="12" height="28" rx="2" fill="#2a323d" style="fill:var(--f-ink,#2a323d)"/>')
s.append(k.label(LX, c - 66, 'lens', size='md', anchor='middle'))
s.append(k.label(FX + 6, c + 36, 'camera at the focus', size='md', anchor='middle'))
s.append(k.label(24, c - 54, 'starlight', size='sm'))

# ---- reflector (Cassegrain)
c, PX, SX, F1, F2 = 312, 500, 300, 280, 560
s.append(k.label(16, 226, 'Reflector: a curved mirror', size='lg'))
s.append(f'<rect x="{SX - 30}" y="{c - 56}" width="{PX + 10 - SX + 30}" height="112" rx="4" {TUBE}/>')
s.append(f'<path d="M{PX - 8},{c - 50} Q{PX + 8},{c - 25} {PX + 10},{c - 6}" {MIRROR}/><path d="M{PX + 10},{c + 6} Q{PX + 8},{c + 25} {PX - 8},{c + 50}" {MIRROR}/>')
s.append(f'<path d="M{SX},{c - 12} Q{SX + 5},{c} {SX},{c + 12}" {MIRROR.replace("5", "4")}/>')
for h in hs:
    yb = c + h * (SX - F1) / (PX - F1)
    s.append(k.ray(24, c + h, PX, c + h, 'light', head='mid'))
    s.append(k.ray(PX, c + h, SX, yb, 'light', head='none'))
    s.append(k.ray(SX, yb, F2, c, 'light', head='none'))
s.append(f'<rect x="{F2}" y="{c - 14}" width="12" height="28" rx="2" fill="#2a323d" style="fill:var(--f-ink,#2a323d)"/>')
s.append(k.label(PX - 10, c - 66, 'main mirror', size='md', anchor='middle'))
s.append(k.label(SX, c + 74, 'small mirror', size='md', anchor='middle'))
s.append(k.leader(SX, c + 62, SX, c + 14, dot=False))
s.append(k.label(F2 + 2, c + 36, 'camera', size='md', anchor='middle'))
s.append(k.note(W, H, 'symbolic · not to scale'))
F.save('paths', k, W, H, 'How a refractor and a reflector bring starlight to a focus',
       'Two drawings. Top, a refractor: parallel rays of starlight enter from the left, pass through a lens at the front of the tube, '
       'and are bent so they meet at one point, the focus, at the back, where the camera sits. Bottom, a reflector: parallel rays '
       'pass a small mirror near the front of the tube and travel to a large curved main mirror at the back, which reflects them '
       'forward, converging, onto the small mirror; it sends them back through a hole in the middle of the main mirror to a camera '
       'behind it.', s)
