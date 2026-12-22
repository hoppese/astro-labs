# The planetarium labs: what was fixed, and what Seth decides (22 December 2026)

Two "naive students" worked through all 47 activities in a browser. The broken and confusing things they found are fixed
where that did not change what an activity teaches. What is left is yours.

To see the instructor notes on the daytime guides (now hidden from students), add `?preview=teacher` to the address, as on
the Bridges.

## Decisions for you

Each has my default. Nothing below has been done unless it says so.

1. **The one activity per class.** Done, easy to change (`MAIN` in astro-book `src/course_build.py`). Each class page now says
   "do this one" beside one activity and "optional" beside the rest:

   | Class | Do this one | The others |
   |---|---|---|
   | 2 | Latitude from the pole star | Canopus |
   | 3 | The sidereal day (the only one) | |
   | 4 | Two kinds of month | Moon's size from its rising; Moon's oval orbit |
   | 7 | Size of the Earth (the only one) | |
   | 8 | The Earth's shadow on the Moon | Two observers; Total here, partial there |
   | 9 | The half Moon | Two observers; Total here, partial there; Sun and Moon the same size |
   | 10 | Tilt of the axis | Oval orbit; analemma |
   | 11 | Retrograde loop of Mars (20 minutes, works as is) | One band; Periods of the planets (45) |
   | 13 | Orbits of Venus and Mercury | Phases of Venus |
   | 14 | Triangulation of Mars | Kepler I and II, marked "a project: longer than a class" |
   | 18 | Weighing Jupiter (the only one) | |
   | 20 | Parallax of Mars, 1672 (12 minutes) | Venus 2012, Mercury; Venus 1769 marked "a project" |

   Three of these ran longer than the time you have: class 4 (60 minutes measured, 15 planned), class 8 (55) and class 14 (55).
   Default: in class 4 do only new Moon to new Moon; in class 8 give out the four contact times if you are short.
2. **Triangulation of Mars as required work.** You said Kepler's triangle is too advanced for required work, but it is the best fit
   for class 14. Options: (a) do it together in class, not graded (default); (b) Weighing Jupiter instead; (c) as it is.
3. **Move Canopus from class 2 to class 7**, beside the size of the Earth. It needs angles at the Earth's center, which class 2
   has not met. Default: move.
4. **Move the Moon's oval orbit from class 4 to class 9 or 10**, and the Moon's size from its rising to class 8. Default: oval orbit to 10,
   rising to 8.
5. **Give two short, good activities a class.** The wandering pole (20 minutes) near class 6; Precession, Hipparchus (12) near
   class 11. Default: yes, as optional.
6. **About 20 star and galaxy activities are on no spring class page.** Options: (a) leave them in the list and head them
   "Semester 2" (default); (b) hide them; (c) use one, "Colors of the stars" (30 minutes, works as is), in the spring.
7. **Kepler I and II** (90 and 150+ minutes). Options: (a) projects for volunteers (default); (b) hand out the notebook with the
   columns already built, so Kepler I fits a class; (c) retire II.
8. **Make the law, then Andromeda** (180 minutes). It still needs logarithms. Default: honors project only. The guide now says so.
9. **Near-duplicates.** Two observers and Total here, partial there measure the same distance: default, keep the second as the optional
   one. Venus 1769 and 2012: default, 2012 for class and 1769 as a project.
10. **Hubble law: the galaxies were chosen to be of similar size**, so the line comes out neater than it should. The guide now says so
    and asks for three more of the student's own choice. If you want the scatter up front, start with more galaxies.
11. **Three daytime activities have no class** (window analemma, solar telescope, shadow speed). Their plans were for the old 50-minute
    classes; I rewrote the timings for Tuesday and Thursday without giving them a date. Shadow speed is the easiest to fit in.
12. **The calculator has a "cos" key** (book chapter 9). No activity needs it now. Default: leave it.

## How-to videos to record

Steps that no wording makes easy. In order of need.

| Before | Length | What to show |
|---|---|---|
| Class 2 | 3 min | Click a star; the left panel; Az/Alt, the second number is the altitude. Click the star again if the panel shrinks. Arrows with Shift move the clock; < and > an hour. Step until Hour angle is 0. The ‹ › arrows of the activity panel. Back to this step. Type 40° 27′ 05″ into the calculator |
| Class 4 | 3 min | Mark time; press two marks for the time between; the ↩ arrow back to a mark. The Events finder. The angle tool (R) from edge to edge, and center to center |
| Class 8 | 1 min | The Earth's shadow: what first and last contact look like, and finding the four of them |
| Class 9 | 1 min | The half Moon: zoom to the Moon, click it, search for the Sun, zoom, click. Then the slider in the guide |
| Class 9 | 1 min | The angle tool's magnifier: click near, then click the center |
| Class 14 | 3 min | Mars: the three angles, then drawing them on paper or on the page |
| Class 18 | 2 min | Jupiter's moon: measure, Record, step, repeat |
| Any notebook activity | 3 min | Choose what Record copies, name the columns, Record, the graph, one slider |
| The transits | 3 min | The four contacts, and the picture of the Earth from the Sun |
| The star activities | 2 min each | The photometer and a comparison star; the spectrograph (zoom, pins) |
| The noon board | 2 min | Level, plumb line, circles, marking the spot |

