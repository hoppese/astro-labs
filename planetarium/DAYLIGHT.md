# Daylight astronomy: instructor key

Answers and expected values for the seven daylight guides (`tools/guide/src/day-*.html`, built to `guide/day-*.html`).
The guides are public and give no values; everything students measure or work out is here. Like `LABS.md`, this file is
for the instructor only.

**How the numbers were computed (2026-12-13).** A Node script run against the planetarium's vendored astronomy-engine
(`vendor/astronomy.js`, loaded through `tools/check-env.mjs`, the same file the page loads), not recalled. Observer:
Richmond, Indiana, 39.83° N, 84.89° W, 300 m. Local apparent noon = the Sun's upper transit (`SearchHourAngle`, hour
angle 0); altitude from `Horizon` with the topocentric, of-date Sun, without and with standard refraction; equation of
time = mean noon at 84.89° W (17:39:34 UTC) minus apparent noon (positive = Sun ahead of the clock); the Sun's diameter =
2 asin(695,700 km / distance). Clocks: EST (UTC−5) to Sun 14 March 2027 2:00 am, then EDT (UTC−4); in Fall 2027 EDT to
7 November. The spot on the board: a hole *h* above a level board, spot at *r* = *h* / tan(refracted altitude). The
script is kept at `/private/tmp/…/scratchpad/daylabs/daylight.mjs` (temporary; ask to have it added to `tools/` if it
should live in the repo). Spot-check: the 2027 June-solstice noon altitude, 73° 36′ 24″, matches the obliquity lab's
2026 value in LABS.md (73° 36′ 25″).

Two facts that shape every plan: **class (2:30 to 3:20 pm) is always after local noon** (about 1 h 36 min after
in February, 43 min after just after 14 March, 54 min after in early May), and **no single standard clock time falls
inside class all term** (2:30 pm EDT is 1:30 pm EST).

---

## 1. Local apparent noon in Richmond, Spring 2027 class days (and Saturday 20 March)

