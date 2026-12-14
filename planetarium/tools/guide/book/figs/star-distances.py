"""Still figures of the chapter 'How far are the stars?' (tools/guide/book/star-distances.html). Run by the build.
parsec: the thin triangle that defines the parsec: 1 au seen from 1 parsec spans 1 arcsecond. Not to scale (said in the note)."""
from bookfig import Figs

F = Figs('star-distances')

# ---------------------------------------------------------------- the parsec
W, H = 760, 220
k = F.kit('parsec')
S, E, N = (92, 150), (92, 66), (676, 150)
s = [f'<path class="wedge" d="M{S[0]},{S[1]} L{E[0]},{E[1]} L{N[0]},{N[1]} Z" fill="#c98a12" fill-opacity="0.14"/>',
     k.ray(*S, *N, 'line', head='none'), k.ray(*E, *N, 'sight'), k.ray(*S, *E, 'line', head='none'),
     k.rightAngle(*S, 0, 90, 10),
     k.sun(*S, 12), k.label(S[0], S[1] + 30, 'Sun', size='sm', anchor='middle'),
     k.earth(*E, 9, lat=90, sun=-90), k.label(E[0], E[1] - 16, 'Earth', size='sm', anchor='middle'),
     k.bracket(*S, *E, off=18, label='1 au', lo=22, size='md'),
     k.star(*N, 5, temp=5600), k.label(N[0] + 14, N[1] + 5, 'star', size='sm'),
     k.arc(*N, 150, 180, 171.8, kind='key', label='1″', lr=178, italic=False),
     k.label((S[0] + N[0]) / 2, S[1] + 26, '1 parsec: about 206,000 au, or 3.26 light-years', size='md', anchor='middle'),
     k.note(W, H - 2, 'not to scale: the real triangle is 206,000 times longer than it is tall')]
F.save('parsec', k, W, H, 'The parsec',
       'A long thin right triangle. Its short side is 1 au, from the Sun to the Earth. Its long side runs from the Sun to a star '
       '1 parsec away. The small angle at the star, between the lines to the Sun and to the Earth, is 1 arcsecond. '
       'A parsec is about 206,000 au, or 3.26 light-years. The drawing is not to scale.', s)
