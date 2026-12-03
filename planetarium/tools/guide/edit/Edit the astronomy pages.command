#!/bin/zsh
# Double-click to edit the astronomy homework pages and book chapters in the browser. Close this window to stop.
cd "$(dirname "$0")"
(sleep 1.5; open "http://localhost:8135/") &
exec python3 serve.py 8135