| Date | Local noon (clock) | Noon altitude (no refraction) | with refraction | Declination | Equation of time | Sun’s diameter |
|---|---|---|---|---|---|---|
| Mon 25 Jan 2027 | 12:51:51 EST | 31° 16′ 48″ | 31° 18′ 28″ | −18.89° | −12 min 18 s | 32.48′ |
| Wed 27 Jan 2027 | 12:52:16 EST | 31° 47′ 17″ | 31° 48′ 55″ | −18.38° | −12 min 43 s | 32.47′ |
| Fri 29 Jan 2027 | 12:52:38 EST | 32° 19′ 06″ | 32° 20′ 42″ | −17.85° | −13 min 05 s | 32.46′ |
| Mon 1 Feb 2027 | 12:53:06 EST | 33° 09′ 13″ | 33° 10′ 46″ | −17.02° | −13 min 33 s | 32.45′ |
| Wed 3 Feb 2027 | 12:53:20 EST | 33° 44′ 08″ | 33° 45′ 39″ | −16.43° | −13 min 47 s | 32.44′ |
| Fri 5 Feb 2027 | 12:53:31 EST | 34° 20′ 12″ | 34° 21′ 41″ | −15.83° | −13 min 58 s | 32.43′ |
| Mon 8 Feb 2027 | 12:53:42 EST | 35° 16′ 19″ | 35° 17′ 45″ | −14.90° | −14 min 08 s | 32.41′ |
| Wed 10 Feb 2027 | 12:53:45 EST | 35° 54′ 59″ | 35° 56′ 23″ | −14.25° | −14 min 12 s | 32.40′ |
| Fri 12 Feb 2027 | 12:53:45 EST | 36° 34′ 37″ | 36° 35′ 58″ | −13.59° | −14 min 11 s | 32.39′ |
| Mon 15 Feb 2027 | 12:53:39 EST | 37° 35′ 41″ | 37° 37′ 00″ | −12.58° | −14 min 06 s | 32.37′ |
| Wed 17 Feb 2027 | 12:53:31 EST | 38° 17′ 25″ | 38° 18′ 42″ | −11.88° | −13 min 58 s | 32.36′ |
| Fri 19 Feb 2027 | 12:53:21 EST | 38° 59′ 54″ | 39° 01′ 08″ | −11.17° | −13 min 47 s | 32.35′ |
| Mon 22 Feb 2027 | 12:53:00 EST | 40° 04′ 54″ | 40° 06′ 06″ | −10.09° | −13 min 27 s | 32.33′ |
| Wed 24 Feb 2027 | 12:52:43 EST | 40° 49′ 01″ | 40° 50′ 11″ | −9.35° | −13 min 10 s | 32.31′ |
| Fri 26 Feb 2027 | 12:52:24 EST | 41° 33′ 42″ | 41° 34′ 51″ | −8.61° | −12 min 51 s | 32.29′ |
| Mon 1 Mar 2027 | 12:51:51 EST | 42° 41′ 41″ | 42° 42′ 47″ | −7.48° | −12 min 18 s | 32.27′ |
| Wed 3 Mar 2027 | 12:51:27 EST | 43° 27′ 34″ | 43° 28′ 38″ | −6.71° | −11 min 54 s | 32.25′ |
| Fri 5 Mar 2027 | 12:51:01 EST | 44° 13′ 49″ | 44° 14′ 52″ | −5.94° | −11 min 27 s | 32.24′ |
| Mon 15 Mar 2027 | 13:48:27 EDT | 48° 08′ 57″ | 48° 09′ 51″ | −2.02° | −8 min 54 s | 32.15′ |
| Wed 17 Mar 2027 | 13:47:53 EDT | 48° 56′ 22″ | 48° 57′ 15″ | −1.23° | −8 min 20 s | 32.14′ |
| Fri 19 Mar 2027 | 13:47:18 EDT | 49° 43′ 48″ | 49° 44′ 40″ | −0.44° | −7 min 45 s | 32.12′ |
| Sat 20 Mar 2027 | 13:47:01 EDT | 50° 07′ 31″ | 50° 08′ 22″ | −0.04° | −7 min 27 s | 32.11′ |
| Mon 22 Mar 2027 | 13:46:25 EDT | 50° 54′ 53″ | 50° 55′ 43″ | 0.74° | −6 min 52 s | 32.09′ |
| Wed 24 Mar 2027 | 13:45:49 EDT | 51° 42′ 10″ | 51° 42′ 58″ | 1.53° | −6 min 15 s | 32.07′ |
| Fri 26 Mar 2027 | 13:45:12 EDT | 52° 29′ 18″ | 52° 30′ 04″ | 2.32° | −5 min 39 s | 32.06′ |
| Mon 29 Mar 2027 | 13:44:18 EDT | 53° 39′ 37″ | 53° 40′ 22″ | 3.49° | −4 min 45 s | 32.03′ |
| Wed 31 Mar 2027 | 13:43:42 EDT | 54° 26′ 12″ | 54° 26′ 56″ | 4.27° | −4 min 09 s | 32.01′ |
| Fri 2 Apr 2027 | 13:43:07 EDT | 55° 12′ 28″ | 55° 13′ 11″ | 5.04° | −3 min 33 s | 31.99′ |
| Mon 5 Apr 2027 | 13:42:14 EDT | 56° 21′ 12″ | 56° 21′ 53″ | 6.18° | −2 min 41 s | 31.96′ |
| Wed 7 Apr 2027 | 13:41:41 EDT | 57° 06′ 30″ | 57° 07′ 09″ | 6.94° | −2 min 08 s | 31.94′ |
| Fri 9 Apr 2027 | 13:41:08 EDT | 57° 51′ 19″ | 57° 51′ 57″ | 7.69° | −1 min 35 s | 31.93′ |
| Mon 12 Apr 2027 | 13:40:20 EDT | 58° 57′ 34″ | 58° 58′ 10″ | 8.79° | −0 min 47 s | 31.90′ |
| Wed 14 Apr 2027 | 13:39:50 EDT | 59° 40′ 59″ | 59° 41′ 35″ | 9.51° | −0 min 17 s | 31.88′ |
| Fri 16 Apr 2027 | 13:39:21 EDT | 60° 23′ 47″ | 60° 24′ 21″ | 10.23° | +0 min 12 s | 31.86′ |
| Mon 19 Apr 2027 | 13:38:41 EDT | 61° 26′ 40″ | 61° 27′ 13″ | 11.27° | +0 min 52 s | 31.84′ |
| Fri 23 Apr 2027 | 13:37:52 EDT | 62° 47′ 54″ | 62° 48′ 25″ | 12.63° | +1 min 41 s | 31.80′ |
| Mon 26 Apr 2027 | 13:37:21 EDT | 63° 46′ 40″ | 63° 47′ 10″ | 13.61° | +2 min 12 s | 31.78′ |
| Wed 28 Apr 2027 | 13:37:03 EDT | 64° 24′ 45″ | 64° 25′ 14″ | 14.24° | +2 min 31 s | 31.76′ |
| Fri 30 Apr 2027 | 13:36:46 EDT | 65° 01′ 53″ | 65° 02′ 22″ | 14.86° | +2 min 47 s | 31.74′ |
| Mon 3 May 2027 | 13:36:26 EDT | 65° 55′ 46″ | 65° 56′ 13″ | 15.76° | +3 min 07 s | 31.72′ |
| Wed 5 May 2027 | 13:36:15 EDT | 66° 30′ 23″ | 66° 30′ 49″ | 16.34° | +3 min 18 s | 31.70′ |
| Fri 7 May 2027 | 13:36:07 EDT | 67° 03′ 55″ | 67° 04′ 20″ | 16.90° | +3 min 26 s | 31.69′ |

