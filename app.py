"""Flask backend for the music-box composer.

Serves the single-page editor and provides save/load endpoints. All the
interesting work (grid editing + audio) happens in the browser; this process
just serves the app and persists compositions as JSON files.
"""

import json
import os

from flask import Flask, jsonify, render_template, request

from notes import NOTES, NOTE_NAMES

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
COMP_DIR = os.path.join(BASE_DIR, "compositions")
os.makedirs(COMP_DIR, exist_ok=True)

app = Flask(__name__)


def _safe_name(name):
    """Reduce an arbitrary title to a safe bare filename (no path parts)."""
    keep = "".join(c for c in name if c.isalnum() or c in ("-", "_", " ")).strip()
    return keep or "untitled"


def _sanitize(data):
    """Validate and normalize a composition payload from the client."""
    try:
        bpm = int(data.get("bpm", 120))
    except (TypeError, ValueError):
        bpm = 120
    bpm = max(20, min(400, bpm))

    n = len(NOTE_NAMES)
    beats = []
    for beat in data.get("beats", []):
        try:
            active = sorted({int(i) for i in beat if 0 <= int(i) < n})
        except (TypeError, ValueError):
            active = []
        beats.append(active)
    if not beats:
        beats = [[]]
    return {"bpm": bpm, "beats": beats}


@app.route("/")
def index():
    return render_template("index.html", notes=NOTES)


@app.route("/api/compositions")
def list_compositions():
    files = [f[:-5] for f in os.listdir(COMP_DIR) if f.endswith(".json")]
    return jsonify(sorted(files))


@app.route("/api/composition/<name>", methods=["GET"])
def load_composition(name):
    path = os.path.join(COMP_DIR, _safe_name(name) + ".json")
    if not os.path.exists(path):
        return jsonify({"error": "not found"}), 404
    with open(path) as fh:
        return jsonify(json.load(fh))


@app.route("/api/composition/<name>", methods=["POST"])
def save_composition(name):
    safe = _safe_name(name)
    payload = _sanitize(request.get_json(force=True) or {})
    with open(os.path.join(COMP_DIR, safe + ".json"), "w") as fh:
        json.dump(payload, fh, indent=2)
    return jsonify({"ok": True, "name": safe})


@app.route("/api/composition/<name>", methods=["DELETE"])
def delete_composition(name):
    path = os.path.join(COMP_DIR, _safe_name(name) + ".json")
    if os.path.exists(path):
        os.remove(path)
    return jsonify({"ok": True})


if __name__ == "__main__":
    app.run(host="127.0.0.1", port=5000, debug=True)
