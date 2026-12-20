"use strict";
const M = require("./musa-core"),
  S = require("./studio"),
  fs = require("node:fs"),
  assert = require("node:assert/strict");
const names = Object.keys(M.INST),
  modes = Object.keys(M.SC),
  emotions = Object.keys(M.EMO);
const stats = {
  projects: 0,
  variants: 0,
  events: 0,
  accompaniment: 0,
  borrowed: 0,
  inversions: 0,
  modulations: 0,
  actions: 0,
  lab: 0,
  review: 0,
};
const tuple = (n) => [n.t, n.d, n.p, n.v];
const failures = {};
function check(condition, type, detail) {
  if (!condition) {
    failures[type] ??= { count: 0, detail };
    failures[type].count++;
  }
}
for (let seed = 1; seed <= 120; seed++) {
  const o = {
    seed,
    key: seed % 12,
    scaleId: modes[seed % modes.length],
    emotion: emotions[seed % 18],
    emotion2: emotions[(seed + 7) % 18],
    mix: seed % 101,
    bars: [2, 4, 8, 16, 32][seed % 5],
    ts: [
      [4, 4],
      [6, 8],
      [3, 4],
      [5, 4],
      [7, 8],
    ][Math.floor(seed / 5) % 5],
    ternary: seed % 2 === 1,
    swing: 0.65,
    acc: names,
    modulate: ["none", "relative", "dominant", "parallel"][seed % 4],
    inversions: seed % 3 === 2,
    octave: (seed % 3) - 1,
    ctl: {
      poly: seed % 2 ? 80 : 0,
      rich: seed % 101,
      hum: 100,
      bass: seed % 101,
      harm: seed % 101,
    },
  };
  const P = M.compose(o);
  P.variants = Object.fromEntries(
    names.map((name, i) => [name, "ABC"[(seed + i) % 3]]),
  );
  P.playChords = true;
  stats.projects++;
  if (!P.eval.pass) stats.review++;
  stats.proposals = (stats.proposals || 0) + P.reviews.length;
  stats.rejected =
    (stats.rejected || 0) + P.reviews.filter((r) => !r.pass).length;
  const H = JSON.stringify(P.H);
  for (const s of P.H) {
    if (s.borrowed) stats.borrowed++;
    if (s.modulating) stats.modulations++;
    if (s.inv) stats.inversions++;
    assert.equal(M.pc(M.chordNotes({ H: [s] })[0].p), s.structural[s.inv]);
  }
  for (const name of names) {
    const vs = P.acc[name];
    check(
      new Set(
        Object.values(vs).map((ns) =>
          JSON.stringify(ns.map((n) => tuple(n).slice(0, 3))),
        ),
      ).size === 3,
      "variantes " + name,
      seed,
    );
    for (const v in vs) {
      stats.variants++;
      const ns = vs[v];
      if (M.INST[name].k === "bass")
        for (const s of P.H) {
          const n = ns.find((n) => n.t === s.t);
          check(
            n && M.pc(n.p) === (o.inversions ? s.structural[s.inv] : s.root),
            "bajo",
            seed,
          );
        }
      for (const n of ns) {
        stats.accompaniment++;
        const s = M.harmonyAt(P.H, n.t),
          nx = P.H[P.H.indexOf(s) + 1],
          x = M.pc(n.p);
        check(
          n.d > 0 && n.t >= s.t && n.t + n.d <= s.t + s.d,
          "duración " + name,
          { seed, n },
        );
        const target = nx?.structural[o.inversions ? nx.inv : 0];
        const anticip = n.fn === "anticipación" && x === target;
        const approach =
          n.fn === "aproximación" && [1, 11].includes(M.pc(x - target));
        const suspension =
          n.fn === "suspensión" &&
          M.pc(x - s.root) === 5 &&
          ns.some((z) => z.t === n.t + n.d && z.p < n.p && n.p - z.p <= 2);
        check(
          s.structural.includes(x) ||
            s.tensions.includes(x) ||
            anticip ||
            approach ||
            suspension,
          "armonía " + name,
          { seed, n, ch: s.chord.name },
        );
      }
    }
  }
  const tracks = S.tracks(P),
    midi = M.parseMidi(M.toMidi(tracks, P.o));
  assert.deepEqual(midi.ts, o.ts);
  assert.equal(midi.ppq, 480);
  tracks.forEach((tr, i) => {
    stats.events += tr.notes.length;
    check(
      JSON.stringify(midi.tracks[i + 1].notes.map(tuple)) ===
        JSON.stringify(tr.notes.map(tuple)),
      "MIDI " + tr.name,
      seed,
    );
    for (const n of tr.notes)
      check(
        Number.isInteger(n.t) &&
          n.t >= 0 &&
          n.d > 0 &&
          n.t + n.d <= P.o.bars * P.o.barT,
        "tiempo " + tr.name,
        { seed, n },
      );
  });
  assert.equal(H, JSON.stringify(P.H));
  if (seed <= 6) {
    P.lead[0].lock = true;
    P.H[0].lock = true;
    const before = JSON.stringify(P);
    for (const action in S.actions) {
      const q = S.assist(P, action, 0, 2 * P.o.barT);
      assert.deepEqual(q.lead[0], P.lead[0]);
      assert.equal(JSON.stringify(P), before);
      if (action === "pitch")
        assert.deepEqual(
          q.lead.map((n) => [n.t, n.d]),
          P.lead.map((n) => [n.t, n.d]),
        );
      if (action === "rhythm")
        assert.deepEqual(
          q.lead.map((n) => n.p),
          P.lead.map((n) => n.p),
        );
      stats.actions++;
    }
    for (const style in S.styles) {
      const src = S.copy(P);
      if (["key", "mode"].includes(style)) src.H[0].lock = false;
      const q = S.lab(src, style, 5, "dorian");
      assert.deepEqual(q.lead, src.lead);
      assert.deepEqual(q.poly, src.poly);
      if (src.H[0].lock) assert.deepEqual(q.H[0], src.H[0]);
      stats.lab++;
    }
  }
}
const known = M.compose({ bars: 2, key: 0, scaleId: "major" });
known.lead = [
  { p: 60, t: 0, d: 960, v: 100, voice: 0 },
  { p: 61, t: 960, d: 960, v: 90, voice: 0 },
];
known.poly = [64, 67].map((p) => ({ p, t: 0, d: 960, v: 80, voice: 1 }));
const result = S.analyze(known);
assert(result.windows[0].explicit.includes("C"));
assert(result.outside.some((n) => n.p === 61));
assert.equal(result.paths.length, 3);
console.log(stats, failures);
fs.writeFileSync(
  "studio-results.json",
  JSON.stringify({ stats, failures }, null, 2),
);
if (Object.keys(failures).length) process.exitCode = 1;
