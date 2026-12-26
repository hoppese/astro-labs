// tools/guide/tests/controls.test.js: a part of a guide opens the planetarium at one step of its activity (at:). Every button of the activity's
// panel that the part names must be in that step: else the student is told to press something that is not on the screen (clusters, 2026-12-26).
const { test } = require('node:test'), assert = require('node:assert'), fs = require('node:fs'), path = require('node:path');
const GUIDE = path.join(__dirname, '../../../guide'), LABS = path.join(__dirname, '../../../js/labs');
const plain = (s) => s.replace(/<[^>]*>/g, ' ').replace(/&\w+;|&#\d+;/g, ' ').replace(/[’']/g, '’').replace(/\s+/g, ' ').trim();
// controls that are on the screen at every step: in the Two observers card, and in the tools menu
const ALWAYS = { 'Swap observers': 'compare', 'Earth seen square-on': 'compare', 'Outline of the Earth’s shadow': '' };
test('every button a part names is in the step it opens', async () => {
  const { LABS: all } = await import(path.join(LABS, 'presets.js')), { stepText } = await import(path.join(LABS, 'via-guide.js')), { link } = await import(path.join(LABS, '../lab-link/link.js')), { rowHidden, running } = await import(path.join(LABS, 'hidden.js'));
  link.inline = true; let parts = 0, named = 0; const bad = [];
  for (const f of fs.readdirSync(GUIDE).filter((x) => x.endsWith('.html'))) {
    const t = fs.readFileSync(path.join(GUIDE, f), 'utf8'), A = all.find((l) => l.id === f.slice(0, -5)); if (!t.includes('<main data-guide') && !/<main[^>]* data-guide/.test(t) || !A) continue;
    const buttons = A.steps.map((_, k) => [...stepText(A, k).matchAll(/<button[^>]*data-do=[^>]*>(.*?)<\/button>/g)].map((m) => plain(m[1])));
    for (const [, id, at, body] of t.matchAll(/<section class="step" id="([^"]+)"([^>]*)>([\s\S]*?)<\/section>/g)) {
      const k = (/ data-at="(\d+)"/.exec(at) || [])[1], words = plain(body.replace(/<aside class="dig"[\s\S]*?<\/aside>|<details[\s\S]*?<\/details>|<div class="rc"[\s\S]*?<\/div>/g, '')); parts += 1;
      if (k && !buttons[k - 1]) { bad.push(`${f} ${id}: no step ${k}`); continue; }
      for (const b of new Set(buttons.flat())) if (b.length > 3 && words.includes(b)) { named += 1; if (!(b in ALWAYS && (!ALWAYS[b] || (A.setup.tools || []).includes(ALWAYS[b]))) && !(k && buttons[k - 1].includes(b))) bad.push(`${f} ${id}: “${b}” is in step ${buttons.map((l, j) => (l.includes(b) ? j + 1 : 0)).filter(Boolean)}, and the part opens step ${k}`); }
      // a row of the object's panel that the part says to read or send must not be one that this activity hides
      running.id = A.id; for (const [, r] of body.matchAll(/<b>((?:RA \/ Dec|Az \/ Alt|Ecliptic lon \/ lat|Hour angle|Distance|Light time|Angular diameter|Magnitude|Illuminated|Redshift z|Transit|Rise \/ Set)[^<]*)<\/b>/g)) if (rowHidden(plain(r))) bad.push(`${f} ${id}: the row “${plain(r)}” is hidden in this activity`); running.id = null;
    }
  }
  assert.ok(parts > 150 && named >= 12, `${parts} parts, ${named} buttons looked at`); assert.deepEqual(bad, []);
});
