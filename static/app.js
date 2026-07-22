"use strict";

// ---------------------------------------------------------------------------
// State
// ---------------------------------------------------------------------------
const NOTES = window.NOTES;            // [{index, name, freq}], ascending
const NOTE_COUNT = NOTES.length;       // 30
const START_BEATS = 16;

const state = {
  bpm: 120,
  beats: [],       // beats[b] = Set of active note indices
  cursor: 0,       // edit cursor: beat index (row)
  noteCursor: 0,   // edit cursor: note index (column)
  currentName: "untitled",
};

for (let i = 0; i < START_BEATS; i++) state.beats.push(new Set());

// Notes run left→right across the top, ascending (low note at the left).
const COL_ORDER = NOTES.map((n) => n.index);

// cellEls[beat][note] = <div.cell>  ;  rowCells[beat] = [30 cells across]
let cellEls = [];
let rowCells = [];
let beatLabels = [];
let noteHeads = [];

const gridEl = document.getElementById("grid");
const beatLabel = document.getElementById("beatLabel");

// ---------------------------------------------------------------------------
// Grid rendering — beats are rows (scroll vertically), notes are columns
// ---------------------------------------------------------------------------
function renderGrid() {
  const nBeats = state.beats.length;
  gridEl.style.gridTemplateColumns =
    `var(--label-w) repeat(${NOTE_COUNT}, var(--note-w))`;
  gridEl.innerHTML = "";

  cellEls = Array.from({ length: nBeats }, () => new Array(NOTE_COUNT));
  rowCells = Array.from({ length: nBeats }, () => []);
  beatLabels = new Array(nBeats);
  noteHeads = new Array(NOTE_COUNT);

  // Header row: corner + one column header per note (click to preview).
  const corner = document.createElement("div");
  corner.className = "corner";
  gridEl.appendChild(corner);

  for (const noteIdx of COL_ORDER) {
    const note = NOTES[noteIdx];
    const h = document.createElement("div");
    h.className = "colhead" +
      (note.name.includes("#") ? " sharp" : "") +
      (note.name[0].toUpperCase() === "C" ? " anchor" : "");
    h.textContent = note.name;
    h.dataset.note = noteIdx;
    noteHeads[noteIdx] = h;
    gridEl.appendChild(h);
  }

  // One row per beat (top to bottom).
  for (let b = 0; b < nBeats; b++) {
    const label = document.createElement("div");
    label.className = "rowlabel";
    label.textContent = b + 1;
    label.dataset.beat = b;
    beatLabels[b] = label;
    gridEl.appendChild(label);

    for (const noteIdx of COL_ORDER) {
      const note = NOTES[noteIdx];
      const cell = document.createElement("div");
      cell.className = "cell" +
        (note.name.includes("#") ? " sharp" : "") +
        (note.name[0].toUpperCase() === "C" ? " anchor" : "");
      cell.dataset.beat = b;
      cell.dataset.note = noteIdx;
      if (state.beats[b].has(noteIdx)) cell.classList.add("on");
      cellEls[b][noteIdx] = cell;
      rowCells[b].push(cell);
      gridEl.appendChild(cell);
    }
  }

  applyCursorHighlight();
  updateBeatLabel();
}

function updateBeatLabel() {
  beatLabel.textContent = `Beat ${state.cursor + 1} / ${state.beats.length}`;
}

// ---------------------------------------------------------------------------
// Cell editing (click + drag to paint)
// ---------------------------------------------------------------------------
function setCell(beat, note, value) {
  const set = state.beats[beat];
  if (value) set.add(note);
  else set.delete(note);
  const cell = cellEls[beat][note];
  if (cell) cell.classList.toggle("on", value);
}

let painting = false;
let paintValue = true;

function cellFromEvent(e) {
  const t = e.target;
  if (!t.classList || !t.classList.contains("cell")) return null;
  return { beat: +t.dataset.beat, note: +t.dataset.note };
}

