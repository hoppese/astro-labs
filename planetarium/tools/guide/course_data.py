"""PHYS 115 (Encounters with the Cosmos), two semesters: the day-by-day schedule. tools/guide/build.py turns it into
guide/course/ (an overview, a schedule page per semester, a lesson-plan page per class day).

A day:  (type, title, readings, decks, labs, note)
  type     L lecture, A activity (a planetarium lab, the course's activities), Q quiz day (quiz + a short lesson),
           T test, R review, P project
  readings OpenStax Astronomy 2e sections ('4.5', '3.1-3.3', 'App. C')
  decks    Seth's Keynote decks in ~/Teaching/PHYS 115 - Astronomy/Slides (names without .key)
  labs     planetarium lab ids (js/labs/presets.js); 'new:...' marks a lab still to be built
  note     one line shown on the schedule (an aside, a flag)
The full lesson plan for a day, when written, is tools/guide/course/<semester>-<nn>.html (an HTML fragment, sections
like the lab guides). Days without one show the schedule information only.

Dates come from the calendars. Spring 2027 (verified 2026-11-28 against earlham.edu): classes Jan 25 - May 7, spring
break Mar 6-14, Earlham Day Apr 21 (the registrar's 2026-27 PDF also says Apr 21). 2027-28 (verified 2026-12-12 against the
registrar's published PDF, earlham.edu/wp-content/uploads/2026/10/EC-Calendars-2027-2028.pdf): Fall 2027 classes Aug 25 -
Dec 10, EPIC EXPO Oct 8 (marked "Tent." there), early-semester break Oct 14-17, Thanksgiving Nov 20-28, no Labor Day break,
exams Dec 13, 15, 16; Spring 2028 classes Jan 24 - May 5, spring break Mar 4-12, Earlham Day Apr 19, exams May 8, 10, 11.

The plan of runs: semester 1 in Spring 2027 and again in Fall 2027 (RERUN below: the same lesson plans on the fall dates,
with a note on each day that the fall sky changes); semester 2 in Spring 2028.

A rerun:  dict(id, of, term, dates, breaks, final, calendar, plan, changes)
  of       the semester whose lesson plans it reuses
  plan     for each class of the rerun, the class number of that semester whose plan it uses (one may repeat)
  changes  {rerun class number: dict(title=..., note=...)}: replaces that day's title or note; hw=False drops its homework link
"""
import datetime as _D

def _mwf(a, b, off):
    d, out = a, []
    while d <= b:
        if d.weekday() in (0, 2, 4) and d.isoformat() not in off: out.append(d)
        d += _D.timedelta(1)
    return out