March equinox 2027: **Sat 20 March, 20:24 UTC (4:24 pm EDT)**. Declination at noon: Wed 17 Mar −1.23°, Fri 19 Mar
−0.44°, Sat 20 Mar −0.04°, Mon 22 Mar +0.74°; it changes by **0.395° a day**. So a student who takes δ = 0 on Friday 19
March gets a latitude 0.44° too high (49 km); on Monday 22 March 0.74° too low. The guides tell them to read δ from the
planetarium, which removes this.

Perihelion: 3 January 2027, 02:08 UTC, 0.98333 AU.

## 2. Other dates (Fall 2027 rerun, solstices, turning points of the equation of time)

| Date | Local noon (clock) | Noon altitude (no refraction) | Declination | Equation of time | Sun’s diameter |
|---|---|---|---|---|---|
| Sun 3 Jan 2027 | 12:44:02 EST | 27° 22′ 35″ | −22.79° | −4 min 29 s | 32.52′ |
| Thu 11 Feb 2027 | 12:53:45 EST | 36° 14′ 41″ | −13.93° | −14 min 12 s | 32.40′ |
| Thu 15 Apr 2027 | 13:39:36 EDT | 60° 02′ 28″ | 9.87° | −0 min 02 s | 31.87′ |
| Fri 14 May 2027 | 13:35:55 EDT | 68° 52′ 07″ | 18.70° | +3 min 38 s | 31.64′ |
| Mon 21 Jun 2027 | 13:41:22 EDT | 73° 36′ 24″ | 23.44° | −1 min 49 s | 31.47′ |
| Mon 5 Jul 2027 | 13:44:11 EDT | 72° 55′ 22″ | 22.75° | −4 min 38 s | 31.45′ |
| Wed 25 Aug 2027 | 13:41:39 EDT | 60° 49′ 14″ | 10.65° | −2 min 05 s | 31.63′ |
| Wed 1 Sep 2027 | 13:39:33 EDT | 58° 20′ 13″ | 8.17° | −0 min 00 s | 31.68′ |
| Wed 22 Sep 2027 | 13:32:15 EDT | 50° 22′ 15″ | 0.20° | +7 min 18 s | 31.86′ |
| Fri 24 Sep 2027 | 13:31:33 EDT | 49° 35′ 33″ | −0.58° | +7 min 60 s | 31.87′ |
| Fri 15 Oct 2027 | 13:25:19 EDT | 41° 32′ 59″ | −8.62° | +14 min 14 s | 32.07′ |
| Wed 3 Nov 2027 | 13:23:07 EDT | 35° 01′ 21″ | −15.15° | +16 min 27 s | 32.23′ |
| Mon 8 Nov 2027 | 12:23:17 EST | 33° 31′ 14″ | −16.65° | +16 min 16 s | 32.27′ |
| Fri 10 Dec 2027 | 12:32:19 EST | 27° 14′ 07″ | −22.93° | +7 min 14 s | 32.47′ |
| Wed 22 Dec 2027 | 12:38:06 EST | 26° 43′ 57″ | −23.44° | +1 min 27 s | 32.50′ |

