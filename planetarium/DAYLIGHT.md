# Daylight astronomy: instructor key

Answers and expected values for the seven daylight guides (`tools/guide/src/day-*.html`, built to `guide/day-*.html`).
The guides are public and give no values; everything students measure or work out is here. Like `LABS.md`, this file is
for the instructor only.

**How the numbers were computed (2026-12-13).** A Node script run against the planetarium's vendored astronomy-engine
(`vendor/astronomy.js`, loaded through `tools/check-env.mjs`, the same file the page loads), not recalled. Observer:
Richmond, Indiana, 39.83° N, 84.89° W, 300 m. Local apparent noon = the Sun's upper transit (`SearchHourAngle`, hour
angle 0); altitude from `Horizon` with the topocentric, of-date Sun, without and with standard refraction; equation of
time = mean noon at 84.89° W (17:39:34 UTC) minus apparent noon (positive = Sun ahead of the clock); the Sun's diameter =
2 asin(695,700 km / distance). Clocks: EST (UTC−5) to Sun, March 14, 2027 2:00 am, then EDT (UTC−4); in Fall 2027 EDT to
November 7. The spot on the board: a hole *h* above a level board, spot at *r* = *h* / tan(refracted altitude). The
script is `planetarium/tools/daylight.mjs`. Spot-check: the 2027 June-solstice noon altitude, 73° 36′ 24″, matches the obliquity lab's
2026 value in LABS.md (73° 36′ 25″).

**Recomputed 2026-12-20 for the Tuesday/Thursday schedule** (astro-book `src/schedule.py`): class days are Tuesdays and
Thursdays, 2:30 to 3:50 pm, and the hands-on half of each class, **Project time, runs about 3:10 to 3:50 pm**. Tables 1, 3,
4 and 5, the equinox paragraph, the precision figures, section 5's notes, section 6's dates and the recommended dates use
those days and times (`tools/daylight.mjs`). Sections 7 to 11 keep some sample dates from the first Monday/Wednesday/Friday
plan: their values are physics and change little from one day to the next; use Table 1 for a class day.

Two facts that shape every plan: **class (2:30 to 3:50 pm) is always after local noon** (2:30 is about 1 h 36 min after
noon in February, 42 min after just after March 14, 54 min after in early May), and **no single standard clock time falls
inside class all term** (2:30 pm EDT is 1:30 pm EST).

---

## 1. Local apparent noon in Richmond, Spring 2027 class days, Tuesdays and Thursdays (and Saturday, March 20)