SEMESTERS = [
  dict(id='s1', name='Semester 1: The sky and the solar system', term='Spring 2027',
       dates=_mwf(_D.date(2027, 1, 25), _D.date(2027, 5, 7), {'2027-03-08', '2027-03-10', '2027-03-12', '2027-04-21'}),
       breaks={'2027-03-08': 'Spring break (Mar 6-14)', '2027-04-21': 'Earlham Day (no class)'},
       final='Final exam in exam week (May 10, 12 or 13)',
       blurb='From the sky overhead to the size of the solar system: the motions of the Sun, Moon and planets, then the '
             'ancient distance ladder (the Earth, the Moon, the Sun), Kepler and Newton, and the astronomical unit.',
       days=[
    ('L', 'Welcome: how far away is everything?', ['1.1-1.7'], ['Syllabus'], [], 'Telescope: Skynet accounts; everyone requests a first image tonight (the Moon, Jupiter, Venus before dawn). Venus is requested again every two weeks all term. Moon project: groups form and the night rota begins (a Moon mosaic every clear night until about Mar 26)'),
    ('L', 'The celestial sphere', ['2.1', '4.1'], ['CelestialTerminology'], [], ''),
    ('A', 'Lab: Where on Earth are you? Latitude and a round Earth', ['2.1'], [], ['polaris-latitude', 'canopus'], 'First lab: learn the planetarium and the angle tool'),
    ('L', 'Races across the sky: the solar and the sidereal day', ['4.3'], ['Races across the sky'], ['sidereal-day'], ''),
    ('L', 'Math tools: powers of ten and ratios, on your first telescope images', ['1.5', 'App. C'], ['ScientificNotation', 'Graphs'], ['skynet-first-images'], 'Telescope: first images are back. Open them in Afterglow and measure how big Jupiter and the Moon look. Use F_ratio, not F_new (Ideas.txt)'),
    ('L', 'Phases of the Moon', ['4.5'], ['MoonPhases'], [], 'Drawing day'),
    ('A', 'Lab: The Moon’s motion: two months, the lunar day and the Moon’s size', ['4.5'], [], ['months', 'moonrise', 'moon-apsides'], 'Telescope: the class’s Moon mosaics keep coming every clear night until about Mar 26; each group measures its nights into the class table (first month used in class 15)'),
    ('L', 'Seasons and the Sun’s path', ['4.2'], ['Seasons'], [], ''),
    ('L', 'Eclipses', ['4.7'], ['Eclipses'], [], 'Lunar Eclipse Activity (heliocentric drawing)'),
    ('L', 'The wandering pole (precession), and a look at your Moon images so far', ['2.2'], ['PrecessionOfEarth'], [], 'No quiz from Spring 2027: the first half of class is practice questions on the sky, the Moon, seasons and eclipses, then your telescope images'),
    ('L', 'Measuring what you cannot reach: the ancient distance ladder', ['2.2'], ['EclipseHistory'], [], 'Aristarchus, Eratosthenes, Hipparchus'),
    ('A', 'Lab: How big is the Earth? (Eratosthenes)', ['2.2'], [], ['eratosthenes'], ''),
    ('A', 'Lab: The Earth’s shadow on the Moon: the Moon’s size', ['4.7'], [], ['eclipse-timing'], ''),
    ('L', 'Angles and parallax: the small-angle rule', ['19.2'], ['Parallax'], [], 'The parallax part of Distance.key'),
    ('A', 'Lab: How far is the Moon? Two observers, Hipparchus’s eclipse, and your own Moon images', ['19.2'], [], ['lunar-parallax', 'eclipse-two-sites', 'skynet-moon-size'], 'Telescope: the first month of the class’s pooled Moon measurements: does the Moon stay the same size, and what would that say about its distance?'),
    ('A', 'Lab: How far and how big is the Sun? (Aristarchus)', ['2.2'], [], ['half-moon', 'sun-moon-size'], ''),
    ('L', 'The year, the tilt and the Earth’s oval orbit', ['4.2', '4.3'], ['Seasons'], [], 'No quiz from Spring 2027: practice questions on the ancient distance ladder open the class'),
    ('A', 'Lab: Seasons and the year: the tilt, the oval orbit, the analemma', ['4.2', '4.3'], [], ['obliquity', 'sun-apsides', 'analemma'], ''),
    ('L', 'The wanderers: planets in the sky, Ptolemy and Copernicus', ['2.3', '2.4'], ['Planets'], [], 'Retrograde motion. Telescope: request Jupiter once a night for 14 nights (used in class 30)'),
    ('A', 'Lab: How the planets move: the zodiac, synodic periods, retrograde loops', ['2.3'], [], ['zodiac', 'synodic', 'retrograde'], ''),
    ('L', 'Inner and outer planets, the phases of Venus, Galileo', ['2.4', '3.1'], ['Planets'], [], ''),
    ('A', 'Lab: The phases of Venus in your own images, and the orbits of Venus and Mercury', ['3.1'], [], ['elongation', 'venus-phases', 'skynet-venus-phases'], 'Telescope: two months of your Venus images. Predict in the planetarium first, then measure'),
    ('L', 'Kepler’s laws', ['3.1'], ['KeplersLaws'], [], ''),
    ('A', 'Lab: Kepler’s triangulation of Mars', ['3.1'], [], ['kepler-mars', 'kepler-earth', 'kepler-orbit'], 'Kepler I and II are Advanced'),
    ('L', 'Newton’s law of gravity, and the ratio method', ['3.2', '3.3'], ['LawOfGravity'], [], 'More 1/r² practice (Ideas.txt)'),
    ('L', 'Gravity and orbits: Kepler’s third law weighs the Sun', ['3.3', '3.6'], ['LawOfGravity'], [], ''),
    ('R', 'Midterm review', [], ['Reviews'], [], 'Telescope: the class requests one asteroid at the same moment from Chile and North America, every night until both are clear (used in class 33)'),
    ('T', 'Midterm exam', [], [], [], 'The sky, the ancient ladder, planetary motion, Kepler, gravity'),
    ('L', 'Matter in motion: momentum, energy, angular momentum', ['3.2', '3.4'], ['Matter In Motion'], [], 'Observing project begins: groups of three choose one kind of object (open clusters, spiral galaxies, nebulae) and two or three examples; a short proposal is due in a week'),
    ('A', 'Lab: Weighing Jupiter with your own 14 nights of images', ['3.3'], [], ['jupiter-mass', 'skynet-jupiter-moons'], 'Telescope: follow one moon back and forth, then Kepler’s third law. The planetarium lab is the practice run'),
    ('L', 'Tides', ['4.6'], ['Planets'], [], 'The tides part of Planets.key. Telescope: request the Moon and Jupiter through red, green and blue filters (used in classes 36 and 37). Telescope: second look at the Moon’s size with two months of class data'),
    ('L', 'How big is the solar system? The astronomical unit', ['3.6', '19.1'], ['Distance'], [], 'Transits and radar. Sets up Friday: parallax gives km, Kepler gives AU, the ratio gives km per AU'),
    ('A', 'Lab: The astronomical unit in km, from your asteroid seen from two continents', ['19.1'], [], ['venus-transit-1769', 'venus-transit-2012', 'mercury-transit', 'mars-parallax', 'skynet-asteroid-parallax'], 'Telescope: the asteroid’s shift between Chile and North America. The transit of Venus labs are the back-up if the images fail; Mars 1672 is Advanced'),
    ('L', 'A tour of the solar system', ['7.1-7.2'], ['Solar System'], [], 'No quiz from Spring 2027. Observing project: groups settle their kind of object and send their requests today'),
    ('L', 'How the solar system formed', ['7.4', '14.3-14.4'], ['Solar System'], [], 'Fix the "supernova remnant" claim (Ideas.txt)'),
    ('L', 'The terrestrial planets', ['9.1-9.5', '10.1-10.6'], ['Planets'], ['skynet-color-images'], 'Telescope: combine your red, green and blue Moon images; the colors show different rock'),
    ('L', 'The giant planets and their moons', ['11.1-11.3', '12.1-12.5'], ['Planets'], ['skynet-color-images'], 'Telescope: your Jupiter in color'),
    ('L', 'Comets, asteroids, meteors', ['13.1-13.4', '14.1-14.2'], [], [], 'No deck yet. Blink the class’s asteroid frames to see it move. Project groups check that their images have come back'),
    ('L', 'Other solar systems: exoplanets', ['21.4-21.6'], [], [], 'No deck yet; the exoplanet-transit sim'),
    ('P', 'Observing project presentations', [], [], ['skynet-observing-project'], 'Each group shows its own images of one kind of object, one measurement from them, and the history of how that kind of object was first understood'),
    ('R', 'Review for the final', [], ['Reviews'], [], ''),
  ]),
  dict(id='s2', name='Semester 2: Stars, galaxies and the universe', term='Spring 2028',
       dates=_mwf(_D.date(2028, 1, 24), _D.date(2028, 5, 5), {'2028-03-06', '2028-03-08', '2028-03-10', '2028-04-19'}),
       breaks={'2028-03-06': 'Spring break (Mar 4-12)', '2028-04-19': 'Earlham Day (no class)'},
       final='Final exam in exam week (May 8, 10 or 11)',
       calendar='Dates from Earlham’s published 2027–28 academic calendar (the registrar’s PDF, October 2026): classes Jan 24 to May 5, '
                'spring break Mar 4-12, Earlham Day Apr 19. Which exam slot this course gets is not set yet.',
       blurb='What light tells us, and the rest of the distance ladder: the Sun, the distances, sizes and masses of stars, '
             'how stars live and die, relativity and black holes, galaxies, and the expanding universe.',
       days=[
    ('L', 'Welcome back: everything we know about the stars comes in as light', ['5.1'], ['Light'], [], 'Telescope: accounts for new students; everyone requests a bright star cluster through blue and visual filters (used in class 6): M41 from Chile or M35 from North America, both high on January evenings, with the new Moon on Jan 26'),
    ('L', 'Light as a wave: the electromagnetic spectrum', ['5.1-5.2'], ['Light', 'ScientificNotation'], [], ''),
    ('A', 'Lab: The speed of light from Io, and the aberration of starlight', ['5.1'], [], ['romer', 'aberration'], 'Uses the AU from semester 1'),
    ('L', 'Blackbodies: color and temperature (Wien)', ['5.2', '17.2'], ['Blackbodies'], [], 'blackbody-spectrum sim'),
    ('L', 'Blackbodies: luminosity (Stefan-Boltzmann) and photons', ['5.2', '17.2'], ['Blackbodies'], [], ''),
    ('A', 'Lab: The colors of the stars and their temperatures, in your own images', ['17.2'], [], ['star-colors', 'skynet-star-colors'], 'Telescope: measure the same stars through two filters; the planetarium lab is the practice run'),
    ('L', 'Spectroscopy: atoms and spectral lines', ['5.3-5.5'], ['Spectroscopy'], [], 'atomic-spectra sim'),
    ('L', 'The Doppler effect, and telescopes', ['5.6', '6.1-6.5'], ['Spectroscopy', 'FamousTelescopes'], [], 'Cut most of the telescopes lecture (Ideas.txt). The only telescopes day from Spring 2028: the old Quiz 1 day is gone'),
    ('A', 'Lab: Star spectra: sorting the stars', ['17.3', '17.4'], [], ['star-spectra'], 'Telescope: teams request two open clusters and one globular through two filters (used in classes 19 and 27): M67 and M41 with the globular NGC 2808 from Chile, or M67 and M35 with M3 from North America; the darkest nights are around the new Moon of Feb 25'),
    ('L', 'The Sun’s surface', ['15.1-15.3'], ['SolarSurface'], [], 'No quiz: practice questions on light, blackbodies and spectra open the class'),
    ('L', 'Inside the Sun: pressure and balance', ['16.1-16.2'], ['SolarInterior', 'Gases'], [], ''),
    ('L', 'What powers the Sun: fusion and neutrinos', ['16.1', '16.3-16.4'], ['SolarInterior', 'Neutrinos'], [], ''),
    ('L', 'How far are the stars? Parallax', ['19.1-19.2'], ['Parallax', 'ParallaxActivity'], [], ''),
    ('A', 'Lab, part 1: Parallax in the field (the outdoor Parallax Lab)', ['19.2'], [], ['parallax'], 'Outdoors: have a rain date'),
    ('A', 'Lab, part 2: Parallax of real stars: the planetarium and Skynet’s Alpha Centauri images', ['19.2'], [], ['parallax', 'proxima-parallax', 'barnard-parallax', 'skynet-alpha-cen'], 'Telescope: archive images (this one cannot be taken fresh)'),
    ('L', 'Brightness: magnitudes, luminosity and the inverse square law', ['17.1', '19.3'], ['Distance'], [], 'inverse-square-brightness sim'),
    ('L', 'The H-R diagram (Annie Jump Cannon)', ['17.3', '18.4'], ['HRDiagram'], [], ''),
    ('L', 'How big are the stars? The Sun, Sirius and Betelgeuse', ['18.3'], ['SunSiriusBetelgeuse'], [], ''),
    ('A', 'Lab: Build the H-R diagram, from the catalog and from your own cluster', ['18.3-18.4'], [], ['hr-diagram', 'skynet-cluster-hr'], 'Telescope: brightness against color for your cluster'),
    ('R', 'Midterm review', [], ['Reviews'], [], ''),
    ('T', 'Midterm exam', [], [], [], 'Light, the Sun, distances, brightness, the H-R diagram'),
    ('L', 'Binary stars and the masses of stars', ['18.2'], ['BinarySystems'], ['skynet-nebula-color'], 'Telescope: request a nebula in color for the dark-Moon week of Mar 22-30 (used in classes 28 and 29): the Carina Nebula (star birth) and the planetary nebula NGC 3132 (star death) from Chile, or the Rosette and the Owl Nebula (M97) from North America'),
    ('A', 'Lab: Weighing stars: an eclipsing and a spectroscopic binary', ['18.2'], [], ['binaries'], 'Algol’s eclipses and Spica’s doubled lines'),
    ('L', 'Star birth: protostars', ['20.1-20.3', '21.1-21.2'], ['Protostars'], [], 'Telescope: the class requests the globular cluster Omega Centauri from Chile once an hour for 7 days, Mar 24-31, around the new Moon (used in class 30). NGC 1261, the old choice, sets early in the evening by late March; M3 from North America is the back-up'),
    ('L', 'Life on the main sequence; red dwarfs', ['22.1'], ['MainSequence', 'RedDwarfs'], [], ''),
    ('L', 'Star clusters and their ages', ['22.2-22.3'], ['Clusters'], [], ''),
    ('A', 'Lab: Cluster ages: main-sequence fitting and the turnoff in your own clusters', ['22.2-22.3'], [], ['clusters', 'skynet-cluster-ages'], 'Telescope: your two open clusters and the globular. The Hyades, the Pleiades and Praesepe (Gaia members) are the practice run'),
    ('L', 'Stellar evolution: giants and white dwarfs', ['22.1-22.4'], ['Stellar Evolution'], ['skynet-nebula-color'], 'Telescope: your star-birth nebula images'),
    ('L', 'Stellar evolution: supernovae, neutron stars and pulsars', ['23.1-23.5'], ['Stellar Evolution', 'NeutronStars'], ['skynet-nebula-color'], 'Telescope: your star-death nebula images; a pulsar heard with the Green Bank radio telescope'),
    ('A', 'Lab: Standard candles: your RR Lyrae stars, then Cepheids', ['19.3'], [], ['cepheid-distance', 'rr-lyrae', 'cepheid-calibrate', 'skynet-rr-lyrae'], 'Telescope: light curves from the class’s 7 days of images give the cluster’s distance. Cepheids from archive images; make-the-law-yourself is Advanced'),
    ('L', 'Practice questions, then: the project', [], ['Projects'], [], 'No quiz: practice questions on binaries, stellar lives and standard candles. Telescope: request spiral galaxies (M83 and M104 from Chile, M51 and M101 from North America; ask for nights from Apr 13, when the Moon has left the evening sky) and Green Bank radio spectra along the Milky Way, which radio can take in daylight (used in classes 36 and 37)'),
    ('L', 'Special relativity', ['24.1'], ['SpecialRelativity'], [], 'OpenStax barely covers it'),
    ('L', 'General relativity', ['24.1-24.4'], ['GeneralRelativity'], [], ''),
    ('L', 'Black holes and gravitational waves', ['24.5-24.7'], ['BlackHoles'], [], ''),
    ('A', 'Lab: Supernovae as standard candles', ['26.5'], [], ['sn-ia', 'sn-types', 'skynet-supernova'], 'Telescope: archive images of a Type Ia supernova as it fades'),
    ('L', 'The Milky Way', ['25.1-25.2'], ['MilkyWay'], ['skynet-milky-way-rotation'], 'No quiz: practice questions on relativity, black holes and supernovae open the class. Telescope: your radio spectra give the Milky Way’s rotation'),
    ('L', 'Galaxies and dark matter', ['26.1-26.4'], ['Galaxies'], ['skynet-spiral-galaxies', 'skynet-galaxy-mass'], 'Telescope: your spiral galaxies; the Milky Way’s mass from its rotation, and Andromeda’s from the radio archive (in April Andromeda is only about 34° from the Sun)'),
    ('A', 'Lab: The Hubble law', ['26.5', '29.1'], [], ['hubble'], 'Redshifts measured in the spectrograph'),
    ('L', 'Cosmology: the Big Bang, the CMB, dark energy', ['29.1-29.5'], ['Cosmology'], [], ''),
    ('P', 'Project presentations', [], [], [], ''),
    ('P', 'Project presentations; looking back', [], [], [], ''),
  ]),
]

