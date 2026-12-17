"""The 30-note music-box scale.

The notes below are the standard 30-note music-box strip layout, in ascending
order, labelled exactly as printed on the paper tape. The tape's octave numbers
are its own (the lowest octave has no number at all), not scientific pitch
notation -- so we transpose the whole set up by ``OCTAVE_OFFSET`` octaves to
land in a bright, audible register that sounds like a real music box.
"""

# Ascending order, exactly as printed on a 30-note music-box strip.
NOTE_NAMES = [
    "C", "D", "G", "A", "B", "C1", "D1", "E1", "F1", "F#1",
    "G1", "G#1", "A1", "A#1", "B1", "C2", "C#2", "D2", "D#2", "E2",
    "F2", "F#2", "G2", "G#2", "A2", "A#2", "B2", "C3", "D3", "E3",
]

# Shift every note up this many octaves from scientific pitch so the lowest
# note (labelled "C") sounds at C3 (~131 Hz) and the top ("E3") at E6 (~1319 Hz).
OCTAVE_OFFSET = 3

_SEMITONES = {
    "C": 0, "C#": 1, "D": 2, "D#": 3, "E": 4, "F": 5,
    "F#": 6, "G": 7, "G#": 8, "A": 9, "A#": 10, "B": 11,
}


def note_frequency(name, octave_offset=OCTAVE_OFFSET):
    """Return the frequency in Hz for a strip label like ``"C"`` or ``"F#2"``.

    A label with no octave digit belongs to the strip's lowest octave (0).
    """
    if name[-1].isdigit():
        octave, letter = int(name[-1]), name[:-1].upper()
    else:
        octave, letter = 0, name.upper()
    semitone = _SEMITONES[letter]
    midi = (octave + 1 + octave_offset) * 12 + semitone
    return 440.0 * 2 ** ((midi - 69) / 12.0)


# Precomputed view of the scale for the frontend: name, frequency, and index.
NOTES = [
    {"index": i, "name": name, "freq": round(note_frequency(name), 3)}
    for i, name in enumerate(NOTE_NAMES)
]
