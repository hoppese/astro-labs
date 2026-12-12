# Figures in the lab guides: the visual standard

Every figure in the guides draws its bodies, rays, orbits and labels with one kit, so the Earth looks like the Earth
everywhere and a figure reads in the light theme, the dark theme and on paper.

- **JavaScript** (interactive figures, `guide/guide.js`): `guide/bodies.js`, an ES module. `guide.js` imports it; the build
  gives it a version through an import map, so nothing else is needed.
- **Python** (static figures, `tools/guide/*_figs.py`): `tools/guide/bodies.py`. Same names, same options, the same SVG
  (checked call for call). The continent, maria and Mars outlines live once, in the `DATA` block of `bodies.js`
  (hand-drawn, approximate; no map dataset). Worked examples: `months_figs.py`, and the `months` and `eratosthenes`
  widgets in `guide.js`.

## Calling it

```python
import bodies as B                       # in a *_figs.py script (run from tools/guide)
k = B.Kit('mo1')                         # one Kit per figure; the prefix must be unique on the page (the figure's name)
s = [k.sun(100, 370, 34), k.earth(540, 370, 17, lat=90, sun=180), k.moon(624, 370, 10, top=True, sun=180),
     k.ray(560, 370, 718, 370, 'sight'), k.label(540, 400, 'the Earth today', size='sm', anchor='middle'),
     k.note(760, 525, 'looking down on the North Pole · not to scale')]
open(path, 'w').write(k.svg(760, 525, 'Short title', 'A full description of what the figure shows.', '\n'.join(s)))
```

```js
import { kit } from './bodies.js';       // already at the top of guide.js
render(s) {
  const k = s.$k || (s.$k = kit()); k.reset();      // one kit per widget instance; reset() at the start of every render
  return k.earth(x, y, 16, { lat: 90, sun: 180 }) + k.label(x, y + 30, 'Earth', { size: 'sm', anchor: 'middle' });
}
```
Python options are keyword arguments, JavaScript options an object; the names are the same (`nightColor`, `axisLength`
keep their camelCase in Python). Angles are degrees in the math sense on the screen: 0 = right, 90 = up. Sizes are SVG
units (in a 760-wide figure about a pixel on a laptop; half that on a phone).

## The pieces

| Call | What it draws | Main options |
|---|---|---|
| `sun(x,y,r)` | warm limb-darkened disc, soft glow | `glow`, `limb` |
| `earth(x,y,r)` | orthographic globe, continents, soft limb, thin atmosphere | `lon`,`lat` (point facing us; `lat:90` = above the North Pole, `lon` then at the bottom), `rot`, `sun` + `lit` (night side), `place:[lon,lat]`, `axis`, `map:false`, `cut:true` |
| `moon(x,y,r)` | grey Moon, maria in place, a few craters when large | `sun` (direction of the lit limb) + `lit` (fraction), `earthshine`, `lon`,`lat` (libration), `top:true` (orbit-diagram disc; `near` marks the near side) |
| `mercury venus mars jupiter saturn uranus neptune` | each in its own colours; Venus has phases (`sun`,`lit`); Mars `lon`,`lat`; Jupiter belts and the Great Red Spot (`grs:false` hides it); Saturn `tilt` (ring opening) and `rot` | `sun`,`lit` on all |
| `galilean(name,x,y,r)` | `io`, `europa`, `ganymede`, `callisto` | |
| `asteroid`, `comet`, `star`, `galaxy` | lumpy rock (`seed`,`sun`); coma and two tails (`tail` = direction away from the Sun, `length`); point with glow (`temp` in kelvin); oval smudge (`ratio`,`rot`) | |
| `ray(x1,y1,x2,y2,kind)` | a straight line in one of the kinds below; `head: 'end'|'start'|'both'|'mid'|'none'`, `width` | |
| `arrow`, `path(d,kind,end=…)`, `head(x,y,angle,kind)` | motion arrow; any path in a kind, with a head at `end=(x,y,deg)`; a lone arrowhead | |
| `orbit(cx,cy,rx)` | dashed orbit; `ry`, `rot`, `arrow` (angle of a direction chevron), `dir` | |
| `arc(cx,cy,r,a0,a1)` | angle arc; `label`, `kind:'key'`, `head`, `lr` | |
| `rightAngle`, `bracket` | right-angle mark; distance bracket with end ticks and a label (`off`,`lo`) | |
| `shadow(sx,sy,R, bx,by,rb, len)` | penumbra and umbra from the tangent lines; `rays:true` adds the edge rays | |
| `observer`, `telescope`, `marker`, `horizon` | stick person (`h`,`up`,`faint`,`color`); telescope on a tripod (`alt`,`face`,`color`); red city dot; ground, horizon line, optional `sky:'night'|'day'` | |
| `label(x,y,text)`, `leader`, `note(w,h,text)`, `svg(w,h,title,desc,inner)` | text; leader line with a dot; the corner note; the whole static `<svg>` | |

## Colour

