"use strict";
const M = require("./musa-core"),
  G = require("./genre-engine"),
  D = require("./genre-midi");
const assert = require("node:assert/strict"),
  fs = require("node:fs");
const genres = Object.keys(G.profiles),
  acc = ["808", "keys", "counter"];
const identity = (id) => ({ mix: [{ id, weight: 1 }] });
const compose = (id, seed, opts = {}) =>
  M.compose({
    seed,
    key: 2,
    scaleId: "minor",
    bpm: 110,
    bars: 4,
    acc,
    identity: identity(id),
    tries: 8,
    ...opts,
  });
const stats = {
  profiles: genres.length,
  projects: 0,
  accepted: 0,
  candidates: 0,
  bass: 0,
  layers: 0,
  compared: [],
  details: {},
};
assert.equal(genres.length, 23);
for (let i = 0; i < 6; i++) {
  const seen = new Set(),
    phrases = new Set();
  for (const id of genres) {
    const p = compose(id, 417 + i);
    stats.projects++;
    stats.candidates += p.reviews.length;
    stats.accepted += +p.eval.pass;
    assert(Number.isFinite(p.eval.identity.fit));
    const rank = G.recognize(p, p.acc["808"].B).findIndex((r) => r.id === id);
    stats.top3 = (stats.top3 || 0) + Number(rank < 3);
    stats.top1 = (stats.top1 || 0) + Number(rank === 0);
    const tuple = p.lead.map((n) => [n.t, n.p, n.d]);
    phrases.add(JSON.stringify(tuple));
    seen.add(JSON.stringify(p.lead.map((n) => n.t)));
    assert.equal(p.o.key, 2);
    assert.equal(p.o.bpm, 110);
    for (const n of p.lead.concat(p.poly))
      assert(
        n.d > 0 &&
          n.t >= 0 &&
          n.t + n.d <= p.o.barT * p.o.bars &&
          Number.isInteger(n.p),
      );
    for (const name in p.acc) {
      const versions = new Set();
      for (const [v, track] of Object.entries(p.acc[name])) {
        versions.add(JSON.stringify(track.map((n) => [n.t, n.p, n.d])));
        for (const n of track) {
          const s = M.harmonyAt(p.H, n.t);
          stats.layers++;
          assert(
            s.structural.concat(s.tensions).includes(M.pc(n.p)),
            JSON.stringify({ id, v, name, n, s }),
          );
          assert(n.d > 0 && n.t + n.d <= s.t + s.d);
          if (name === "808") stats.bass++;
        }
      }
      assert.equal(versions.size, 3, id + " " + name);
    }
    if (!i) {
      const replay = compose(id, 417);
      assert.deepEqual(p.lead, replay.lead);
      assert.deepEqual(p.acc, replay.acc);
      const f = G.features(p, p.acc["808"].B);
      stats.details[id] = {
        notes: p.lead.length,
        range: [
          Math.min(...p.lead.map((n) => n.p)),
          Math.max(...p.lead.map((n) => n.p)),
        ],
        rests: Math.round(100 * f.silence),
        sync: Math.round(100 * f.sync),
        chords: M.progressionText(p),
        slides: p.acc["808"].B.filter((n) => n.slide).length,
      };
    }
  }
  stats.compared.push({
    seed: 417 + i,
    unique: phrases.size,
    rhythms: seen.size,
  });
  assert.equal(phrases.size, 23);
}
for (let k = 0; k < 12; k++) {
  const o = {
    key: k,
    bars: 2,
    harmony: [
      M.annotate({
        t: 0,
        d: 3840,
        lk: k,
        ls: "minor",
        bar: 0,
        chord: M.mk(k, "m7"),
      }),
    ],
  };
  const p = compose("dembow", 417, o);
  const bass = p.acc["808"].B;
  assert.deepEqual(
    bass.map((n) => n.p - bass[0].p),
    [0, 0, 0, 0, 7, 0, 0, 0, 0, 10],
  );
  assert.deepEqual(
    bass.map((n) => n.t),
    [0, 480, 960, 1440, 1680, 1920, 2400, 2880, 3360, 3600],
  );
  if (k === 2)
    assert.deepEqual(
      bass.map((n) => n.p),
      [38, 38, 38, 38, 45, 38, 38, 38, 38, 48],
    );
}
const hybrid = {
  mix: [
    { id: "dembow", weight: 60 },
    { id: "dancehall", weight: 30 },
    { id: "gfunk", weight: 10 },
  ],
  roles: {
    bass: "dancehall",
    lead: "trap",
    chords: "trapsoul",
    counter: "drill",
  },
};
const p = compose("dembow", 218, { identity: hybrid, bars: 8 });
assert.deepEqual(
  p.acc["808"].B,
  M.accompany(
    { ...p, o: { ...p.o, identity: identity("dancehall") } },
    "808",
    "B",
  ),
);
assert(p.acc.counter.B.every((n) => n.p > 74));
const counts = {};
for (let i = 0; i < 10; i++) {
  const id = G.pick({ identity: { mix: hybrid.mix } }, "lead", i).id;
  counts[id] = (counts[id] || 0) + 1;
}
assert.deepEqual(counts, { dembow: 6, dancehall: 3, gfunk: 1 });
const sample = D.analyze(fs.readFileSync("demo-proyecto.mid"));
assert(sample.notes > 0 && sample.chords > 0 && sample.bass > 0);
assert.throws(() => D.analyze(new Uint8Array([1, 2, 3])));
const memory = {};
G.learn(memory, sample.f, true, null);
let changed = 0;
for (let i = 1; i <= 12; i++) {
  const x = compose("trap", i);
  const y = compose("trap", i, {
    identity: { ...identity("trap"), memory, influence: 100 },
  });
  if (x.attempt !== y.attempt) changed++;
}
assert(changed > 0);
stats.personal = {
  midi: sample.notes,
  bass: sample.bass,
  chords: sample.chords,
  changedOf12: changed,
};
stats.mix = counts;
fs.writeFileSync("genre-results.json", JSON.stringify(stats, null, 2));
console.log({ ...stats, details: undefined });