Fall 2027 (classes 25 Aug to 10 Dec): the noon altitude falls from 60.8° to 27.2°; the September equinox is Thu 23
September 2027 at 06:01 UTC (so the nearest class days are Wed 22 and Fri 24 Sep). On 10 December the Sun is within
0.5° of its lowest (26.7° on 22 December): the fall run sees the bottom of the curve nearly directly.

## 3. The class period against noon, and the Sun during class

| Date | noon | 2:30 pm is noon + | Sun at 2:30 alt / az | Sun at 3:20 alt / az |
|---|---|---|---|---|
| Mon 25 Jan 2027 | 12:51 EST | 98 min | 27.0° / 206.2° | 21.9° / 217.9° |
| Wed 17 Feb 2027 | 12:53 EST | 96 min | 33.7° / 208.7° | 28.1° / 221.5° |
| Fri 5 Mar 2027 | 12:51 EST | 99 min | 38.9° / 212.3° | 32.8° / 225.8° |
| Mon 15 Mar 2027 | 13:48 EDT | 42 min | 47.1° / 195.3° | 43.2° / 212.2° |
| Fri 19 Mar 2027 | 13:47 EDT | 43 min | 48.6° / 196.3° | 44.5° / 213.5° |
| Mon 22 Mar 2027 | 13:46 EDT | 44 min | 49.7° / 197.0° | 45.5° / 214.5° |
| Wed 14 Apr 2027 | 13:39 EDT | 50 min | 57.7° / 203.6° | 52.4° / 223.2° |
| Fri 7 May 2027 | 13:36 EDT | 54 min | 64.3° / 210.9° | 57.9° / 232.0° |

## 4. The pinhole board (hole 30 cm above the board): where the spot falls

x is east, y north of the foot. "Spot across" and "spot long": the image of the Sun (0.53° × slant distance) plus a 3 mm
allowance for a 2 mm hole and blur, across and along the board.

| Date | noon: spot distance | at 2:30 pm | at 3:20 pm | spot across (noon) | spot long (noon) |
|---|---|---|---|---|---|
| Mon 25 Jan 2027 | 49.3 cm | 58.8 cm (x 26, y 53) | 74.5 cm (x 46, y 59) | 8 mm | 13 mm |
| Wed 27 Jan 2027 | 48.4 cm | 57.5 cm (x 25, y 52) | 72.7 cm (x 45, y 57) | 8 mm | 13 mm |
| Wed 17 Feb 2027 | 38.0 cm | 45.0 cm (x 22, y 39) | 56.0 cm (x 37, y 42) | 8 mm | 10 mm |
| Fri 19 Mar 2027 | 25.4 cm | 26.5 cm (x 7, y 25) | 30.5 cm (x 17, y 25) | 7 mm | 8 mm |
| Mon 22 Mar 2027 | 24.4 cm | 25.4 cm (x 7, y 24) | 29.5 cm (x 17, y 24) | 7 mm | 8 mm |
| Wed 14 Apr 2027 | 17.5 cm | 19.0 cm (x 8, y 17) | 23.1 cm (x 16, y 17) | 6 mm | 7 mm |
| Mon 3 May 2027 | 13.4 cm | 15.1 cm (x 7, y 13) | 19.4 cm (x 15, y 12) | 6 mm | 6 mm |
| Fri 7 May 2027 | 12.7 cm | 14.5 cm (x 7, y 12) | 18.8 cm (x 15, y 12) | 6 mm | 6 mm |

The spot stays on a 120 × 90 cm board with the foot near the middle of its south edge on every class day: the farthest
is about 46 cm east and 59 cm north at 3:20 pm in late January.

**Precision of the altitude** (hole 30 cm): 1 mm in *r* changes the altitude by 3.2′ (27 Jan), 6.7′ (19 Mar), 9.5′ (3
May); 1 mm in *h* by 4 to 6′. Board tilt goes straight into the altitude. With *r* and *h* to 1 mm and the board level
to about 0.1°, expect **±0.15° to ±0.2°** on one noon altitude, so a latitude good to about ±20 km. Refraction is 1.7′
at 30°, 1.2′ at 40°: smaller than the reading error; the tables give both values.

## 5. Equal altitudes: the circles the spot crosses in class, their morning partners, and the bias

Hole 30 cm. Afternoon crossings inside 2:30 to 3:20 pm; the matching morning crossing; the midpoint against true noon
(from the real ephemeris, the Sun's declination changing during the day); how fast the spot crosses (along its path, and
outward across the circle); the direction of the bisector (0° = true north).

