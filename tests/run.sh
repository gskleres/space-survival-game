#!/bin/sh
# Packs both pages and runs every check. Pictures of the results land in build/.
set -e
cd "$(dirname "$0")/.." && mkdir -p build
(cd art-generator && python3 pack_intro.py && python3 pack_main_screen.py)
cd build
for t in intro_scenes intro_menu main_screen_all_sizes main_screen_touch; do echo "== $t"; python3 ../tests/$t.py; done
