# The PHYS 115 book: the chapter standard

For whoever writes a chapter. Exemplars to copy: `sun.html`, `star-distances.html`, and `moon.html` (brought into line).
Figure rules: `../FIGURES.md`. Student pages are concise (Seth, 2026-12-12): only what a student needs, extras folded.

## 1. Files: a chapter owns three, and touches nothing else

| What | File | Notes |
|---|---|---|
| The text | `tools/guide/book/<id>.html` | `<id>` from `book_data.py` (`CHAPTERS`) |
| Still figures | `tools/guide/book/figs/<id>.py` | writes `figs/<id>-<name>.svg.html` via `bookfig.py`; the build runs it when it changes |
| Interactives | `guide/book/ix/<id>.js` | `define('<id>-<name>', {...})` from `./kit.js`; loaded on that chapter only, versioned |

Shared and frozen (do not edit): `book_build.py`, `build.py`, `guide/book/ix/kit.js`, `figs/bookfig.py`, `guide.css`,
`bodies.js`, `bodies.py`, `chartkit.py`, `guide.js`, `tags.py`, `book_data.py`, `course_data.py`, `edit/`. If you need
something there, say so in your report. Build: `python3 tools/guide/build.py` (from `planetarium/`). A warning naming
*your* chapter is yours to fix; one naming another file is not.

## 2. Shape

```html
<!--
chapter: <id>
question: <the unit's big question this chapter serves, from book-plan.md>
sources: written for PHYS 115 from standard astronomy, following lesson plans s2-10 to s2-12. What is deliberately not given (lab results).
-->
<section id="..."><h2>Short plain heading</h2> ... </section>   (3 to 6 sections)
<section id="check"><h2>Check yourself</h2><ol><li>...</li></ol></section>
<section id="memorize"><h2>Memorize me</h2><ul><li>...</li></ul></section>
```
The build adds the title, lede, big question, contents, and "This chapter in the course" (classes, homework pages,
labs and guides, telescope labs, sims, OpenStax sections). Do not repeat those.

- **Main column: 600 to 1,000 words** (the build prints the count; over 1,100 warns). Not counted: folds, Check
  yourself, Memorize me, figures' no-JavaScript text.
- **Voice:** second person, short sentences, one idea each, plain words; define a term in bold the first time. No filler
  ("it is important to note", "interestingly"), no reassurance, no "in this chapter we will".
- **Dig deeper** for everything a curious student might want and a busy one can skip: derivations, history, "why",
  going further, extra numbers. `<aside class="dig" data-title="Why nobody saw it until 1838"> <p>…</p> </aside>`, placed
  right after the paragraph, list or figure it belongs to. Closed by default; side column on a wide screen. 1 to 4
  short paragraphs each. Several folds in a row are fine.
- **Check yourself:** 4 to 6 prompts to *explain, draw, predict or try*, with **no answers** and nothing that could be
  a graded question (no "calculate X for star Y"). Good: "Explain to a friend, with your thumb, why…", "Predict, then
  check with the figure…", "Why is … better than …?".
- **Memorize me:** 4 to 7 one-line facts or rules, the same style as the homework pages' "Memorize me".
- **Links:** lab guide `href="parallax.html"` (or `parallax.html#part2`); another chapter `href="sun.html"`;
  homework `href="../homework/s2-13.html"`; planetarium view `href="../?t=…"`; OpenStax `<a href="os:19.2">OpenStax §19.2</a>`
  (the build writes the address). **OpenStax: links only. Never read, fetch, quote or paraphrase OpenStax text** (its
  licence forbids AI use). Write from your own knowledge. Do not use `<!--OPENSTAX:-->` embeds.