| Date | circle radius | morning crossing | afternoon crossing | midpoint − true noon | spot speed across the circle (afternoon) | bisector of the two marks |
|---|---|---|---|---|---|---|
| Wed 27 Jan 2027 | 58 cm | 11:12:46 | 14:32:10 | 12 s | 3.3 mm/min (2.2 outward) | 0.06° east of north |
| Wed 27 Jan 2027 | 66 cm | 10:42:47 | 15:02:09 | 12 s | 4.2 mm/min (3.3 outward) | 0.06° east of north |
| Wed 27 Jan 2027 | 72 cm | 10:26:31 | 15:18:25 | 12 s | 5.0 mm/min (4.2 outward) | 0.06° east of north |
| Wed 17 Feb 2027 | 46 cm | 11:11:22 | 14:36:08 | 14 s | 2.8 mm/min (1.7 outward) | 0.08° east of north |
| Wed 17 Feb 2027 | 50 cm | 10:50:49 | 14:56:42 | 14 s | 3.1 mm/min (2.2 outward) | 0.08° east of north |
| Wed 17 Feb 2027 | 54 cm | 10:34:32 | 15:12:59 | 14 s | 3.6 mm/min (2.7 outward) | 0.08° east of north |
| Fri 19 Mar 2027 | 28 cm | 12:41:00 | 14:54:03 | 13 s | 1.9 mm/min (0.8 outward) | 0.08° east of north |
| Fri 19 Mar 2027 | 30 cm | 12:19:23 | 15:15:39 | 13 s | 2.0 mm/min (1.1 outward) | 0.08° east of north |
| Mon 22 Mar 2027 | 26 cm | 12:53:19 | 14:39:56 | 12 s | 1.8 mm/min (0.6 outward) | 0.08° east of north |
| Mon 22 Mar 2027 | 28 cm | 12:27:29 | 15:05:45 | 13 s | 1.9 mm/min (0.9 outward) | 0.08° east of north |
| Wed 14 Apr 2027 | 20 cm | 12:33:53 | 14:46:06 | 9 s | 1.6 mm/min (0.7 outward) | 0.08° east of north |
| Wed 14 Apr 2027 | 22 cm | 12:10:33 | 15:09:26 | 10 s | 1.7 mm/min (1.0 outward) | 0.08° east of north |
| Mon 3 May 2027 | 16 cm | 12:30:11 | 14:42:53 | 6 s | 1.5 mm/min (0.8 outward) | 0.06° east of north |
| Mon 3 May 2027 | 18 cm | 12:07:03 | 15:06:02 | 7 s | 1.6 mm/min (1.0 outward) | 0.06° east of north |

- **The method's own bias is 6 to 17 s** (the declination changes between the two crossings). Negligible.
- **Timing precision.** If students place the spot's centre on a circle to about ±1 mm, each crossing is good to ±0.5
  min in late January (2 to 4 mm/min outward) but only ±1 to ±2 min near the equinox at class time (0.6 to 1 mm/min):
  the circles crossed in class are then only 26 to 30 cm out, and the spot runs almost along them. Hence the plan: the
  live hybrid (morning marks by the instructor, afternoon by the class) in late January and February; after 14 March use
  the phone's pictures and circles crossed 2 to 3 hours from noon (60 to 80 cm circles cross at 5 to 8 mm/min).
- **Expected noon** to ±0.5 to 1 min from several circles. **Longitude:** 4 min per degree, so ±0.1° to 0.25°.
  Ignoring the equation of time, a late-January noon of 12:52 EST gives 75° + 52/4 = 88.0° W: **about 3.1° too far
  west**, which is the equation of time (−12.7 min on 27 Jan; −14.2 min, the most, on 11 to 12 Feb). With EoT added
  back: 84.9° W.
- **North line:** good to about the ratio of the timing error to the time between crossings; with marks 3 to 4 hours
  apart, a few tenths of a degree. Magnetic declination at Richmond is a few degrees west (check the current NOAA value).
- **Latitude on the equinox:** from Fri 19 Mar, noon altitude 49° 44.7′ (refracted), δ −0.44°: φ = 90 − 49.74 − 0.44 =
  **39.82°**. From Mon 22 Mar: 50° 55.7′, δ +0.74°: **39.82°**.

