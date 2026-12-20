"""tools/guide/tuth_map.py: the Spring 2027 Tuesday/Thursday schedule, as far as the old MWF pages here need it.

A COPY of astro-book src/schedule.py (TUTH, the live schedule) made on 2026-12-20, so this repository builds on its own.
The old Monday/Wednesday/Friday class and homework pages (guide/course/s1-NN.html, guide/homework/s1-NN.html) use it to
say at the top that Spring 2027 meets on Tuesdays and Thursdays and which class or Bridge now uses their material.
astro-book tools/check_tuth.py fails if this copy no longer matches schedule.py; then copy the changed lines across.

  CLASSES     (class number, date, what it covers): the 28 classes
  DRAWS       {old MWF class n: [Tue/Thu classes that draw on its lesson plan]}   (TUTH's src lists)
  HW_BRIDGES  {old homework n: [Bridges that draw on it]}   (the "Drawn from" notes of astro-book pages/bridge/s1-NN.html)
"""
CLASSES = [
  (1, '2027-01-26', 'Welcome: how far away is everything?; Skynet accounts and your first image requests'),
  (2, '2027-01-28', 'The celestial sphere; Where on Earth are you?'),
  (3, '2027-02-02', 'Races across the sky; Your first telescope images'),
  (4, '2027-02-04', 'Phases of the Moon; The Moon’s motion: two kinds of month'),
  (5, '2027-02-09', 'Seasons and the Sun’s path; Noon project: build the pinhole gnomon'),
  (6, '2027-02-11', 'Eclipses; Precession; Your Moon images so far'),
  (7, '2027-02-16', 'The ancient distance ladder; How big is the Earth?'),
  (8, '2027-02-18', 'Angles and the small-angle rule; The Earth’s shadow: the Moon’s size and distance'),
  (9, '2027-02-23', 'Aristarchus and the half Moon; Does the Moon change size?'),
  (10, '2027-02-25', 'The year, the tilt and the oval orbit; Noon project: first look'),
  (11, '2027-03-02', 'The wanderers: Ptolemy and Copernicus; The wandering planets'),
  (12, '2027-03-04', 'Venus and Galileo; Flex block'),
  (13, '2027-03-16', 'Kepler’s laws; Your Venus images'),
  (14, '2027-03-18', 'Kepler’s triangulation of Mars; Spring-break Eratosthenes: the results'),
  (15, '2027-03-23', 'Newton’s gravity and the ratio method; Flex block'),
  (16, '2027-03-25', 'Kepler’s third law weighs the Sun; Midterm review'),
  (17, '2027-03-30', 'Midterm exam'),
  (18, '2027-04-01', 'Matter in motion; Weighing Jupiter with your 14 nights'),
  (19, '2027-04-06', 'Tides; How big is the solar system? The astronomical unit; The Moon project’s second look'),
  (20, '2027-04-08', 'The whole ladder so far, in one picture; The astronomical unit in km from your asteroid'),
  (21, '2027-04-13', 'A tour of the solar system; How the solar system formed'),
  (22, '2027-04-15', 'The terrestrial planets; Observing project: work time'),
  (23, '2027-04-20', 'The giant planets and their moons; Flex block'),
  (24, '2027-04-22', 'Comets, asteroids, meteors; Observing project: work time'),
  (25, '2027-04-27', 'Other solar systems: exoplanets; Observing project: work time'),
  (26, '2027-04-29', 'Noon project wrap-up: tilt and latitude; Observing project: work time'),
  (27, '2027-05-04', 'Observing project presentations'),
  (28, '2027-05-06', 'Review for the final'),
]
DRAWS = {1: [1], 2: [2], 3: [2], 4: [3], 5: [1, 3], 6: [4], 7: [4], 8: [5], 9: [6], 10: [6], 11: [7], 12: [7], 13: [8], 14: [8], 15: [8, 9], 16: [9], 17: [10], 18: [10], 19: [11], 20: [11], 21: [12], 22: [13], 23: [13], 24: [14], 25: [15], 26: [16], 27: [16], 28: [17], 29: [18], 30: [18], 31: [19], 32: [19], 33: [20], 34: [21], 35: [21], 36: [22], 37: [23], 38: [24], 39: [25], 40: [27], 41: [28]}
HW_BRIDGES = {1: [1], 2: [2], 3: [2], 4: [1, 2, 3], 5: [2, 3], 6: [3, 4], 7: [4], 8: [5], 9: [5, 6], 10: [6], 11: [6, 7], 12: [7], 13: [7, 8], 14: [8], 15: [8, 9], 16: [9], 17: [9, 10], 18: [10], 19: [10, 11], 20: [11], 21: [11, 12], 22: [12, 13], 23: [13], 24: [14], 25: [15], 26: [15, 16], 27: [16], 28: [17], 29: [17, 18], 30: [18], 31: [18, 19], 32: [19], 33: [20], 34: [20, 21], 35: [21], 36: [22], 37: [23], 38: [24], 39: [25], 40: [27]}
