# Space survival game

A turn-based, pixel art, roguelike survival game set in an escape pod on a hostile planet. Working title: Voidflight.

Nothing here is a numbered version yet. The two mockups come before 0.1.

| Folder | What it holds |
|---|---|
| `docs/` | The design so far, and the patch list |
| `mockups/intro/` | The opening cutscene and main menu |
| `mockups/main-screen/` | The main play screen, inside the pod |
| `art-generator/` | The programs that draw all the art |
| `tests/` | Checks at phone, tablet and computer sizes |
| `third-party/` | The license for the Jersey 15 font |

`CLAUDE.md` holds the owner's workflow and version rules.

## Where to see the mockups

Private pages, visible only to the owner unless they share them:

- Intro and menu: https://claude.ai/artifact/GyreHVxp8fmHEK572bQqrB
- Main screen: https://claude.ai/artifact/E3vkqKapQxgRnACwP3xySn

## Changing text and numbers

Until 0.1 moves them into data files, they sit at the top of the code:

- `mockups/intro/intro.js`: the intro's text, and most of its timing
- `mockups/main-screen/room.js`: the day, log messages, stats and stockpiles

## Redrawing the art

`art-generator/build.sh` redraws everything and replaces the images in `mockups/`. It needs g++ with OpenMP, and Python with Pillow.

- `art.cpp` draws the intro and menu; `room.cpp` draws the main screen and reuses parts of `art.cpp`.
- Scenes are modeled as 3D shapes, lit, then reduced to a small palette with 4 x 4 ordered dithering.
- To redraw one part of the intro: `./art a` (the fall), `./art b` (pod window), `./art c` (the planet) or `./art m` (menu).
- `mockups/main-screen/art/` also holds copies of `sky`, `far1`, `far2` and `ground` from the intro, used in the monitor. Copy them again if they change.
- In `main-screen/art`, `room_L_*` is the wide layout and `room_P_*` the upright one. `_off` and `_on` are the broken light. `_map` and `_shut` say what is clickable where. `_pod_*` is the closed stasis pod.
- A full redraw matches the images in use pixel for pixel, except for a small patch of the open stasis pod's glass in the four `room_*_off` and `room_*_on` images (under 0.5% of each).

## Running the checks

`tests/run.sh` packs both pages into single HTML files in `build/` and checks them in Chrome.