| Date | Local noon (clock) | Noon altitude (no refraction) | with refraction | Declination | Equation of time | Sun’s diameter |
|---|---|---|---|---|---|---|
| Tue, Jan 26, 2027 | 12:52:04 EST | 31° 31′ 52″ | 31° 33′ 31″ | −18.64° | −12 min 31 s | 32.48′ |
| Thu, Jan 28, 2027 | 12:52:28 EST | 32° 03′ 02″ | 32° 04′ 39″ | −18.12° | −12 min 55 s | 32.47′ |
| Tue, Feb 2, 2027 | 12:53:13 EST | 33° 26′ 32″ | 33° 28′ 03″ | −16.73° | −13 min 40 s | 32.44′ |
| Thu, Feb 4, 2027 | 12:53:26 EST | 34° 02′ 02″ | 34° 03′ 31″ | −16.14° | −13 min 53 s | 32.43′ |
| Tue, Feb 9, 2027 | 12:53:44 EST | 35° 35′ 32″ | 35° 36′ 57″ | −14.58° | −14 min 10 s | 32.41′ |
| Thu, Feb 11, 2027 | 12:53:45 EST | 36° 14′ 41″ | 36° 16′ 04″ | −13.93° | −14 min 12 s | 32.40′ |
| Tue, Feb 16, 2027 | 12:53:35 EST | 37° 56′ 27″ | 37° 57′ 45″ | −12.23° | −14 min 02 s | 32.37′ |
| Thu, Feb 18, 2027 | 12:53:26 EST | 38° 38′ 34″ | 38° 39′ 50″ | −11.53° | −13 min 53 s | 32.35′ |
| Tue, Feb 23, 2027 | 12:52:52 EST | 40° 26′ 53″ | 40° 28′ 04″ | −9.72° | −13 min 19 s | 32.32′ |
| Thu, Feb 25, 2027 | 12:52:34 EST | 41° 11′ 17″ | 41° 12′ 27″ | −8.98° | −13 min 00 s | 32.30′ |
| Tue, Mar 2, 2027 | 12:51:39 EST | 43° 04′ 34″ | 43° 05′ 39″ | −7.09° | −12 min 06 s | 32.26′ |
| Thu, Mar 4, 2027 | 12:51:14 EST | 43° 50′ 39″ | 43° 51′ 42″ | −6.33° | −11 min 41 s | 32.25′ |
| Tue, Mar 16, 2027 | 13:48:10 EDT | 48° 32′ 39″ | 48° 33′ 33″ | −1.63° | −8 min 37 s | 32.15′ |
| Thu, Mar 18, 2027 | 13:47:36 EDT | 49° 20′ 05″ | 49° 20′ 57″ | −0.84° | −8 min 03 s | 32.13′ |
| Sat, Mar 20, 2027 | 13:47:01 EDT | 50° 07′ 31″ | 50° 08′ 22″ | −0.04° | −7 min 27 s | 32.11′ |
| Tue, Mar 23, 2027 | 13:46:07 EDT | 51° 18′ 32″ | 51° 19′ 21″ | 1.14° | −6 min 34 s | 32.08′ |
| Thu, Mar 25, 2027 | 13:45:30 EDT | 52° 05′ 45″ | 52° 06′ 32″ | 1.93° | −5 min 57 s | 32.06′ |
| Tue, Mar 30, 2027 | 13:44:00 EDT | 54° 02′ 57″ | 54° 03′ 41″ | 3.88° | −4 min 27 s | 32.02′ |
| Thu, Apr 1, 2027 | 13:43:24 EDT | 54° 49′ 23″ | 54° 50′ 06″ | 4.65° | −3 min 51 s | 32.00′ |
| Tue, Apr 6, 2027 | 13:41:57 EDT | 56° 43′ 54″ | 56° 44′ 34″ | 6.56° | −2 min 24 s | 31.95′ |
| Thu, Apr 8, 2027 | 13:41:24 EDT | 57° 28′ 58″ | 57° 29′ 37″ | 7.31° | −1 min 51 s | 31.93′ |
| Tue, Apr 13, 2027 | 13:40:05 EDT | 59° 19′ 21″ | 59° 19′ 57″ | 9.15° | −0 min 32 s | 31.89′ |
| Thu, Apr 15, 2027 | 13:39:36 EDT | 60° 02′ 28″ | 60° 03′ 03″ | 9.87° | −0 min 02 s | 31.87′ |
| Tue, Apr 20, 2027 | 13:38:28 EDT | 61° 47′ 16″ | 61° 47′ 49″ | 11.62° | +1 min 05 s | 31.83′ |
| Thu, Apr 22, 2027 | 13:38:04 EDT | 62° 27′ 53″ | 62° 28′ 25″ | 12.29° | +1 min 29 s | 31.81′ |
| Tue, Apr 27, 2027 | 13:37:11 EDT | 64° 05′ 49″ | 64° 06′ 19″ | 13.93° | +2 min 22 s | 31.77′ |
| Thu, Apr 29, 2027 | 13:36:54 EDT | 64° 43′ 26″ | 64° 43′ 55″ | 14.55° | +2 min 39 s | 31.75′ |
| Tue, May 4, 2027 | 13:36:20 EDT | 66° 13′ 12″ | 66° 13′ 39″ | 16.05° | +3 min 13 s | 31.71′ |
| Thu, May 6, 2027 | 13:36:11 EDT | 66° 47′ 17″ | 66° 47′ 43″ | 16.62° | +3 min 22 s | 31.70′ |

