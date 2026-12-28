#!/bin/sh
# Redraws all the art and replaces the PNG files in mockups/ and game/art/. Takes roughly 10 to 15 minutes on two processor cores.
# Needs g++ with OpenMP, and Python with Pillow.
set -e
cd "$(dirname "$0")" && mkdir -p raw
g++ -O3 -march=native -ffast-math -fopenmp -w art.cpp -o art
g++ -O3 -march=native -ffast-math -fopenmp -w room.cpp -o roomgen
./art && python3 intro_to_png.py
./roomgen && python3 main_screen_to_png.py
cp ../mockups/intro/art/*.png ../game/art/ && cp ../mockups/main-screen/art/*.png ../game/art/
