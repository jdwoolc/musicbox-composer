# 🎵 Music Box Composer

A browser-based composer for 30-note music-box strips. Click notes onto a grid,
step through the composition beat by beat, and play it back with a synthesized
music-box sound. Python (Flask) serves the app; the grid and audio run in your
browser via the Web Audio API — so sound works reliably even on WSL2.

## The scale

The 30 available notes, in ascending order, are the standard 30-note music-box
layout:

```
C1  D1  G1  A1  B1  C2  D2  E2  F2  F#2 G2  G#2 A2  A#2 B2
C3  C#3 D3  D#3 E3  F3  F#3 G3  G#3 A3  A#3 B3  C4  D4  E4
```

The octave numbers are the strip's own numbering. The whole set is transposed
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