March equinox 2027: **Sat, March 20, 20:24 UTC (4:24 pm EDT)**. Declination at noon: Tue, Mar 16 −1.63°, Thu, Mar 18
−0.84°, Sat, Mar 20 −0.04°, Tue, Mar 23 +1.14°; it changes by **0.395° a day**. So a student who takes δ = 0 on Thursday 18
March (class 14) gets a latitude 0.84° too high (93 km); on Tuesday, March 23 (class 15) 1.14° too low. The guides tell them to read δ from the
planetarium, which removes this.

Perihelion: January 3, 2027, 02:08 UTC, 0.98333 AU.

## 2. Other dates (Fall 2027 rerun, solstices, turning points of the equation of time)

| Date | Local noon (clock) | Noon altitude (no refraction) | Declination | Equation of time | Sun’s diameter |
|---|---|---|---|---|---|
| Sun, Jan 3, 2027 | 12:44:02 EST | 27° 22′ 35″ | −22.79° | −4 min 29 s | 32.52′ |
| Thu, Feb 11, 2027 | 12:53:45 EST | 36° 14′ 41″ | −13.93° | −14 min 12 s | 32.40′ |
| Thu, Apr 15, 2027 | 13:39:36 EDT | 60° 02′ 28″ | 9.87° | −0 min 02 s | 31.87′ |
| Fri, May 14, 2027 | 13:35:55 EDT | 68° 52′ 07″ | 18.70° | +3 min 38 s | 31.64′ |
| Mon, Jun 21, 2027 | 13:41:22 EDT | 73° 36′ 24″ | 23.44° | −1 min 49 s | 31.47′ |
| Mon, Jul 5, 2027 | 13:44:11 EDT | 72° 55′ 22″ | 22.75° | −4 min 38 s | 31.45′ |
| Wed, Aug 25, 2027 | 13:41:39 EDT | 60° 49′ 14″ | 10.65° | −2 min 05 s | 31.63′ |
| Wed, Sep 1, 2027 | 13:39:33 EDT | 58° 20′ 13″ | 8.17° | −0 min 00 s | 31.68′ |
| Wed, Sep 22, 2027 | 13:32:15 EDT | 50° 22′ 15″ | 0.20° | +7 min 18 s | 31.86′ |
| Fri, Sep 24, 2027 | 13:31:33 EDT | 49° 35′ 33″ | −0.58° | +7 min 60 s | 31.87′ |
| Fri, Oct 15, 2027 | 13:25:19 EDT | 41° 32′ 59″ | −8.62° | +14 min 14 s | 32.07′ |
| Wed, Nov 3, 2027 | 13:23:07 EDT | 35° 01′ 21″ | −15.15° | +16 min 27 s | 32.23′ |
| Mon, Nov 8, 2027 | 12:23:17 EST | 33° 31′ 14″ | −16.65° | +16 min 16 s | 32.27′ |
| Fri, Dec 10, 2027 | 12:32:19 EST | 27° 14′ 07″ | −22.93° | +7 min 14 s | 32.47′ |
| Wed, Dec 22, 2027 | 12:38:06 EST | 26° 43′ 57″ | −23.44° | +1 min 27 s | 32.50′ |

Fall 2027 (classes Aug 25 to Dec 10): the noon altitude falls from 60.8° to 27.2°; the September equinox is Thu 23
September 2027 at 06:01 UTC (so the nearest class days are Wed 22 and Fri, Sep 24). On December 10 the Sun is within
0.5° of its lowest (26.7° on December 22): the fall run sees the bottom of the curve nearly directly.

## 3. The class period against noon, and the Sun during class

