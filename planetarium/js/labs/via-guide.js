// labs/via-guide.js: the words of a step when the activity was opened from its guide (js/lab-link/link.js). The guide has the tables,
// the graphs and the sliders, so a step that sends the student to the Notebook says what to do with the guide instead. Steps not named here
// read the same both ways. Opened without a guide, the activity keeps the Notebook's words (presets.js). The two advanced Kepler
// activities use the Notebook in their guides too.

import { link } from '../lab-link/link.js';

const SEND = 'press <b>Send to guide</b> beside', BACK = '<b>Back in the guide.</b> ';
const EAST = 'East is to the left on the sky. A minus sign means west, or south.';
const COUNTS = `Select the variable star. Each time, send two things to the guide: the date and time (${'<b>Send to guide</b>'} beside the clock) and the <b>counts</b> (in the star’s panel).`;
const FOLD = `${BACK}It draws your counts against the date and folds them by a period: `;
const ASTROMETRY = {
  2: 'Measure <b>from your reference star to the star in the middle</b> with the angle tool (its box is at the bottom left; its button below the sky, or <kbd>R</kbd>, puts it away and brings it back). <b>Click near your reference star first</b>: a magnifier opens. Click the center of the blurred image in it. Then do the same for the star in the middle. A row with a separation appears in the box.',
  3: `In that row, ${SEND} the separation, and again beside the position angle. The guide works out how far east and how far north the star has moved: two sides of a triangle whose long side is the separation. ${EAST}`,
  4: 'Change the date (<b>+1 month</b>, above), measure again from the same reference star, clicking it first, and send both readings. Go on for at least a year and a half: 12 dates or more, a month or two apart. Include two dates one whole year apart.',
  5: `${BACK}It draws the path. Is it straight? Compare two dates a year apart: the Earth was back in the same place, so what moved the star between them?`,
  6: `${BACK}Fit the curve by hand with its sliders. The slider <b><i>p</i></b> is the parallax in arcseconds. The distance in parsecs is <span class="frac"><span>1</span><span><i>p</i></span></span>; one parsec is 3.26 light-years.`,
};
export const VIA = {
  'jupiter-mass': {
    1: 'Measure its angle from Jupiter with the angle tool (<b>Measure an angle</b> below the sky, or <kbd>R</kbd>): click Jupiter (it snaps to its center), then near the moon: a magnifier opens; click the center of the moon’s image in it. Send the angle to the guide, and type the hours beside it.',
    2: 'Step the clock by hours. The row follows the same moon: read it, and send it again. Go on until you pass its greatest distance on one side.' },
  aberration: {
    1: `In the star’s panel, ${SEND} <b>Moved north</b>: how far north of its average place the star seems to be, in arcseconds; south is negative. Then press <b>+1 month</b> and send again, for a year.`,
    2: `${BACK}Lay the wave over your points with its sliders. What is its <b>amplitude</b>, half of the whole swing? In which months are the extremes?`,
    3: 'Switch <b>Annual aberration</b> off in Corrections and step through the year again. Send these readings too: they go into the guide’s second table. What is left?' },
  parallax: {
    1: `In the star’s panel, ${SEND} <b>Moved east</b> and <b>Moved north</b>: how far the star is from its average place, in arcseconds. Then press <b>+1 month</b> and send both again, 12 times. Each reading carries a small error, as a real one does.`,
    2: `${BACK}It draws the loop. Move the slider <b><i>p</i></b> until the curve swings as much as your points do.`,
    4: 'Switch proper motion and aberration back on (<b>Corrections</b>), step on a few more months and watch <b>Moved east</b> and <b>Moved north</b>: what would Bessel actually have had to untangle? (There is nothing to send here.)' },
  'barnard-parallax': ASTROMETRY, 'proxima-parallax': ASTROMETRY,
  'star-colors': {
    2: `Every reading goes to the guide: ${SEND} the <b>B</b> counts, and beside the <b>R</b> counts. The guide’s table has a row for each star.`,
    3: 'Measure these eleven stars, all up tonight: Aldebaran, Alnitak, Bellatrix, Betelgeuse, Capella, Castor, Polaris, Pollux, Procyon, Rigel, Sirius (the search box finds each one). For each star: select it, click <b>B</b> and send its counts, then click <b>R</b> and send its counts.',
    4: `${BACK}Work out the color ratio, <span class="frac"><span>B counts</span><span>R counts</span></span>. A star whose light is mostly blue has a big ratio, a red one a small ratio. Put the eleven stars in order of their ratio.` },
  'hr-diagram': {
    0: 'Every star gets two numbers on the Hertzsprung–Russell diagram: how hot it is, and how much light it gives out. You get both from the photometer and from the star’s distance, which is in its panel. The ground and the daylight are off, so any star will do at any hour. Every reading goes to the guide, which has a row for each star.',
    1: 'Your <b>comparison star</b> is Alhena (selected now), with every other star measured against it. Click <b>G</b> in its Photometer row and send the counts. Step the clock a second (<b>+1 s</b> or <kbd>Shift</kbd> + <kbd>→</kbd>: each second is a new exposure) and send again, a few times.',
    2: 'For each of these twenty stars: select it (the search box finds each one by these names), click <b>B</b>, <b>G</b> and <b>R</b>, and send the three counts and the <b>Distance</b>. The stars: STARS. Last, the <b>Sun</b>: search “Sun” and do the same.',
    3: `${BACK}It works out each star’s temperature from <span class="frac"><span>B counts</span><span>R counts</span></span>. The formula is good to about 1% from 3,000 to 10,000 K. Above 10,000 K it reads too cool, and more so the hotter the star.`,
    4: `${BACK}It works out each star’s luminosity: 14.5 × <span class="frac"><span>G counts</span><span>G counts<sub>Alhena</sub></span></span> × (<span class="frac"><span>distance</span><span>10 pc</span></span>)<sup>2</sup>. Check the Sun’s row: about 5,800 K, and a luminosity of about 1.`,
    5: `${BACK}Look at the diagram. Where do most of your stars lie? Where is the Sun? Which stars are off the band, and where?`,
    6: `${BACK}The last column of its table gives each star’s radius, in Suns. Which are the biggest stars, and where are they on the diagram? How many Suns across is Betelgeuse? How many Earths across is Van Maanen’s Star (the Sun is 109 Earths across)?` },
  binaries: {
    1: `Send two things to the guide now: the date and time (<b>Send to guide</b> beside the clock) and the <b>counts</b> (in Algol’s panel).`,
    2: 'Step the clock by half an hour (<b>+30 min</b>, above) and send both again, and again, with Algol still selected, until the counts have dropped and come all the way back up: some 20 to 30 readings.',
    3: `${BACK}On its graph: how long does the eclipse last, from the first drop to full light again? At the bottom, what share of the light is gone? The middle of the eclipse, the <b>minimum</b>, is halfway between two times with the same counts, one on each side of the dip. Do it with two pairs and average.`,
    4: (s) => s.replace('step by half an hour, record, and find', 'step by half an hour, send the time and the counts each time, and find'),
    6: (s) => s.replace(/, and <b>Record<\/b>\. .*?<b>Use the hours column for time, not the clock’s local time\.<\/b>|, and <b>Record<\/b>\..*?local time\./s, '. Then send the date and time (beside the clock) and both pins (in the Spectrograph card).'),
    7: `${BACK}Turn each wavelength into a velocity: <i>v</i> = <i>c</i> × <span class="frac"><span>λ − 587.56 nm</span><span>587.56 nm</span></span>, with <i>c</i> = 300,000 km/s (positive: moving away from us).`,
    8: `${BACK}Spica’s period is 4.01 days (96.3 hours). Lay a wave with that period over each star’s points with the sliders. The amplitudes are <i>K</i><sub>1</sub> for the deep-lined star and <i>K</i><sub>2</sub> for the other. Which star moves faster?` },
  clusters: {
    1: `Every reading goes to the guide: ${SEND} the counts in the star’s panel. The guide has a table for each cluster.`,
    2: (s) => s.replace(/, then <b>Record<\/b> \([^)]*\)/, ', and send each count'),
    3: `${BACK}It works out each star’s color, <span class="frac"><span>R counts</span><span>B counts</span></span> (red stars have a big ratio, blue ones a small one), and turns the G counts into a magnitude (every 5 magnitudes brighter is 100 times the counts).`,
    4: `${BACK}Its graph has the color across and the magnitude up, brighter higher: a <b>color–magnitude diagram</b>. Most stars lie on one band from bright and blue to faint and red, the <b>main sequence</b>; a few bright red stars sit above it on their own (giants). The two clusters’ main sequences have the same shape. Why is the Pleiades’ lower?`,
    5: `${BACK}<b>Main-sequence fitting.</b> Stars of the same color on the main sequence give out the same light, so the vertical gap between the two sequences is how much fainter the Pleiades look: their extra distance. Slide the Pleiades up until they lie on the Hyades for colors from about 1.4 to 2.1. The Hyades are 47.5 pc away (from their parallaxes). How far are the Pleiades?` },
  'cepheid-distance': { 2: COUNTS,
    4: 'Step the date by a day at a time and send the time and the counts every night for at least three weeks. Some nights, take two readings a few hours apart.',
    5: `${FOLD}move the slider until all your cycles fall on one clean curve. What is the average of your counts, and what magnitude is that (the counts slider in the guide)?` },
  'rr-lyrae': { 2: COUNTS,
    4: 'This star changes fast: send the time and its counts every hour for a day and a half.',
    5: `${FOLD}move the slider until they fall on one clean curve. How long is one cycle? How long does the star take to brighten, and to fade? What is the average of its counts, and what magnitude is that (the counts slider in the guide)?` },
  'cepheid-calibrate': {
    1: 'For each Cepheid: choose a steady comparison star near it with a magnitude in its panel (not a planet or another variable) and average a few of its readings (step the clock a second between them, <b>+1 s</b> or <kbd>Shift</kbd> + <kbd>→</kbd>: each second is a new exposure). Then send the time and the Cepheid’s counts night after night until you have at least two cycles. ℓ Carinae is slow: give it two months. The guide turns counts into magnitudes.',
    3: `${BACK}One row per Cepheid: log <i>P</i> and <i>M</i>. Fit the straight line by hand with the sliders. That line is your own period–luminosity law. How much do the stars scatter about it, and why might they?` },
  'sn-ia': {
    2: 'Send the time and the supernova’s counts every other night for about two months, and every night near its best.',
    3: `${BACK}Look at its graph. When did it peak? Turn the counts at the peak, and 15 days later, into magnitudes with the guide’s slider. How many magnitudes did it fade in those 15 days?`,
    5: (s) => s.replace('and record from', 'and send the time and its counts from') },
  'sn-types': {
    2: 'For each supernova: set the date to the day it was found (click the date and time), then send the time and its counts every few days for three months: about 20 to 25 readings each, closer together in the first two weeks.',
    3: `${BACK}Its graph has days since discovery across, and counts up on a log scale: each step up is so many times brighter. How fast does each rise? What does each do in the month after its peak, and in the month after that?` },
  hubble: {
    2: 'Eleven more galaxies: NGC 2955, NGC 2998, NGC 3646, NGC 3891, NGC 4254 (M 99), NGC 4662, NGC 4921, NGC 5533, NGC 5908, NGC 5987, NGC 6195. Find each with the search box, measure its K line as for M101, and send the pin and the <b>Size</b> to the guide.',
    3: `${BACK}Distances. No catalog lists them, so calibrate. M101 is 6.85 million parsecs away (the Cepheids of the supernova activity), and its size in the sky gives its true diameter <i>D</i>. <b>Assume</b> the other spirals are as big: then each one’s distance is <span class="frac"><span><i>D</i></span><span>θ</span></span>.`,
    4: `${BACK}The plot: velocity against distance, with a line through the origin. Its slope is the Hubble constant, H<sub>0</sub>, in km/s per megaparsec. What do you get?` },
};
/** The words of step k of activity L, as they are shown now. */
export const stepText = (L, k) => { const v = link.inline && VIA[L.id] && VIA[L.id][k]; return typeof v === 'function' ? v(L.steps[k]) : v ? v.replace('STARS', () => (/The stars: (.*?)\. Last/.exec(L.steps[k]) || [])[1] || '') : L.steps[k]; };
/** The guide opened this activity and keeps its tables: the Notebook stays folded. */
export const guideHasTables = (L) => link.inline && !!L && !/^kepler-(earth|orbit)$/.test(L.id);
