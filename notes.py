"""The 30-note music-box scale.

The notes below are the standard 30-note music-box strip layout, in ascending
order. The octave numbers in the labels are the music-box strip's own numbering
(they restart), not scientific pitch notation -- so we transpose the whole set
up by ``OCTAVE_OFFSET`` octaves to land in a bright, audible register that
sounds like a real music box.
"""

# Ascending order, exactly as printed on a 30-note music-box strip.
NOTE_NAMES = [
    "C1", "D1", "G1", "A1", "B1", "C2", "d2", "e2", "f2", "f#2",
    "G2", "G#2", "A2", "A#2", "B2", "C3", "C#3", "D3", "D#3", "E3",
    "F3", "F#3", "G3", "G#3", "A3", "A#3", "B3", "C4", "D4", "E4",
]

# Shift every note up this many octaves from scientific pitch so the lowest
# note (labelled "C1") sounds at C3 (~131 Hz) and the top ("E4") at E6 (~1319 Hz).
OCTAVE_OFFSET = 2

_SEMITONES = {
    "C": 0, "C#": 1, "D": 2, "D#": 3, "E": 4, "F": 5,
    "F#": 6, "G": 7, "G#": 8, "A": 9, "A#": 10, "B": 11,
}


def note_frequency(name, octave_offset=OCTAVE_OFFSET):
    """Return the frequency in Hz for a strip label like ``"C1"`` or ``"f#2"``."""
    octave = int(name[-1])
    letter = name[:-1].upper()
    semitone = _SEMITONES[letter]
    midi = (octave + 1 + octave_offset) * 12 + semitone
    return 440.0 * 2 ** ((midi - 69) / 12.0)


# Precomputed view of the scale for the frontend: name, frequency, and index.
NOTES = [
    {"index": i, "name": name, "freq": round(note_frequency(name), 3)}
    for i, name in enumerate(NOTE_NAMES)
]
