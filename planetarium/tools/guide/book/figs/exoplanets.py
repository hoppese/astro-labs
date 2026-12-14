"""Still figures of the chapter 'Other solar systems' (tools/guide/book/exoplanets.html). Run by the build.
wobble: a star and its planet going round their barycenter, seen from above, at two moments half an orbit apart. You are at the
        bottom of the page. Left: the star swings toward you and its spectral line is blueshifted; right: away, redshifted.
        The star's circle and the line shifts are hugely exaggerated (said in the note)."""
from bookfig import Figs

F = Figs('exoplanets')
W, H = 600, 380
k = F.kit('wobble')
gid = k.id('rainbow')
stops = ''.join(f'<stop offset="{o}" stop-color="{c}"/>' for o, c in
                [(0, '#6a3fbf'), (0.18, '#3c5fe0'), (0.36, '#2fb3c9'), (0.52, '#43b84a'), (0.68, '#e8d63a'), (0.84, '#f08a2c'), (1, '#d8352a')])
s = [f'<defs><linearGradient id="{gid}">{stops}</linearGradient></defs>']

def panel(cx, toward, title):
    o, cy, rp, rs = [], 132, 92, 16
    o.append(k.label(cx, 24, title, size='md', anchor='middle'))
    o.append(k.orbit(cx, cy, rp) + k.orbit(cx, cy, rs))
    o.append(k.ray(cx - 4, cy, cx + 4, cy, 'line', head='none') + k.ray(cx, cy - 4, cx, cy + 4, 'line', head='none'))
    # toward: the star at the left of its little circle moving down (toward you), the planet opposite at the right moving up
    sgn = 1 if toward else -1
    sx, px = cx - sgn * rs, cx + sgn * rp
    o.append(k.star(sx, cy, 7, temp=5800, glow=2))
    o.append(k.arrow(sx - sgn * 14, cy - 4 * sgn + (6 if toward else -6), sx - sgn * 14, cy + (34 if toward else -34), 'ink'))
    o.append(f'<circle cx="{px}" cy="{cy}" r="5" fill="#7d8b99"/>')
    o.append(k.arrow(px + sgn * 13, cy + 12 * sgn, px + sgn * 13, cy - 24 * sgn, 'ink'))
    o.append(k.label(px, cy + 26 if toward else cy - 14, 'planet', size='sm', anchor='middle'))
    o.append(k.label(sx + sgn * 6, cy - 16 if toward else cy + 26, 'star', size='sm', anchor='middle'))
    # the star's line in its spectrum
    bx, by, bw, bh = cx - 90, 266, 180, 22
    o.append(f'<rect x="{bx}" y="{by}" width="{bw}" height="{bh}" rx="3" fill="url(#{gid})"/>')
    rest, shift = bx + bw / 2, (-18 if toward else 18)
    o.append(f'<line x1="{rest}" y1="{by - 6}" x2="{rest}" y2="{by + bh + 6}" stroke="#66717d" style="stroke:var(--f-muted,#66717d)" stroke-width="1.2" stroke-dasharray="3 3"/>')
    o.append(f'<rect x="{rest + shift - 2}" y="{by}" width="4" height="{bh}" fill="#000" fill-opacity="0.74"/>')
    o.append(k.arrow(rest, by + bh + 14, rest + shift, by + bh + 14, 'key'))
    o.append(k.label(cx, by + bh + 38, 'moving toward you: blueshift' if toward else 'moving away: redshift', size='md', anchor='middle', color='key'))
    o.append(k.label(cx, by - 12, 'a line in the star’s spectrum', size='sm', anchor='middle'))
    return o

s += panel(150, True, 'Now')
s += panel(450, False, 'Half an orbit later')
s.append(k.ray(300, 40, 300, 330, 'guide'))
s.append(k.label(W / 2, H - 6, 'you are at the bottom of the page · the star’s circle and the shift are hugely exaggerated', size='sm', anchor='middle'))
F.save('wobble', k, W, H, 'A star wobbling round its barycenter',
       'Two views from above, half an orbit apart, of a star and its planet going round their shared center of mass (a small cross). '
       'The planet goes round a large circle and the star round a small one, always on opposite sides of the cross. The viewer is at '
       'the bottom of the page. Left, now: the star is moving toward the viewer, and a dark line in its spectrum sits a little to the '
       'blue side of its usual place (blueshift). Right, half an orbit later: the star moves away, and the line sits to the red side '
       '(redshift). The star\'s circle and the shift are hugely exaggerated.', s)
