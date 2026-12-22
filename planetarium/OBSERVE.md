# Observe: the telescope simulator (stages 1 to 4, and planets: point and shoot, deep-sky objects, color, stretch tools, calibration and stacking, mosaics, nights left to themselves)

A student picks a target, watches the C14 on its CGX-L mount slew there, sets the camera and takes a frame made from the real
stars, galaxies, nebulae, clusters, planets and the Moon of that field, then debayers, balances and stretches it. With series of lights, darks, flats and biases they make master frames, calibrate and stack. Everything runs in the browser: nothing is stored on a server, nothing is graded, there is
no sign-in, and there is no path to real hardware.

**Open it:** the planetarium's menu (☰) → "Observe: telescope simulator", or `planetarium/index.html?observe=1`.

## How to use (the text in the panel)
Click a star or object on the sky (or search at the top) to make it the target. The panel says whether the mount may go there;
**Go** moves the telescope, whose camera field is the orange rectangle. Then set the camera and press **Take frame**. The frame
comes back as the camera's raw numbers, shown linear: use the histogram and the stretch under it to see what is there. **Back to the sky** shrinks the frame to a small
picture in the corner (so do a search and **Go**); click it to open the frame again. Speed
buttons run the clock at real time, ten times faster, or skip to the end of a slew or exposure. After **Go** the view follows the
telescope; drag or zoom the sky, or search for something, and it lets go. **View follows** shows on or off and brings the view back.

A color camera's frame is its raw mosaic: each pixel saw red, green or blue light through its own filter (zoom in to see the
pattern). **Debayer** makes a color picture from it; the color sliders then set the white balance before you stretch.

A **stretch** decides how bright each number looks on the screen; it never changes the numbers. **Stretch** lists the usual ones, each
with its own slider; **Black** and **White** set which numbers become black and white. **Edit by hand** turns the stretch in use into a
curve over the histogram: drag its nodes, click the curve to add one, double-click a node (or drag it off the plot) to remove it.
**Save picture** saves the picture as it looks, the whole frame as a JPEG file; the arrow beside it offers a PNG at full size (up to about
45 MB for a noisy frame; the menu says how big) and a PNG of what is on screen. **Save FITS** saves the numbers themselves.

**Four kinds of frame.** Beside the button, choose what to take (light, dark, flat, bias) and how many (up to 60); **Skip** moves the clock to the end.
**Frames** lists the sets; a map there places the part being worked on. **Combine** makes master frames, calibrates a light one step at a time, and stacks.
**Compare** puts two pictures side by side with a line to drag. **Measure** gives the mean and standard deviation in boxes and plots the points the student adds.

Under the target's name the panel says whether it has a picture or a frame of it will show stars only; **What has a picture?** at the top
lists the planets, the Moon and the bundled deep-sky objects.

**Plan** lays a mosaic of up to 6 × 6 panels on the sky around the target, at the true size and turn of the camera's field. Drag ✥ to move it and ↻ to turn
the camera. The plan says how long it takes, when it ends, and what stands in the way. **Run the job** carries it out with the telescope: ×1 is real time, ×10,
×100 and ×1000 run the clock faster, **End** goes to the last frame, **Pause** holds the clock, **Stop** ends the job and keeps the lights finished so far.
Panels are numbered in the order they are taken and fill in with a small picture. **Open** shows a panel's first light whole; **Frames** and **Combine** work with all of them.
**Show mosaic** puts the panels together as a preview. **Save** and **Load** keep a job as a small file.

**Night** is for leaving the telescope alone: choose an observatory, a telescope and a night, read the forecast and the altitude chart, work through the checklist,
press **Start and leave it**. The night runs by in 24 seconds; the morning report says what happened. See "A night left to itself" below.

The panel has seven tabs (Telescope, Camera, Sky, Plan, Night, Frames, Combine); **Take frame** stays at the foot of the panel on every tab but Night.

