"""tools/guide/skynet_time.py: how much telescope time each Skynet guide asks for, against the class's budget.
  python3 tools/guide/skynet_time.py      prints the table for the instructor
The build puts one line of it in each guide's request part, so a student knows what a normal cost is and that ONE member of a group submits.

THE BUDGET (Seth, December 2026): $2,500 a semester at $75 an hour of exposure, 33.3 hours for 20 students (19 and Seth) in 7 groups, all projects together.
The Orion mosaic: 12 tiles for each student, each tile a 3 x 3 dither of 8 s pictures (8 s is a first guess, not tried). Skynet charges about 1 credit a second on the generic telescope, and at least 1 credit an
exposure (UNC's WebAssign video, December 2026), so the shortest exposures count as a second each.
EXPOSURE TIMES. "unc": from UNC's own labs. "plan": MY PLANNING VALUE, not tried: change it here when a test image has set the real one."""
CAP, RATE, STUDENTS, GROUPS, REDO = 2500, 75, 20, 7, 1.10
TILES, DITHER, TILE_S = 12, 9, 8; MOSAIC = STUDENTS * TILES * DITHER * TILE_S * REDO / 3600
HOURS = CAP / RATE; LEFT = HOURS - MOSAIC
# guide: (semester, [(what, requests the whole class sends, exposures in one request, seconds each, where the seconds come from)], the student's own words for who sends it)
PLAN = {
 'skynet-first-images': (1, [('Jupiter and Venus, one picture each', STUDENTS, 2, 0.5, 'unc'), ('the Moon, 25 tiles', GROUPS, 25, 0.1, 'unc')], 'Each of you asks for one Jupiter and one Venus. Only <b>one member of the group</b> asks for the Moon.'),
 'skynet-moon-size': (1, [('one night of the Moon, 25 tiles', 50, 25, 0.1, 'unc')], 'Only <b>one member of the group</b> submits each request.'),
 'skynet-venus-phases': (1, [('one date of Venus, 3 pictures', 4 * GROUPS, 3, 0.03, 'unc')], 'Only <b>one member of the group</b> submits each request.'),
 'skynet-jupiter-moons': (1, [('14 nights, one picture a night', GROUPS, 14, 10, 'plan')], 'Only <b>one member of the group</b> submits, once.'),
 'skynet-asteroid-parallax': (1, [('one night at one site, 20 frames', 12, 20, 30, 'plan')], 'Only <b>the two of you whose night it is</b> submit: one request for each site.'),
 'skynet-observing-project': (1, [('one group’s whole project', GROUPS, 60, 60, 'plan')], ''),
 'skynet-star-colors': (2, [('four frames of one cluster', GROUPS, 4, 26.25, 'plan')], 'Only <b>one member of the group</b> submits, once.'),
 'skynet-cluster-hr': (2, [('four frames of one cluster, again', GROUPS, 4, 26.25, 'plan')], 'Only <b>one member of the team</b> submits, once.'),
 'skynet-color-images': (2, [('the Moon, 25 tiles in 3 filters', (GROUPS + 1) // 2, 75, 0.5, 'plan'), ('Jupiter, 3 filters', (GROUPS + 1) // 2, 3, 0.6, 'unc')], 'Only <b>one member of the group</b> submits.'),
 'skynet-cluster-ages': (2, [('the older open cluster, four frames', GROUPS, 4, 52.5, 'plan'), ('the globular, four longer frames', GROUPS, 4, 95, 'plan')], 'Only <b>one member of the team</b> submits each request.'),
 'skynet-nebula-color': (2, [('one nebula, 5 pictures in each of 3 filters', 4, 15, 120, 'plan')], 'Groups that chose the same nebula <b>share one request</b>: one person submits it for all of them.'),
 'skynet-spiral-galaxies': (2, [('one galaxy, 5 pictures in each of 3 filters', 4, 15, 120, 'plan')], 'Groups that chose the same galaxy <b>share one request</b>: one person submits it for all of them.'),
 'skynet-rr-lyrae': (2, [('one image an hour for a week, at one telescope', 2, 60, 60, 'plan')], 'The whole class shares <b>two requests</b>, at two telescopes: two hours, about $150 together. Two people submit them for everybody.'),
 'skynet-milky-way-rotation': (2, [('one longitude, 60 s on the radio telescope', 2 * GROUPS, 1, 60, 'unc')], 'Only <b>one member of the group</b> submits: two requests, one for each longitude.'),
}
ARCHIVE = ('skynet-alpha-cen', 'skynet-supernova', 'skynet-galaxy-mass')      # images from the archive: no telescope time
secs = lambda n, s: n * max(1.0, s)
def hours(gid): return sum(r * secs(n, s) for _, r, n, s, _ in PLAN[gid][1]) / 3600
def words(s): return f'about {round(s / 60)} minutes' if s >= 600 else f'about {round(s / 60, 1):g} minutes' if s >= 120 else f'about {max(1, round(s))} seconds'
def money(s): d = s / 3600 * RATE; return 'a few cents' if d < 0.15 else f'about ${d:.2f}' if d < 10 else f'about ${d:.0f}'
def line(gid, site='unc'):
    """The line in a guide's request part."""
    if gid not in PLAN: return ''
    _, rows, who = PLAN[gid]
    if gid == 'skynet-observing-project': each = 'Your group has <b>60 minutes</b> of exposure for the whole project, about $75 of the class’s budget.'
    else: each = ' '.join(f'{w[0].upper() + w[1:]}: {words(secs(n, s))} of telescope time, {money(secs(n, s))}.' for w, _, n, s, _ in rows)
    look = '<b>Credits Required</b> counts about 1 credit for each second, and at least 1 for each picture. If it' if site == 'unc' else 'If the cost on the form'
    return f'<aside class="time"><p><b>Telescope time.</b> It is shared by the whole class and costs $75 an hour. {who} {each}</p><p>{look} shows much more than that, stop and ask before you press <b>Submit</b>.</p></aside>'
def table():
    out = [f'Budget: ${CAP:,} at ${RATE} an hour = {HOURS:.1f} h for {STUDENTS} students; about {MOSAIC:.1f} h of it for the mosaic; {LEFT:.1f} h left.', '']
    for sem, name in ((1, 'Spring 2027'), (2, 'second semester (2027-28)')):
        tot = 0; out.append(name)
        for g, (s, rows, _) in PLAN.items():
            if s != sem: continue
            h = hours(g) * REDO; tot += h; out.append(f'  {g[7:]:22}{h:6.2f} h  ${h * RATE:5.0f}   ' + '; '.join(f'{r} x {n} x {t:g} s ({k})' for _, r, n, t, k in rows))
        out.append(f'  {"together":22}{tot:6.2f} h  ${tot * RATE:5.0f}   ({"fits" if tot <= LEFT else "DOES NOT FIT"} in {LEFT:.1f} h)')
    out.append('With 10% for repeats. ' + ', '.join(g[7:] for g in ARCHIVE) + ': archive images, no telescope time.')
    return '\n'.join(out)
if __name__ == '__main__': print(table())
