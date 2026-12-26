"""tools/guide/skynet_site.py: which Skynet website the guides describe. ONE SETTING: TERM, below.

Spring 2027 uses the older site, skynet.unc.edu; every later term uses skynetgo.org (Seth, 2026-12-25). When the term changes,
change TERM and run build.py: every Skynet guide then shows the other site's name, address and menu words. To look at the other
site's pages without changing the setting: SKYNET_SITE=go python3 tools/guide/build.py (then build again without it).

There is one copy of each guide. Where the two sites differ, src/<id>.html (and stepped/<id>.html) holds both, side by side:
  [[unc: words for skynet.unc.edu||go: words for skynetgo.org]]      either may be empty; keep it INSIDE a list item or paragraph
  {{RESUBMIT}}                                                       a menu word used in many guides, from WORDS below
The build stops if a guide's two versions do not have the same sections, paragraphs and steps, or a word here is unknown.

WHERE THE STEPS COME FROM. unc: the notes in intro-astronomy/skynet-unc-walkthrough (the site walked through on December 16, 2026, up
to Review, not submitted; UNC's own labs and modules). go: Skynet's public documentation, docs.skynetgo.org, December 2026; none of
those steps has been tried. TO_CONFIRM: what neither source settles."""
import os, re, sys
TERM = 'Spring 2027'
OLD_SITE_TERMS = ('Spring 2027',)
SITE = os.environ.get('SKYNET_SITE') or ('unc' if TERM in OLD_SITE_TERMS else 'go')
NAME = {'unc': 'skynet.unc.edu', 'go': 'skynetgo.org'}
if SITE not in NAME: raise SystemExit(f'SKYNET_SITE is unc or go, not {SITE}')
_a = lambda host: f'<a href="https://{host}" target="_blank" rel="noopener">{host}</a>'
_STACK = ('<li class="one">Line up every frame, of all the filters, on its stars in the <b>Aligner</b> (<kbd>a</kbd>): select them all, set these, then <b>Submit</b>.<ul><li><b>Mosaic Mode</b> off (that is for the tiles of the Moon).</li><li><b>Enable Rotation</b> and <b>Enable Scale</b> on.</li><li><b>Sources - Auto</b>, so it matches stars.</li></ul><!--why-->Then flip through the frames: the stars must not move. Leave out a frame that jumps.</li>\n'
          '    <li class="one">Stack each filter by itself in the <b>Stacker</b>: select the lined-up frames of <b>one</b> filter, leave <b>Multiplicative</b>, <b>Additive</b> and <b>Global Equalization</b> off (they are for the Moon too), then <b>Submit</b>. Do the same for the other filters. <!--why-->Each gives one new file with “stack” in its name. Stacking makes faint gas and faint stars stand out of the noise.</li>')