## Files
| File | What it is |
|---|---|
| `js/observe/index.js` | the panel, the session, the sky overlay (frame, limits), the view following the telescope, the exposure flow |
| `js/observe/follow.js` | the view following the telescope, and letting go when a hand or a search wants the view |
| `js/observe/model.js` | **the image model**: every assumption about light, sky, noise and the camera. Pure; imports only `discs.js` (runs in a worker) |
| `js/observe/bodies.js` | which planets, moons and small bodies a frame holds, how each is turned and lit, from the planetarium's own ephemeris (`ephem.js`, `orient.js`). On the page. Never the Sun |
| `js/observe/discs.js` | draws the planets' and the Moon's discs into the frame (surface, phase, rings, moons in front and shadows, blur, halo). Pure; runs in the worker |
| `js/observe/equipment.js` | telescope, reducer, mount and the five cameras, with sources; unverified numbers are marked |
| `js/observe/mount.js` | the mount: axes, slews (trapezoid speed profile), tracking, pier side, the meridian limit, park |
| `js/observe/stars.js` | the field's stars: HYG bright stars + Gaia DR3 (`deepstars.js fieldStars`) |
| `js/observe/fields.js` | reads the bundled deep-sky fields (index and pictures) and finds the ones a frame touches |
| `js/observe/color.js` | debayering (bilinear) and white balance |
| `data/observe/` | the bundled fields: `fields.json`, two PNG files each, and `CREDITS.md` (sources, terms, acknowledgments) |
| `tools/build_observe_fields.py` | makes `data/observe/` from the survey (rerunnable; run by hand, never by the page) |
| `js/imaging/stretch.js` | **the stretch mathematics**: presets, auto stretch, curve through nodes, lookup tables. No imports, no DOM; to be copied unchanged into telescope-control |
| `js/observe/stretchui.js` | the stretch controls: menu, sliders, the histogram with its curve and nodes |
| `js/observe/viewer.js` | the frame window: preview, raw / debayered view, white balance, crop, pixel readout, saving |
| `js/observe/picture.js` | frame numbers to picture pixels, quickly: 2 × 2 cells made once per frame, the view shrunk from them, one table for balance and stretch, strips for saved files. Pure |
| `js/observe/saveworker.js` | makes a full-size JPEG or PNG off the page's main thread |
| `js/observe/fits.js` | the FITS writer (16-bit, or 32-bit floating point for masters, calibrated lights and stacks; ZWO/NINA keywords, TAN WCS, `HISTORY` of what was done) |
| `js/imaging/calibrate.js`, `js/imaging/stack.js` | **the calibration and stacking mathematics**: masters, dark, bias and flat corrections, finding stars, lining up, mean, median and sigma clip, noise in a box. No DOM, nothing about the simulator; to be copied unchanged into telescope-control |
| `js/observe/series.js` | when each frame of a series is taken, its seed, dither and satellite. Pure: a fast-forward demonstration can use it as it is |
| `js/observe/train.js` | the dust, the mirror's lean and the switches of the optical train |
| `js/observe/lab.js`, `labworker.js` | the darkroom: makes frames again from their descriptions, keeps to its memory budget, runs the mathematics in a worker |
| `js/observe/frames.js`, `measure.js` | the Frames and Combine tabs; the measuring boxes and the student's plot |
| `js/imaging/plan.js` | **the job planner**: panels on the sphere, their order, the job as a file, its steps one by one, the time budget. No imports, no DOM; to be copied unchanged into telescope-control |
| `js/imaging/mosaic.js` | the mosaic preview: pictures laid on one canvas by their coordinates. No imports, no DOM; the same |
| `js/observe/planmount.js` | the simulated mount as the planner sees it: the vendored gate's answers, the limits, the length of a slew |
| `js/imaging/night.js` | **a night left to itself**: forecast and weather, the sky's brightness, the run, the two checklists, the morning report, the log. All assumed numbers are in `RULES`. No DOM; to be copied into telescope-control |
| `js/imaging/sites.js` | the observatories, telescopes and filters, one table each: **to add one, add a line**. Also the field test and the instructor's link |
| `js/observe/weather.js` | the real forecast from Open-Meteo.com |
| `js/observe/nightsky.js` | the Moon and the clock as `night.js` wants them |
| `js/observe/nightui.js` | the Night tab, its charts, the playback, the report |
| `js/observe/jobrun.js` | carries out a job against any clock, one step at a time; knows no mount and no page |
| `js/observe/planui.js` | the Plan tab, the panels and handles on the sky, and what each step does to the simulated mount and camera |
| `js/observe/worker.js` | runs `makeFrame` off the page |
| `js/observe/vendor/` | **copies** of telescope-control's `server/astro.js`, `server/safety.js` (unchanged), part of `server/image.js` and `telescope.config.json` (see the header of each file for the source commit) |
| `css/observe.css` | styles, loaded only when Observe opens |
| `tools/check-observe.mjs` | checks (292; 85 are in `tools/observe/night-checks.mjs`: nights, their failures and causes, sites, telescopes, the forecast; 39 in `tools/observe/frames-checks.mjs`: the four kinds of frame, calibration, the noise laws, stacking, memory; 30 in `plan-checks.mjs`: panels, order, time budget, refusals, the run, saving, the mosaic): plate scale and field, camera formulas, flux, noise, saturation, binning, orientation, FITS WCS, slews, the bundled fields (size, credits, photometry, star places, S/N), planets and the Moon (size, light, phase, ring tilt, moons, saturation, never the Sun), reducers, color step, the quick picture against the slow one, realism, the view following and letting go |
| `tools/observe/stretch.test.mjs` | tests of `stretch.js`: `node --test tools/observe/stretch.test.mjs` (10) |
| `tools/observe/calibrate.test.mjs`, `stack.test.mjs` | tests of the calibration and stacking mathematics (14) |
| `tools/observe/tc-tests/` | telescope-control's own tests of the gate, run on the vendored copy: `node --test tools/observe/tc-tests/*.test.mjs` (54) |

