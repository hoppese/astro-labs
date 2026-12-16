#!/bin/zsh
# Double-click to edit the lab guides (and the old lesson plans and homework pages) in the browser; the book and Bridges are edited in astro-book. Close this window to stop.
cd "$(dirname "$0")"
(sleep 1.5; open "http://localhost:8135/") &
exec python3 serve.py 8135