| Date | noon | 2:30 pm is noon + | Sun at 2:30 alt / az | Sun at 3:10 alt / az | Sun at 3:50 alt / az |
|---|---|---|---|---|---|
| Tue, Jan 26, 2027 | 12:52 EST | 98 min | 27.2° / 206.2° | 23.3° / 215.7° | 18.4° / 224.4° |
| Tue, Feb 9, 2027 | 12:53 EST | 96 min | 31.2° / 207.5° | 27.1° / 217.5° | 21.9° / 226.5° |
| Thu, Feb 25, 2027 | 12:52 EST | 97 min | 36.3° / 210.3° | 31.8° / 221.0° | 26.3° / 230.4° |
| Thu, Mar 4, 2027 | 12:51 EST | 99 min | 38.6° / 212.1° | 33.9° / 223.0° | 28.2° / 232.5° |
| Tue, Mar 16, 2027 | 13:48 EDT | 42 min | 47.5° / 195.6° | 44.5° / 209.3° | 40.1° / 221.5° |
| Thu, Mar 18, 2027 | 13:47 EDT | 42 min | 48.2° / 196.0° | 45.2° / 210.0° | 40.7° / 222.2° |
| Tue, Mar 23, 2027 | 13:46 EDT | 44 min | 50.1° / 197.2° | 46.9° / 211.6° | 42.2° / 224.0° |
| Tue, Apr 13, 2027 | 13:40 EDT | 50 min | 57.4° / 203.3° | 53.4° / 219.3° | 47.9° / 232.2° |
| Thu, Apr 29, 2027 | 13:36 EDT | 53 min | 62.2° / 208.4° | 57.6° / 225.5° | 51.5° / 238.5° |
| Thu, May 6, 2027 | 13:36 EDT | 54 min | 64.0° / 210.6° | 59.1° / 228.0° | 52.9° / 241.1° |

## 4. The pinhole board (hole 30 cm above the board): where the spot falls

x is east, y north of the foot. "Spot across" and "spot long": the image of the Sun (0.53° × slant distance) plus a 3 mm
allowance for a 2 mm hole and blur, across and along the board.

| Date | noon: spot distance | at 3:10 pm | at 3:50 pm | spot across (noon) | spot long (noon) |
|---|---|---|---|---|---|
| Tue, Jan 26, 2027 | 48.8 cm | 69.5 cm (x 41, y 56) | 90.1 cm (x 63, y 64) | 8 mm | 13 mm |
| Tue, Feb 9, 2027 | 41.9 cm | 58.7 cm (x 36, y 47) | 74.4 cm (x 54, y 51) | 8 mm | 11 mm |
| Thu, Feb 25, 2027 | 34.3 cm | 48.4 cm (x 32, y 37) | 60.6 cm (x 47, y 39) | 7 mm | 9 mm |
| Thu, Mar 18, 2027 | 25.8 cm | 29.8 cm (x 15, y 26) | 34.9 cm (x 23, y 26) | 7 mm | 8 mm |
| Tue, Mar 23, 2027 | 24.0 cm | 28.1 cm (x 15, y 24) | 33.1 cm (x 23, y 24) | 7 mm | 8 mm |
| Tue, Apr 13, 2027 | 17.8 cm | 22.3 cm (x 14, y 17) | 27.1 cm (x 21, y 17) | 6 mm | 7 mm |
| Thu, Apr 29, 2027 | 14.2 cm | 19.1 cm (x 14, y 13) | 23.9 cm (x 20, y 12) | 6 mm | 6 mm |
| Thu, May 6, 2027 | 12.9 cm | 17.9 cm (x 13, y 12) | 22.7 cm (x 20, y 11) | 6 mm | 6 mm |

The spot stays on a 120 × 90 cm board with the foot near the middle of its south edge through Project time on every
class day from the noon project's start (Tue, Feb 9: at most 54 cm east and 51 cm north at 3:50 pm). In the first week
(Tue 26 and Thu, Jan 28) it runs off the east edge after about 3:30 pm (63 cm east at 3:50), which does not matter: the
board is first used in class 5.