#              name: (skynet.unc.edu, skynetgo.org)
WORDS = {
    'SKYNET': (_a('skynet.unc.edu'), _a('skynetgo.org')),
    'STEPS-FROM': ('The request steps are our own short version of those in Dan Reichart’s <i>Our Place In Space!</i> labs and MWU! modules, checked against the site in December 2026. The other steps follow',
                   f'The steps follow Skynet’s public documentation ({_a("docs.skynetgo.org")}, December 2026) and'),
    'RESUBMIT': ('click <b>Resubmit</b> (on the right)', 'open the <b>…</b> menu and choose <b>Resubmit as new observation</b>'),
    'MY-LIST': ('<b>My Observatory</b>, <b>Optical Observing</b>', '<b>Results</b>'),
    'START-AFTER': ('<b>Delay the start of this observation until</b>', '<b>Start after</b>'),
    'CANCEL-ON': ('<b>Cancel exposures not taken before</b>', '<b>Cancel on</b>'),
    'HOW-MANY': ('<b># Exps</b>', '<b>Samples</b>'),
    # a copied request remembers everything: the telescopes, the repeats, the tiles
    'TELESCOPES': ('Click <b>Telescopes</b>. The copy still has the old ones ticked: untick them, and tick only those given in class for this target',
                   'In <b>Instrument access</b>, <b>Include only listed</b>: take out the old telescopes, and put in only those given in class for this target'),
    'TELESCOPES-LIST': ('untick the old ones, which the copy still has, and tick only those given in class for this target',
                        'in <b>Instrument access</b>, <b>Include only listed</b>, take out the old ones, and put in only those given in class for this target'),
    'SUBMIT-COPY': ('<b>Save and Continue</b> to the <b>Review</b>, read every line, then press <b>Submit</b>. <!--why-->A copy remembers old settings: the target, filters, telescopes, times and account.',
                    'Read every line and, when the checklist is all green, press <b>Submit</b>. <!--why-->A copy remembers old settings: the target, filters, telescopes, times and account.'),
    'ONCE': ('under <b>Advanced Options</b>, untick <b>Repeat this observation</b> if it is on', 'set <b>Epochs</b> to 1'),
    'REVIEW': ('<b>Save and Continue</b> to the <b>Review</b>. Read every line, because a copy remembers old settings: the target, filters, telescopes, times and account. Then <b>Submit</b>',
               'Read every line, because a copy remembers old settings: the target, filters, telescopes, times and account. When the checklist is all green, <b>Submit</b>'),
    # star frames, not the Moon: said in full wherever they are stacked
    'STACK-STARS': (_STACK, _STACK),
    'IN-AFTERGLOW': (f'in {_a("afterglow.skynet.unc.edu")}, <b>Data Providers</b>, <b>Skynet</b>, <b>User Observations</b> (a group mate’s: <b>Group Observations</b>), the observation’s <b>Reduced</b> folder',
                     '<b>Open in Afterglow…</b> from the observation’s <b>…</b> menu, with the science frames'),
}
TO_CONFIRM = {
    'skynet-asteroid-parallax': {'unc': 'whether Target Lookup finds a small asteroid by name (planets and Ceres are found); the name of the target-of-opportunity (TOO) choice under Select Time Account'},
    'skynet-milky-way-rotation': {'unc': 'the exact labels on the radio form, that both center frequencies can be set to 1420 MHz, and the number of channels in high resolution',
                                  'go': 'every step: the radio form is not described in anything we have, nor whether the 20-meter is on the new site'},
}
BLOCK = re.compile(r'\[\[unc: ?(.*?)\|\|go: ?(.*?)\]\]', re.S)      # one space after the name is not part of the words; the others are
def pick(t, where, site=None):
    i = 0 if (site or SITE) == 'unc' else 1
    t = BLOCK.sub(lambda m: m[i + 1], t)
    t = t.replace('{{MOON-WINDOWS}}', moon_windows())
    def word(m):
        if m[1] not in WORDS: raise SystemExit(f'SKYNET: {where}: no such word: {{{{{m[1]}}}}} (see skynet_site.py)')
        return WORDS[m[1]][i]
    t = re.sub(r'\{\{([A-Z-]+)\}\}', word, t); t = DATE.sub(lambda m: day(int(m[1]), int(m[2] or 0), m[3] or ''), t)
    bad = re.search(r'\[\[(?:unc|go):.{0,60}|\|\|go:.{0,60}', t, re.S)
    if bad: raise SystemExit(f'SKYNET: {where}: a two-site piece that is not closed, or not in the order unc, go: {bad[0]}')
    return t
# ---- dates: from the class schedule, never typed in a guide ----
#   {{C9}} Tuesday, February 23   {{C9:s}} Tue, February 23   {{C9:ss}} Tue, Feb 23   {{C9:d}} February 23   {{C27-1}} the day before class 27   {{C9+2:s}}
# The dates are those of tuth_map.py, the copy of astro-book src/schedule.py; when that file is on this computer the build stops if the two differ.
# Only for guides of this term's projects. A project of the second semester has no dates: its weeks are "given in class".
import datetime, tuth_map
CLASS = {n: datetime.date.fromisoformat(d) for n, d, _ in tuth_map.CLASSES}
DATE = re.compile(r'\{\{C(\d+)([+-]\d+)?(?::(ss|s|d))?\}\}')
def day(n, off=0, how=''):
    d = CLASS[n] + datetime.timedelta(off); w, m = d.strftime('%A'), d.strftime('%B')
    return {'': f'{w}, {m} {d.day}', 's': f'{w[:3]}, {m} {d.day}', 'ss': f'{w[:3]}, {m[:3]} {d.day}', 'd': f'{m} {d.day}'}[how]      # month first, as Americans write it
