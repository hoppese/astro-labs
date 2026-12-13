"""Figures for the telescope guide skynet-cluster-hr.html. Writes tools/guide/sch_<name>.svg.html.

  python3 tools/guide/skynet_cluster_hr_figs.py      (or from tools/guide: python3 skynet_cluster_hr_figs.py)

sch_axes   the empty frame of a cluster's H-R diagram, as the students will draw it: colour (B - V) across, bluer on the left;
           the brightness in V up, brighter higher; the four corners named; a temperature scale along the top left for the
           students to fill in from the star-colors table. No stars, no numbers on the axes: the scales are the students' choice.

Drawn with the figure kit (bodies.py, FIGURES.md) and chartkit.py. No data: nothing here shows where a cluster's stars fall."""
import os
import bodies as B
import chartkit as C
HERE = os.path.dirname(os.path.abspath(__file__))
f = B.f
KEY = '#d2691e'


def lab(k, x, y, t, **o): return k.label(x, y, t, **{'size': 'sm', **o})


def axes():
    W, H = 600, 380
    k = B.Kit('schax')
    ch = C.Chart(k, 64, 64, 584, 318, (0, 1), (0, 1))
    s = [ch.axes(box=True)]
    # the temperature scale the students add along the top: empty ticks with blanks
    for i, x in enumerate((0.14, 0.38, 0.62, 0.86)):
        X = ch.X(x)
        s.append(f'<line x1="{f(X)}" y1="{f(ch.y0)}" x2="{f(X)}" y2="{f(ch.y0 - 6)}" {C.stroke("key", 1.4)}/>')
        s.append(f'<line x1="{f(X - 16)}" y1="{f(ch.y0 - 14)}" x2="{f(X + 16)}" y2="{f(ch.y0 - 14)}" {C.stroke("key", 1.2, "3 3")}/>')
    s.append(k.label((ch.x0 + ch.x1) / 2, ch.y0 - 30, 'temperature (K): add it from the star-colors table', size='sm', color='key', anchor='middle'))
    s.append(ch.xtitle('color, B − V:   bluer  ←   →  redder', dy=30))
    s.append(ch.ytitle('brightness in V:  fainter  ←   →  brighter', dx=22))
    for (x, y, a, t) in ((ch.x0 + 12, ch.y0 + 24, 'start', 'blue and bright'), (ch.x1 - 12, ch.y0 + 24, 'end', 'red and bright'),
                         (ch.x0 + 12, ch.y1 - 14, 'start', 'blue and faint'), (ch.x1 - 12, ch.y1 - 14, 'end', 'red and faint')):
        s.append(lab(k, x, y, t, anchor=a))
    s.append(lab(k, (ch.x0 + ch.x1) / 2, (ch.y0 + ch.y1) / 2 + 5, 'one dot per star', anchor='middle'))
    s.append(k.note(W, H, 'an empty frame: the scales are yours to choose'))
    return k.svg(W, H, 'The frame of your cluster’s diagram',
                 'An empty plot box with no stars and no numbers. Across: the colour, B minus V, bluer to the left and redder to the right. Up: the brightness '
                 'through the V filter, brighter higher. The corners are named: blue and bright at top left, red and bright at top right, blue and faint at '
                 'bottom left, red and faint at bottom right. Along the top edge, four orange tick marks with blank spaces: a temperature scale for the student '
                 'to add from the star-colors table.', '\n'.join(s))


for name, fn in (('sch_axes', axes),):
    open(os.path.join(HERE, name + '.svg.html'), 'w', encoding='utf8').write(fn())
print('skynet-cluster-hr figures written')