## 6. The Sun's climb (tilt)

Noon altitudes and declinations are in table 1. Suggested dates and what they give (δ = altitude − 90° + 39.83°):
Fri 29 Jan −17.85°; Fri 19 Feb −11.17°; Fri 19 Mar −0.44° and Mon 22 Mar +0.74°; Wed 14 Apr +9.51°; Mon 3 May +15.76°.

- **Slope at the equinox: 0.395°/day.** The guide's formula (tilt = 365/(2π) × slope) then gives **22.9°**, 2% under the
  true 23.44°: the declination is not exactly a sine of time (the Sun's path is a great circle tilted to the equator, and
  the Earth moves a little faster in March than on average). Students' slopes from points two to four weeks either side
  of the equinox will be a little lower again (the curve already bends): expect 21° to 23°.
- **The sine fit** with the period fixed at 365 days, to five points from −17.9° to +15.8°, should give an amplitude of
  23° ± 1° if the altitudes are good to 0.2°.
- The noon clock times (standard time) drift from 12:52 (late Jan) to 12:54 (mid Feb) back to 12:36 (early May): the
  equation of time.
- Sunshine at noon per square metre, sin(67.1°) / sin(31.3°): **1.77 times** more on 7 May than on 25 January.

## 7. Window analemma

Hole 2.0 m above the floor, window facing due south, marked weekly at **12:40 pm EST = 1:40 pm EDT** (near mean noon,
12:39:34 EST):

| Date | Sun alt / az | spot: sideways (+ east), into the room |
|---|---|---|
| Mon 25 Jan 2027 | 31.2° / 176.7° | -19 cm, 329 cm |
| Mon 1 Feb 2027 | 33.1° / 176.3° | -20 cm, 306 cm |
| Mon 8 Feb 2027 | 35.2° / 175.9° | -20 cm, 283 cm |
| Mon 15 Feb 2027 | 37.5° / 175.8° | -19 cm, 260 cm |
| Mon 22 Feb 2027 | 40.0° / 175.8° | -17 cm, 238 cm |
| Mon 1 Mar 2027 | 42.6° / 176.0° | -15 cm, 217 cm |
| Mon 8 Mar 2027 | 45.3° / 176.3° | -13 cm, 197 cm |
| Mon 15 Mar 2027 | 48.1° / 176.8° | -10 cm, 179 cm |
| Mon 22 Mar 2027 | 50.9° / 177.5° | -7 cm, 162 cm |
| Mon 29 Mar 2027 | 53.7° / 178.2° | -5 cm, 147 cm |
| Mon 5 Apr 2027 | 56.4° / 179.0° | -2 cm, 133 cm |
| Mon 12 Apr 2027 | 59.0° / 179.8° | -0 cm, 120 cm |
| Mon 19 Apr 2027 | 61.5° / 180.7° | 1 cm, 109 cm |
| Mon 26 Apr 2027 | 63.8° / 181.5° | 2 cm, 98 cm |
| Mon 3 May 2027 | 65.9° / 182.1° | 3 cm, 89 cm |

- **What students get:** the marks run from about 3.3 m into the room in late January to 0.9 m in early May (at this
  hole height), in a gently curved line, bowed sideways by up to **7 cm** (most in mid-February, the Sun furthest behind
  the clock) and straightening as the equation of time returns to zero (15 April), then starting to cross to the other
  side. That is **one side of the large (winter) loop of the figure eight, from a little after its bottom up to the
  crossing point, with the first steps of the small loop**. They do not see either loop close; Fall 2027 marks on the
  same floor would add the other side (the Sun ahead of the clock, up to +16.5 min in early November).
- At 12:00 EST instead (table 7 of the script): the Sun is 10° east of south and the figure is tilted; it still works.
- **The trap:** marking at the same clock reading after 14 March shifts the Sun by 15° of hour angle: the marks jump
  about 0.6 to 0.8 m sideways at this hole height. The guide says so.
- **Measuring the equation of time from the floor:** the sideways position runs from about 19 cm west of the line
  under the hole (late January) to 3 cm east (early May). The spot moves sideways about 1.65 cm per minute in late
  January (measured from the 12:00 and 12:40 EST positions at 3.3 m) and about 0.9 cm per minute in early May, so the
  late-January mark says the Sun is about 11.5 min behind mean time (true: −12.3 min, and 12:40 is 0.4 min after mean
  noon); mid-April about zero; early May about 3 min ahead. The "mark twice a few minutes apart" step gives students
  that calibration; estimates within 2 to 3 minutes are good.