- Sims: `<!--SIM:folder-->` (only if the chapter has something to say about it; the build lists the chapter's sims anyway).
  Videos Seth will make: `<!--VIDEO:todo|Title (Seth)-->`.

## 3. Accuracy

- Standard, checkable astronomy only. Round sensibly ("about 5,800 K", "1.4 million km", "3.26 light-years"); no invented
  precision; say "about". If you are not sure of a number, leave it out or put it in words ("tens of thousands of years").
- Units as the course uses them: km, au (lower case), light-years, parsecs, K; arcseconds ″, arcminutes ′, degrees °.
  US spelling (center, meter). A derived quantity in a worked example never comes out exactly 1.
- **No lab answers.** Check `planetarium/LABS.md` and the lesson plans (`tools/guide/course/<sem>-<nn>.html`) for what
  the students measure or work out in class (for example: 61 Cygni's, Barnard's, Proxima's and Alpha Centauri's
  parallaxes and distances; the Sun's rotation period; the sidereal and synodic months; the AU in km; Jupiter's mass;
  H0). A chapter may explain the method and give general textbook facts, but not the value a lab or class activity
  is built to find. When in doubt: "you will measure this in the lab".
- No astrology (the zodiac is a band of constellations, nothing more). No quiz or test questions.

## 4. Notation

- Equations in LaTeX, as on the homework pages: inline `\(E = mc^2\)`, displayed `<p>\[ d \text{ (in parsecs)} =
  \dfrac{1}{p \text{ (in arcseconds)}} \]</p>`. Fractions stacked (`\dfrac`), never ÷ or a slash in a displayed formula.
  Words in formulas with `\text{}`. Thousands separators in LaTeX: `206{,}265`. Algebra only, no calculus.
- Powers of ten: `3.8 × 10<sup>26</sup>` in text. No em-dash next to a number (use a colon or "to": 1989 to 1993).

## 5. Figures: still, interactive, or nothing

Ask what the student must *see*. Then:
- **Nothing** when the words and one list do the job. Most sections need no figure.
- **A still figure** for a structure, a sequence or a geometry that does not need to move: layers of the Sun, the
  proton–proton chain, the parsec triangle, an H–R diagram's regions. One idea per figure; every part labelled in words.
- **A simple interactive** when the idea *is* a change: "drag the star farther, the angle shrinks". One idea, one or
  two controls (a drag and/or a slider), a live read-out with the numbers, a sensible starting state that reads at a
  glance. Not a full sim, and never something that does a lab's measuring for the student (no real-star presets that
  output a lab's answer). At most two per chapter; put a second one in a Dig deeper fold.
- **Exaggeration is modest and labelled.** A picture that exaggerates far beyond what the student later sees confuses
  them. Say in the corner note what is exaggerated and by how much ("the star is drawn about 310,000 times too
  close"); where you can, show the true size beside it (the parallax figure's zoomed sky box with a 1″ scale bar).

### Still figures (`figs/<id>.py`)
```python
from bookfig import Figs, B, C          # B: bodies.py kit, C: chartkit.py
F = Figs('sun')
k = F.kit('layers')                     # ids prefixed 'sun-layers'
s = [k.sun(172, 190, 126), k.label(350, 44, 'core', size='md'), k.note(600, 416, 'not to scale')]
F.save('layers', k, 600, 416, 'Inside the Sun', 'A full description of what the figure shows …', s)
```
In the chapter: `<figure><!--FIG:sun-layers--><figcaption><b>Short title.</b> One or two sentences.</figcaption></figure>`.
Follow `FIGURES.md` (kit bodies, line kinds, label sizes, orange only for the key angle, gold for light, "not to scale"
note, a title and full description). Never hand-write a whole SVG in the chapter. Figures with labels down one side read
better narrower (600 wide) so the labels stay legible on a phone; check at 390 wide that labels are not below ~9 px.

### Interactives (`guide/book/ix/<id>.js`)
```js
import { define, kk, handle, grab, clamp, frac, angleArc, sig } from './kit.js';
define('star-distances-parallax', {               // must start with the chapter id; same as data-ix in the chapter
  title: 'Parallax: drag the star', w: 760, h: 340,
  state: { d: 5, b: 1 },
  sliders: [{ key: 'b', label: 'Baseline', min: 0.5, max: 2, step: 0.1, fmt: (v) => `${v.toFixed(1)} au` }],
  drag(name, p, s) { s.d = +clamp((p.x - 92) / 37, 3, 10).toFixed(1); },     // p in drawing units
  key(name, d, s) { s.d = +clamp(s.d + d * 0.1, 3, 10).toFixed(1); },        // arrow keys on a focused handle
  render(s) {
    const k = kk(s), x = 92 + s.d * 37;
    return k.star(x, 172, 5.5, { temp: 5600 }) +
      handle('star', 'the star: arrow keys move it', k.star(x, 172, 5.5) + grab(x, 172, 24));
  },
  readout(s) { return `<p>Parallax <b>${sig(s.b / s.d, 2)}″</b> = ${frac(s.b, s.d)}</p>`; },
});
```
In the chapter:
```html
<figure class="ix" data-ix="star-distances-parallax">
  <p class="ix-ask"><b>Try it.</b> Drag the star farther away and watch \(p\). …</p>
  <div class="ix-fallback">This figure is interactive and needs JavaScript. In words: …</div>
</figure>
```
The frame gives you for free: mouse, pen and touch dragging (pointer capture; the page still scrolls), Tab + arrow
keys on handles (Shift for big steps), − / + steppers on every slider that repeat while held, the read-out announced to
screen readers, a Run button (`play`) hidden for reduced motion, light and dark colours (the kit's roles follow the
theme), and `panes` to stack two parts on a phone. `kit.js`'s header lists every helper. Draw with the kit only (no
canvas, no libraries). Keep labels `sm` or larger.

## 6. Before you hand in

1. `python3 tools/guide/build.py`: no warning names your chapter.
2. Look at it in your own headless Chrome at 1440 and 390 wide, light and dark, folds closed and open: no sideways
   scroll at 390, no console errors, every figure legible. Drag, touch and key the interactive.
3. Read the main column aloud once: cut every sentence a student would not miss.
4. Re-check every number against your own knowledge and against `LABS.md` and the lesson plans (no lab answers).