gridEl.addEventListener("mousedown", (e) => {
  // Click a beat number (left) to move the cursor.
  const label = e.target.closest ? e.target.closest(".rowlabel") : null;
  if (label) {
    setCursor(+label.dataset.beat);
    return;
  }
  // Click a note name (top) to preview that note.
  const head = e.target.closest ? e.target.closest(".colhead") : null;
  if (head) {
    ensureAudio().then(() => previewNote(+head.dataset.note));
    return;
  }
  const c = cellFromEvent(e);
  if (!c) return;
  e.preventDefault();
  paintValue = !state.beats[c.beat].has(c.note); // toggle vs. what's there
  painting = true;
  setCell(c.beat, c.note, paintValue);
  setCursor(c.beat);
  setNoteCursor(c.note);
  ensureAudio().then(() => { if (paintValue) previewNote(c.note); });
});

gridEl.addEventListener("mouseover", (e) => {
  if (!painting) return;
  const c = cellFromEvent(e);
  if (c) setCell(c.beat, c.note, paintValue);
});

window.addEventListener("mouseup", () => { painting = false; });

// ---------------------------------------------------------------------------
// Cursor — a 2D crosshair: a beat row × a note column
// ---------------------------------------------------------------------------
function applyCursorHighlight() {
  rowCells.forEach((cells, b) => {
    const rowOn = b === state.cursor;
    if (beatLabels[b]) beatLabels[b].classList.toggle("cursor", rowOn);
    cells.forEach((c, j) => {
      const colOn = COL_ORDER[j] === state.noteCursor;
      c.classList.toggle("cursor-row", rowOn);
      c.classList.toggle("cursor-col", colOn);
      c.classList.toggle("cursor-cell", rowOn && colOn);
    });
  });
  noteHeads.forEach((h, noteIdx) => {
    if (h) h.classList.toggle("cursor", noteIdx === state.noteCursor);
  });
}

function setCursor(b) {
  b = Math.max(0, Math.min(state.beats.length - 1, b));
  if (b === state.cursor) return;
  state.cursor = b;
  applyCursorHighlight();
  updateBeatLabel();
  const label = beatLabels[b];
  if (label) label.scrollIntoView({ block: "nearest", inline: "nearest" });
}

function setNoteCursor(n) {
  n = Math.max(0, Math.min(NOTE_COUNT - 1, n));
  if (n === state.noteCursor) return;
  state.noteCursor = n;
  applyCursorHighlight();
  const head = noteHeads[n];
  if (head) head.scrollIntoView({ inline: "nearest", block: "nearest" });
}

// Toggle the note under the crosshair (used by the 't' key).
function toggleAtCursor() {
  const beat = state.cursor;
  const note = state.noteCursor;
  const value = !state.beats[beat].has(note);
  setCell(beat, note, value);
  if (value) ensureAudio().then(() => previewNote(note));
}

// ---------------------------------------------------------------------------
// Structural edits
// ---------------------------------------------------------------------------
function addBeat() {
  state.beats.push(new Set());
  renderGrid();
  setCursor(state.beats.length - 1);
}

function insertBeat() {
  state.beats.splice(state.cursor + 1, 0, new Set());
  const c = state.cursor + 1;
  renderGrid();
  setCursor(c);
}

function duplicateBeat() {
  const copy = new Set(state.beats[state.cursor]);
  state.beats.splice(state.cursor + 1, 0, copy);
  const c = state.cursor + 1;
  renderGrid();
  setCursor(c);
}

function deleteBeat() {
  if (state.beats.length <= 1) {
    state.beats[0] = new Set();
  } else {
    state.beats.splice(state.cursor, 1);
  }
  if (state.cursor >= state.beats.length) state.cursor = state.beats.length - 1;
  renderGrid();
}

function clearAll() {
  if (!confirm("Clear all notes from every beat?")) return;
  state.beats.forEach((s) => s.clear());
  renderGrid();
}

// ---------------------------------------------------------------------------
// Audio (Web Audio API) — synthesized music-box plucks
// ---------------------------------------------------------------------------
let audioCtx = null;
let masterGain = null;

function ensureAudio() {
  if (!audioCtx) {
    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    masterGain = audioCtx.createGain();
    masterGain.gain.value = 0.9;
    masterGain.connect(audioCtx.destination);
  }
  return audioCtx.state === "suspended" ? audioCtx.resume() : Promise.resolve();
}

// Bell-like partials with a fast attack and exponential decay.
const PARTIALS = [
  { mult: 1.0, gain: 1.0 },
  { mult: 2.0, gain: 0.5 },
  { mult: 3.01, gain: 0.22 }, // slightly inharmonic → shimmer
  { mult: 4.9, gain: 0.1 },
];

