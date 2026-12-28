#!/bin/sh
# Packs the game and both mockups, and runs every check. Pictures and the full output land in build/.
cd "$(dirname "$0")/.." && mkdir -p build || exit 1
python3 tools/pack_game.py && (cd art-generator && python3 pack_intro.py && python3 pack_main_screen.py) || exit 1
cd build
for part in sizes playthrough mistakes; do python3 ../tests/game.py $part > game_$part.txt 2>&1 & done
wait
cat game_*.txt
# The mockups only need checking when they change: tests/run.sh mockups
[ "$1" = mockups ] && for t in intro_scenes intro_menu main_screen_all_sizes main_screen_touch; do echo "== $t"; python3 ../tests/$t.py; done
! grep -q PROBLEMS game_*.txt && [ "$(grep -l 'No problems' game_*.txt | wc -l)" = 3 ]
