// guide/book/book.js: what every book chapter (and homework page) shares: it loads the lab guides' widget kit (../guide.js,
// which mounts its own widgets, such as 'months' or 'moon-apsides', wherever a page uses them) and turns each sim card
// (<figure class="sim" data-sim>), video and textbook frame into the real thing on request. A chapter's OWN interactive
// figures are in guide/book/ix/<chapter id>.js (built on ./ix/kit.js), loaded by the build on that chapter only.
import '../guide.js';

// ------------------------------------------------------------------ the sims
for (const fig of document.querySelectorAll('figure.sim[data-sim]')) {
  const b = fig.querySelector('.sim-load');
  if (b) b.addEventListener('click', () => {
    const fr = document.createElement('iframe');
    fr.src = fig.dataset.sim; fr.title = fig.querySelector('.sim-head b').textContent; fr.loading = 'lazy';
    fr.setAttribute('allow', 'fullscreen');
    fig.querySelector('.sim-slot').replaceWith(fr);
  });
}
for (const fig of document.querySelectorAll('figure.vid[data-video]')) {
  const b = fig.querySelector('.vid-load');
  if (b) b.addEventListener('click', () => {
    const fr = document.createElement('iframe');
    fr.src = `https://www.youtube-nocookie.com/embed/${encodeURIComponent(fig.dataset.video)}?autoplay=1&rel=0`;
    fr.title = fig.querySelector('.sim-head b').textContent.replace(/^▶ /, '');
    fr.setAttribute('allow', 'autoplay; encrypted-media; picture-in-picture; fullscreen');
    fig.querySelector('.sim-slot').replaceWith(fr);
  });
}

// the textbook: OpenStax's page in a frame, loaded the first time its fold is opened
for (const fig of document.querySelectorAll('figure.sim[data-os]')) {
  const fold = fig.closest('details');
  const load = () => {
    if (fig.querySelector('iframe')) return;
    const fr = document.createElement('iframe');
    fr.src = fig.dataset.os; fr.title = fig.querySelector('.sim-head b').textContent; fr.loading = 'lazy';
    fig.querySelector('.sim-slot').replaceWith(fr);
  };
  if (!fold) load(); else fold.addEventListener('toggle', () => { if (fold.open) load(); });
}
