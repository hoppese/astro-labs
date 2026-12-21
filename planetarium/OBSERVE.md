# Observe: the telescope simulator (stage 1, point and shoot)

A student picks a target, watches the C14 on its CGX-L mount slew there, sets the camera and takes a frame made from the real
stars of that field, then stretches it. Everything runs in the browser: nothing is stored on a server, nothing is graded, there is
no sign-in, and there is no path to real hardware.

**Open it:** the planetarium's menu (☰) → "Observe: telescope simulator", or `planetarium/index.html?observe=1`.

## How to use (the text in the panel)
Click a star or object on the sky (or search at the top) to make it the target. The panel says whether the mount may go there;
**Go** moves the telescope, whose camera field is the orange rectangle. Then set the camera and press **Take frame**. The frame
comes back as the camera's raw numbers, shown linear: use the histogram and the sliders under it to see what is there. Speed
buttons run the clock at real time, ten times faster, or skip to the end of a slew or exposure.

## Files
| File | What it is |
|---|---|
| `js/observe/index.js` | the panel, the session, the sky overlay (frame, limits), the view following the telescope, the exposure flow |
| `js/observe/model.js` | **the image model**: every assumption about light, sky, noise and the camera. Pure, no imports (runs in a worker) |
| `js/observe/equipment.js` | telescope, reducer, mount and the five cameras, with sources; unverified numbers are marked |
| `js/observe/mount.js` | the mount: axes, slews (trapezoid speed profile), tracking, pier side, the meridian limit, park |
| `js/observe/stars.js` | the field's stars: HYG bright stars + Gaia DR3 (`deepstars.js fieldStars`) |
| `js/observe/viewer.js` | the frame window: preview, histogram, stretch, crop, pixel readout, FITS and PNG |
| `js/observe/fits.js` | the FITS writer (16-bit, ZWO/NINA keywords, TAN WCS) |
| `js/observe/worker.js` | runs `makeFrame` off the page |
| `js/observe/vendor/` | **copies** of telescope-control's `server/astro.js`, `server/safety.js` (unchanged), part of `server/image.js` and `telescope.config.json` (see the header of each file for the source commit) |
| `css/observe.css` | styles, loaded only when Observe opens |
| `tools/check-observe.mjs` | checks (54): plate scale and field, camera formulas, flux, noise, saturation, binning, orientation, FITS WCS, slews |
| `tools/observe/tc-tests/` | telescope-control's own tests of the gate, run on the vendored copy: `node --test tools/observe/tc-tests/*.test.mjs` (54) |

The safety gate is telescope-control's, byte for byte (`check-observe.mjs` compares the copies when that repository sits beside
this one). To update: copy the files again and change the commit in their headers; do not edit them here.

## The image model in brief (details and numbers in `model.js`)
1. **Light.** A V = 0 star gives 1.0 × 10⁸ photons s⁻¹ m⁻² nm⁻¹ at 550 nm; its spectrum is a black body at the temperature of its
   B−V (Gaia G and BP−RP are turned into V and B−V). Photons reach the sensor through the C14's clear aperture (356 mm minus the
   114 mm obstruction), optics 0.80, reducer 0.95, extinction 0.20 mag per airmass, then the camera's QE curve (assumed shapes,
   scaled to the published peak; color cameras through R, G, B filters and an IR cut at 400–690 nm).
2. **Sky.** A uniform background of the chosen brightness (default suburban, 19.5 mag/arcsec²), with the same spectrum as a
   B−V 0.9 star. No Moon, no twilight, no gradients.
3. **Picture.** Stars placed by a gnomonic projection at the true plate scale and position angle (north up and east left at angle 0;
   turned 180° after a meridian flip). Moffat profile (β 4.765) with FWHM = seeing ⊕ diffraction. With tracking off a star is a
   streak along its true path.
4. **Camera.** Poisson photon noise, full-well clip (no blooming), read noise from ZWO's curve, e⁻/ADU = full well / ADC range ×
   10^(−gain/200), a bias of 512 (16-bit), ADC clip, then scaled to 16 bits as ZWO cameras deliver. No dark current, no hot pixels,
   no flats, no amp glow. Binning sums pixels (same color on a color sensor), clipped at 65535.
5. **Color.** Color cameras record the RGGB mosaic (the FITS file holds it); the screen shows each 2 × 2 cell as one pixel,
   with no white balance, so raw frames look green, as real ones do.

Only stars are drawn: planets, the Moon, galaxies and nebulae are not in the picture yet (the frame's facts say so).
Stars come from HYG + Gaia DR3 to G 17 (bundled and our own tiles); fainter ones come from the online Gaia service when it answers
within about 12 s, otherwise the frame says which depth is missing.

## Equipment numbers
From `cosmos-astronomy/src/pages/equipment.astro`, ZWO manuals and Celestron pages (sources in `equipment.js`). **Unverified or
assumed** (marked in the file): the C14's 114 mm obstruction; that the observatory's reducer is Celestron's #94240; the reducer's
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
- Stage 2: deep-sky targets (galaxies, nebulae, planets, the Moon) in the picture; the Bayer step and white balance as something
  the student does; dark current, hot pixels, flats and twilight sky.
- Stage 3: mosaics (the planetarium's frame tool already plans panels: `js/scope.js`).
- Stage 4: "bad night" events (clouds, wind, dew, a lost star, the meridian flip that fails).