Themed roles use the site's variables with a fixed fallback (attribute plus `style`), so they follow the theme on the page
and still read when printed or saved: `ink` (`--f-ink`), `muted` (`--f-muted`), `paper` (`--paper`, label halos), `light`
(`--f-ray-u`, gold: light travelling), `key` (#d2691e, orange: the one thing that matters), `umb`/`pen` (shadows),
`moonline`. Fixed: `onsky` (light grey text on a dark sky panel), `white`, `dark` (ink on a light body in both themes).
**Bodies keep their natural colours in both themes**; never recolour a body to show a role. Orange is reserved for the key
angle, arc or step; gold for light; red (#e2452c) only for a place marker.

## Lines (kinds)

| kind | look | use for |
|---|---|---|
| `light` | gold 1.5, filled head at the end | sunlight or starlight travelling; heads show the direction |
| `sight` | grey 1.3, dashed 6 4, no head | a line of sight or the direction to a far object |
| `key` | orange 2.4, head | the angle, step or ray the text is about |
| `ink` | ink 1.4, head | motion (round an orbit, the Earth turning) |
| `line` | ink 1.2 | geometry: radii, triangle sides |
| `guide` | grey 1, dotted 2 4 | construction lines (Sun to Earth, extended verticals) |
| `orbit` | grey 1.2, dashed 4 5 | orbits and paths |
| `onbody` / `oncut` | white dashed / dark solid | lines drawn across a body / across a cut face |

Arrowheads are drawn as paths (no markers, no ids). One head per line; long sunlight bundles get a column of heads with
`head()` rather than one on every ray end.

## Labels

- One family (the site's Source Sans 3). Sizes: `lg` 17 (panel titles), `md` 15 semibold (names of bodies and angles),
  `sm` 13.5 grey (descriptions, the corner note), `xs` 12; a number for a tag on a small body (NP: 10, bold, white, dark halo).
- Every label has a halo (paper colour) so it reads where it crosses a line. On a body or a dark panel use
  `halo: 'dark'` with white text, or `color: 'onsky', halo: false` inside a sky box.
- Name things in words ("the Earth today", "full Moon"); Greek letters for angles the text names (θ, α), in `key` colour
  when they are the key angle.
- Numbers: `num(x, d)`: thousands with commas, a real minus sign (−), a space before units (384,400 km), none before ° ′ ″.
- Leader lines (`leader`) when a label cannot sit next to its thing. Labels never overlap a body's face unless they are tags.
- The corner note (`note`) says what is exaggerated, and ends "not to scale" whenever that is true (nearly always).

## Bodies at each size (radius in figure units)

| Body | what it shows, by radius |
|---|---|
| Earth | below 7: blue disc · 7: the continents, simplified · 18: + big islands · 26: + deserts and inland seas · 40: + small islands, soft desert edges |
| Moon | below 3: grey disc · 3: the big maria · 8: all maria · 22: three tones of maria, bright and dark craters · 40: soft edges, Tycho's halo · 50: rings of large craters |
| Sun | glow always (wider below 10) · limb darkening from 7 |
| Mars | 4: polar cap · 5: dark markings · 24: soft edges |
| Jupiter | 3: two belts · 8: all belts and zones · 18: Great Red Spot · 20: soft edges |
| Saturn | rings at any size · 5: belts · 6: rings split into C, B, Cassini division, A |
| Others | markings from about 5 to 8 (Mercury 6, Venus 8, Neptune 8, Galilean moons 5) |

The Earth always shows its continents from 7 units of radius up (14 across). For a figure smaller than about 4 units of
radius, a labelled dot is better than a body.

## Rules

- **The Sun is never drawn with rays or spikes**: glow only. Sunlight is shown with `light` rays.
- **"Not to scale" is said whenever it is true**, in the corner note. Sizes of bodies in one figure follow one rule: either
  all to one scale (say so) or all as symbols, with the Sun largest, then the Earth, then the Moon. Do not make anything to
  scale that was not, or the reverse.
- **Never change what a figure teaches**: positions, angles, numbers and the meaning of every label stay. A conversion
  changes the look only. No expected values of what students measure; no astrology imagery.
- **A map is a claim.** Use `earth` with continents where the place on the Earth does not matter or is true. Where a figure
  exaggerates an angle between real places (Eratosthenes, latitudes), a registered map would show the true angle, which
  may be the lab's answer: use `cut: true` (a cut through the Earth) or `map: false`.
- From above the North Pole: `earth(..., lat=90, sun=<direction of the Sun>)`, the Moon as `moon(..., top=True, sun=...)`
  (half lit toward the Sun; a plain grey disc when the Sun is not in the figure). Phases as seen from the Earth: `moon`
  with `sun` and `lit`.
- Ids: every gradient, clip and filter id comes from the Kit's prefix; never write a fixed id. Python: one prefix per
  figure, unique on the page. JavaScript: `kit()` makes one per widget instance; call `reset()` in `render`.
- Accessibility: every static figure goes through `k.svg(...)` with a short title and a full description of what it
  shows; widgets keep their `title`. Nothing relies on colour alone: label the orange angle, name the dashed line.
- Keep `.fig`-class elements that the kit does not cover (sticks, shaded wedges, sky boxes) with their guide.css classes.

## Checking a converted figure

1. Run the figure script and `python3 build.py` (in `tools/guide`): no new warnings.
2. Look at it in the light and the dark theme, at about 1440 and 390 wide, and in print preview. At 390 wide a 760-unit
   figure is half size: keep labels `sm` or larger.
3. Compare with the figure before: same objects, same places, same labels.
