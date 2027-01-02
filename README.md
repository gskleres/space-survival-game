# Space survival game

A turn-based, pixel art, roguelike survival game set in an escape pod on a hostile planet. Working title: Voidflight.

The current version is 0.4. `docs/patches.md` lists what is in it.

| Folder | What it holds |
|---|---|
| `docs/` | The design so far, the notes for the next patch, and the patch list |
| `game/` | The game |
| `game/data/` | Its numbers and text, to edit by hand |
| `mockups/` | The two approved mockups from before 0.1, kept to compare the game against |
| `art-generator/` | The programs that draw all the art |
| `tools/` | Packs the game into one page |
| `tests/` | Checks at phone, tablet and computer sizes |
| `third-party/` | The licenses for the Jersey 15 font and js-yaml, which reads the YAML files |

`CLAUDE.md` holds the owner's workflow and version rules.

## Where to play

Private pages, visible only to the owner unless they share them:

- **The game: https://claude.ai/artifact/7LgUNN2c74vFMfaiGWZngt**
- Intro and menu mockup: https://claude.ai/artifact/GyreHVxp8fmHEK572bQqrB
- Main screen mockup: https://claude.ai/artifact/E3vkqKapQxgRnACwP3xySn

## Changing text and numbers

Everything is in `game/data/`:

- `difficulty.csv`: what each difficulty level starts with
- `rules.csv`: how fast things are used up, the length of the day, and the numbers behind drones, repairs and the beacon. `game_length` shrinks the beacon's numbers: 1 is the owner's full length, 0.2 is 5 times shorter
- `thirst.csv`: the thirst labels, and the thirst each one starts from. A label with no name isn't shown.
- `stats.csv`: the name and maximum of each number the game keeps track of
- `timing.csv`: how long the parts of the intro and menu take, and how fast a tap fast forwards, and how the glow on phones pulses
- `intro.yaml`: the intro's text, and when each text starts
- `text.yaml`: the text on the main screen and the next action bar, in the log, what the Pod AI says, and the Game Over and Rescued screens

CSV files open in any spreadsheet program; save them as CSV with commas. YAML files open in any text editor. Keep the ids in the first column of the CSV files as they are, because the code looks them up.

To see a change offline, with Python installed: run `python3 -m http.server` in the `game` folder, open http://localhost:8000 and reload after each edit. If a file has a mistake, the game shows the file and line instead of starting. Opening `index.html` directly doesn't work, because browsers block data files that way.

`python3 tools/pack_game.py` packs the game and its data into one file, `build/Voidflight.html`, which opens anywhere. The private page is that file.

## Redrawing the art

`art-generator/build.sh` redraws everything and replaces the images in `mockups/`, then copies them to `game/art/`. It needs g++ with OpenMP, and Python with Pillow.

- `art.cpp` draws the intro and menu; `room.cpp` draws the main screen and reuses parts of `art.cpp`.
- Scenes are modeled as 3D shapes, lit, then reduced to a small palette with 4 x 4 ordered dithering.
- To redraw one part of the intro: `./art a` (the fall), `./art b` (pod window), `./art c` (the planet) or `./art m` (menu).
- `mockups/main-screen/art/` also holds copies of `sky`, `far1`, `far2` and `ground` from the intro, used in the monitor. Copy them again if they change.
- In `main-screen/art`, `room_L_*` is the wide layout and `room_P_*` the upright one. `_off` and `_on` are the broken light. `_map` and `_shut` say what is clickable where. `_pod_*` is the closed stasis pod.
- A full redraw matches the images in use pixel for pixel, except for a small patch of the open stasis pod's glass in the four `room_*_off` and `room_*_on` images (under 0.5% of each).

## Running the checks

`tests/run.sh` packs the game and both mockups into single HTML files in `build/` and checks the game in Chrome, including the rules and that the intro and menu still look exactly like the mockup. When their look is changed on purpose, drop that comparison from `tests/game.py`. The main screen has changed since its mockup, so it isn't compared. `tests/run.sh mockups` also runs the older checks of the mockups themselves.