_FALL_SKY = ('Fall 2027 sky (checked with an ephemeris): Saturn is at opposition on Oct 18 and up all evening; Jupiter passes '
             'behind the Sun on Aug 31 and is a low morning planet all term; Venus passed behind the Sun on Aug 12 and is low in '
             'the evening twilight, nearly full and small; Mars is low in the southwest after sunset and sets early.')
RERUN = dict(id='s1f', of='s1', term='Fall 2027',
     dates=_mwf(_D.date(2027, 8, 25), _D.date(2027, 12, 10), {'2027-10-08', '2027-10-15', '2027-11-22', '2027-11-24', '2027-11-26'}),
     breaks={'2027-10-08': 'EPIC EXPO day (no class; marked tentative on the college calendar)', '2027-10-15': 'Early-semester break (Oct 14-17)',
             '2027-11-22': 'Thanksgiving break (Nov 20-28)'},
     final='Final exam in exam week (Dec 13, 15 or 16)',
     calendar='Dates from Earlham’s published 2027–28 academic calendar (the registrar’s PDF, October 2026): classes Aug 25 to Dec 10, '
              'early-semester break Oct 14-17, Thanksgiving Nov 20-28. EPIC EXPO day (Oct 8) is marked tentative there. '
              'Labor Day is not a break on that calendar. Which exam slot this course gets is not set yet.',
     sky=_FALL_SKY,
     plan=list(range(1, 41)) + [40, 41],
     changes={
  1: dict(note='Telescope: Skynet accounts; everyone requests a first image tonight: the Moon and Saturn (no Venus this term). '
               'Moon project: groups form and the night rota begins (a Moon mosaic every clear night until about Oct 24). '
               'By eye: the printed chart is of Pisces and Aries, not Leo: once a week, mark Saturn among its stars'),
  5: dict(note='Telescope: first images are back. Measure how big Saturn and the Moon look (Saturn in place of Jupiter, which '
               'is behind the Sun). Use F_ratio, not F_new (Ideas.txt)'),
  6: dict(note='Drawing day. Labor Day (Sep 6) is not a break on the college calendar: class meets'),
  7: dict(note='Telescope: the class’s Moon mosaics keep coming every clear night until about Oct 24. The Moon in fists runs '
               'Thu Sep 9 to Fri Sep 17 at about 9:30 pm (sunset is near 8 pm; full Moon Sep 15), not two weeks: after the '
               '17th the Moon rises too late'),
  9: dict(note='Lunar Eclipse Activity (heliocentric drawing). An opener: the total solar eclipse of Aug 2, 2027, across Spain, '
               'North Africa and Egypt'),
  10: dict(note='No quiz: the first half of class is practice questions on the sky, the Moon, seasons and eclipses, then your '
                'telescope images. The Moon-in-fists readings so far are Sep 9 to 14'),
  15: dict(note='Telescope: the first month of the class’s pooled Moon measurements (Aug 25 to Sep 24): does the Moon stay the '
                'same size, and what would that say about its distance?'),
  18: dict(note='The plan’s look-up (Jupiter and Mars in Leo over spring break) is spring’s: this fall it is Saturn, in the east '
                'after dark'),
  19: dict(note='Retrograde motion. Telescope: request Saturn once a night for 14 nights, Oct 6-20, around its opposition on '
                'Oct 18 (used in class 30). Jupiter is a morning planet, under 10° high before dawn from Chile'),
  20: dict(note='The class’s weekly Saturn marks take the place of the Leo marks: Saturn moves west (backward) among the stars of '
                'Pisces all term, and turns on Dec 24, after the term'),
  21: dict(note='No Venus images this term (see class 22). Over the early-semester break: Saturn is opposite the Sun on Oct 18, '
                'up all night'),
  22: dict(title='Lab: The phases of Venus in archive images, and the orbits of Venus and Mercury',
           note='Venus is behind the Sun this fall (Aug 12), then under 20° from the Sun until late October, nearly full and '
                'about 10″ across: no phases to see. Use archive images, for example the Spring 2027 class’s Venus series (to check)'),
  27: dict(note='Telescope: the class requests one asteroid at the same moment from Chile and North America, every night until '
                'both are clear (used in class 33). The asteroid is chosen in late October'),
  29: dict(note='Observing project begins: groups of three choose one kind of object (open clusters, spiral galaxies, nebulae) '
                'and two or three examples; a short proposal is due in a week. The plan’s look-up is spring’s: tonight it is '
                'Saturn, high in the southeast after dark'),
  30: dict(title='Lab: Weighing Saturn with your own 14 nights of images',
           note='Telescope: follow Saturn’s largest moon, Titan (about 16 days round), then Kepler’s third law. The guide is '
                'written for Jupiter; the steps are the same (to check: Saturn’s exposure, and whether the fainter moons show '
                'beside the rings). The planetarium Jupiter lab is the practice run'),
  31: dict(note='The tides part of Planets.key. Telescope: request the Moon and Saturn through red, green and blue filters (used '
                'in classes 36 and 37). Telescope: second look at the Moon’s size with two months of class data'),
  37: dict(note='Telescope: your Saturn in color'),
  40: dict(title='Observing project presentations (first half)',
           note='The fall run has one class more than the spring, so the presentations take two days', hw=False),
  41: dict(title='Observing project presentations (second half)',
           note='The rest of the groups: the same plan as the day before'),
})
SEMESTERS[0]['reruns'] = [RERUN]
for _s in SEMESTERS:
    assert len(_s['days']) == len(_s['dates']), (_s['id'], len(_s['days']), len(_s['dates']))