function playFreq(freq, when, velocity = 1) {
  const master = 0.22 * velocity;
  const env = audioCtx.createGain();
  env.gain.setValueAtTime(0.0001, when);
  env.gain.linearRampToValueAtTime(master, when + 0.004);      // pluck attack
  env.gain.exponentialRampToValueAtTime(0.0001, when + 1.7);   // long ring-out

  const lp = audioCtx.createBiquadFilter();
  lp.type = "lowpass";
  lp.frequency.value = Math.min(9000, freq * 8);
  env.connect(lp).connect(masterGain);

  for (const p of PARTIALS) {
    const osc = audioCtx.createOscillator();
    osc.type = "sine";
    osc.frequency.value = freq * p.mult;
    const g = audioCtx.createGain();
    g.gain.value = p.gain;
    osc.connect(g).connect(env);
    osc.start(when);
    osc.stop(when + 1.9);
  }
}

function previewNote(noteIdx) {
  playFreq(NOTES[noteIdx].freq, audioCtx.currentTime, 1);
}

function scheduleBeat(beatIdx, when) {
  const set = state.beats[beatIdx];
  for (const noteIdx of set) playFreq(NOTES[noteIdx].freq, when);
}

// ---------------------------------------------------------------------------
// Playback (lookahead scheduler)
// ---------------------------------------------------------------------------
const LOOKAHEAD_MS = 25;
const SCHEDULE_AHEAD = 0.12; // seconds

let playing = false;
let schedulerTimer = null;
let nextBeatTime = 0;
let playbackBeat = 0;
let scheduledQueue = []; // {beat, time} for the visual playhead
let rafId = null;
let lastPlayRow = -1;

function secondsPerBeat() {
  return 60.0 / state.bpm;
}

function scheduler() {
  while (nextBeatTime < audioCtx.currentTime + SCHEDULE_AHEAD) {
    scheduleBeat(playbackBeat, nextBeatTime);
    scheduledQueue.push({ beat: playbackBeat, time: nextBeatTime });

    playbackBeat += 1;
    if (playbackBeat >= state.beats.length) {
      if (document.getElementById("loopChk").checked) {
        playbackBeat = 0;
      } else {
        // Let the last beat ring, then stop.
        const endAt = nextBeatTime + secondsPerBeat();
        const remaining = (endAt - audioCtx.currentTime) * 1000;
        schedulerTimer = setTimeout(stop, Math.max(0, remaining));
        return;
      }
    }
    nextBeatTime += secondsPerBeat();
  }
  schedulerTimer = setTimeout(scheduler, LOOKAHEAD_MS);
}

function visualTick() {
  const now = audioCtx.currentTime;
  let cur = -1;
  while (scheduledQueue.length && scheduledQueue[0].time <= now) {
    cur = scheduledQueue.shift().beat;
  }
  if (cur !== -1 && cur !== lastPlayRow) setPlayRow(cur);
  rafId = requestAnimationFrame(visualTick);
}

function setPlayRow(b) {
  if (lastPlayRow >= 0 && rowCells[lastPlayRow]) {
    rowCells[lastPlayRow].forEach((c) => c.classList.remove("play-row"));
    if (beatLabels[lastPlayRow]) beatLabels[lastPlayRow].classList.remove("play");
  }
  if (b >= 0 && rowCells[b]) {
    rowCells[b].forEach((c) => c.classList.add("play-row"));
    if (beatLabels[b]) beatLabels[b].classList.add("play");
    // Keep the playhead centered so the strip scrolls upward as it plays.
    beatLabels[b].scrollIntoView({ block: "center", inline: "nearest" });
  }
  lastPlayRow = b;
}

async function play() {
  await ensureAudio();
  if (playing) return;
  playing = true;
  playbackBeat = state.cursor; // start from the cursor
  scheduledQueue = [];
  nextBeatTime = audioCtx.currentTime + 0.06;
  document.getElementById("playBtn").textContent = "■ Stop";
  scheduler();
  rafId = requestAnimationFrame(visualTick);
}

function stop() {
  playing = false;
  clearTimeout(schedulerTimer);
  cancelAnimationFrame(rafId);
  scheduledQueue = [];
  setPlayRow(-1);
  document.getElementById("playBtn").textContent = "▶ Play";
}