def moon_windows():
    """The evenings when the Moon can be photographed, by site (skynet-moon-windows.json, written by moon_windows.cjs for this term's weeks)."""
    import json
    w = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'skynet-moon-windows.json'), encoding='utf8')); d = lambda x: (lambda q: f'{q:%B} {q.day}')(datetime.date.fromisoformat(x))
    if [w['from'], w['to']] != [CLASS[1].isoformat(), (CLASS[16] + datetime.timedelta(1)).isoformat()]: raise SystemExit('SKYNET: the class dates have changed: node tools/guide/moon_windows.cjs, then build again')
    return ('<table class="rec"><thead><tr><th>Telescope in</th><th>Evenings with a usable Moon</th></tr></thead>' + ''.join(f'<tr><th scope="row">{s}</th><td>' + '; '.join(f'{d(a)} to {d(b)}' for a, b in l) + '</td></tr>' for s, l in w['sites'].items()) + '</table>'
            '<p>When Chile has no Moon, ask the telescope in Canada, if your dates are in its list.</p>')
def check_schedule():
    f = os.path.expanduser(os.environ.get('SCHEDULE', '~/Documents/GitHub/astro-book/src/schedule.py'))
    if not os.path.exists(f): return
    import importlib.util
    s = importlib.util.spec_from_file_location('live_schedule', f); m = importlib.util.module_from_spec(s); sys.dont_write_bytecode, was = True, sys.dont_write_bytecode; s.loader.exec_module(m); sys.dont_write_bytecode = was
    bad = [f'class {n}: {CLASS.get(n)} here, {d} there' for n, d in enumerate(m.TUTH['dates'], 1) if CLASS.get(n) != d]
    if bad: raise SystemExit('SKYNET: the class dates in tuth_map.py are not those of astro-book src/schedule.py:\n  ' + '\n  '.join(bad))
def read(path): return pick(open(path, encoding='utf8').read(), os.path.basename(path))


# ---- the settings given in class (skynet-settings.txt), and the request form's own words ----
SETTINGS = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'skynet-settings.txt')
# every setting on the form, in its order: (name, what it means). Boxes the class leaves alone say so.
FORM = {'unc': ('The form has five steps, named at the top right. Boxes not in this list stay as they are.', [
    ('Target', [('Target Lookup', 'type the object’s name and search: its position fills in by itself'), ('Observation Name', 'your own name for the request'),
        ('Max Sun Elevation', 'how far below the horizon the Sun must be. −12° is nearly dark. Leave it, unless a step gives a number'), ('Min Target Elevation', 'the object must be at least this high. Low down, you look through more air'),
        ('Min Visible Hours', 'it must be up at least this long in the night. Leave it, unless a step gives a number'), ('Max Moon Phase', 'how full the Moon may be, in percent. 100 allows any Moon. Leave it, unless a step gives a number'),
        ('Min Moon Separation', 'how many degrees from the Moon the object must be. 0 when the Moon is the object'), ('Enable dithering', 'the telescope moves a little between pictures, on a grid. With big steps it takes the tiles of a mosaic')]),
    ('Filters', [('the tick boxes', 'which colors of light are let through. One tick for each filter you need')]),
    ('Telescopes', [('the tick boxes', 'which telescopes may take it: any one of those you tick'), ('Field of View', 'how much sky one picture covers')]),
    ('Exposures', [('Choose Exposure Efficiency', 'the telescope your exposure time was worked out for. Skynet changes the time for a bigger or a smaller one'), ('# Exps', 'how many pictures'),
        ('Duration (s)', 'how long each one collects light, in seconds'), ('Add Row', 'one more filter or time'), ('Select Time Account', 'who pays: choose the class’s account, not the one already ticked, unless they are the same'),
        ('Repeat this observation', 'ask for the same again on later nights'), ('Delay the start', 'nothing is taken before this date'), ('Cancel exposures not taken before', 'the last date. After it Skynet gives up')]),
    ('Review', [('the list', 'everything you chose. Click a step’s name at the top right to change it'), ('Submit', 'sends the request. Until then nothing has been asked for')])]),
 'go': ('The editor has five steps; <b>Next</b> moves through them. Boxes not in this list stay as they are.', [
    ('Target', [('Observing as', 'who asks: the class, not yourself'), ('the account', 'who pays: tick the class’s account'), ('the name box', 'type the object’s name and pick it from the list')]),
    ('Data requests', [('Filters', 'which color of light is let through'), ('Exposure: Fixed', 'you give the time yourself, in seconds. (Target SNR lets Skynet guess it, for a faint star)'), ('Samples', 'how many pictures'), ('Kind', 'leave it on Images')]),
    ('Configure', [('Min FOV', 'how much sky you need, in arcminutes. More than one picture covers, and Skynet takes tiles'), ('Max Tiles, Tile Overlap', 'how many tiles at most, and how much neighbors share'), ('Tracking Mode', 'Target follows a moving object'),
        ('Min Elevation', 'the object must be at least this high. Low down, you look through more air'), ('Max Sun Elevation', 'how far below the horizon the Sun must be')]),
    ('Configuration', [('the name', 'your own name for the request'), ('Instrument access', 'which telescopes may take it'), ('Epochs, Cadence', 'how many times, and how far apart'), ('Start after, Cancel on', 'the first and the last date')]),
    ('Review', [('the checklist', 'must be all green'), ('Submit', 'sends the request. Until then nothing has been asked for')])])}
