"""PHYS 115 book: the chapters of both semesters. FROZEN COPY: the book moved on 2026-12-15 to the course site's own
repository, astro-book (src/book_data.py is the live list there). Here it only names the chapters for the old class and
homework pages and for the pointer pages guide/book/<id>.html, which send readers to the book's new address.

A chapter:
  id      the page name (guide/book/<id>.html) and its source, tools/guide/book/<id>.html when written
  sem     's1' or 's2' (course_data.SEMESTERS)
  title   the chapter title
  days    the class numbers (1-based, as in the schedule) the chapter goes with: their labs, kickoffs and
          homework are listed on the chapter page, and each class page links back to the chapter
  sims    astro-labs sims (folder names) that go with it
  os      OpenStax Astronomy 2e sections to read alongside (linked, not copied)
  lede    one or two sentences: the chapter's question
Chapters without a source page are built as outlines (their question, classes, labs, sims and reading).
"""

CHAPTERS = [
  # ---------------------------------------------------------------- semester 1
  dict(id='scale', sem='s1', title='How far away is everything?', days=[1, 5], sims=['cosmic-distance-ladder'], os=['1.1-1.7', 'App. C'],
       lede='The sizes and distances in astronomy run over more powers of ten than anything else in science. Powers of ten and ratios are the tools to handle them.'),
  dict(id='sky', sem='s1', title='The sky and the celestial sphere', days=[2, 3, 4], sims=['celestial-sphere'], os=['2.1', '4.1', '4.3'],
       lede='The whole sky turns around us once a day. Where its pole stands tells you your latitude, and the Sun and the stars do not keep quite the same time.'),
  dict(id='moon', sem='s1', title='The Moon: phases and motion', days=[6, 7], sims=['moon-phases'], os=['4.5'],
       lede='Why the Moon changes shape, why it rises later every night, and why it always shows us the same face.'),
  dict(id='seasons', sem='s1', title='Seasons and the year', days=[8, 17, 18], sims=['seasons'], os=['4.2', '4.3'],
       lede='The tilt of the Earth’s axis, not its distance from the Sun, makes the seasons. The Sun’s path through the year shows the tilt and the Earth’s slightly oval orbit.'),
  dict(id='eclipses', sem='s1', title='Eclipses', days=[9], sims=['eclipses'], os=['4.7'],
       lede='Why we do not get an eclipse every month, and what the Earth’s shadow on the Moon tells us.'),
  dict(id='precession', sem='s1', title='The wandering pole', days=[10], sims=[], os=['2.2'],
       lede='The Earth’s axis slowly sweeps round a circle, so the pole star and the dates of the seasons drift over the centuries.'),
  dict(id='earth-moon', sem='s1', title='Measuring the Earth and the Moon', days=[11, 12, 13], sims=[], os=['2.2', '4.7'],
       lede='With shadows, a calendar and an eclipse, Greek astronomers found the size of the Earth and then of the Moon.'),
  dict(id='angles', sem='s1', title='Angles and parallax', days=[14, 15], sims=['stellar-parallax'], os=['19.2'],
       lede='How big something looks and how far away it is are tied together by one rule. Two observers looking at the same object find its distance.'),
  dict(id='sun-distance', sem='s1', title='How far and how big is the Sun?', days=[16], sims=[], os=['2.2'],
       lede='Aristarchus’s half Moon: the first attempt to measure the distance to the Sun, and why it is so hard.'),
  dict(id='wanderers', sem='s1', title='The wanderers: planets in the sky', days=[19, 20], sims=['retrograde-motion'], os=['2.3', '2.4'],
       lede='The planets drift through the zodiac and sometimes loop backward. Two pictures of the solar system explain the loops: one with the Earth at the center, one with the Sun.'),
  dict(id='copernicus', sem='s1', title='Copernicus, Galileo and the phases of Venus', days=[21, 22], sims=['planetary-configurations'], os=['2.4', '3.1'],
       lede='How far Venus and Mercury stray from the Sun gives the sizes of their orbits, and Venus’s phases decided between the two pictures.'),
  dict(id='kepler', sem='s1', title='Kepler’s laws', days=[23, 24], sims=['keplers-laws'], os=['3.1'],
       lede='Kepler found the shape of Mars’s orbit by triangulation: an ellipse, swept at a rate set by the law of areas.'),
  dict(id='gravity', sem='s1', title='Newton’s gravity and orbits', days=[25, 26, 30], sims=[], os=['3.2', '3.3', '3.6'],
       lede='One law of gravity explains falling apples and orbiting moons, and Kepler’s third law becomes a way to weigh the Sun and the planets.'),
  dict(id='motion', sem='s1', title='Matter in motion', days=[29], sims=[], os=['3.2', '3.4'],
       lede='Momentum, energy and angular momentum: the quantities that stay the same while everything else changes.'),
  dict(id='tides', sem='s1', title='Tides', days=[31], sims=['tides'], os=['4.6'],
       lede='Why there are two high tides a day, and why the Moon matters more than the much heavier Sun.'),
  dict(id='au', sem='s1', title='How big is the solar system? The astronomical unit', days=[32, 33], sims=[], os=['3.6', '19.1'],
       lede='Kepler gave the shape of the solar system; its size in kilometers took transits of Venus and, now, radar.'),
  dict(id='solar-system', sem='s1', title='A tour of the solar system, and how it formed', days=[34, 35], sims=[], os=['7.1-7.2', '7.4', '14.3-14.4'],
       lede='Rocky planets near the Sun, giants farther out, and the leftovers: a pattern that tells how the system formed.'),
  dict(id='planets', sem='s1', title='The planets', days=[36, 37], sims=[], os=['9.1-9.5', '10.1-10.6', '11.1-11.3', '12.1-12.5'],
       lede='The terrestrial planets, the giants and their moons.'),
  dict(id='small-bodies', sem='s1', title='Comets, asteroids and meteors', days=[38], sims=[], os=['13.1-13.4', '14.1-14.2'],
       lede='The small bodies of the solar system, and what they keep from its beginning.'),
  dict(id='exoplanets', sem='s1', title='Other solar systems', days=[39], sims=['exoplanet-transit', 'radial-velocity'], os=['21.4-21.6'],
       lede='How we find planets around other stars: the dip in starlight and the wobble of the star.'),
  # ---------------------------------------------------------------- semester 2
  dict(id='light', sem='s2', title='Light', days=[1, 2, 3], sims=[], os=['5.1-5.2'],
       lede='Almost everything we know about the stars comes in as light. How fast it travels, and what kind of wave it is.'),
  dict(id='blackbodies', sem='s2', title='Color and temperature: blackbodies', days=[4, 5, 6], sims=['blackbody-spectrum'], os=['5.2', '17.2'],
       lede='A hot object’s color gives its temperature, and its temperature and size give how much light it pours out.'),
  dict(id='spectra', sem='s2', title='Spectra and the Doppler effect', days=[7, 9], sims=['atomic-spectra'], os=['5.3-5.6', '17.3-17.4'],
       lede='The dark and bright lines in a spectrum say what a star is made of, how hot it is, and how fast it is moving toward or away from us.'),
  dict(id='telescopes', sem='s2', title='Telescopes', days=[8], sims=['telescopes'], os=['6.1-6.5'],
       lede='A telescope collects light and sharpens detail; the size of its mirror sets how well it does both.'),
  dict(id='sun', sem='s2', title='The Sun', days=[10, 11, 12], sims=[], os=['15.1-15.3', '16.1-16.4'],
       lede='The star we can see up close: its surface, the balance that holds it up, and the fusion that powers it.'),
  dict(id='star-distances', sem='s2', title='How far are the stars?', days=[13, 14, 15], sims=['stellar-parallax'], os=['19.1-19.2'],
       lede='Parallax, from the backyard to the planetarium, and the parsec.'),
  dict(id='brightness', sem='s2', title='Brightness and luminosity', days=[16], sims=['inverse-square-brightness'], os=['17.1', '19.3'],
       lede='How bright a star looks depends on how much light it gives out and how far away it is: the inverse square law.'),
  dict(id='hr', sem='s2', title='The H-R diagram and the sizes of stars', days=[17, 18, 19], sims=['hr-diagram', 'hr-diagram-full'], os=['17.3', '18.3-18.4'],
       lede='Plot the stars by temperature and luminosity and they fall into groups; their positions give their sizes.'),
  dict(id='binaries', sem='s2', title='Binary stars and the masses of stars', days=[22, 23], sims=['eclipsing-binary', 'spectroscopic-binary'], os=['18.2'],
       lede='Two stars orbiting each other can be weighed with Kepler’s third law.'),
  dict(id='star-birth', sem='s2', title='How stars are born and live', days=[24, 25], sims=[], os=['20.1-20.3', '21.1-21.2', '22.1'],
       lede='From a collapsing cloud to a long, steady life on the main sequence.'),
  dict(id='clusters', sem='s2', title='Star clusters and their ages', days=[26, 27], sims=['hr-diagram-cluster'], os=['22.2-22.3'],
       lede='Stars born together age together, and the turnoff of a cluster’s H-R diagram is its clock.'),
  dict(id='star-death', sem='s2', title='How stars die', days=[28, 29], sims=['hr-diagram-evolution'], os=['22.1-22.4', '23.1-23.5'],
       lede='Giants, white dwarfs, supernovae, neutron stars and pulsars.'),
  dict(id='candles', sem='s2', title='Standard candles', days=[30, 35], sims=['cosmic-distance-ladder'], os=['19.3', '26.5'],
       lede='Stars and explosions whose luminosity we know become distance markers far beyond parallax.'),
  dict(id='relativity', sem='s2', title='Relativity', days=[32, 33], sims=[], os=['24.1-24.4'],
       lede='Light’s speed is the same for everyone, and mass bends space and time.'),
  dict(id='black-holes', sem='s2', title='Black holes and gravitational waves', days=[34], sims=[], os=['24.5-24.7'],
       lede='Where gravity wins completely, and the ripples it sends out.'),
  dict(id='milky-way', sem='s2', title='The Milky Way and other galaxies', days=[36, 37], sims=['galaxy-rotation'], os=['25.1-25.2', '26.1-26.4'],
       lede='Our galaxy, its neighbors, and the dark matter their rotation reveals.'),
  dict(id='universe', sem='s2', title='The expanding universe', days=[38, 39], sims=['hubble-law'], os=['26.5', '29.1-29.5'],
       lede='The farther a galaxy, the faster it recedes: the Hubble law, the Big Bang and the cosmic background.'),
]