The safety gate is telescope-control's, byte for byte (`check-observe.mjs` compares the copies when that repository sits beside
this one). To update: copy the files again and change the commit in their headers; do not edit them here.

## The image model in brief (details and numbers in `model.js`)
1. **Light.** A V = 0 star gives 1.0 × 10⁸ photons s⁻¹ m⁻² nm⁻¹ at 550 nm; its spectrum is a black body at the temperature of its
   B−V (Gaia G and BP−RP are turned into V and B−V). Photons reach the sensor through the C14's clear aperture (356 mm minus the
   114 mm obstruction), optics 0.80, reducer 0.95, extinction 0.20 mag per airmass, then the camera's QE curve (assumed shapes,
   scaled to the published peak; color cameras through R, G, B filters and an IR cut at 400–690 nm).
2. **Sky.** A uniform background of the chosen brightness (default suburban, 19.5 mag/arcsec²), with the same spectrum as a
   B−V 0.9 star. No moonlight (but see "Planets and the Moon": glare close to it), no twilight, no gradients.
3. **Picture.** Stars placed by a gnomonic projection at the true plate scale and position angle (north up and east left at angle 0;
   turned 180° after a meridian flip). Moffat profile (β 4.765) with FWHM = seeing ⊕ diffraction. With tracking off a star is a
   streak along its true path.
4. **Camera.** Poisson photon noise, full-well clip (no blooming), read noise from ZWO's curve, e⁻/ADU = full well / ADC range ×
   10^(−gain/200), a bias of 512 (16-bit), ADC clip, then scaled to 16 bits as ZWO cameras deliver. Dust, amplifier glow and fixed patterns: see the next section. Binning sums pixels (same color on a color sensor), clipped at 65535.
5. **Color.** Color cameras record the RGGB mosaic, and the frame opens as that ("Raw (mosaic)", gray). **Debayer** is bilinear;
   the three sliders multiply each channel's height above the offset, and "Balance on the background" sets red and blue so that the
   three medians agree. The FITS file always holds the raw mosaic with `BAYERPAT`; a saved picture is what is on the screen.
6. **Deep-sky light.** See the next section: the object's light goes through steps 1 to 4 exactly as a star's does.
7. **Realism** (constants in `model.js` and `equipment.js`; switches in `REALISM`), all ASSUMED, not measured:
   - a halo: 2 % of a star's light in a broad profile (Moffat β 1.5, core 4 × the seeing). No diffraction spikes: a
     Schmidt-Cassegrain has no spider;
   - vignetting, a quadratic falloff; light at the ASI071's corner 0.93 without a reducer, 0.85 with the 0.7×, 0.65 with the f/6.3.
     A check box ("Sky and sensor") turns it off;
   - dark current that doubles every 6 °C, and a fixed set of hot pixels (1 in 5,000, 30 to 3,000 times the dark current). The sensor
     temperature is a setting: −10 °C for the cooled ASI071, 10 °C (a little above the night air) for the others.