## 8. Shadow speed (hole 30 cm, marks every 10 minutes from 2:30 pm)

| Date | Gap per 10 min, first → last | Speed | Angle turned at the foot per 10 min |
|---|---|---|---|
| Wed 27 Jan | 34, 36, 40, 44, 48 mm | 3.4 → 4.8 mm/min (+40%) | 2.47°, 2.42°, 2.36°, 2.31°, 2.25° |
| Wed 10 Feb | 29, 31, 33, 36, 39 mm | 2.9 → 3.9 mm/min (+35%) | 2.61° → 2.36° |
| Wed 17 Feb | 27, 29, 31, 33, 36 mm | 2.7 → 3.6 mm/min (+33%) | 2.69° → 2.41° |
| Fri 19 Mar | 18, 18, 19, 19, 20 mm | 1.8 → 2.0 mm/min | (nearly straight east–west) |

- The speed change is easy to see; the change in angle per 10 minutes (about 10% across class) is at the limit of a
  protractor at 30 to 50 cm radius. For the sundial point, compare with marks made nearer noon (from the noon project's
  pictures): within an hour of noon the direction swings much faster than at 3 pm in winter.
- **Equinox line:** *h* tan φ = 30 × tan 39.83° = **25.0 cm** north of the foot. Measured tracks: Fri 19 Mar at 25.4 cm,
  Mon 22 Mar at 24.3 cm (δ is not quite zero), straight to 0.1 mm over class and to 1.5 mm over ±3 hours, at right
  angles to north. On Sat 20 Mar: 25.0 to 25.1 cm all day.

## 9. Latitude: Polaris and the noon Sun

Polaris (J2000 2h 31m 49.1s, +89° 15′ 51″, precessed): declination of date 89.384°, **0.616° from the pole** in 2027.
Altitude from Richmond (refraction on): Thu 28 Jan 7 pm EST 40.46°, 9 pm 40.40°, 11 pm 40.19°; Wed 17 Feb 9 pm 40.28°;
Mon 22 Mar 9 pm EDT 40.12°; Wed 14 Apr 9:30 pm EDT 39.80°. (Refraction at 40°: 1.2′.) So evening readings this term
sit between about 0.05° below and 0.6° above the true latitude.

**Precision:** a phone level reads to 0.1°; sighting through a straw by hand scatters by about ±0.5° per reading;
five readings averaged and the end-for-end offset removed: **±0.3°** for a pair. The quadrant is similar (±0.5° per
reading). The noon board near the equinox: ±0.2°. Students should find agreement within their spreads; the Polaris
values will mostly sit high, by up to 0.6°, unless they correct.

The planetarium's phone mode was checked and **not used**: its own card says it is "for finding things, not for
measuring" and 10° or more off on the compass alone; it shows no altitude read-out (`js/point/index.js`), and NOTES.md
says it was never tested on a real phone.

## 10. Eratosthenes with a partner

Each altitude ±0.15° to 0.2° (section 4), so θ is good to about **±0.25°**. North–south distance from Richmond and the
resulting error on the circumference:

| Partner | Latitude | Δ latitude | North–south | Error on the circumference |
|---|---|---|---|---|
| Fort Wayne IN | 41.08° N | +1.25° | 139 km | ±20% |
| Lexington KY | 38.04° N | −1.79° | 199 km | ±14% |
| Ann Arbor MI | 42.28° N | +2.45° | 272 km | ±10% |
| Knoxville TN | 35.96° N | −3.87° | 430 km | ±6% |
| Chattanooga TN | 35.05° N | −4.78° | 531 km | ±5% |
| Mackinaw City MI | 45.78° N | +5.95° | 661 km | ±4% |
| Atlanta GA | 33.75° N | −6.08° | 675 km | ±4% |
| Tallahassee FL | 30.44° N | −9.39° | 1,043 km | ±3% |

**Baseline needed for ±10%: about 300 km (about 2.5° of latitude); for ±5%, about 550 km.** A partner near Atlanta
or northern Michigan is ideal. True circumference (meridian): 40,008 km. A partner off the meridian is fine (each
measures at local noon); only the north–south component counts. The map's latitudes must not be used (circular).