# astro-labs sims (folder: title), for the chapter pages
SIMS = {
  'moon-phases': 'Moon Phases', 'seasons': 'Seasons', 'eclipses': 'Eclipses', 'celestial-sphere': 'Celestial Sphere',
  'retrograde-motion': 'Retrograde Motion', 'planetary-configurations': 'Planetary Configurations', 'keplers-laws': 'Kepler’s Laws',
  'tides': 'Tides', 'exoplanet-transit': 'Exoplanet Transit', 'radial-velocity': 'Radial Velocity', 'blackbody-spectrum': 'Blackbody Spectrum',
  'atomic-spectra': 'Atomic Spectra', 'telescopes': 'Telescopes', 'stellar-parallax': 'Stellar Parallax',
  'inverse-square-brightness': 'Inverse-Square Brightness', 'hr-diagram': 'H-R Diagram', 'hr-diagram-full': 'H-R Diagram: spectral classes',
  'hr-diagram-cluster': 'H-R Diagram of a cluster', 'hr-diagram-evolution': 'Stellar evolution on the H-R diagram',
  'eclipsing-binary': 'Eclipsing Binary', 'spectroscopic-binary': 'Spectroscopic Binary', 'galaxy-rotation': 'Galaxy Rotation',
  'hubble-law': 'Hubble’s Law', 'cosmic-distance-ladder': 'Cosmic Distance Ladder',
}