## All 47 activities, before and after

Minutes are what the two students took **before** the fixes. Nobody has timed them since. "Checked" means I did the measurement again
in a browser after the fix; the rest were edited, and their pages built and tested, but not worked through again.

| Activity (class) | Minutes | Before | After |
|---|---|---|---|
| Latitude from the pole star (2) | 35 | small fixes | fixed |
| Canopus (2) | 30 | needs rework | steps and clock fixed; checked in part; move it (3) |
| Sidereal day (3) | 35 | small fixes | fixed |
| Two kinds of month (4) | 60 | small fixes | fixed; too long for class 4 |
| Moon's size from its rising (4) | 40 | small fixes | fixed; checked in part |
| Moon's oval orbit (4) | 25 | small fixes | fixed; move it (4) |
| Size of the Earth (7) | 25 | works | works |
| Earth's shadow on the Moon (8) | 55 | small fixes | fixed; needs the clip |
| Moon's distance, two observers (8, 9) | 30 | small fixes | fixed |
| Total here, partial there (8, 9) | 35 | small fixes | fixed |
| The half Moon (9) | 50 | needs rework | **rewritten; checked**: 89.865°, 425 times (370 to 499 for 0.02° either way) |
| Sun and Moon the same size (9) | 25 | small fixes | fixed |
| Tilt of the axis (10) | 25 | works | works |
| Oval orbit (10) | 15 | works | works |
| Analemma (10) | 30 | small fixes | fixed |
| Planets in one band (11) | 45 | small fixes | fewer readings asked |
| Periods of the planets (11) | 45 | small fixes | fixed |
| Retrograde loop of Mars (11) | 20 | works | works |
| Orbits of Venus and Mercury (13) | 45 | small fixes (sine) | slider, no sine |
| Phases of Venus (13) | 20 | small fixes | fixed; fewer rows |
| Triangulation of Mars (14) | 55 | **broken** | **fixed; checked**: 139.49° where it gave 175.58° |
| Kepler I (14) | 90 | needs rework | clearer steps; still a project |
| Kepler II (14) | 150+ | not for this class | clearer steps; still a project |
| Weighing Jupiter (18) | 45; 120+ for four moons | small fixes | fixed; one moon is the main path |
| Venus 1769 (20) | 90 | needs rework | globe fixed and checked; still long |
| Venus 2012 (20) | 65 | small fixes | fixed |
| Transit of Mercury (20) | 50 | works, optional | works |
| Parallax of Mars, 1672 (20) | 12 | works; use this one | works |
| Speed of light from Io | 45 | last step needs rework | last step rewritten |
| Aberration | 40 | small fixes | notebook and a wave to fit |
| 61 Cygni | 60 | needs rework | **notebook, one slider; checked**: 0.287″, 11.4 light-years |
| Proper motion of Barnard's star | 15 | small fixes | **fixed; checked**: the star stays on the screen |
| Proxima | 90 | needs rework | **one slider; checked**: 0.782″ (accepted 0.768″) |
| Barnard's star, parallax | 90 | needs rework | same slider as Proxima |
| δ Cephei | 65 | needs rework (logs) | **no logs; checked**: 5.38 days, 290 pc |
| RR Lyrae | 40 | small fixes (logs) | no logs |
| Make the law, Andromeda | 180 | honors only | honors only |
| Star clusters | 75 | small fixes | **Record fixed, sliding slider; checked** |
| H-R diagram | 70 | small fixes | one formula column fewer, no logs |
| Colors of the stars | 30 | works | works; an example added |
| Spectra | 50 | small fixes | axis fixed and checked; the plot is still small |
| Weighing stars | 80 | part B needs rework | times where both dips show (checked at one), no sine |
| Hubble law | 70 | small fixes | worked calculator lines |
| Type Ia supernova | 55 | small fixes (logs) | no logs, half the readings |
| Two supernovae | 50 | small fixes (logs) | no logs |
| Wandering pole | 20 | small fixes | fixed; give it a class (5) |
| Precession, Hipparchus | 12 | works | works |

The seven daytime guides: no tangent or sine is needed now (a drawing to scale does it, or the same drawing by hand).

## For a later job

- The spectrograph's plot is small on a laptop; a "bigger" button would help.
- Kepler I with its notebook columns already made (decision 7b).
- The parallax curve and the "divide by a period" fold are new: watch the first class that uses them.
- The Skynet project guides still show logarithms and sines in places. They were not part of this job.