assert len(RERUN['plan']) == len(RERUN['dates']), (len(RERUN['plan']), len(RERUN['dates']))

# ---------------------------------------------------------------------------------------------------------------------
# Spring 2027 as it will really run: Tuesday and Thursday, 2:30 to 3:50 p.m. (80 minutes), 28 classes, Jan 26 to May 6,
# spring break Mar 6-14, midterm Tue Mar 30 (class 17). Seth approved this map "for now" on 2026-12-14 (he may adjust it);
# it was drawn that day as two blocks per class from the 41 MWF lesson plans above. Flex blocks: before the midterm and
# before the final (and three more in the solar-system weeks, as drawn). Only the Bridges (bridge_build.py) read it so
# far: the schedule, the lesson plans and the old homework pages above are still the MWF version.
# 2026-12-15 (Seth): the observing project stays. Groups observe something the class has not observed, and present
# their image, how they edited it, what they measured in it, and its history and the people involved; it needs
# in-class work time. So the last weeks carry project work blocks (two former flex blocks among them) and class 27 is
# the presentations (it had been drawn as an 'evidence day' on the class's own data).
#
# A class:  (blocks, src)
#   blocks  one or two (kind, title, note): kind lec talk, lab planetarium lab, sky your own telescope images (Skynet),
#           act short activity, out outside, flex flex block, test, rev review
#   src     the MWF class numbers of semester 1 (SEMESTERS[0]['days'], 1-based) whose lesson plans and homework pages it
#           draws on; 'day-…' names a daylight guide (build.py DAYLIGHT); [] means new material
def _tuth(a, n, off):
    d, out = a, []
    while len(out) < n:
        if d.weekday() in (1, 3) and d.isoformat() not in off: out.append(d)
        d += _D.timedelta(1)
    return out