function togglePlay() {
  if (playing) stop();
  else play();
}

// ---------------------------------------------------------------------------
// Save / load
// ---------------------------------------------------------------------------
function serialize() {
  return {
    bpm: state.bpm,
    beats: state.beats.map((s) => Array.from(s).sort((a, b) => a - b)),
  };
}

function loadFrom(data) {
  state.bpm = data.bpm || 120;
  document.getElementById("bpm").value = state.bpm;
  state.beats = (data.beats && data.beats.length ? data.beats : [[]]).map(
    (arr) => new Set(arr)
  );
  state.cursor = 0;
  renderGrid();
}

async function save() {
  const name = prompt("Save as:", state.currentName);
  if (!name) return;
  state.currentName = name;
  const res = await fetch(`/api/composition/${encodeURIComponent(name)}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(serialize()),
  });
  const out = await res.json();
  flash(`Saved “${out.name}”`);
  refreshList(out.name);
}

async function refreshList(selected) {
  const res = await fetch("/api/compositions");
  const names = await res.json();
  const sel = document.getElementById("loadSelect");
  sel.innerHTML = '<option value="">— load —</option>';
  for (const n of names) {
    const opt = document.createElement("option");
    opt.value = n;
    opt.textContent = n;
    if (n === selected) opt.selected = true;
    sel.appendChild(opt);
  }
}

async function loadSelected() {
  const name = document.getElementById("loadSelect").value;
  if (!name) return;
  const res = await fetch(`/api/composition/${encodeURIComponent(name)}`);
  if (!res.ok) return flash("Could not load");
  loadFrom(await res.json());
  state.currentName = name;
  flash(`Loaded “${name}”`);
}

function newComposition() {
  if (!confirm("Start a new, empty composition?")) return;
  stop();
  state.beats = [];
  for (let i = 0; i < START_BEATS; i++) state.beats.push(new Set());
  state.cursor = 0;
  state.currentName = "untitled";
  renderGrid();
}

let flashTimer = null;
function flash(msg) {
  const el = document.getElementById("status");
  el.textContent = msg;
  el.classList.add("show");
  clearTimeout(flashTimer);
  flashTimer = setTimeout(() => el.classList.remove("show"), 1600);
}

// ---------------------------------------------------------------------------
// Wiring
// ---------------------------------------------------------------------------
document.getElementById("playBtn").addEventListener("click", togglePlay);
document.getElementById("prevBtn").addEventListener("click", () => setCursor(state.cursor - 1));
document.getElementById("nextBtn").addEventListener("click", () => setCursor(state.cursor + 1));
document.getElementById("addBtn").addEventListener("click", addBeat);
document.getElementById("insertBtn").addEventListener("click", insertBeat);
document.getElementById("dupBtn").addEventListener("click", duplicateBeat);
document.getElementById("delBtn").addEventListener("click", deleteBeat);
document.getElementById("clearBtn").addEventListener("click", clearAll);
document.getElementById("saveBtn").addEventListener("click", save);
document.getElementById("loadBtn").addEventListener("click", loadSelected);
document.getElementById("newBtn").addEventListener("click", newComposition);

const bpmInput = document.getElementById("bpm");
bpmInput.addEventListener("change", () => {
  const v = Math.max(20, Math.min(400, parseInt(bpmInput.value, 10) || 120));
  state.bpm = v;
  bpmInput.value = v;
});

document.addEventListener("keydown", (e) => {
  if (e.target.tagName === "INPUT" || e.target.tagName === "SELECT") return;
  if (e.code === "Space") { e.preventDefault(); togglePlay(); }
  else if (e.code === "ArrowUp") { e.preventDefault(); setCursor(state.cursor - 1); }
  else if (e.code === "ArrowDown") { e.preventDefault(); setCursor(state.cursor + 1); }
  else if (e.code === "ArrowLeft") { e.preventDefault(); setNoteCursor(state.noteCursor - 1); }
  else if (e.code === "ArrowRight") { e.preventDefault(); setNoteCursor(state.noteCursor + 1); }
  else if (e.key === "t" || e.key === "T") { e.preventDefault(); toggleAtCursor(); }
});

renderGrid();
refreshList();
