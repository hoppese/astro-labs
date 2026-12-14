"""tools/guide/book/figs/bookfig.py: the shared helper for the book's still figures. SHARED AND FROZEN: chapter writers use it,
they never edit it (the standard is tools/guide/book/BOOK.md; the figure rules are tools/guide/FIGURES.md).

Each chapter's still figures come from that chapter's own script, tools/guide/book/figs/<chapter id>.py:

    from bookfig import Figs, B, C              # B = the figure kit (bodies.py), C = charts (chartkit.py)
    F = Figs('star-distances')                  # the chapter id
    k = F.kit('parsec')                         # one kit per figure; its ids start with 'star-distances-parsec'
    s = [k.sun(80, 150, 20), k.label(80, 190, 'Sun', size='sm', anchor='middle'), k.note(760, 300, 'not to scale')]
    F.save('parsec', k, 760, 300, 'Short title', 'A full description of what the figure shows.', s)

F.save writes tools/guide/book/figs/star-distances-parsec.svg.html, and the chapter places it with
    <figure><!--FIG:star-distances-parsec--><figcaption>...</figcaption></figure>
The build (book_build.py) runs a chapter's script whenever the script or the kit is newer than the newest of its figures, so
writers only run `python3 build.py`. Run a script by hand (python3 tools/guide/book/figs/<id>.py) to see its errors.
"""
import os, sys

FIGS = os.path.dirname(os.path.abspath(__file__))
GUIDE = os.path.dirname(os.path.dirname(FIGS))           # tools/guide
if GUIDE not in sys.path: sys.path.insert(0, GUIDE)
import bodies as B                                       # noqa: E402  (the kit, after the path is set)
import chartkit as C                                     # noqa: E402


class Figs:
    """The still figures of one chapter."""

    def __init__(self, chapter):
        self.ch = chapter
        self.saved = []

    def kit(self, name):
        """A figure kit for the figure called name (its ids are prefixed '<chapter>-<name>', unique on the page)."""
        return B.Kit(f'{self.ch}-{name}')

    def save(self, name, k, w, h, title, desc, inner):
        """Write the figure: k.svg(w, h, title, desc, inner) to figs/<chapter>-<name>.svg.html. inner: a string or a list."""
        if not isinstance(inner, str): inner = '\n'.join(inner)
        path = os.path.join(FIGS, f'{self.ch}-{name}.svg.html')
        svg = k.svg(w, h, title, desc, inner)
        old = open(path, encoding='utf8').read() if os.path.exists(path) else None
        if svg != old: open(path, 'w', encoding='utf8').write(svg)
        else: os.utime(path)                             # unchanged: mark it fresh, so the build does not run the script again
        self.saved.append(path)
        return path
