"use strict";
const fs = require("node:fs"),
  assert = require("node:assert/strict");
const root = process.argv.includes("--before")
  ? "./respaldo/pre-auditoria/"
  : "./";
const M = require(root + "musa-core"),
  G = require(root + "genre-engine"),
  ids = Object.keys(G.profiles);
const mode = process.argv[2] || "safe";
const sum = {
  projects: 0,
  events: 0,
  poly: 0,
  bass: 0,
  badRoot: 0,
  strongOutside: 0,
  unresolvedJumps: 0,
  heldOutside: 0,
  closePairs: 0,
  crossChord: 0,
  midiMismatch: 0,
  outOfRange: 0,
  missingPoly: 0,
  offGridSync: 0,
};
const projects = [],
  classes = [0, 0, 0, 0];
function run(i) {
  const id = ids[i % ids.length],
    variant = "ABC"[i % 3];
  const p = M.compose({
    key: i % 12,
    bpm: 83 + (i % 63),
    seed: 901 + i,
    bars: [4, 8][i % 2],
    scaleId: ["minor", "major", "phrygian", "harmonic", "dorian"][i % 5],
    ts: [
      [4, 4],
      [3, 4],
      [6, 8],
      [5, 4],
      [7, 8],
    ][Math.floor(i / 5) % 5],
    ternary: i % 4 === 1,
    swing: (i % 7) / 10,
    identity: { mix: [{ id, weight: 1 }] },
    acc: ["808", "keys", "pad", "counter"],
    modulate: i % 7 ? "none" : "relative",
    ctl: { poly: 45 + (i % 56), rich: 25 + (i % 76), chrom: i % 99 },
    freedom: mode,
  });
  const { lead, poly, H, o } = p;
  const data = {
    ...Object.fromEntries(Object.keys(sum).map((k) => [k, 0])),
    id,
    key: o.key,
    seed: o.seed,
    variant,
  };
  const tracks = {
    lead,
    poly,
    ...Object.fromEntries(
      Object.entries(p.acc).map(([k, v]) => [k, v[variant]]),
    ),
  };
  for (const x of require("./harmony-guard").diagnose(p, tracks).items)
    classes[x.rank]++;
  const notes = Object.entries(tracks)
    .flatMap(([k, a]) => a.map((n) => ({ ...n, k })))
    .sort((a, b) => a.t - b.t);
  data.projects = 1;
  data.events = notes.length;
  data.poly = poly.filter((n) =>
    lead.some((x) => x.t < n.t + n.d && n.t < x.t + x.d && x.p !== n.p),
  ).length;
  if (!data.poly) data.missingPoly++;
  for (const s of H) {
    const n = tracks["808"].find((n) => n.t === s.t);
    data.bass++;
    if (!n || n.p % 12 !== s.root) data.badRoot++;
  }
  for (const [j, n] of lead.entries()) {
    if (
      (n.strong || n.t % o.pulse === 0) &&
      !M.chordPcs(M.harmonyAt(H, n.t).chord).includes(n.p % 12)
    )
      data.strongOutside++;
    if (
      j &&
      lead[j + 1] &&
      Math.abs(n.p - lead[j - 1].p) > 7 &&
      Math.abs(n.p - lead[j + 1].p) > 3
    )
      data.unresolvedJumps++;
  }
  for (const [j, n] of notes.entries()) {
    if (
      n.p < 0 ||
      n.p > 127 ||
      n.t < 0 ||
      n.d <= 0 ||
      n.t + n.d > o.bars * o.barT
    )
      data.outOfRange++;
    for (const s of H) {
      const length = Math.min(n.t + n.d, s.t + s.d) - Math.max(n.t, s.t);
      if (length <= 0) continue;
      if (
        !M.chordPcs(s.chord).includes(n.p % 12) &&
        !s.tensions.includes(n.p % 12)
      ) {
        if (s.t > n.t) data.crossChord++;
        if (length >= 120) data.heldOutside++;
      }
    }
    for (let l = j + 1; l < notes.length && notes[l].t < n.t + n.d; l++) {
      const x = notes[l],
        d = Math.abs(x.p - n.p);
      if ((d === 1 || d === 13) && Math.min(n.t + n.d, x.t + x.d) - x.t >= 120)
        data.closePairs++;
    }
  }
  const ons = new Map();
  const midiTracks = Object.entries(tracks).map(([name, ns], ch) => ({
    name,
    ch,
    notes: M.finalize(ns, o),
  }));
  const file = M.parseMidi(M.toMidi(midiTracks, o));
  assert.equal(file.bpm, o.bpm);
  assert.equal(file.ppq, 480);
  for (const [k, tr] of midiTracks.entries()) {
    const tuple = (n) => [n.t, n.d, n.p, n.v].join(",");
    if (
      JSON.stringify(tr.notes.map(tuple).sort()) !==
      JSON.stringify(file.tracks[k + 1].notes.map(tuple).sort())
    )
      data.midiMismatch++;
    for (const n of tr.notes) {
      if (ons.has(n.gt) && ons.get(n.gt) !== n.t) data.offGridSync++;
      ons.set(n.gt, n.t);
    }
  }
  for (const k in sum) sum[k] += data[k];
  projects.push(data);
}
for (let i = 0; i < 100; i++) run(i);
console.log(mode, sum, classes);
fs.writeFileSync(
  "audit-" + mode.replace("--", "") + ".json",
  JSON.stringify({ sum, classes, projects }, null, 2),
);
if (mode === "safe")
  for (const k of [
    "badRoot",
    "midiMismatch",
    "offGridSync",
    "outOfRange",
    "missingPoly",
  ])
    assert.equal(sum[k], 0, k);
