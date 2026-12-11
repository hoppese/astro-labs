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

Dates come from the calendars (verified 2026-11-28 against earlham.edu): Spring 2027 classes Jan 25 - May 7, spring
break Mar 6-14, Earlham Day Apr 21 (the web page says Apr 14: to confirm); Fall 2027 classes Aug 25 - Dec 10, EPIC EXPO
Oct 8 (tentative), early-semester break Oct 14-17, Thanksgiving Nov 20-28.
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
       breaks={'2027-03-08': 'Spring break (Mar 6-14)', '2027-04-21': 'Earlham Day (no class; date to confirm: the calendar page says Apr 14)'},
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
    ('L', 'The wanderers: planets in the sky, Ptolemy and Copernicus', ['2.3', '2.4'], ['Planets'], [], 'Retrograde motion. Telescope: request Jupiter twice a night for 14 nights (used in class 30)'),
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
    ('L', 'The terrestrial planets', ['9.1-9.5', '10.1-10.6'], ['Planets'], ['new:skynet-moon-color'], 'Telescope: combine your red, green and blue Moon images; the colors show different rock'),
    ('L', 'The giant planets and their moons', ['11.1-11.3', '12.1-12.5'], ['Planets'], ['new:skynet-planet-color'], 'Telescope: your Jupiter in color'),
    ('L', 'Comets, asteroids, meteors', ['13.1-13.4', '14.1-14.2'], [], [], 'No deck yet. Blink the class’s asteroid frames to see it move. Project groups check that their images have come back'),
    ('L', 'Other solar systems: exoplanets', ['21.4-21.6'], [], [], 'No deck yet; the exoplanet-transit sim'),
    ('P', 'Observing project presentations', [], [], ['new:skynet-observing-project'], 'Each group shows its own images of one kind of object, one measurement from them, and the history of how that kind of object was first understood'),
    ('R', 'Review for the final', [], ['Reviews'], [], ''),
  ]),
  dict(id='s2', name='Semester 2: Stars, galaxies and the universe', term='Fall 2027',
       dates=_mwf(_D.date(2027, 8, 25), _D.date(2027, 12, 10), {'2027-10-08', '2027-10-15', '2027-11-22', '2027-11-24', '2027-11-26'}),
       breaks={'2027-10-08': 'EPIC EXPO day (no class; tentative)', '2027-10-15': 'Early-semester break (Oct 14-17)', '2027-11-22': 'Thanksgiving break (Nov 20-28)'},
       final='Final exam in exam week (Dec 13, 15 or 16)',
       blurb='What light tells us, and the rest of the distance ladder: the Sun, the distances, sizes and masses of stars, '
             'how stars live and die, relativity and black holes, galaxies, and the expanding universe.',
       days=[
    ('L', 'Welcome back: everything we know about the stars comes in as light', ['5.1'], ['Light'], [], 'Telescope: accounts for new students; everyone requests a bright star cluster through blue and visual filters (used in class 6)'),
    ('L', 'Light as a wave: the electromagnetic spectrum', ['5.1-5.2'], ['Light', 'ScientificNotation'], [], ''),
    ('A', 'Lab: The speed of light from Io, and the aberration of starlight', ['5.1'], [], ['romer', 'aberration'], 'Uses the AU from semester 1'),
    ('L', 'Blackbodies: color and temperature (Wien)', ['5.2', '17.2'], ['Blackbodies'], [], 'blackbody-spectrum sim'),
    ('L', 'Blackbodies: luminosity (Stefan-Boltzmann) and photons', ['5.2', '17.2'], ['Blackbodies'], [], ''),
    ('A', 'Lab: The colors of the stars and their temperatures, in your own images', ['17.2'], [], ['star-colors', 'new:skynet-star-colors'], 'Telescope: measure the same stars through two filters; the planetarium lab is the practice run'),
    ('L', 'Spectroscopy: atoms and spectral lines', ['5.3-5.5'], ['Spectroscopy'], [], 'atomic-spectra sim'),
    ('L', 'The Doppler effect, and telescopes', ['5.6', '6.1-6.5'], ['Spectroscopy', 'FamousTelescopes'], [], 'Cut most of the telescopes lecture (Ideas.txt)'),
    ('A', 'Lab: Star spectra: sorting the stars', ['17.3', '17.4'], [], ['star-spectra'], ''),
    ('Q', 'Quiz 1. Then: telescopes old and new', ['6.1-6.5'], ['FamousTelescopes'], [], 'Quiz 1: light, blackbodies, spectra. Telescope: teams request two open clusters and one globular through two filters (used in classes 20 and 28)'),
    ('L', 'The Sun’s surface', ['15.1-15.3'], ['SolarSurface'], [], ''),
    ('L', 'Inside the Sun: pressure and balance', ['16.1-16.2'], ['SolarInterior', 'Gases'], [], ''),
    ('L', 'What powers the Sun: fusion and neutrinos', ['16.1', '16.3-16.4'], ['SolarInterior', 'Neutrinos'], [], ''),
    ('L', 'How far are the stars? Parallax', ['19.1-19.2'], ['Parallax', 'ParallaxActivity'], [], ''),
    ('A', 'Lab, part 1: Parallax in the field (the outdoor Parallax Lab)', ['19.2'], [], ['parallax'], 'Outdoors: have a rain date'),
    ('A', 'Lab, part 2: Parallax of real stars: the planetarium and Skynet’s Alpha Centauri images', ['19.2'], [], ['parallax', 'proxima-parallax', 'barnard-parallax', 'new:skynet-alpha-cen'], 'Telescope: archive images (this one cannot be taken fresh)'),
    ('L', 'Brightness: magnitudes, luminosity and the inverse square law', ['17.1', '19.3'], ['Distance'], [], 'inverse-square-brightness sim'),
    ('L', 'The H-R diagram (Annie Jump Cannon)', ['17.3', '18.4'], ['HRDiagram'], [], ''),
    ('L', 'How big are the stars? The Sun, Sirius and Betelgeuse', ['18.3'], ['SunSiriusBetelgeuse'], [], ''),
    ('A', 'Lab: Build the H-R diagram, from the catalog and from your own cluster', ['18.3-18.4'], [], ['hr-diagram', 'new:skynet-cluster-hr'], 'Telescope: brightness against color for your cluster'),
    ('R', 'Midterm review', [], ['Reviews'], [], ''),
    ('T', 'Midterm exam', [], [], [], 'Light, the Sun, distances, brightness, the H-R diagram'),
    ('L', 'Binary stars and the masses of stars', ['18.2'], ['BinarySystems'], [], 'Telescope: request a nebula in color for the dark-Moon week of Oct 29 (used in classes 29 and 30)'),
    ('A', 'Lab: Weighing stars: an eclipsing and a spectroscopic binary', ['18.2'], [], ['binaries'], 'Algol’s eclipses and Spica’s doubled lines'),
    ('L', 'Star birth: protostars', ['20.1-20.3', '21.1-21.2'], ['Protostars'], [], 'Telescope: the class requests the globular cluster NGC 1261 once an hour for 7 days (used in class 31)'),
    ('L', 'Life on the main sequence; red dwarfs', ['22.1'], ['MainSequence', 'RedDwarfs'], [], ''),
    ('L', 'Star clusters and their ages', ['22.2-22.3'], ['Clusters'], [], ''),
    ('A', 'Lab: Cluster ages: main-sequence fitting and the turnoff in your own clusters', ['22.2-22.3'], [], ['clusters', 'new:skynet-cluster-ages'], 'Telescope: your two open clusters and the globular. The Hyades, the Pleiades and Praesepe (Gaia members) are the practice run'),
    ('L', 'Stellar evolution: giants and white dwarfs', ['22.1-22.4'], ['Stellar Evolution'], [], 'Telescope: your star-birth nebula images'),
    ('L', 'Stellar evolution: supernovae, neutron stars and pulsars', ['23.1-23.5'], ['Stellar Evolution', 'NeutronStars'], [], 'Telescope: your star-death nebula images; a pulsar heard with the Green Bank radio telescope'),
    ('A', 'Lab: Standard candles: your RR Lyrae stars, then Cepheids', ['19.3'], [], ['cepheid-distance', 'rr-lyrae', 'cepheid-calibrate', 'new:skynet-rr-lyrae'], 'Telescope: light curves from the class’s 7 days of images give the cluster’s distance. Cepheids from archive images; make-the-law-yourself is Advanced'),
    ('Q', 'Quiz 2. Then: the project', [], ['Projects'], [], 'Quiz 2: binaries, stellar lives, standard candles. Telescope: request spiral galaxies, and Green Bank radio spectra along the Milky Way (used in classes 37 and 38)'),
    ('L', 'Special relativity', ['24.1'], ['SpecialRelativity'], [], 'OpenStax barely covers it'),
    ('L', 'General relativity', ['24.1-24.4'], ['GeneralRelativity'], [], ''),
    ('L', 'Black holes and gravitational waves', ['24.5-24.7'], ['BlackHoles'], [], ''),
    ('A', 'Lab: Supernovae as standard candles', ['26.5'], [], ['sn-ia', 'sn-types', 'new:skynet-supernova'], 'Telescope: archive images of a Type Ia supernova as it fades'),
    ('Q', 'Quiz 3. Then: the Milky Way', ['25.1-25.2'], ['MilkyWay'], ['new:skynet-milky-way-rotation'], 'Quiz 3: relativity, black holes, supernovae. Telescope: your radio spectra give the Milky Way’s rotation'),
    ('L', 'Galaxies and dark matter', ['26.1-26.4'], ['Galaxies'], ['new:skynet-galaxy-mass'], 'Telescope: your spiral galaxies; the Milky Way’s mass from its rotation, and Andromeda’s from the radio archive'),
    ('A', 'Lab: The Hubble law', ['26.5', '29.1'], [], ['hubble'], 'Redshifts measured in the spectrograph'),
    ('L', 'Cosmology: the Big Bang, the CMB, dark energy', ['29.1-29.5'], ['Cosmology'], [], ''),
    ('P', 'Project presentations', [], [], [], ''),
    ('P', 'Project presentations; looking back', [], [], [], ''),
  ]),
]
for _s in SEMESTERS:
    assert len(_s['days']) == len(_s['dates']), (_s['id'], len(_s['days']), len(_s['dates']))