8. **Faint stars outside the bundled fields** come from the online Gaia service while the exposure runs (12 s at least, 90 s at most),
   then are kept by the browser's cache; when it does not answer, the frame says from which magnitude stars are missing.

## Bias, dark, flat and light frames
Every frame is: (light × vignetting × dust × each pixel's sensitivity) + dark current + bias, with noise added where nature adds it: the count of
electrons (light and dark together) is a Poisson number, then read noise is added. A pixel's noise comes from the frame's seed and the pixel's number, so any part of a frame can be made
again exactly, alone.

| Part | In the model | Source |
|---|---|---|
| Bias | 512 ADU (16-bit), read noise, a fixed pattern of columns (0.25 e⁻) and rows (0.12 e⁻) | read noise: ZWO's range; pattern ASSUMED |
| Dark | grows with time, doubles every 6 °C; hot pixels, the same ones for a camera every time | amounts ASSUMED (ZWO gives graphs only) |
| Amplifier glow | brightest at one place on the edge, grows with time, not with temperature | ASSUMED, amounts and places |
| Flat | an even panel that half fills the ASI071 in about 3 s (f/7.7, gain 90); overexposed, it clips | panel ASSUMED |
| Pixel sensitivity | 1 % scatter, fixed for a camera | ASSUMED |
| Vignetting | as under Realism; **Refocus** moves its middle a little (the mirror leans) | ASSUMED |
| Dust | shadow diameter = distance from the sensor ÷ focal ratio, with a hole for the central obstruction | geometry. Distances: reducer 146 mm (Celestron's back focus for the 14-inch EdgeHD); f/6.3 105 mm UNVERIFIED; window 3 mm, filter 40 mm and speck sizes ASSUMED |
| Satellites | about one light in eight, at least one in a series of three | ASSUMED |
| Cosmic rays | 1 per cm² per minute, 400 to 4,000 e⁻ | ASSUMED; in darks too |

Turning the camera (Camera angle) turns dust on the reducer and the vignetting against the sensor; dust on the filter and the window turns with the camera.

- **Wrong choices are allowed.** A dark of another time or temperature, a flat from before the dust moved, an overexposed flat: the result shows it. Only frames of different
  sizes (another camera or binning) are refused.
- **Color.** Everything is done on the raw mosaic, each color by itself; debayering comes last. Lining up moves by whole 2 × 2 cells, or (option) between pixels, which smooths the noise.
- **Not modeled:** flats at twilight, a panel that is uneven, light leaks, non-linearity, field rotation in a series, walking noise from flexure, bad columns.

## Memory
A frame in the session is a description of a few hundred bytes, made into pixels when it is looked at. The work is done on 1,024 × 1,024 pixels (2 MB a frame) or on the
whole frame averaged (4 × 4 for the ASI071, 2 MB); every pixel of the whole frame is a choice with a warning. The worker keeps at most 130 MB of frames, 48 MB of masters and stacks, and 48 MB
of numbers being combined (`lab.js`), and makes again what it dropped.

A job adds descriptions only. Each finished panel keeps one picture of about 310 × 205 pixels for the sky (three planes of 16 bits and a canvas, 0.6 MB; 36 panels: 23 MB). A mosaic
preview has at most 4 million pixels (16 MB as exact numbers, 8 MB for the screen). No whole frame is made during a run; one is made when a student presses **Open**, and only one is kept.

## Planning and running a job
**Panels.** Laid out in the plane that touches the sky at the mosaic's center, along the camera's axes, then carried onto the sphere. A camera that is not turned between panels keeps its angle to
celestial north, so away from the equator neighbors sit a little crooked to each other. The overlap is therefore measured on the sphere, and the steps are shortened until the narrowest overlap is the
one asked for. (`rotator: true` in a job turns the camera for each panel instead; the page has no switch for it.) Within about half a degree of the pole an unturned camera leaves gaps, and the panel says so.

**Order.** There and back along rows or columns, whichever turns the axes least, starting farthest west because the west sets first.

**Steps.** `jobSteps()` hands out one step at a time and is told when each ended. The time budget runs it on paper and the job runs it for real, so both do the same things. In the simulator they also use the
same model of the mount, so their agreement says nothing about how well the numbers fit a real telescope.

**Time allowances, all ASSUMED** (change them in the panel or in the job's file, and measure them at the telescope): settling 5 s, centering by the stars 30 s, a focus run 120 s, reading out and saving a frame 1 s,
a dither with settling 6 s, covering the telescope for darks 30 s. Slews use the simulated CGX-L (3°/s). Focus: at each panel, unless changed. Focus runs and centering take time and do nothing else.

**Limits.** Every slew asks the vendored gate, in the plan and again in the run. Altitude, the meridian limit and the Sun are worked out ahead with the gate's own numbers, so a panel is not begun when a light
would not fit. The mount stays on its side of the pier while the gate allows and changes sides before a panel that would not fit. A panel too long for one side is cut in two, and its lights are then two sets, because
the flip turns the picture by 180°. Lights taken with the Sun less than 15° below the horizon are counted as in twilight, though the frames show no twilight and no moonlight.

**The run** follows the planetarium's clock, so altitudes, the Moon and dawn move with it. At most about 20 ms of the job’s work is done at a time. The clock may be moved ahead but not back. Changing the place or closing Observe stops the job.
The small pictures use the stars in the bundled files (to magnitude 16.5); the fainter ones are fetched meanwhile for the frames themselves, which may keep a student waiting some seconds after a very fast run.

**The mosaic is a preview.** Panels are placed by their coordinates and averaged where they overlap, at reduced size. Backgrounds are not evened out, so seams may show. Stitching at full resolution with blending is not done.
A bundled survey picture is 44′ wide: a larger mosaic (M 31, 3 × 2) shows its straight edge with stars only beyond. The panel says so.

**The earlier freezes** (0.1 to 1.8 s in the first lights of a series) came from the test browser's emulated graphics card: they happened with no frame being taken, and with plain software drawing the longest
block was about 60 ms. Not tried on a computer with a real graphics card.

## A night left to itself
**Rule:** nothing goes wrong that the forecast, the altitude chart, the field box or a setting did not show beforehand, and the page never says beforehand what will go wrong.
A careful student is never punished by bad luck: with Weather watch on, rain costs frames, never the telescope. No surprise breakdowns.

**Choosing the night.** *Tonight, real forecast*: Open-Meteo.com's hourly cloud, rain chance, wind, temperature, dew point and humidity for the observatory; only its coordinates are sent. If the
service does not answer in 8 seconds the page says so and makes up the weather. *Eight teaching nights* (`NIGHTS`), each with its own job at Earlham: clear and easy; clouds at 1 a.m.; rain before
dawn; windy evening; dewy; bright Moon; over the top (meridian); low in the west. *A number* up to 99999: a drawn night, the same for everybody who types it.

**The instructor's link** goes before the student's choice: `?observe=1&night=clear` (tonight, clear, at every site), `night=3` (a named or numbered night), `night=real`,
or by site: `night=ctio:clear,real` (clear at Cerro Tololo, the real forecast elsewhere). `&site=ctio` opens at that site. Site names: `earlham`, `ctio`, `lapalma`, `kittpeak`, `sutherland`, `sso`.
It is a convenience, not a lock: a student can edit the address.

**From forecast to weather.** Clouds come up to 25 minutes early or late and within 10 % of the forecast; 10 % or less is clear. Rain is one spell or none, with the chance of its likeliest hour, within
half an hour of the hours forecast (a teaching night's rain always falls). Gusts are 1.5 times the wind.

**What the sky does to a frame** (`model.js` takes these as fields of a frame's description): light lost in cloud or dew (`dimMag`), the sky's brightness with moonlight (Krisciunas and Schaefer 1991), twilight
(Patat et al. 2006) and lit clouds (`skyMu`), a wide halo in dew (`haloFrac`), blur when the focus has moved (`blurArc`), trails, and trees (`tree`). All of it is light, so the noise follows by itself.
Filters are plain boxes in wavelength in front of a mono camera (`cam.filter`); O III also takes in the H-beta light, which the survey's g band cannot tell apart, and S II shows no glowing gas.

**Good, flawed, lost** and every other threshold: `RULES` and `FIELD_RULES`. ASSUMED, among others: trees 2° below the mount's limit, the pier met 25° past horizontal, 0.8″ of blur per °C, one hour to fog over, 9′ off after a flip,
2 minutes to calibrate the guider (Seth's figure). The telescopes away from Earlham are examples, not the instruments at those sites. Weather watch and a roof that closes itself do not exist at Earlham; the page says so.

## Planets and the Moon
- **Where, how large, how bright, how turned:** the planetarium's own numbers (`ephem.js`, `orient.js`) at the start and the end of the
  exposure, so a frame agrees with the sky behind it. The mount tracks the stars, so the Moon slides about 0.5″ a second, as in life.
- **Light.** The V magnitude goes through the same chain as a star's. The color is sunlight times the planet's published reflectance in four bands
  (Mallama, Krobusek and Pavlov 2017, table 7; the Moon's from its mean color). The disc's picture is then scaled to hold exactly those
  electrons: no surface brightness is set by hand. Saturn's magnitude is that of globe and rings together.
- **Surface.** The maps the planetarium already ships in `data/bodies/` (sources and terms: `js/bodydata.js`, `NOTES.md`; nothing was added to the
  site's size): the small versions for the planets, the 4,096-pixel map and the relief for the Moon (NASA SVS CGI Moon Kit; 5 km, about 3″, a
  map pixel, so seeing under 3″ shows no finer detail there). Venus is a plain disc. Rock is lit by the Lommel-Seeliger law, clouds by Minnaert's (dark limbs).
- **Rings.** Measured brightness and optical depth across the rings, seen from the side the Sun is on or not, in front of and behind the globe, with both shadows.
  Their brightness beside the globe is set by eye (B ring about 0.8 of the middle of the globe).
- **Moons.** Jupiter's, Saturn's and the other planets' moons in the ephemeris, Pluto and the asteroids are points of light. A moon behind its planet or in its shadow is missing or dimmed; one in
  front of the disc covers it, and its shadow falls on the clouds.
- **Hidden things.** Stars and planets behind the Moon, and stars behind a planet, are left out.
- **Blur.** The stars' profile: its core as four Gaussians (within 4 %), and the same halo. The halo of the Moon reaches frames up to 3° away: a bright sky
  close to it. That is much less than real scattered moonlight, which is not modeled.
- **The Sun** is refused by the safety gate, left out of the list of bodies, and skipped by the image model as well.
- **Hand check** (Saturn, 21 December 2026, magnitude 0.7, ASI071 at f/7.7, gain 90): 1.0 × 10⁸ × 10^(−0.4 × 0.9) × 0.0893 m² × 0.80 × 0.95 × 55 nm = 1.6 × 10⁸ e⁻/s
  in green, over about 263 square arcseconds of 0.130 per pixel: 8 × 10⁴ e⁻/s a pixel, half as much again in the middle; the ADC is full at 16,300 e⁻.
- **Not in it:** the Moon's opposition surge and earthshine, Mars's changing polar caps and dust, Jupiter's clouds of the date (Hubble's of December 2025, with the Great Red Spot at its
  present longitude), comets, atmospheric dispersion.

## The stretch
A stretch is a small JSON object, e.g. `{ "type": "asinh", "black": 1009, "white": 65535, "strength": 579 }`; the types (linear, asinh,
atan, log, gamma, mtf, curve) and their formulas are at the top of `js/imaging/stretch.js`.
- **Auto** is the usual one: black 2.8 σ below the background (σ = 1.4826 × MAD), and the midtone that puts the background at 25 %
  of white (its slider changes the 25 %).
- **Any other preset starts with the strength that gives the same 25 % background**, so the presets can be compared. A black or white
  point already set is kept. Linear always goes back to 0 to 65,535.
- **Curve** starts from the stretch in use (at most 9 nodes, placed where the shape needs them; within 0.03 of it). It is a monotone cubic, so it
  never turns back. The end nodes move only up and down; the triangles under the plot move the black and white points.
- **Color**: the same stretch for red, green and blue, or ("Same for all colors" off) one for each.
- A new frame opens linear again. Stretches are not saved between frames yet.

## Deep-sky objects: the bundled fields
Each of the fields in `data/observe/` is the real sky, a 44′ square at 1.5″ a pixel from the **Sloan Digital Sky Survey** (SDSS DR9; g,
r and i), in physical units (nanomaggies per square arcsecond). Terms and acknowledgments: `data/observe/CREDITS.md`.

- **From survey to camera.** The three bands give the light per nanometer at 469, 617 and 748 nm (1 nanomaggy = 54.80 / λ photons
  s⁻¹ m⁻² nm⁻¹, λ in nm), joined by straight lines, flat beyond; that spectrum goes through the camera's response, the aperture, optics, extinction,
  plate scale and exposure time. In emission and planetary nebulae the i band is taken as the smooth light, and what g and r hold
  above it as emission lines (500 nm and 656 nm): right in total light, approximate in hue (the survey has no narrow bands).
- **Sharpness.** The survey's stars are about 2.3″ wide (FWHM); the picture is blurred to the seeing asked for. If that is sharper
  than the survey, the whole frame (its stars too) is drawn at the survey's sharpness and the facts say so.
- **Stars are drawn once.** Stars brighter than Gaia G 14 (which saturate in the survey) were cut out of the pictures, and the simulator
  draws them itself from the list in `fields.json`, with their proper motion. Fainter stars are left in the survey picture, and the
  catalog's are not drawn there. Outside the pictures, all stars come from the catalogs.
- **Noise.** Pixels with nothing above the survey's noise are zero, so the noise in a frame is the simulated camera's. Light fainter than
  about 26 mag/arcsec², and stars fainter than about magnitude 22 away from the object, are lost with it (below what one C14 frame shows).
- **Outside the fields**: stars only (and any planet), and the facts say so.
- **The 27 targets.** galaxy: M 31 (core), M 81, M 82, M 101, M 63, M 64, M 87, M 106, M 77, NGC 4565, NGC 7331; galaxy pair: M 51 and NGC 5195; galaxy group: M 65 and M 66 (Leo Triplet), Stephan's Quintet; planetary nebula: M 97 (Owl Nebula), M 76 (Little Dumbbell), NGC 6210; emission nebula: M 42 (Orion Nebula), NGC 2264 (Christmas Tree Cluster), IC 5146 (Cocoon Nebula); reflection nebula: M 78; globular cluster: M 13, M 3, M 2, NGC 2419; open cluster: M 67, M 35.
- **Why these.** SDSS does not cover the summer Milky Way: M 57, M 27, M 1, M 16, M 17, M 11, NGC 891 and NGC 7662 are not in it. See
  the build script's header for the surveys tried and refused.

## Equipment numbers
From `cosmos-astronomy/src/pages/equipment.astro`, ZWO manuals and Celestron pages (sources in `equipment.js`). **Unverified or
assumed** (marked in the file): the C14's 114 mm obstruction; which reducer the observatory has (the menu offers
Celestron's 0.7× EdgeHD, #94240, and the f/6.3 reducer-corrector, #94175, which is made for non-Edge telescopes); the reducers'
0.95 transmission; the mount's 1.5°/s² acceleration; e⁻/ADU at gain 0 (full well / ADC range) and the read-noise curve between
ZWO's published ends; every camera's gain range; the Bayer pattern (RGGB) and the QE peak of the three color cameras (ZWO gives
"TBD" for the 071 and 290 and only the mono figure for the 183). The CGX-L's 3°/s top slew rate is Celestron's figure; the
camera sizes, pixel sizes, ADC depth and full wells are ZWO's. ZWO's SDK reports the true gain numbers at the telescope.

## Mount and safety
The mount starts parked at the pole. **Go** asks the vendored gate first (altitude floor 15°, Dec limit −35°, counterweight-up
limit 5°, Sun avoidance 30° when the Sun is above −6°); a refusal is shown in the gate's own words. Pier side: the normal side for
the hour angle, or (option) stay on the current side while the CGX-L's 20° past-meridian allowance lasts. Slews run both axes at
once at 3°/s with 1.5°/s² acceleration; tracking stops at the meridian limit. The sky shows the frame (orange, dot on its top
side), the 15° altitude limit, the Dec limit, the meridian limit for the side the tube is on, and the Sun's zone when it applies.

## Left for later stages
- Twilight flats; targets outside SDSS.
- Guiding (an off-axis guider or a guide scope): the mount tracks perfectly now.
- Mosaics at full resolution, with their backgrounds matched and blended; different exposures for different panels (the job's file can hold them, the panel cannot set them).
- Nights: weather for frames taken by hand (it holds only for a night left to itself), waiting for a gap in the clouds, a guide star lost behind them, plate solving or focusing that fails in clouds, doughnut-shaped stars out of focus, separate flats for each filter.
- Survey pictures south of the Sloan survey: at the southern sites most targets show stars only.