**Circles to draw before the first morning mark** (every 1 cm; the spot's distance at 2:30 and at 3:50 pm): Feb 9: 50 to 75 cm; Feb 25: 41 to 61; Mar 18: 27 to 35;
Mar 23: 25 to 33; Apr 13: 19 to 27; Apr 29: 16 to 24. The same circles are crossed in the morning at the mirror times: 9:58 to 11:17 am EST in February, 11:45 am to 1:05 pm EDT
in the weeks after March 14, 11:24 am to 12:44 pm EDT at the end of April. Near the equinox the spot needs about 10 minutes from one circle to the next (it crosses 27 at about 2:33 and
28 at 2:49 on Mar 18), so two circles take the class about 25 minutes.

**Precision of the altitude** (hole 30 cm): 1 mm in *r* changes the altitude by 3.1′ (Jan 26), 6.6′ (Mar 18), 9.4′ (29
Apr); 1 mm in *h* by 4 to 6′. Board tilt goes straight into the altitude. With *r* and *h* to 1 mm and the board level
to about 0.1°, expect **±0.15° to ±0.2°** on one noon altitude, so a latitude good to about ±20 km. Refraction is 1.7′
at 30°, 1.2′ at 40°: smaller than the reading error; the tables give both values.

## 5. Equal altitudes: the circles the spot crosses in class, their morning partners, and the bias

Hole 30 cm. Afternoon crossings inside Project time, 3:10 to 3:50 pm; the matching morning crossing; the midpoint against true noon
(from the real ephemeris, the Sun's declination changing during the day); how fast the spot crosses (along its path, and
outward across the circle); the direction of the bisector (0° = true north).

| Date | circle radius | morning crossing | afternoon crossing | midpoint − true noon | spot speed across the circle (afternoon) | bisector of the two marks |
|---|---|---|---|---|---|---|
| Tue, Feb 9, 2027 | 60 cm | 10:33:28 | 15:14:27 | 14 s | 4.0 mm/min (3.1 outward) | 0.07° east of north |
| Tue, Feb 9, 2027 | 68 cm | 10:11:32 | 15:36:23 | 14 s | 5.0 mm/min (4.3 outward) | 0.07° east of north |
| Tue, Feb 9, 2027 | 74 cm | 09:58:41 | 15:49:14 | 14 s | 5.9 mm/min (5.2 outward) | 0.07° east of north |
| Thu, Feb 25, 2027 | 50 cm | 10:29:02 | 15:16:34 | 15 s | 3.4 mm/min (2.6 outward) | 0.08° east of north |
| Thu, Feb 25, 2027 | 56 cm | 10:08:29 | 15:37:07 | 15 s | 4.0 mm/min (3.3 outward) | 0.08° east of north |
| Thu, Feb 25, 2027 | 60 cm | 09:57:17 | 15:48:20 | 15 s | 4.5 mm/min (3.9 outward) | 0.09° east of north |
| Thu, Mar 18, 2027 | 30 cm | 12:23:19 | 15:12:19 | 13 s | 2.0 mm/min (1.0 outward) | 0.08° east of north |
| Thu, Mar 18, 2027 | 32 cm | 12:05:50 | 15:29:48 | 13 s | 2.1 mm/min (1.3 outward) | 0.08° east of north |
| Thu, Mar 18, 2027 | 34 cm | 11:51:18 | 15:44:20 | 13 s | 2.3 mm/min (1.5 outward) | 0.09° east of north |
| Tue, Mar 23, 2027 | 30 cm | 12:05:09 | 15:27:29 | 13 s | 2.0 mm/min (1.2 outward) | 0.08° east of north |
| Tue, Mar 23, 2027 | 32 cm | 11:50:01 | 15:42:38 | 13 s | 2.2 mm/min (1.4 outward) | 0.09° east of north |
| Tue, Apr 13, 2027 | 24 cm | 11:54:30 | 15:26:00 | 10 s | 1.8 mm/min (1.2 outward) | 0.08° east of north |
| Tue, Apr 13, 2027 | 26 cm | 11:38:30 | 15:42:00 | 10 s | 1.9 mm/min (1.3 outward) | 0.08° east of north |
| Thu, Apr 29, 2027 | 20 cm | 11:55:06 | 15:18:57 | 7 s | 1.6 mm/min (1.1 outward) | 0.07° east of north |
| Thu, Apr 29, 2027 | 22 cm | 11:38:02 | 15:36:01 | 8 s | 1.7 mm/min (1.3 outward) | 0.07° east of north |

- **The method's own bias is 7 to 15 s** (the declination changes between the two crossings). Negligible.
- **Timing precision.** If students place the spot's centre on a circle to about ±1 mm, each crossing is good to ±0.5
  min in February (2.6 to 5 mm/min outward in Project time) but only ±1 min near the equinox (1 to 1.5 mm/min): the
  circles crossed in Project time are then only 30 to 34 cm out, and the spot runs almost along them. Hence the plan: the
  live hybrid (morning marks by the instructor, afternoon by the class) in February (class 5, Tue, Feb 9; class 10, Thu
  Feb 25); after March 14 use
  the phone's pictures and circles crossed 2 to 3 hours from noon (60 to 80 cm circles cross at 5 to 8 mm/min).
- **Expected noon** to ±0.5 to 1 min from several circles. **Longitude:** 4 min per degree, so ±0.1° to 0.25°.
  Ignoring the equation of time, a late-January noon of 12:52 EST gives 75° + 52/4 = 88.0° W: **about 3.1° too far
  west**, which is the equation of time (−12.7 min on Jan 27; −14.2 min, the most, on Feb 11 to 12). With EoT added
  back: 84.9° W.
- **North line:** good to about the ratio of the timing error to the time between crossings; with marks 3 to 4 hours
  apart, a few tenths of a degree. Magnetic declination at Richmond is a few degrees west (check the current NOAA value).
- **Latitude on the equinox:** from Thu, Mar 18 (class 14), noon altitude 49° 20.95′ (refracted), δ −0.84°: φ = 90 −
  49.35 − 0.84 = **39.81°**. From Tue, Mar 23 (class 15): 51° 19.35′, δ +1.14°: φ = 90 − 51.32 + 1.14 = **39.82°**.

## 6. The Sun's climb (tilt)

Noon altitudes and declinations are in table 1. Suggested class days and what they give (δ = altitude − 90° + 39.83°):
Tue, Feb 9 −14.58° (class 5); Thu, Feb 25 −8.98° (class 10); Thu, Mar 18 −0.84° and Tue, Mar 23 +1.14° (classes 14, 15);
Tue, Apr 13 +9.15° (class 21); Thu, Apr 29 +14.55° (class 26, the wrap-up).

- **Slope at the equinox: 0.395°/day.** The guide's formula (tilt = 365/(2π) × slope) then gives **22.9°**, 2% under the
  true 23.44°: the declination is not exactly a sine of time (the Sun's path is a great circle tilted to the equator, and
  the Earth moves a little faster in March than on average). Students' slopes from points two to four weeks either side
  of the equinox will be a little lower again (the curve already bends): expect 21° to 23°.
- **The sine fit** with the period fixed at 365 days, to five points from −17.9° to +15.8°, should give an amplitude of
  23° ± 1° if the altitudes are good to 0.2°.
- The noon clock times (standard time) drift from 12:52 (late Jan) to 12:54 (mid Feb) back to 12:36 (early May): the
  equation of time.
- Sunshine at noon per square metre, sin(67.1°) / sin(31.3°): **1.77 times** more on May 7 than on January 25.

## 7. Window analemma

Hole 2.0 m above the floor, window facing due south, marked weekly at **12:40 pm EST = 1:40 pm EDT** (near mean noon,
12:39:34 EST):

| Date | Sun alt / az | spot: sideways (+ east), into the room |
|---|---|---|
| Mon, Jan 25, 2027 | 31.2° / 176.7° | -19 cm, 329 cm |
| Mon, Feb 1, 2027 | 33.1° / 176.3° | -20 cm, 306 cm |
| Mon, Feb 8, 2027 | 35.2° / 175.9° | -20 cm, 283 cm |
| Mon, Feb 15, 2027 | 37.5° / 175.8° | -19 cm, 260 cm |
| Mon, Feb 22, 2027 | 40.0° / 175.8° | -17 cm, 238 cm |
| Mon, Mar 1, 2027 | 42.6° / 176.0° | -15 cm, 217 cm |
| Mon, Mar 8, 2027 | 45.3° / 176.3° | -13 cm, 197 cm |
| Mon, Mar 15, 2027 | 48.1° / 176.8° | -10 cm, 179 cm |
| Mon, Mar 22, 2027 | 50.9° / 177.5° | -7 cm, 162 cm |
| Mon, Mar 29, 2027 | 53.7° / 178.2° | -5 cm, 147 cm |
| Mon, Apr 5, 2027 | 56.4° / 179.0° | -2 cm, 133 cm |
| Mon, Apr 12, 2027 | 59.0° / 179.8° | -0 cm, 120 cm |
| Mon, Apr 19, 2027 | 61.5° / 180.7° | 1 cm, 109 cm |
| Mon, Apr 26, 2027 | 63.8° / 181.5° | 2 cm, 98 cm |
| Mon, May 3, 2027 | 65.9° / 182.1° | 3 cm, 89 cm |

- **What students get:** the marks run from about 3.3 m into the room in late January to 0.9 m in early May (at this
  hole height), in a gently curved line, bowed sideways by up to **7 cm** (most in mid-February, the Sun furthest behind
  the clock) and straightening as the equation of time returns to zero (April 15), then starting to cross to the other
  side. That is **one side of the large (winter) loop of the figure eight, from a little after its bottom up to the
  crossing point, with the first steps of the small loop**. They do not see either loop close; Fall 2027 marks on the
  same floor would add the other side (the Sun ahead of the clock, up to +16.5 min in early November).
- At another fixed time the height part still works, but every mark is off to one side and the minutes come out wrong by the difference: at 12:30 EST careful marks give 23 minutes behind in
  mid-February and 7 behind in late April (true: 14 behind, 3 ahead). So the guide names 12:40 pm EST (12:00 + 4 min × (84.89 − 75) = 12:39.6). "Sideways" is measured from the true north line
  through the mark under the hole, never from the direction of the window: a wall 10° off south would fake a shift of tens of minutes.
- **The trap:** marking at the same clock reading after March 14 shifts the Sun by 15° of hour angle: the marks jump
  about 0.6 to 0.8 m sideways at this hole height. The guide says so.
- **Measuring the equation of time from the floor:** the sideways position runs from about 19 cm west of the line
  under the hole (late January) to 3 cm east (early May). The spot moves sideways about 1.65 cm per minute in late
  January (measured from the 12:00 and 12:40 EST positions at 3.3 m) and about 0.9 cm per minute in early May, so the
  late-January mark says the Sun is about 11.5 min behind mean time (true: −12.3 min, and 12:40 is 0.4 min after mean
  noon); mid-April about zero; early May about 3 min ahead. Two marks ten minutes apart, every week, give students
  that calibration (minutes ahead = s ÷ ((s10 − s) ÷ 10); a mark east of the line is a Sun ahead); estimates within 2 to 3 minutes are good.

## 8. Shadow speed (hole 30 cm, marks every 10 minutes from 2:30 pm)

| Date | Gap per 10 min, first → last | Speed | Angle turned at the foot per 10 min |
|---|---|---|---|
| Wed, Jan 27 | 34, 36, 40, 44, 48 mm | 3.4 → 4.8 mm/min (+40%) | 2.47°, 2.42°, 2.36°, 2.31°, 2.25° |
| Wed, Feb 10 | 29, 31, 33, 36, 39 mm | 2.9 → 3.9 mm/min (+35%) | 2.61° → 2.36° |
| Wed, Feb 17 | 27, 29, 31, 33, 36 mm | 2.7 → 3.6 mm/min (+33%) | 2.69° → 2.41° |
| Fri, Mar 19 | 18, 18, 19, 19, 20 mm | 1.8 → 2.0 mm/min | (nearly straight east–west) |

- The speed change is easy to see; the change in angle per 10 minutes (0.2° to 0.5° across class) is below what a protractor shows. The guide therefore compares **half hours**, on a circle
  of radius 57.3 cm (1 cm across = 1°, good to about 0.3°):

| Date | Half hour round noon | 2:40 to 3:10 | 3:10 to 3:40 |
|---|---|---|---|
| Jan 26 | 8.3° | 7.1° | 6.6° |
| Feb 9 | 8.9° | 7.4° | 6.8° |
| Feb 25 | 9.8° | 7.9° | 7.2° |
| Mar 18 | 11.5° | 10.3° | 9.3° |
| Apr 13 | 14.5° | 11.7° | 10.0° |
| Apr 29 | 16.9° | 12.4° | 10.1° |

- **A flat sundial is the other way round.** Its edge points at the pole; its hour lines at Richmond stand 9.7°, 20.3°, 32.6°, 48.0°, 67.3° and 90° from the noon line (1 to 6 pm): closest together
  near noon, farthest apart early and late. An upright stick's angles are largest near noon and change with the season, which is why it makes a poor clock. (The first version of the guide asked
  students to carry the stick's angles over to a sundial; that gave the wrong answer.)
- **Equinox line:** *h* tan φ = 30 × tan 39.83° = **25.0 cm** north of the foot. Measured tracks: Tue, Mar 16 at 26.5 cm, Thu, Mar 18 at 25.8 cm, Fri, Mar 19 at 25.4 cm,
  Mon, Mar 22 at 24.3 cm (δ is not quite zero), straight to 0.1 mm over class and to 1.5 mm over ±3 hours, at right
  angles to north. On Sat, Mar 20: 25.0 to 25.1 cm all day.

## 9. Latitude: Polaris and the noon Sun

Polaris (J2000 2h 31m 49.1s, +89° 15′ 51″, precessed): declination of date 89.384°, **0.616° from the pole** in 2027.
Altitude from Richmond (refraction on): Thu, Jan 28 7 pm EST 40.46°, 9 pm 40.40°, 11 pm 40.19°; Wed, Feb 17 9 pm 40.28°;
Mon, Mar 22 9 pm EDT 40.12°; Wed, Apr 14 9:30 pm EDT 39.80°. (Refraction at 40°: 1.2′.) So evening readings this term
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

**The Sun's diameter:** Wed, Jan 27 32.472′, Mon, May 3 31.719′: **2.32% smaller in May** (Jan 25 → May 7: 2.44%). It
changes only 0.016% a day around February 1, so a week's slip in either date costs about 0.1%. In pixels with the
equipment the repo lists (`js/scope.js`, NOTES.md; image scales from there, not checked against the real hardware):

| Set-up | Jan 27 | May 3 | Difference |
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

## Recommended dates, Spring 2027 (Tuesday/Thursday; for Seth to decide)

From the projects in astro-book `src/schedule.py` (the noon project's steps are classes 5, 10 and 26; the spring-break
Eratosthenes results are class 14). Rewritten 2026-12-20 from the first plan's Monday/Wednesday/Friday dates.

- **Noon project:** build and first marks in class 5 (Tue, Feb 9), live hybrid; first look in class 10 (Thu, Feb 25);
  equinox repeat Thu, Mar 18 and Tue, Mar 23 (classes 14 and 15; pictures, read in a few minutes of class).
- **Sun's climb:** Tue, Feb 9, Thu, Feb 25, Thu 18 / Tue, Mar 23, Tue, Apr 13; the last date and the analysis in the wrap-up,
  class 26 (Thu, Apr 29).
- **Latitude:** Polaris on any clear evening from late January; the comparison in the wrap-up, class 26 (Thu, Apr 29).
- **Spring-break Eratosthenes:** Wed, March 10 or the next sunny day of the break (Bridge 12); results in class 14 (Thu, Mar 18).
- Not on the Spring 2027 schedule (dates for whenever they are used): **window analemma** (weekly marks), **shadow speed**
  (any sunny class in February; the equinox check Thu 18 or Tue, Mar 23), **solar telescope** (Part B images early and late
  in the term; Part A images March 16 to 30, analysis in a class soon after).