TUTH = dict(id='s1', term='Spring 2027', time='2:30 p.m.', dates=_tuth(_D.date(2027, 1, 26), 28, {'2027-03-09', '2027-03-11'}),
            breaks={'2027-03-09': 'Spring break (Mar 6-14)'}, classes=[
  ([('lec', 'Welcome: how far away is everything?', 'Powers of ten and ratios'), ('sky', 'Skynet accounts and your first image requests', 'Your first telescope images, part A')], [1, 5]),
  ([('lec', 'The celestial sphere', ''), ('lab', 'Where on Earth are you?', 'Planetarium lab: latitude from the pole star')], [2, 3]),
  ([('lec', 'Races across the sky', 'The solar and the sidereal day'), ('sky', 'Your first telescope images', 'Measure Jupiter and the Moon')], [4, 5]),
  ([('lec', 'Phases of the Moon', 'Drawing day'), ('act', 'The Moon’s motion: two kinds of month', 'Planetarium, 15 minutes')], [6, 7]),
  ([('lec', 'Seasons and the Sun’s path', ''), ('out', 'Noon project: build the pinhole gnomon', 'Outside; the lunchtime rota is set')], [8, 'day-noon']),
  ([('lec', 'Eclipses', ''), ('lec', 'Precession, and your Moon images so far', '')], [9, 10]),
  ([('lec', 'The ancient distance ladder', ''), ('lab', 'How big is the Earth?', 'Planetarium lab (Eratosthenes)')], [11, 12]),
  ([('lec', 'Angles and the small-angle rule', ''), ('lab', 'The Earth’s shadow: the Moon’s size and distance', 'Planetarium lab, then your own image')], [14, 13, 15]),
  ([('sky', 'Does the Moon change size?', 'The class’s first month of Moon images'), ('lec', 'Aristarchus and the half Moon', '')], [15, 16]),
  ([('lec', 'The year, the tilt and the oval orbit', ''), ('act', 'Noon project: first look', 'Longitude from noon times; the Sun’s climb')], [17, 18, 'day-sun-climb']),
  ([('lec', 'The wanderers: Ptolemy and Copernicus', ''), ('lab', 'The wandering planets', 'Planetarium lab, with the class’s Mars and Jupiter marks')], [19, 20]),
  ([('lec', 'Venus and Galileo', 'Predict Venus in the planetarium'), ('flex', 'Flex block', 'Practice questions on the first half if not needed')], [21]),
  ([('sky', 'Your Venus images', 'Seven weeks of Venus'), ('lec', 'Kepler’s laws', '')], [22, 23]),
  ([('lab', 'Kepler’s triangulation of Mars', 'Planetarium lab'), ('act', 'Spring-break Eratosthenes: the results', '')], [24, 'day-eratosthenes']),
  ([('lec', 'Newton’s gravity and the ratio method', ''), ('flex', 'Flex block', 'Practice in pairs if not needed')], [25]),
  ([('lec', 'Kepler’s third law weighs the Sun', ''), ('rev', 'Midterm review', '')], [26, 27]),
  ([('test', 'Midterm exam', 'The full 80 minutes')], [28]),
  ([('sky', 'Weighing Jupiter with your 14 nights', ''), ('lec', 'Matter in motion', 'Observing project begins: groups form and choose something the class has not observed')], [30, 29]),
  ([('lec', 'Tides, and the Moon project’s second look', ''), ('lec', 'How big is the solar system? The astronomical unit', '')], [31, 32]),
  ([('sky', 'The astronomical unit in km from your asteroid', 'Chile and North America'), ('act', 'The whole ladder so far, in one picture', 'Observing project: groups send their image requests today')], [33]),
  ([('lec', 'A tour of the solar system', ''), ('lec', 'How the solar system formed', '')], [34, 35]),
  ([('lec', 'The terrestrial planets', ''), ('act', 'Observing project: work time', 'Check the images that have come back; ask again if needed')], [36]),
  ([('lec', 'The giant planets and their moons', ''), ('flex', 'Flex block', 'An activity on the giant planets if not needed')], [37]),
  ([('lec', 'Comets, asteroids, meteors', 'Blink the class’s asteroid frames'), ('act', 'Observing project: work time', 'Edit your image and measure something in it')], [38]),
  ([('lec', 'Other solar systems: exoplanets', 'Transit sim'), ('act', 'Observing project: work time', 'The history: who observed it first, and who was involved')], [39]),
  ([('act', 'Noon project wrap-up: tilt and latitude', ''), ('act', 'Observing project: work time', 'Put the presentation together')], ['day-sun-climb', 'day-latitude']),
  ([('act', 'Observing project presentations', 'Each group: its own image of something the class has not observed, how they edited it, what they measured in it, and its history and the people involved')], [40]),
  ([('rev', 'Review for the final', '')], [41]),
])
assert len(TUTH['classes']) == len(TUTH['dates']) == 28 and TUTH['dates'][16].isoformat() == '2027-03-30' and TUTH['dates'][-1].isoformat() == '2027-05-06'
