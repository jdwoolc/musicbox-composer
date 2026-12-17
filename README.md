# 🎵 Music Box Composer

A browser-based composer for the 30-note music-box sold on the website Grand Illusions [here](https://www.grand-illusions.com/products/30-note-music-box-set). Click notes onto a grid,
step through the composition beat by beat, and play it back with a synthesized
music-box sound. Python (Flask) serves the app; the grid and audio run in your
browser via the Web Audio API — so sound works reliably even on WSL2.



## The scale

The 30 available notes, in ascending order, are the standard 30-note music-box
layout:

```
C   D   G   A   B   C1  D1  E1  F1  F#1 G1  G#1 A1  A#1 B1
C2  C#2 D2  D#2 E2  F2  F#2 G2  G#2 A2  A#2 B2  C3  D3  E3
```

The labels match those printed on the standard paper tape (the lowest octave
is unnumbered). The whole set is transposed
up so it sounds in a bright, audible register (see `OCTAVE_OFFSET` in
`notes.py`). Any combination of the 30 notes can be active on any beat.

## Run

```bash
pip install -r requirements.txt
python app.py
```

Then open <http://localhost:5000> in your browser (on WSL2, your Windows
browser works fine).

## Using it

- **Click** a cell to toggle a note on/off for that beat. **Drag** to paint.
- Click a **beat number** (or use `←` / `→`) to move the edit cursor.
- **▶ Play** (or `Space`) plays from the cursor; set **BPM** for tempo, toggle
  **Loop** to repeat.
- **+ Beat / Insert / Duplicate / Delete / Clear** edit the composition length.
- **Save / Load** persist compositions as JSON in `compositions/`.

## Layout

```
app.py             Flask server + save/load API
notes.py           the 30-note scale and frequency mapping
templates/index.html   page markup
static/style.css       styling
static/app.js          grid editor, synth, playback, save/load
compositions/          saved pieces (JSON)
```