def settings():
    """{guide: (part of the box, part of the form list or None, [(name, value)])} from skynet-settings.txt."""
    out, now = {}, None
    for k, l in enumerate(open(SETTINGS, encoding='utf8'), 1):
        l = l.strip()
        if not l or l[0] == '#': continue
        if l[0] == '[':
            p = [x.strip() for x in l.strip('[]').split('|')]; now = out[p[0]] = (p[1], p[2] if len(p) > 2 else None, [])
        elif '=' in l and now:
            a, _, b = (x.strip() for x in l.partition('='))
            if SITE == 'go':      # skynetgo.org has no Exposure Efficiency, and calls the other an account
                if 'Exposure Efficiency' in a: continue
                a = a.replace('Time Account', 'the class’s account')
            now[2].append((a, b))
        else: raise SystemExit(f'SKYNET: skynet-settings.txt, line {k}: not "[guide | part]" or "name = value": {l}')
    return out
def class_box(rows, fields):
    """What the professor gives in class. A value in skynet-settings.txt is shown; one that is not there yet gets a box to write it in, which is
    saved and printed like every other. A name with [box] has a number box of its own further on in the guide: only its value is shown here."""
    known = [(a.replace('[box]', '').strip(), v) for a, v in rows if v]; ask = [a for a, v in rows if not v and '[box]' not in a]
    out = '<div class="given">'
    if known: out += '<table class="rec given"><caption>Given in class: the settings and numbers for this project</caption>' + ''.join(f'<tr><th scope="row">{a}</th><td><b>{v}</b></td></tr>' for a, v in known) + '</table>'
    if ask: out += fields('Your professor will give these in class. Write them here:', [f'gv{i} | {a} | | text | opt' for i, a in enumerate(ask, 1)])
    return out + '</div>'
RADIO = ('The radio form is not the optical one. The names below are those of UNC’s own radio project: if a box has another name, or you find a step that is not here, ask before you submit.', [
    ('Target', [('Coordinate Type', 'Galactic Lng/Lat lets you type longitude and latitude in the Milky Way'), ('Galactic Longitude, Galactic Latitude', 'where to point: your longitude, and 0'), ('Min Sun Separation', 'how far from the Sun the dish must point. Leave it as it is'), ('Min Target Elevation', 'at least this high above the horizon. 20')]),
    ('Receiver', [('Current Receiver', 'what is on the telescope today. It must be L-band, the one that hears 1420 MHz'), ('High Resolution Mode', 'splits the frequencies finely, so that small Doppler shifts show'), ('Center Frequency, Secondary Frequency', 'the middle of what is heard. 1420 MHz for both'), ('Channels', 'into how many pieces the frequencies are split. 1024')]),
    ('Path', [('Path Type', 'Track: the dish follows one point'), ('Duration', 'how long it listens, in seconds'), ('Integration Time', 'how often it writes down what it hears, in seconds'), ('Repeat', '0: once is enough')]),
    ('Pay and send', [('Time Account', 'who pays, if the form asks: the class’s account'), ('Submit', 'sends the request. Until then nothing has been asked for')])])
def form_list(site=None, gid=''):
    if gid == 'skynet-milky-way-rotation':
        if (site or SITE) == 'go': return ''      # its radio form is not described in anything we have
        first, steps = RADIO; return _form(first, steps)
    return _form(*FORM[site or SITE])
def _form(first, steps):
    return ('<details class="dig form"><summary><span class="dig-k">Look it up</span> <span class="dig-t">Every setting on the request form, in order</span></summary><div class="dig-body">'
            f'<p>{first}</p>' + ''.join(f'<p><b>{s}</b></p><ul>' + ''.join(f'<li><b>{a}</b>: {b}.</li>' for a, b in l) + '</ul>' for s, l in steps) + '</div></details>')