## 11. The solar telescope

**Sunspot rotation** (Snodgrass and Ulrich 1990 photospheric rate, 14.713 − 2.396 sin²*b* − 1.787 sin⁴*b* degrees/day,
sidereal; minus the Earth's 1.004°/day in Feb–Mar 2027 for the synodic rate seen from here):

| Spot latitude | Sidereal | Synodic (what students measure) | Crossing the disc |
|---|---|---|---|
| 0° | 14.71°/day, 24.5 d | 13.71°/day, 26.3 d | 13.1 d |
| 10° | 14.64°/day, 24.6 d | 13.64°/day, 26.4 d | 13.2 d |
| 15° | 14.54°/day, 24.8 d | 13.54°/day, 26.6 d | 13.3 d |
| 20° | 14.41°/day, 25.0 d | 13.40°/day, 26.9 d | 13.4 d |
| 25° | 14.23°/day, 25.3 d | 13.22°/day, 27.2 d | 13.6 d |
| 30° | 14.00°/day, 25.7 d | 13.00°/day, 27.7 d | 13.8 d |

Expect students to get **26 to 28 days**, ±1 to 2 days from five to seven images over 10 to 14 days (spots evolve, and
the tracing alignment is the main error). Their sidereal correction: 1/P_sid = 1/P_syn + 1/365.25 d, so about 2 days
shorter. By 2027 the cycle is declining from its 2024–25 maximum; most days should still show spots, but spotless spells
are possible: the guide's fallback is SDO/HMI daily images (NASA, public).

**The Sun's diameter:** Wed 27 Jan 32.472′, Mon 3 May 31.719′: **2.32% smaller in May** (25 Jan → 7 May: 2.44%). It
changes only 0.016% a day around 1 February, so a week's slip in either date costs about 0.1%. In pixels with the
equipment the repo lists (`js/scope.js`, NOTES.md; image scales from there, not checked against the real hardware):

| Set-up | 27 Jan | 3 May | Difference |
|---|---|---|---|
| Lunt 714 mm + ASI174MM (1.69″/px) | 1,153 px | 1,126 px | 26.7 px |
| Lunt 714 mm + ASI183MC (0.69″/px) | 2,824 px | 2,758 px | 65.4 px |
| Lunt 714 mm + ASI071 (1.38″/px) | 1,412 px | 1,379 px | 32.7 px |
| Dwarf 3 telephoto (2.75″/px) | 708 px | 692 px | 16.4 px |

The Lunt + ASI174 field (54.6′ × 34.3′) only just holds the 32.5′ disc: check framing. Reading each limb to ±1 to 2 px
gives ±0.2% to 0.3% on a single diameter with the Dwarf 3, less with the Lunt: **the change is 8 to 20 times a single
measurement's error, if the image scale is truly fixed**. That is what the precision test (several images, refocusing
between) must show: a scatter under about 0.3% of the diameter. With e = 0.0167 the full swing perihelion to aphelion is
3.3% (32.52′ to 31.45′); the two class dates catch 70% of it.

## Recommended dates, Spring 2027 (for Seth to decide; nothing is in course_data.py)

- **Noon project:** Fri 29 Jan (with the latitude lab), live hybrid; equinox repeat Fri 19 Mar and Mon 22 Mar (pictures).
- **Sun's climb:** Fri 29 Jan, Fri 19 Feb (Eratosthenes lab day), Fri 19 / Mon 22 Mar, Wed 14 Apr, Mon 3 May; analysis
  Wed 5 May or homework.
- **Window analemma:** marks every week from Mon 25 Jan to early May; look at it Wed 3 Mar (year and tilt lecture) and
  measure in early May.
- **Shadow speed:** Wed 10 Feb (Seasons and the Sun's path), with the equinox check on Fri 19 Mar.
- **Latitude:** Polaris homework from Fri 29 Jan; comparison after the equinox measurement, Mon 22 Mar.
- **Eratosthenes with a partner:** Fri 19 or Mon 22 March (spare days the same week).
- **Solar telescope:** Part B images on the first sunny class after 25 Jan and in the week of 3 May; Part A images Mon 15 to
  Mon 29 March (Galileo's day is Fri 19 Mar), analysis Wed 31 Mar.
