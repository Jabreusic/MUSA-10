"use strict";
/* MUSA Core v12 — motor de teoría, armonía contextual, composición, polifonía, acompañamientos, análisis y MIDI.
   Una sola fuente de verdad armónica (project.H). Tiempo en ticks (PPQ=480). Sin dependencias. */
const MUSA = (() => {
  const Guard=typeof module==='undefined'?HarmonyGuard:require('./harmony-guard')
  const G =
    typeof module === "undefined"
      ? GENRE_INTELLIGENCE_ENGINE
      : require("./genre-engine.js");
  const PPQ = 480,
    NOTE = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];
  const pc = (x) => ((x % 12) + 12) % 12,
    clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  function mkRng(seed) {
    let a = (seed | 0) >>> 0;
    const f = () => {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    f.int = (x, y) => x + Math.floor(f() * (y - x + 1));
    f.pick = (a) => a[Math.floor(f() * a.length)];
    f.chance = (p) => f() < p;
    f.w = (pr) => {
      let s = 0;
      for (const [, w] of pr) s += Math.max(0, w);
      let r = f() * s;
      for (const [v, w] of pr) {
        r -= Math.max(0, w);
        if (r <= 0) return v;
      }
      return pr[pr.length - 1][0];
    };
    return f;
  }

  /* ---------- 1. TEORÍA ---------- */
  const SC = {
    major: [0, 2, 4, 5, 7, 9, 11],
    minor: [0, 2, 3, 5, 7, 8, 10],
    harmonic: [0, 2, 3, 5, 7, 8, 11],
    melodic: [0, 2, 3, 5, 7, 9, 11],
    ionian: [0, 2, 4, 5, 7, 9, 11],
    dorian: [0, 2, 3, 5, 7, 9, 10],
    phrygian: [0, 1, 3, 5, 7, 8, 10],
    lydian: [0, 2, 4, 6, 7, 9, 11],
    mixolydian: [0, 2, 4, 5, 7, 9, 10],
    aeolian: [0, 2, 3, 5, 7, 8, 10],
    locrian: [0, 1, 3, 5, 6, 8, 10],
    phrygDom: [0, 1, 4, 5, 7, 8, 10],
    pentMaj: [0, 2, 4, 7, 9],
    pentMin: [0, 3, 5, 7, 10],
    blues: [0, 3, 5, 6, 7, 10],
    dimWH: [0, 2, 3, 5, 6, 8, 9, 11],
    dimHW: [0, 1, 3, 4, 6, 7, 9, 10],
    whole: [0, 2, 4, 6, 8, 10],
    hungarian: [0, 2, 3, 6, 7, 8, 11],
  };
  const CHORD_SCALE = {
    pentMaj: "major",
    pentMin: "minor",
    blues: "minor",
    dimWH: "harmonic",
    dimHW: "phrygDom",
    whole: "lydian",
  };
  const baseScale = (id) => CHORD_SCALE[id] || id;
  const scalePcs = (key, id) =>
    [...new Set(SC[id].map((x) => pc(x + key)))].sort((a, b) => a - b);
  const INTERVALS = [
    "P1",
    "m2",
    "M2",
    "m3",
    "M3",
    "P4",
    "TT",
    "P5",
    "m6",
    "M6",
    "m7",
    "M7",
    "P8",
    "m9",
    "M9",
    "m10",
    "M10",
    "P11",
    "#11",
    "P12",
    "m13",
    "M13",
  ];
  const intervalName = (s) => INTERVALS[s] || "+" + s;
  const QUAL = {
    5: [0, 7, 12],
    "": [0, 4, 7],
    m: [0, 3, 7],
    dim: [0, 3, 6],
    aug: [0, 4, 8],
    sus2: [0, 2, 7],
    sus4: [0, 5, 7],
    maj7: [0, 4, 7, 11],
    7: [0, 4, 7, 10],
    m7: [0, 3, 7, 10],
    m7b5: [0, 3, 6, 10],
    dim7: [0, 3, 6, 9],
    mMaj7: [0, 3, 7, 11],
    add9: [0, 4, 7, 14],
    madd9: [0, 3, 7, 14],
    maj9: [0, 4, 7, 11, 14],
    9: [0, 4, 7, 10, 14],
    m9: [0, 3, 7, 10, 14],
    m11: [0, 3, 7, 10, 14, 17],
    11: [0, 4, 7, 10, 14, 17],
    maj13: [0, 4, 7, 11, 14, 21],
    13: [0, 4, 7, 10, 14, 21],
    m13: [0, 3, 7, 10, 14, 17, 21],
    "7sus4": [0, 5, 7, 10],
    "7b9": [0, 4, 7, 10, 13],
    "7#9": [0, 4, 7, 10, 15],
    "maj7#11": [0, 4, 7, 11, 18],
    "9sus4": [0, 5, 7, 10, 14],
  };
  const BY_IVS = {};
  for (const q in QUAL) BY_IVS[QUAL[q].join()] = q;
  const mk = (root, q) => ({
    root: pc(root),
    q,
    ivs: QUAL[q].slice(),
    name: NOTE[pc(root)] + q,
  });
  const chordPcs = (ch) => [...new Set(ch.ivs.map((i) => pc(ch.root + i)))];
  const RN = [
    "I",
    "bII",
    "II",
    "bIII",
    "III",
    "IV",
    "#IV",
    "V",
    "bVI",
    "VI",
    "bVII",
    "VII",
  ];
  function roman(ch, key) {
    const r = RN[pc(ch.root - key)];
    const minor = ch.ivs[1] === 3 || /^(dim|m7b5)/.test(ch.q);
    let s = ch.q;
    if (/^m(?!aj)/.test(s) && !/^m7b5/.test(s)) s = s.slice(1);
    return (
      (minor ? r.toLowerCase() : r) +
      (/^dim/.test(ch.q) ? "°" : "") +
      s.replace(/^dim/, "")
    );
  }
  function diatonic(sc, key, d, rich) {
    const s = sc,
      n = s.length,
      r = s[d % n],
      iv = (k) => (s[(d + k) % n] - r + 12) % 12;
    const i3 = iv(2),
      i5 = iv(4),
      i7 = iv(6),
      i9 = iv(1) + 12,
      i11 = iv(3) + 12,
      i13 = iv(5) + 12;
    let ivs = [0, i3, i5];
    if (rich >= 1) ivs.push(i7);
    if (rich >= 2 && (i9 === 14 || i9 === 15)) ivs.push(i9);
    if (rich >= 3) {
      if (i11 === 17 && i3 === 3) ivs.push(i11);
      if (i13 === 21) ivs.push(i13);
    }
    for (let l = ivs.length; l >= 3; l--) {
      const q = BY_IVS[ivs.slice(0, l).join()];
      if (q !== undefined) return mk(key + r, q);
    }
    return mk(key + r, i3 === 3 ? "m" : "");
  }
  const PROFILE = [
      6.35, 2.23, 3.48, 2.33, 4.38, 4.09, 2.52, 5.19, 2.39, 3.66, 2.29, 2.88,
    ],
    PROFILE_M = [
      6.33, 2.68, 3.52, 5.38, 2.6, 3.53, 2.54, 4.75, 3.98, 2.69, 3.34, 3.17,
    ];
  const camelot = (key, minor) => {
    const m = {
        0: 8,
        7: 9,
        2: 10,
        9: 11,
        4: 12,
        11: 1,
        6: 2,
        1: 3,
        8: 4,
        3: 5,
        10: 6,
        5: 7,
      },
      minorMap = {
        9: 8,
        4: 9,
        11: 10,
        6: 11,
        1: 12,
        8: 1,
        3: 2,
        10: 3,
        5: 4,
        0: 5,
        7: 6,
        2: 7,
      };
    return minor ? minorMap[pc(key)] + "A" : m[pc(key)] + "B";
  };
  const parallelKey = (key, minor) => ({ key: pc(key), minor: !minor }),
    circleOfFifths = (key, minor = false) => ({
      dominant: pc(key + 7),
      subdominant: pc(key + 5),
      relative: relativeKey(key, minor),
    });
  const relativeKey = (key, minor) =>
    minor
      ? { key: pc(key + 3), minor: false }
      : { key: pc(key + 9), minor: true };

  /* ---------- 4. EMOCIONES ---------- */
  const EK = [
    "reg",
    "leap",
    "dis",
    "rest",
    "dur",
    "vel",
    "leg",
    "contour",
    "rich",
    "rh",
    "sync",
    "borrow",
    "dens",
  ];
  const EMO = {
    oscura: {
      v: [60, 0.35, 0.5, 0.25, 1.2, 82, 0.95, -0.4, 1.5, 1, 0.3, 0.5, 0.4],
      sc: [
        ["phrygian", 2],
        ["harmonic", 2],
        ["minor", 3],
      ],
    },
    melancolica: {
      v: [64, 0.25, 0.3, 0.3, 1.3, 70, 0.98, -0.5, 1.5, 1, 0.25, 0.35, 0.35],
      sc: [
        ["minor", 3],
        ["dorian", 2],
      ],
    },
    nostalgica: {
      v: [66, 0.25, 0.2, 0.25, 1.2, 72, 0.95, -0.1, 2, 1, 0.2, 0.4, 0.4],
      sc: [
        ["major", 2],
        ["mixolydian", 2],
        ["dorian", 2],
      ],
    },
    misteriosa: {
      v: [62, 0.4, 0.55, 0.4, 1.1, 64, 0.9, 0, 1.5, 1, 0.3, 0.3, 0.3],
      sc: [
        ["dorian", 2],
        ["lydian", 1],
        ["phrygian", 2],
        ["harmonic", 1],
      ],
    },
    agresiva: {
      v: [64, 0.5, 0.5, 0.15, 0.6, 110, 0.6, 0.2, 0.5, 2, 0.7, 0.3, 0.7],
      sc: [
        ["phrygDom", 2],
        ["harmonic", 2],
        ["phrygian", 2],
      ],
    },
    amenazante: {
      v: [57, 0.4, 0.65, 0.3, 0.9, 95, 0.8, -0.3, 1, 1, 0.4, 0.5, 0.5],
      sc: [
        ["phrygian", 3],
        ["harmonic", 2],
        ["locrian", 1],
      ],
    },
    elegante: {
      v: [70, 0.3, 0.15, 0.2, 1, 76, 0.9, 0.1, 2.5, 1, 0.3, 0.4, 0.5],
      sc: [
        ["major", 2],
        ["lydian", 1],
        ["dorian", 2],
      ],
    },
    epica: {
      v: [66, 0.55, 0.25, 0.1, 1.2, 100, 0.95, 0.5, 1, 1, 0.35, 0.4, 0.55],
      sc: [
        ["minor", 3],
        ["major", 1],
        ["dorian", 1],
      ],
    },
    callejera: {
      v: [64, 0.3, 0.3, 0.3, 0.8, 92, 0.7, 0, 1, 1, 0.6, 0.2, 0.55],
      sc: [
        ["minor", 2],
        ["pentMin", 2],
        ["blues", 2],
        ["dorian", 2],
      ],
    },
    romantica: {
      v: [68, 0.3, 0.1, 0.2, 1.2, 70, 0.98, 0.2, 2, 1, 0.25, 0.35, 0.45],
      sc: [
        ["major", 3],
        ["lydian", 1],
        ["minor", 1],
      ],
    },
    hipnotica: {
      v: [63, 0.15, 0.25, 0.3, 1, 78, 0.85, 0, 1.5, 1, 0.45, 0.2, 0.35],
      sc: [
        ["dorian", 3],
        ["minor", 2],
        ["phrygian", 1],
      ],
    },
    inquietante: {
      v: [63, 0.5, 0.7, 0.45, 0.9, 66, 0.85, -0.1, 2, 1, 0.4, 0.6, 0.35],
      sc: [
        ["dimWH", 2],
        ["whole", 1],
        ["phrygian", 2],
      ],
    },
    triunfal: {
      v: [70, 0.5, 0.1, 0.1, 1.1, 104, 0.95, 0.6, 1, 1, 0.3, 0.3, 0.55],
      sc: [
        ["major", 3],
        ["mixolydian", 1],
        ["lydian", 1],
      ],
    },
    cinematografica: {
      v: [64, 0.45, 0.3, 0.3, 1.4, 80, 0.97, 0.3, 2, 0.5, 0.3, 0.45, 0.35],
      sc: [
        ["minor", 2],
        ["major", 1],
        ["dorian", 1],
        ["lydian", 1],
      ],
    },
    sensual: {
      v: [62, 0.2, 0.2, 0.35, 1.3, 66, 0.95, -0.1, 2.5, 1, 0.35, 0.4, 0.3],
      sc: [
        ["dorian", 3],
        ["minor", 2],
        ["lydian", 1],
      ],
    },
    dramatica: {
      v: [64, 0.55, 0.45, 0.2, 0.9, 96, 0.85, 0.1, 1.5, 1, 0.4, 0.55, 0.5],
      sc: [
        ["harmonic", 3],
        ["minor", 2],
      ],
    },
    energica: {
      v: [68, 0.45, 0.2, 0.1, 0.6, 104, 0.65, 0.3, 1, 2, 0.6, 0.2, 0.8],
      sc: [
        ["major", 2],
        ["mixolydian", 2],
        ["dorian", 1],
        ["pentMaj", 1],
      ],
    },
    experimental: {
      v: [64, 0.7, 0.8, 0.35, 0.9, 80, 0.8, 0, 2.5, 1, 0.6, 0.7, 0.5],
      sc: [
        ["whole", 1],
        ["dimWH", 1],
        ["dimHW", 1],
        ["phrygian", 1],
        ["lydian", 1],
      ],
    },
  };
  function emotion(a, b, wB, R) {
    const A = EMO[a] || EMO.oscura,
      B = EMO[b] || A,
      t = clamp(wB || 0, 0, 1),
      E = {};
    EK.forEach((k, i) => (E[k] = A.v[i] * (1 - t) + B.v[i] * t));
    const sc = {};
    A.sc.forEach(([s, w]) => (sc[s] = (sc[s] || 0) + w * (1 - t)));
    B.sc.forEach(([s, w]) => (sc[s] = (sc[s] || 0) + w * t));
    E.scales = Object.entries(sc).filter((e) => e[1] > 0);
    E.names = [a, b && t > 0 ? b : null];
    return E;
  }

  /* ---------- 5. MAPA ARMÓNICO COMPARTIDO ---------- */
  function annotate(seg) {
    const ch = seg.chord,
      sp = scalePcs(seg.lk, seg.ls),
      cp = chordPcs(ch);
    const core = [
        ...new Set(ch.ivs.filter((i) => i < 12).map((i) => pc(ch.root + i))),
      ],
      ext = [
        ...new Set(ch.ivs.filter((i) => i >= 12).map((i) => pc(ch.root + i))),
      ];
    const avail = [],
      avoid = [];
    sp.forEach((x) => {
      if (cp.includes(x)) return;
      (cp.some((c) => pc(x - c) === 1) ? avoid : avail).push(x);
    });
    seg.structural = core;
    seg.tensions = [...new Set(ext.concat(avail))];
    seg.avoid = avoid;
    seg.passing = sp.filter(
      (x) => !core.includes(x) && !seg.tensions.includes(x),
    );
    seg.scalePcs = sp;
    seg.roman = roman(ch, seg.lk);
    seg.root = ch.root;
    seg.inv = clamp(seg.inv || 0, 0, core.length - 1);
    seg.degree = pc(ch.root - seg.lk);
    seg.function =
      seg.secondary || [7, 11].includes(seg.degree)
        ? "dominante"
        : [2, 5].includes(seg.degree)
          ? "predominante"
          : seg.degree === 0
            ? "tónica"
            : "color";
    return seg;
  }
  function buildHarmony(o, R, E) {
    const barT = o.barT,
      total = o.bars * barT,
      c = o.ctl,
      id0 = o.scaleId,
      base = baseScale(id0),
      minorish = SC[base][2] === 3;
    let modAt = Infinity,
      key1 = o.key,
      id1 = base;
    if (o.modulate && o.modulate !== "none" && o.bars >= 4) {
      modAt = Math.round(o.bars / 2) * barT;
      if (o.modulate === "relative") {
        const r = relativeKey(o.key, minorish);
        key1 = r.key;
        id1 = r.minor ? "minor" : "major";
      } else if (o.modulate === "dominant") {
        key1 = pc(o.key + 7);
      } else if (o.modulate === "subdominant") {
        key1 = pc(o.key + 5);
      } else if (o.modulate === "parallel") {
        id1 = minorish ? "major" : "minor";
      } else modAt = Infinity;
    }
    const durs = [];
    let t = 0,
      full = E.rh >= 2 ? barT / 2 : E.rh >= 1 ? barT : barT * 2;
    while (t < total) {
      let d = full;
      if (c.harm > 60 && R.chance(0.25) && d >= barT) d = barT / 2;
      if (
        d >= barT &&
        R.chance(0.2 * (c.harm / 100)) &&
        total - t >= barT * 2 &&
        t + barT * 2 <= (modAt < Infinity && t < modAt ? modAt : total)
      )
        d = barT * 2;
      d = Math.min(d, total - t);
      if (t < modAt && t + d > modAt) d = modAt - t;
      durs.push([t, d]);
      t += d;
    }
    const trans = (mn) =>
      mn
        ? {
            0: [
              [3, 3],
              [5, 3],
              [6, 2],
              [2, 2],
              [4, 2],
              [1, 1],
            ],
            1: [
              [4, 4],
              [6, 1],
            ],
            2: [
              [5, 2],
              [3, 2],
              [6, 2],
              [0, 1],
            ],
            3: [
              [4, 3],
              [6, 2],
              [0, 2],
              [1, 1],
              [5, 1],
            ],
            4: [
              [0, 5],
              [5, 2],
              [3, 1],
            ],
            5: [
              [6, 3],
              [3, 2],
              [4, 2],
              [2, 1],
              [0, 1],
            ],
            6: [
              [0, 3],
              [2, 2],
              [5, 1],
              [3, 1],
            ],
          }
        : {
            0: [
              [3, 3],
              [4, 2],
              [5, 3],
              [1, 2],
              [2, 1],
            ],
            1: [
              [4, 4],
              [6, 1],
              [3, 1],
            ],
            2: [
              [5, 3],
              [3, 2],
              [1, 1],
            ],
            3: [
              [4, 3],
              [0, 2],
              [1, 1],
              [6, 1],
            ],
            4: [
              [0, 5],
              [5, 2],
              [3, 1],
            ],
            5: [
              [1, 3],
              [3, 3],
              [4, 2],
            ],
            6: [
              [0, 3],
              [2, 1],
            ],
          };
    const segs = [];
    let deg = 0,
      prevSec = -1;
    durs.forEach(([t, d], i) => {
      const mod = t >= modAt,
        key = mod ? key1 : o.key,
        id = mod ? id1 : base,
        sc = SC[id],
        mn = sc[2] === 3,
        first = i === 0 || t === modAt;
      if (first) deg = 0;
      else deg = R.w(trans(mn)[deg]);
      const rich = clamp(
        Math.round(E.rich * (0.4 + (c.rich / 100) * 1.2) + R() * 0.8 - 0.4),
        0,
        3,
      );
      const seg = {
        t,
        d,
        bar: Math.floor(t / barT),
        key: o.key,
        lk: key,
        ls: mod ? (id1 === base ? id0 : id1) : id0,
        deg,
        rich,
        chord: diatonic(sc, key, deg, rich),
        borrowed: false,
        secondary: false,
        modulating: t === modAt,
      };
      if (
        !first &&
        i < durs.length - 1 &&
        R.chance(E.borrow * (c.harm / 100) * 1.1)
      ) {
        const opts = mn
          ? [
              [1, "maj7", "phrygian"],
              [5, "", "dorian"],
              [7, "7", "harmonic"],
              [8, "maj7", "minor"],
            ]
          : [
              [5, "m", "minor"],
              [8, "maj7", "minor"],
              [10, "7", "mixolydian"],
              [3, "maj7", "minor"],
              [1, "maj7", "phrygian"],
            ];
        const [s, q, ls] = R.pick(opts);
        seg.chord = mk(key + s, rich >= 2 && q === "maj7" ? "maj9" : q);
        seg.borrowed = true;
        seg.ls = ls;
      }
      segs.push(seg);
    });
    // cadencia final y dominante preparatoria
    const n = segs.length,
      last = segs[n - 1],
      lmn = SC[last.ls][2] === 3;
    last.deg = 0;
    last.borrowed = false;
    const finalScale = last.t >= modAt ? id1 : base;
    last.chord = diatonic(SC[finalScale], last.lk, 0, Math.min(last.rich, 2));
    if (n >= 2) {
      const p = segs[n - 2];
      if (R.chance(0.8) && !p.modulating) {
        p.chord = mk(last.lk + 7, E.dis > 0.4 && lmn ? "7b9" : "7");
        p.deg = 4;
        p.borrowed = false;
        p.cadence = "auténtica";
        p.ls = lmn ? "harmonic" : "major";
        p.lk = last.lk;
      } else if (!lmn && R.chance(0.6)) {
        p.chord = mk(last.lk + 5, "");
        p.cadence = "plagal";
        p.deg = 3;
      }
    }
    if (modAt < Infinity) {
      const i = segs.findIndex((s) => s.t === modAt);
      if (i > 0) {
        const p = segs[i - 1],
          mn1 = SC[id1][2] === 3;
        p.chord = mk(key1 + 7, mn1 && E.dis > 0.35 ? "7b9" : "7");
        p.deg = 4;
        p.lk = key1;
        p.ls = mn1 ? "harmonic" : "major";
        p.cadence = "modulante";
        p.borrowed = false;
        p.secondary = false;
      }
    }
    // dominantes secundarias / sustitución tritonal
    for (let i = n - 2; i >= 1; i--) {
      const s = segs[i],
        nx = segs[i + 1];
      if (s.cadence || nx.modulating || s.modulating || s.d < barT / 2)
        continue;
      if (
        pc(nx.chord.root - nx.lk) !== 0 &&
        R.chance(0.12 + (c.harm / 100) * 0.25 * (E.borrow + 0.4))
      ) {
        const m = nx.chord.ivs[1] === 3;
        s.chord = mk(nx.chord.root + 7, m && E.dis > 0.3 ? "7b9" : "7");
        s.secondary = true;
        s.target = i + 1;
        s.lk = nx.chord.root;
        s.ls = m ? "harmonic" : "major";
        if (c.harm > 70 && R.chance(0.2)) {
          s.chord = mk(nx.chord.root + 1, "7");
          s.tritone = true;
          s.ls = "mixolydian";
          s.lk = s.chord.root;
        }
      }
    }
    segs.forEach((s, i) => {
      annotate(s);
      if (i && !s.cadence && i < n - 1) {
        const prev = segs[i - 1],
          bass = prev.structural[prev.inv];
        s.inv = s.structural.reduce(
          (a, x, j) =>
            Math.abs(pc(x - bass + 6) - 6) + (j ? 2 : 0) <
            Math.abs(pc(s.structural[a] - bass + 6) - 6) + (a ? 2 : 0)
              ? j
              : a,
          0,
        );
      }
    });
    segs.forEach((s) => {
      if (s.secondary || s.tritone)
        s.roman =
          (s.tritone ? "subV/" : "V7/") +
          roman(segs[s.target].chord, segs[s.target].lk);
    });
    // inversiones del bajo según conducción de voces (movimiento por grados conjuntos en el bajo)
    return Guard.harmony(o,o.identity ? G.harmony(o, segs, R) : segs);
  }
  const harmonyAt = (H, t) => {
    for (let i = H.length - 1; i >= 0; i--) if (H[i].t <= t) return H[i];
    return H[0];
  };

  /* ---------- conducción de voces ---------- */
  function voicing(ch, prev, lo, hi, style, R) {
    style = style || "closed";
    const core = [...new Set(ch.ivs.filter((i) => i < 12))],
      ext = [...new Set(ch.ivs.filter((i) => i >= 12).map((i) => i % 12))];
    let tones = core.slice();
    if (style === "shell" && core.length >= 3) {
      const third =
          core.find((x) => x === 3 || x === 4 || x === 2 || x === 5) ?? core[1],
        sev = core.find((x) => x >= 9) ?? core[2];
      tones = [0, third, sev];
    }
    const addExt =
      style === "rich" || style === "open" || (style === "shell" && ext.length);
    let best = null,
      bc = 1e9;
    for (let k = 0; k < tones.length; k++) {
      const ord = tones.slice(k).concat(tones.slice(0, k));
      for (const sh of [-12, 0, 12]) {
        let ps = [lo + sh + pc(ch.root + ord[0] - lo - sh)];
        for (let i = 1; i < ord.length; i++) {
          let x = ps[i - 1] + 1;
          x += pc(ch.root + ord[i] - x);
          ps.push(x);
        }
        if (addExt)
          for (const e of ext) {
            let x = ps[ps.length - 1] + 1;
            x += pc(ch.root + e - x);
            ps.push(x);
          }
        if (style === "open" && ps.length >= 3) {
          ps[ps.length - 2] -= 12;
          ps.sort((a, b) => a - b);
        }
        if (ps[0] < lo || ps[ps.length - 1] > hi) continue;
        let cost;
        if (prev && prev.length) {
          cost = 0;
          const a = ps.slice().reverse(),
            b = prev.slice().reverse();
          for (let i = 0; i < Math.min(a.length, b.length); i++)
            cost += Math.abs(a[i] - b[i]);
          cost += Math.abs(a.length - b.length) * 2;
        } else cost = Math.abs((ps[0] + ps[ps.length - 1]) / 2 - (lo + hi) / 2);
        cost += R ? R() * 0.5 : 0;
        if (cost < bc) {
          bc = cost;
          best = { ps, inv: k };
        }
      }
    }
    if (!best) {
      const ps = core
        .map((i) => lo + pc(ch.root + i - lo))
        .sort((a, b) => a - b);
      best = { ps, inv: 0 };
    }
    return best;
  }

  /* ---------- utilidades de escala ---------- */
  const sCache = {};
  const scaleArr = (pcs) => {
    const k = pcs.join();
    return (
      sCache[k] ||
      (sCache[k] = [...Array(128).keys()].filter((p) => pcs.includes(p % 12)))
    );
  };
  function stepScale(p, st, pcs) {
    const a = scaleArr(pcs);
    let i = 0,
      b = 1e9;
    for (let j = 0; j < a.length; j++) {
      const d = Math.abs(a[j] - p);
      if (d < b) {
        b = d;
        i = j;
      }
    }
    return a[clamp(i + st, 0, a.length - 1)];
  }
  function nearestIn(p, set, maxD, dirHint) {
    let best = null,
      bd = 1e9;
    for (let d = -maxD; d <= maxD; d++) {
      const x = p + d;
      if (!set.includes(pc(x))) continue;
      const cost =
        Math.abs(d) + (dirHint && Math.sign(d) === -dirHint ? 0.4 : 0);
      if (cost < bd) {
        bd = cost;
        best = x;
      }
    }
    return best;
  }

  /* ---------- 3. MELODÍA CON INTENCIÓN ---------- */
  function genRhythm(R, E, c, o, v) {
    const g = o.g,
      n = Math.round(o.barT / g),
      pu = Math.round(o.pulse / g),
      sync = clamp(E.sync * 0.6 + c.sync / 200, 0, 1),
      dens = clamp(E.dens * 0.5 + c.dens / 200 + 0.1, 0.15, 1);
    const target = clamp((1.15 - dens) * 1.3 * E.dur * (v ? 0.8 : 1), 0.25, 3);
    let ev = [],
      pos = 0;
    if (o.barT === 1920 && g === 120 && R.chance(sync * 0.4)) {
      [
        [0, 6],
        [6, 6],
        [12, 4],
      ].forEach(([s, d]) => ev.push({ s: s * g, d: d * g }));
      ev = ev.flatMap((e) =>
        R.chance(dens * 0.6)
          ? [
              { s: e.s, d: e.d / 2 },
              { s: e.s + e.d / 2, d: e.d / 2 },
            ]
          : [e],
      );
      return ev;
    }
    while (pos < n) {
      const onB = pos % pu === 0;
      const ops = [1, 2, 3, 4, 6, 8].filter((x) => pos + x <= n);
      const u = R.w(
        ops.map((x) => [
          x,
          Math.exp(-Math.pow(Math.log2((x * g) / PPQ / target), 2) * 1.2) *
            (!onB && x >= 6 ? 0.3 : 1),
        ]),
      );
      ev.push({ s: pos * g, d: u * g });
      pos += u;
      if (
        pos < n &&
        R.chance(clamp(E.rest * 0.35 * (c.rest / 50), 0, 0.6)) &&
        pos > 0
      ) {
        pos += R.pick([1, 2, pu].filter((x) => pos + x < n)) || 0;
      }
    }
    for (let i = 1; i < ev.length; i++) {
      const e = ev[i];
      if (e.s % o.pulse === 0 && R.chance(sync * 0.4) && ev[i - 1].d > g) {
        ev[i - 1].d -= g;
        e.s -= g;
        e.d += g;
      }
    }
    return ev;
  }
  function genContour(R, E, c, n) {
    const out = [],
      lp = clamp(E.leap * (0.3 + (c.mel / 100) * 0.9), 0, 0.7);
    let forced = 0;
    for (let i = 0; i < n; i++) {
      let st;
      if (forced) {
        st = forced;
        forced = 0;
      } else if (i > 0 && R.chance(lp)) {
        const dir = R() < 0.5 + E.contour * 0.3 ? 1 : -1;
        st = dir * R.pick([3, 4, 5]);
        forced = -dir * R.pick([1, 1, 2]);
      } else {
        const u = 1 + E.contour * 0.6,
          d = 1 - E.contour * 0.6;
        st = R.w([
          [0, i && out[i - 1] === 0 ? 0.4 : 1.2],
          [1, 3 * u],
          [-1, 3 * d],
          [2, 1 * u],
          [-2, 1 * d],
        ]);
      }
      out.push(i === 0 ? R.pick([0, 0, 1, -1, 2]) : st);
    }
    return out;
  }
  const STRUCT = {
    AABA: ["A", "A", "B", "A"],
    "AA'BB'": ["A", "A'", "B", "B'"],
    QR: ["Q", "R", "Q", "R"],
    MDR: ["M", "D", "D", "X"],
    RTC: ["A", "T", "C", "X"],
  };
  function genLead(o, R, E, H) {
    const c = o.ctl,
      out = [],
      barT = o.barT,
      g = o.g,
      pulse = o.pulse,
      nB = o.bars;
    const mkMat = () => {
      const bars = [];
      const r = genRhythm(R, E, c, o);
      return { r, c: genContour(R, E, c, r.length) };
    };
    const M1 = mkMat(),
      M2 = mkMat();
    const names = Object.keys(STRUCT);
    const sname =
      o.structure && STRUCT[o.structure] ? o.structure : R.pick(names);
    let letters = STRUCT[sname];
    const nSlots = nB >= 4 ? 4 : nB >= 2 ? 2 : 1;
    if (nSlots < 4)
      letters = nSlots === 2 ? [letters[0], letters[3]] : [letters[0]];
    const slotB = Math.max(1, Math.floor(nB / nSlots));
    const climaxBar = Math.round((nB - 1) * (0.62 + R() * 0.12));
    let prev =
        nearestIn(Math.round(E.reg), H[0].structural, 6) ?? Math.round(E.reg),
      lastDir = 1,
      lo = Math.round(E.reg - 9),
      hi = Math.round(E.reg + 12);
    const sInfo = [];
    const tensP = clamp(E.dis * 0.8 * (c.dis / 50), 0, 0.8);
    for (let b = 0; b < nB; b++) {
      const slot = Math.min(nSlots - 1, Math.floor(b / slotB)),
        k = b - slot * slotB,
        L = letters[slot],
        isLastBar = b === nB - 1;
      sInfo.push(L);
      let rh = M1.r.map((e) => ({ ...e })),
        ct = M1.c.slice(),
        endHint = null;
      const vary = c.vari / 100;
      if (k && L === "A" && R.chance((c.orig / 200) * (1 - c.rep / 100)))
        ct = ct.map((x) => -x);
      if (L === "B" || L === "C" || L === "B'") {
        rh = M2.r.map((e) => ({ ...e }));
        ct = M2.c.slice();
        if (L === "B'" && R.chance(0.7)) {
          ct[ct.length - 1] += R.pick([-1, 1]);
        }
        if (L === "C") ct[0] += 2;
      }
      if (L === "A'" || (L === "A" && k > 0 && R.chance(vary * 0.6))) {
        if (rh.length > 2 && R.chance(0.6)) {
          const i = R.int(0, rh.length - 2);
          rh[i].d = Math.max(g, rh[i].d - g);
        }
        ct[ct.length - 1] = R.pick([-1, 1, -2, 2]);
        if (R.chance(0.5)) ct[0] += R.pick([-1, 1]);
      }
      if (L === "D" || (L === "M" && k > 0)) {
        const m = k % 3;
        if (m === 0) ct = ct.map((x, i) => (i ? x : x + (k + 1)));
        else if (m === 1) ct = ct.map((x, i) => (i ? -x : x));
        else {
          rh = rh
            .filter((e, i) => i % 2 === 0)
            .map((e) => ({ s: e.s, d: Math.min(e.d * 2, barT - e.s) }));
          ct = ct.filter((x, i) => i % 2 === 0);
        }
      }
      if (L === "T") {
        ct = ct.slice().reverse();
        rh = rh.map((e) => ({ ...e }));
        if (rh.length > 1 && R.chance(0.7)) rh[0].d += g;
      }
      if (L === "Q") {
        rh = rh.filter((e) => e.s < barT * 0.65);
        if (!rh.length) rh = [{ s: 0, d: pulse }];
        ct[ct.length - 1] = 2;
        endHint = "open";
      }
      if (L === "R") {
        endHint = "close";
        ct = M1.c.slice();
        ct[ct.length - 1] = -2;
      }
      if (L === "X") {
        rh = rh.slice(0, Math.max(2, Math.ceil(rh.length * 0.6)));
        ct = ct.slice(0, rh.length);
        endHint = "close";
      }
      // Conservar la cabeza del motivo y transformar la cola en frases largas.
      if (k > 0 && rh.length >= 3 && R.chance(vary * (1 - c.rep / 150))) {
        const j = Math.floor(rh.length / 2),
          e = rh[j];
        if (e.d >= 2 * g) {
          e.s += g;
          e.d -= g;
        } else if (j + 1 < rh.length) {
          rh.splice(j, 1);
          ct.splice(j, 1);
        }
        if (k % 2) ct = ct.map((x, i) => (i < j ? x : -x));
      }
      if (o.identity) {
        const cell = G.cell(o, b, L, R);
        rh = cell.rhythm;
        ct = cell.c;
        if (L === "Q") rh = rh.filter((x) => x.s < barT * 0.78);
        if (L === "X") rh = rh.slice(0, Math.max(2, rh.length - 1));
      }
      if (rh.length !== ct.length) {
        while (ct.length < rh.length) ct.push(R.pick([-1, 1, 0]));
        ct.length = rh.length;
      }
      // objetivo de registro por compás (arco hacia el clímax y regreso)
      const prog =
        nB > 1
          ? b <= climaxBar
            ? b / Math.max(1, climaxBar)
            : 1 - ((b - climaxBar) / Math.max(1, nB - 1 - climaxBar)) * 0.8
          : 0;
      const center =
        E.reg +
        prog * 4 * (0.4 + E.leap) -
        1 +
        ((E.contour * b) / Math.max(1, nB)) * -2;
      const first = harmonyAt(H, b * barT);
      prev = stepScale(
        prev,
        clamp(Math.round((center - prev) / 2), -3, 3),
        first.scalePcs,
      );
      const bar = [];
      rh.forEach((e, i) => {
        const t = b * barT + e.s,
          seg = harmonyAt(H, t);
        let p = stepScale(
          prev,
          ct[i] * (i === 0 && k > 0 && L === "A" ? 0 : 1),
          seg.scalePcs,
        );
        if (p > hi) p = stepScale(p, -3, seg.scalePcs);
        if (p < lo) p = stepScale(p, 3, seg.scalePcs);
        const strong =
          (o.identity && (i === 0 || e.s % pulse === 0)) ||
          (e.s % pulse === 0 && e.d >= g * 2) ||
          e.d >= pulse * 0.75 ||
          (i === 0 && e.d >= g * 2);
        const nt = {
          t,
          d: Math.max(g, e.d),
          p,
          voice: 0,
          role: "lead",
          fn: "escala",
          strong,
          bar: b,
          lock: false,
        };
        if (strong && !seg.structural.includes(pc(p))) {
          if (tensP > 0 && R.chance(tensP) && seg.tensions.includes(pc(p))) {
            nt.fn = "tensión";
          } else if (
            R.chance(tensP * 0.5) &&
            seg.structural.some((x) => pc(p - x) === 1 || pc(p - x) === 2) &&
            e.d >= g * 2
          ) {
            nt.fn = "apoyatura";
            nt.appog = true;
          } else {
            const q = nearestIn(p, seg.structural, 4, Math.sign(ct[i]));
            if (q !== null) {
              p = q;
              nt.p = q;
            }
            nt.fn = "acorde";
          }
        } else if (strong) nt.fn = "acorde";
        bar.push(nt);
        prev = nt.p;
      });
      // apoyaturas se resuelven al acorde por grado conjunto descendente; notas de paso cromáticas
      bar.forEach((nt, i) => {
        const nx = bar[i + 1],
          seg = harmonyAt(H, nt.t);
        if (nt.appog && nx) {
          const q = nearestIn(nt.p - 1, seg.structural, 2, -1);
          if (q !== null && q < nt.p) {
            nx.p = q;
            nx.fn = "resolución";
          } else {
            nt.fn = "acorde";
            nt.appog = false;
            const q2 = nearestIn(nt.p, seg.structural, 3);
            if (q2 !== null) nt.p = q2;
          }
        } else if (
          !nt.strong &&
          nx &&
          nx.strong &&
          nt.d <= g * 2 &&
          R.chance(E.dis * (c.chrom / 100) * 0.9) &&
          Math.abs(nx.p - nt.p) <= 3 &&
          nx.p !== nt.p
        ) {
          nt.p = nx.p + (nt.p > nx.p ? 1 : -1);
          nt.fn = "cromático";
        } else if (!nt.strong && !seg.structural.includes(pc(nt.p)))
          nt.fn =
            nt.fn === "escala" && nx && Math.abs(nx.p - nt.p) <= 2
              ? "paso"
              : nt.fn;
      });
      if (endHint && bar.length) {
        const last = bar[bar.length - 1],
          seg = harmonyAt(H, last.t),
          tgt =
            endHint === "open"
              ? seg.structural.filter((x) => x !== seg.root)
              : [seg.root, pc(seg.root + (seg.chord.ivs[1] || 4))];
        const q = nearestIn(last.p, tgt, 5, endHint === "open" ? 1 : -1);
        if (q !== null) {
          last.p = q;
          last.fn = endHint === "open" ? "pregunta" : "respuesta";
        }
      }
      bar.forEach((n) => {
        out.push(n);
      });
    }
    // fin de la frase: nota larga y resolución (o tensión intencional)
    const lastN = out[out.length - 1],
      ls = harmonyAt(H, lastN.t);
    lastN.d = Math.min(o.bars * barT - lastN.t, Math.max(lastN.d, pulse * 2));
    const leaveOpen = R.chance(clamp((c.tens - 60) / 80, 0, 0.5));
    const tg = leaveOpen
      ? ls.tensions[0] !== undefined
        ? ls.tensions
        : ls.structural
      : [ls.root, pc(ls.root + (ls.chord.ivs[1] || 4)), ls.structural[2]];
    const q = nearestIn(lastN.p, tg, 5, -1);
    if (q !== null) lastN.p = q;
    lastN.fn = leaveOpen ? "tensión abierta" : "resolución";
    // clímax melódico
    const cb = out.filter(
      (n) =>
        n.bar >= climaxBar - 0 &&
        n.bar <= Math.min(nB - 1, climaxBar + 0) &&
        n.strong,
    );
    const mx = Math.max(...out.map((n) => n.p));
    if (cb.length && nB >= 4) {
      const n = cb.reduce((a, b) => (b.p > a.p ? b : a)),
        seg = harmonyAt(H, n.t),
        q = nearestIn(
          Math.max(n.p, mx) + 1,
          seg.structural.concat(seg.tensions),
          4,
          1,
        );
      if (q && q >= mx && q <= hi + 4) {
        n.p = q;
        n.role = "lead";
        n.fn = "clímax";
      }
    }
    // anticipaciones y suspensiones en cambios de acorde
    for (let i = 1; i < H.length; i++) {
      const sg = H[i],
        ps = out.filter(
          (n) => n.t + n.d <= sg.t + 1 && n.t + n.d > sg.t - g * 2 && n.d >= g,
        )[0];
      if (ps && R.chance(E.sync * 0.35 + c.tens / 400)) {
        const q = nearestIn(ps.p, sg.structural, 3);
        if (q !== null && q !== ps.p) {
          ps.p = q;
          ps.fn = "anticipación";
        }
      }
      const st = out.find((n) => n.t === sg.t && n.d >= pulse * 0.5);
      const nx = st && out[out.indexOf(st) + 1];
      if (st && nx && nx.t < sg.t + sg.d && R.chance(c.tens / 300 + 0.03)) {
        const th = sg.structural.find(
          (x) => x !== sg.root && pc(x - sg.root) <= 5 && pc(x - sg.root) >= 3,
        );
        if (th !== undefined) {
          const sp = nearestIn(st.p, [pc(th + 1), pc(th + 2)], 3, 1),
            rs = nearestIn(sp ?? st.p, [th], 3, -1);
          if (
            sp !== null &&
            rs !== null &&
            rs < sp &&
            sg.scalePcs.includes(pc(sp))
          ) {
            st.p = sp;
            st.fn = "suspensión";
            nx.p = rs;
            nx.fn = "resolución";
          }
        }
      }
    }
    // limitar ancho de registro y duración/articulación/velocidad
    out.forEach((n, i) => {
      const nx = out[i + 1];
      if (nx && n.t + n.d > nx.t) n.d = nx.t - n.t;
      n.d = Math.max(g, Math.round((n.d * Math.min(1, E.leg + 0.05)) / g) * g);
      n.v = clamp(
        Math.round(
          E.vel + (n.strong ? 8 : -4) + (R() - 0.5) * 20 * (c.hum / 100 + 0.2),
        ),
        30,
        127,
      );
    });
    out.forEach((n, i) => {
      const s = harmonyAt(H, n.t),
        next = out[i + 1],
        prev = out[i - 1];
      n.d = Math.min(n.d, (next?.t ?? barT * nB) - n.t, s.t + s.d - n.t);
      if (
        prev &&
        next &&
        !n.strong &&
        prev.p === next.p &&
        Math.abs(n.p - prev.p) <= 2 &&
        n.p !== prev.p
      )
        n.fn = "bordadura";
      if (n.fn === "apoyatura" && (!next || Math.abs(n.p - next.p) > 2)) {
        n.p = nearestIn(n.p, s.structural, 6);
        n.fn = "acorde";
      }
    });
    if (o.identity) G.articulate(o, H, out, R);
    out.sinfo = sInfo.join("");
    out.structure = sname;
    o.formName = sname;
    return out;
  }

  /* ---------- 2. POLIFONÍA ---------- */
  function polyLayer(lead, H, E, c, R, o) {
    const out = [],
      pol = c.poly / 100,
      g = o.g;
    if (pol <= 0) return out;
    const rich = c.rich / 100;
    let pedSeg = new Set();
    const clash = (p, t, d) =>
      lead.some((l) => l.p === p && l.t < t + d && t < l.t + l.d) ||
      out.some((l) => l.p === p && l.t < t + d && t < l.t + l.d);
    const add = (n, p, t, d, role, fn, voice) => {
      const sg = harmonyAt(H, t);
      d = Math.min(d, sg.t + sg.d - t);
      if (d <= 0) return;
      if (!sg.structural.concat(sg.tensions).includes(pc(p)) && fn !== "sus4") {
        p = nearestIn(p, sg.structural, 4);
        fn = "armonía";
      }
      if (p >= n.p && role !== "pedal") return;
      if (p < 28 || p > 100 || clash(p, t, d)) return;
      out.push({
        t,
        d,
        p,
        v: clamp(Math.round(n.v * 0.82), 30, 125),
        voice,
        role,
        fn,
        strong: false,
        bar: n.bar,
        lock: false,
        lt: n.t,
      });
    };
    lead.forEach((n, i) => {
      const seg = harmonyAt(H, n.t),
        pr = pol * (n.strong ? 1 : 0.3) * (n.d >= o.pulse / 2 ? 1 : 0.4);
      if (!R.chance(pr)) return;
      const sp = seg.scalePcs,
        cp = seg.structural,
        ex = seg.tensions;
      const below = (set, from, n0) => {
        const r = [];
        let x = from;
        for (let k = 0; k < n0; k++) {
          const q = nearestIn(x - 2 - (k ? 0 : 0), set, 6, -1);
          if (q === null || q >= x) break;
          const qq = q >= x - 1 ? q - 12 : q;
          r.push(qq);
          x = qq;
        }
        return r;
      };
      const tr = R.w([
        ["third", 3],
        ["sixth", E.dis < 0.4 ? 2 : 1],
        ["dyad4", 1 + E.dis],
        ["triad", 2 * (0.5 + rich)],
        ["seventh", rich * 2.5],
        ["ext", rich * 1.5 * pol + 0.2],
        ["sus", E.dis * 2 + c.tens / 100],
        ["frag", 1 + (c.indep / 100) * 2],
        ["open", 1],
      ]);
      if (tr === "third")
        add(n, stepScale(n.p, -2, sp), n.t, n.d, "harm", "tercera", 1);
      else if (tr === "sixth")
        add(n, stepScale(n.p, -5, sp), n.t, n.d, "harm", "sexta", 1);
      else if (tr === "dyad4") {
        const q = nearestIn(n.p - 5, cp, 2, -1);
        if (q !== null && q < n.p - 2)
          add(n, q, n.t, n.d, "harm", "cuarta/quinta", 1);
      } else if (tr === "triad" || tr === "seventh" || tr === "ext") {
        const set = tr === "ext" ? cp.concat(ex) : cp,
          cnt = tr === "triad" ? 2 : tr === "seventh" ? 3 : 4;
        below(
          set.filter((x) => x !== pc(n.p)),
          n.p,
          Math.min(cnt, set.length - 1),
        ).forEach((p, j) =>
          add(
            n,
            p,
            n.t,
            n.d,
            "chord",
            tr === "triad"
              ? "tríada"
              : tr === "seventh"
                ? "séptima"
                : "extensión",
            j + 1,
          ),
        );
      } else if (tr === "sus" && seg.chord.ivs[1] !== undefined) {
        const th = pc(
            seg.root + (seg.chord.ivs.find((x) => x === 3 || x === 4) ?? 4),
          ),
          sus = pc(seg.root + 5),
          a = nearestIn(n.p - 5, [sus], 4, -1),
          b = nearestIn((a ?? n.p - 5) - 1, [th], 3, -1);
        if (
          a !== null &&
          b !== null &&
          a < n.p - 1 &&
          b < a &&
          n.d >= g * 4 &&
          sp.includes(sus)
        ) {
          const sp1 = Math.round((n.d * 0.6) / g) * g;
          add(n, a, n.t, sp1, "harm", "sus4", 1);
          add(n, b, n.t + sp1, n.d - sp1, "harm", "resolución sus", 1);
        }
      } else if (tr === "frag" && n.d >= g * 4) {
        below(
          cp.filter((x) => x !== pc(n.p)),
          n.p,
          2,
        ).forEach((p, j) =>
          add(
            n,
            p,
            n.t + (j + 1) * g,
            n.d - (j + 1) * g,
            "chord",
            "fragmentado",
            j + 1,
          ),
        );
      } else if (tr === "open") {
        const a = nearestIn(n.p - 12, cp, 3),
          b = nearestIn(n.p - 19, cp, 3);
        if (a !== null && a < n.p - 5)
          add(n, a, n.t, n.d, "chord", "abierto", 1);
        if (b !== null && b < (a ?? n.p) - 3)
          add(n, b, n.t, n.d, "chord", "abierto", 2);
      }
      // independencia: una voz inferior sostiene mientras la melodía se mueve
      const nx = lead[i + 1];
      if (
        nx &&
        nx.t < seg.t + seg.d &&
        R.chance((c.indep / 100) * 0.35) &&
        n.d <= o.pulse * 1.5
      ) {
        const q = nearestIn(Math.min(n.p, nx.p) - 4, cp, 4, -1);
        if (q !== null && q < Math.min(n.p, nx.p) - 2)
          add(n, q, n.t, nx.t + nx.d - n.t, "harm", "voz sostenida", 3);
      }
      if (!pedSeg.has(seg.t) && R.chance(pol * 0.35)) {
        pedSeg.add(seg.t);
        add(
          n,
          48 + pc(seg.root - 48),
          seg.t,
          Math.min(seg.d, o.barT * 2),
          "pedal",
          "pedal",
          4,
        );
      }
    });
    if (pol >= 0.4 && !out.some((n) => lead.some((x) => n.t === x.t))) {
      const l = lead.find((n) => n.strong) || lead[0];
      if (l)
        add(
          l,
          nearestIn(l.p - 5, harmonyAt(H, l.t).structural, 6),
          l.t,
          l.d,
          "harm",
          "doble",
          1,
        );
    }
    return out;
  }

  /* ---------- 6/7. ACOMPAÑAMIENTOS (reglas por instrumento, variantes A/B/C) ---------- */
  const INST = {
    808: { k: "bass", lo: 28, hi: 43, prog: 38, ch: 1 },
    sub: { k: "bass", lo: 24, hi: 40, prog: 38, ch: 2 },
    bass: { k: "bass", lo: 33, hi: 52, prog: 39, ch: 3 },
    piano: { k: "comp", lo: 50, hi: 74, prog: 0, ch: 4 },
    keys: { k: "comp", lo: 52, hi: 76, prog: 4, ch: 5 },
    rhodes: { k: "comp", lo: 52, hi: 76, prog: 4, ch: 6 },
    guitar: { k: "comp", lo: 52, hi: 76, prog: 25, ch: 7 },
    chords: { k: "comp", lo: 52, hi: 76, prog: 4, ch: 8 },
    pad: { k: "sus", lo: 48, hi: 72, prog: 89, ch: 10 },
    strings: { k: "sus", lo: 55, hi: 79, prog: 48, ch: 11 },
    texture: { k: "sus", lo: 55, hi: 81, prog: 94, ch: 12 },
    bells: { k: "arp", lo: 72, hi: 96, prog: 14, ch: 13 },
    pluck: { k: "arp", lo: 60, hi: 84, prog: 45, ch: 14 },
    arp: { k: "arp", lo: 60, hi: 84, prog: 81, ch: 15 },
    ostinato: { k: "arp", lo: 55, hi: 79, prog: 12, ch: 0 },
    counter: { k: "counter", lo: 58, hi: 84, prog: 73, ch: 0 },
  };
  const rootIn = (root, lo, hi) => {
    let p = lo + pc(root - lo);
    while (p + 12 <= hi && p < lo + 2) p += 12;
    return p;
  };
  function accBass(P, name, V, R) {
    const I = INST[name],
      o = P.o,
      H = P.H,
      out = [],
      g = o.g,
      c = o.ctl,
      mv = c.bass / 100;
    H.forEach((s, i) => {
      const nx = H[i + 1],
        bt = s.chord.ivs[1];
      let root = rootIn(
          o.inversions ? s.structural[s.inv] : s.root,
          I.lo,
          I.hi,
        ),
        fifth = rootIn(
          s.root +
            (s.chord.ivs.find((x) => x === 6 || x === 7 || x === 8) ?? 7),
          I.lo,
          I.hi,
        ),
        oct = root + 12 <= I.hi + 9 ? root + 12 : root;
      const third = rootIn(s.root + bt, I.lo, I.hi),
        b7 = s.chord.ivs.find((x) => x === 10 || x === 11),
        nroot = nx
          ? rootIn(o.inversions ? nx.structural[nx.inv] : nx.root, I.lo, I.hi)
          : root,
        end = s.t + s.d;
      const push = (t, d, p, fn, slide) => {
        d = Math.min(d, end - t);
        if (d >= g / 2)
          out.push({
            t,
            d,
            p,
            v: clamp(100 + (fn === "fundamental" ? 8 : -6), 30, 127),
            voice: 0,
            role: "bass",
            fn,
            slide: !!slide,
            lock: false,
            bar: Math.floor(t / o.barT),
          });
      };
      const bars = Math.max(1, Math.round(s.d / o.barT));
      for (let b = 0; b < Math.ceil(s.d / o.barT); b++) {
        const t0 = s.t + b * o.barT,
          bl = Math.min(o.barT, end - t0);
        if (bl <= 0) break;
        if (V === "A") {
          push(t0, bl * 0.95, root, "fundamental");
          if (R.chance(mv * 0.4) && bl >= o.barT)
            push(t0 + o.pulse * 2, o.pulse * 0.9, fifth, "quinta");
        } else if (V === "B") {
          push(t0, o.pulse * 1.4, root, "fundamental");
          push(
            t0 + o.pulse * 2,
            o.pulse * 0.5,
            R.chance(0.5 + mv * 0.3) ? oct : fifth,
            "octava/quinta",
          );
          if (b === bars - 1 && nx && bl >= o.barT) {
            const ap = nroot + (nroot > I.lo ? -1 : 1);
            push(
              end - g * 2,
              g * 2,
              clamp(ap, I.lo, I.hi),
              "aproximación",
              true,
            );
          } else if (bl >= o.barT)
            push(
              t0 + o.pulse * 3,
              o.pulse * 0.9,
              R.chance(mv) ? fifth : root,
              "quinta",
            );
        } else {
          const pat = R.pick([
            [0, 0.75, 1.5, 2.5, 3.25],
            [0, 1, 1.75, 2.5, 3.5],
            [0, 0.5, 1.5, 2, 3],
          ]);
          const pl = [
            root,
            R.chance(0.5) ? fifth : third,
            root,
            b7 !== undefined ? rootIn(s.root + b7, I.lo, I.hi) : oct,
            R.chance(mv) ? third : fifth,
          ];
          pat.forEach((bt2, j) => {
            const t = t0 + Math.round((bt2 * PPQ) / g) * g;
            if (t >= end) return;
            const nxt =
              pat[j + 1] !== undefined
                ? t0 + Math.round((pat[j + 1] * PPQ) / g) * g
                : end;
            push(
              t,
              Math.max(g, nxt - t - g / 2),
              pl[j],
              j === 0 ? "fundamental" : "nota del acorde",
              j === pat.length - 1 && nx && j > 0,
            );
          });
          if (b === bars - 1 && nx && bl >= o.barT)
            push(end - g, g, nroot, "anticipación", true);
        }
      }
    });
    return out;
  }
  function accComp(P, name, V, R) {
    const I = INST[name],
      o = P.o,
      H = P.H,
      out = [],
      g = o.g;
    let prev = null;
    const lead = P.lead,
      avg = lead.length ? lead.reduce((a, n) => a + n.p, 0) / lead.length : 70,
      hi = Math.min(I.hi, Math.round(avg) - 2);
    H.forEach((s) => {
      const style =
        V === "C"
          ? s.chord.ivs.length >= 4
            ? "shell"
            : "rich"
          : V === "B"
            ? "closed"
            : "closed";
      const preference = o.identity
        ? G.resources.voicings[
            G.pick(o, "chords", s.bar).voicingPreferences.style
          ]
        : style;
      const vc = voicing(
        s.chord,
        prev,
        I.lo,
        Math.max(I.lo + 9, hi),
        preference,
        R,
      );
      prev = vc.ps;
      const end = s.t + s.d,
        add = (t, d, ps, fn) => {
          if (t >= end) return;
          d = Math.min(d, end - t);
          ps.forEach((p, j) =>
            out.push({
              t,
              d,
              p,
              v: clamp(
                78 + (j === ps.length - 1 ? 4 : 0) + R.int(-4, 4),
                30,
                120,
              ),
              voice: j,
              role: "comp",
              fn,
              lock: false,
              bar: Math.floor(t / o.barT),
            }),
          );
        };
      for (let b = 0; b < Math.ceil(s.d / o.barT); b++) {
        const t0 = s.t + b * o.barT;
        if (V === "A") add(t0, Math.min(o.barT, s.d) * 0.95, vc.ps, "bloque");
        else if (V === "B") {
          const pat = R.pick([
            [0, 1.5, 2.5],
            [0, 0.75, 2, 3.25],
            [0, 1, 2.5],
          ]);
          pat.forEach((bt, j) =>
            add(
              t0 + Math.round((bt * PPQ) / g) * g,
              j === 0 ? o.pulse * 1.2 : o.pulse * 0.45,
              vc.ps,
              "rítmico",
            ),
          );
        } else {
          vc.ps.forEach((p, j) => {
            const t = t0 + j * g * 2;
            if (t < end)
              out.push({
                t,
                d: Math.min(o.barT - j * g * 2, end - t) * 0.95,
                p,
                v: 72 + j * 3,
                voice: j,
                role: "comp",
                fn: "fragmentado",
                lock: false,
                bar: Math.floor(t / o.barT),
              });
          });
          if (R.chance(0.5))
            add(
              t0 + o.pulse * 3,
              o.pulse * 0.9,
              vc.ps.slice(-3),
              "anticipación",
            );
        }
      }
    });
    return out;
  }
  function accSus(P, name, V, R) {
    const I = INST[name],
      o = P.o,
      out = [];
    let prev = null;
    P.H.forEach((s) => {
      const vc = voicing(
        s.chord,
        prev,
        Math.max(I.lo, 48),
        I.hi,
        V === "A" ? "closed" : "rich",
        R,
      );
      prev = vc.ps;
      const th = s.chord.ivs.find((x) => x === 3 || x === 4);
      const add = (t, d, ps, fn) =>
        ps.forEach((p, j) =>
          out.push({
            t,
            d,
            p,
            v: clamp(60 + R.int(-3, 3), 30, 100),
            voice: j,
            role: "pad",
            fn,
            lock: false,
            bar: Math.floor(t / o.barT),
          }),
        );
      if (V === "A") add(s.t, s.d * 0.98, vc.ps, "sostenido");
      else if (V === "B") {
        const half = Math.round(s.d / 2 / o.g) * o.g;
        const top = vc.ps.length - 1;
        add(s.t, s.d * 0.98, vc.ps.slice(0, top), "sostenido");
        add(s.t, half, [vc.ps[top]], "voz interna");
        const alt = nearestIn(
          vc.ps[top] + 2,
          s.structural.concat(s.tensions),
          3,
          1,
        );
        if (alt !== null && alt !== vc.ps[top])
          add(s.t + half, s.d - half - o.g, [alt], "movimiento interno");
        else add(s.t + half, s.d - half, [vc.ps[top]], "voz interna");
      } else {
        const half = Math.round(s.d / 2 / o.g) * o.g,
          sus = vc.ps.map((p) =>
            pc(p - s.root) === th ? p + (th === 4 ? 1 : 2) : p,
          );
        const hasSus = th !== undefined && half >= o.pulse;
        if (hasSus) {
          add(s.t, half, sus, "suspensión");
          add(s.t + half, s.d - half - o.g, vc.ps, "resolución");
        } else add(s.t, s.d * 0.98, vc.ps, "sostenido");
      }
    });
    return out;
  }
  function accArp(P, name, V, R) {
    const I = INST[name],
      o = P.o,
      out = [],
      g = o.g;
    let prev = null;
    P.H.forEach((s) => {
      const vc = voicing(
        s.chord,
        prev,
        I.lo,
        I.hi,
        V === "C" ? "rich" : "closed",
        R,
      );
      prev = vc.ps;
      const tn = vc.ps.concat(
          vc.ps.map((p) => p + 12).filter((p) => p <= I.hi + 5),
        ),
        end = s.t + s.d;
      const pat =
        V === "A"
          ? [0, 1, 2, 3, 2, 1, 2, 1]
          : V === "B"
            ? [0, 2, 1, 3, 3, 1, 2, 0]
            : [0, 2, 4, 1, 3, 5, 2, 4];
      const step =
        V === "A"
          ? g * 2
          : V === "B"
            ? g
            : (Math.round((PPQ * 4) / 3 / g) * g) / (V === "C" ? 1 : 1);
      let k = 0;
      for (let t = s.t; t < end; t += step) {
        const p = tn[pat[k % pat.length] % tn.length];
        k++;
        const acc = (t - s.t) % o.pulse === 0;
        out.push({
          t,
          d: Math.min(step * 0.9, end - t),
          p,
          v: clamp((acc ? 88 : 68) + R.int(-4, 4), 30, 115),
          voice: 0,
          role: "arp",
          fn: "arpegio",
          lock: false,
          bar: Math.floor(t / o.barT),
        });
      }
    });
    return out;
  }
  function accCounter(P, name, V, R) {
    const I = INST[name],
      o = P.o,
      out = [],
      g = o.g,
      L = P.lead;
    const gaps = [];
    let cur = 0;
    L.forEach((n) => {
      if (n.t - cur >= g * 3) gaps.push([cur, n.t]);
      cur = Math.max(cur, n.t + n.d);
    });
    if (o.bars * o.barT - cur >= g * 3) gaps.push([cur, o.bars * o.barT]);
    gaps.forEach(([a, b], gi) => {
      if (V === "A" && gi % 2) return;
      const before = L.filter((n) => n.t < a).slice(-3),
        dir =
          before.length > 1
            ? -Math.sign(before[before.length - 1].p - before[0].p) || -1
            : -1;
      const seg = harmonyAt(P.H, a),
        cnt = V === "A" ? 1 : V === "B" ? R.int(2, 3) : R.int(3, 4);
      let p =
        nearestIn(
          (before.length ? before[before.length - 1].p : 70) - 4,
          seg.structural,
          5,
          -1,
        ) ?? I.lo + 12;
      p = clamp(p, I.lo, I.hi);
      let t = a + (V === "B" ? g : 0);
      const dur =
        V === "A"
          ? Math.min(b - a, o.pulse * 2)
          : Math.min((b - t) / cnt, o.pulse);
      for (let i = 0; i < cnt && t < b; i++) {
        const sg = harmonyAt(P.H, t);
        let q =
          i === 0 ? p : stepScale(p, dir * R.pick([1, 1, 2]), sg.scalePcs);
        const last = i === cnt - 1 || t + dur >= b;
        if (last || i === 0) {
          const tg = nearestIn(q, sg.structural, 3, dir);
          if (tg !== null) q = tg;
        } else if (V === "C" && R.chance(0.35)) {
          const tg = nearestIn(q, sg.tensions, 2, dir);
          if (tg !== null) q = tg;
        }
        q = clamp(q, I.lo, I.hi);
        const ld = L.find((n) => n.t <= t && n.t + n.d > t);
        if (ld && ld.p === q) q = stepScale(q, -1, sg.scalePcs);
        out.push({
          t,
          d: Math.min(dur * 0.9, b - t),
          p: q,
          v: 70,
          voice: 0,
          role: "counter",
          fn: "contramelodía",
          lock: false,
          bar: Math.floor(t / o.barT),
        });
        p = q;
        t += dur;
      }
    });
    return out;
  }
  function accompany(P, name, V, seed) {
    const I = INST[name];
    if (!I) throw new Error("Instrumento desconocido: " + name);
    const R = mkRng(
      (seed ?? P.o.seed) * 31 + name.length * 7 + V.charCodeAt(0),
    );
    const f = {
      bass: accBass,
      comp: accComp,
      sus: accSus,
      arp: accArp,
      counter: accCounter,
    }[I.k];
    let notes =
      P.o.identity && I.k === "bass" ? G.bass(P, name, V, R) : f(P, name, V, R);
    if (name === "counter" && !notes.length) {
      const targets = P.lead.filter(
        (n, i) => i % { A: 5, B: 3, C: 2 }[V] === 0,
      );
      notes = targets.map((n, i) => ({
        t: n.t,
        d: Math.min(n.d, P.o.g * { A: 1, B: 2, C: 3 }[V]),
        p: nearestIn(
          60 +
            { A: 0, B: 3, C: 7 }[V] -
            Math.sign(n.p - (targets[i - 1]?.p ?? n.p)) * 3,
          harmonyAt(P.H, n.t).structural,
          6,
        ),
        role: "counter",
        voice: 0,
        v: 61,
        fn: "respuesta",
      }));
    }
    if (P.o.identity) notes = G.colorLayer(P, name, V, R, notes);
    const last = new Map(),
      result = [];
    // Una nueva toma conserva los apoyos de A, con fraseo y respiración propios.
    const gate = seed == null ? 1 : 0.84 + R() * 0.15;
    // Desplazar antes de ordenar para que el corte de notas repetidas sea causal.
    const delay = (n) =>
      name === "guitar" ? n.voice * 14 : name === "strings" ? n.voice * 9 : 0;
    for (const n of notes.sort((a, b) => a.t + delay(a) - b.t - delay(b))) {
      const s = harmonyAt(P.H, n.t);
      n.t += delay(n);
      if (name === "keys") n.d *= 0.58;
      if (name === "rhodes") n.v -= 12;
      if (name === "texture" && n.voice === 0) continue;
      if (name === "bells" && n.t !== s.t && (n.t - s.t) % (P.o.g * 3))
        continue;
      if (name === "pluck") n.d *= 0.45;
      if (name === "ostinato" && (n.t - s.t) % (P.o.g * 4) === 0)
        n.p = rootIn(s.root, I.lo, I.hi);
      if (name === "sub") n.d *= 0.9;
      if (name === "bass") n.d *= 0.75;
      if (
        name === "counter" &&
        !s.structural.concat(s.tensions).includes(pc(n.p))
      )
        n.p = nearestIn(n.p, s.structural, 6);
      if (I.k === "bass") n.p += 12 * (P.o.octave || 0);
      if (seed != null && !n.slide && n.fn !== "suspensión") {
        n.d *= gate;
        n.v = clamp(n.v + R.int(-6, 6), 1, 127);
      }
      n.t = Math.round(n.t);
      n.d = Math.min(Math.round(n.d), s.t + s.d - n.t);
      if (n.d <= 0) continue;
      const key = I.k === "bass" ? "mono" : n.p,
        prev = last.get(key);
      if (prev?.t === n.t) continue;
      if (prev) prev.d = Math.min(prev.d, n.t - prev.t);
      last.set(key, n);
      result.push(n);
    }
    return Guard.layer(P,result,I.k);
  }

  /* ---------- 11. TIEMPO: transporte compartido ---------- */
  function timeMap(t, o) {
    // Interpolación monótona entre anclas compartidas, incluso para finales fuera de rejilla.
    const unit = 60,
      i = Math.floor(t / unit);
    function anchor(j) {
      const tick = j * unit,
        r = tick % PPQ;
      const swing = o.ternary ? 0 : ((o.swing || 0) * Math.min(r, PPQ - r)) / 3;
      const jitter =
        r === 0
          ? 0
          : ((Math.imul(j + o.seed * 7919, 2654435761) >>> 0) / 4294967296 -
              0.5) *
            Math.min(24, (o.humanize || 0) * 0.24);
      return tick + swing + jitter;
    }
    return Math.round(
      anchor(i) + ((anchor(i + 1) - anchor(i)) * (t % unit)) / unit,
    );
  }
  function finalize(notes, o) {
    return notes
      .map((n) => {
        const a = timeMap(n.t, o),
          b = timeMap(n.t + n.d, o);
        return { ...n, gt: n.t, gd: n.d, t: a, d: Math.max(1, b - a) };
      })
      .sort((x, y) => x.t - y.t || x.p - y.p);
  }

  function ngrams(ns, k) {
    const iv = [];
    for (let i = 1; i < ns.length; i++) iv.push(ns[i].p - ns[i - 1].p);
    const s = new Map();
    for (let i = 0; i + k <= iv.length; i++) {
      const key = iv.slice(i, i + k).join();
      s.set(key, (s.get(key) || 0) + 1);
    }
    return s;
  }
  function evaluate(P, history) {
    const L = P.lead,
      o = P.o,
      m = {};
    if (L.length < 4)
      return {
        score: 0,
        pass: false,
        metrics: { n: L.length },
        heuristic: true,
      };
    const st = L.filter((n) => n.strong);
    m.chordOnStrong = st.length
      ? st.filter((n) =>
          [
            "acorde",
            "resolución",
            "pregunta",
            "respuesta",
            "clímax",
            "tensión",
            "apoyatura",
            "tensión abierta",
            "anticipación",
            "suspensión",
          ].includes(n.fn),
        ).length / st.length
      : 1;
    const g3 = ngrams(L, 3);
    let rep = 0,
      tot = 0;
    g3.forEach((v) => {
      tot += v;
      if (v > 1) rep += v;
    });
    m.repetition = tot ? rep / tot : 0;
    m.rhythmVar = new Set(L.map((n) => n.d)).size / Math.min(8, L.length);
    let sil = 0,
      cur = 0;
    L.forEach((n) => {
      if (n.t > cur) sil += n.t - cur;
      cur = Math.max(cur, n.t + n.d);
    });
    m.silence = sil / (o.bars * o.barT);
    let leaps = 0,
      ok = 0;
    for (let i = 1; i < L.length - 1; i++) {
      const d = L[i].p - L[i - 1].p;
      if (Math.abs(d) >= 5) {
        leaps++;
        const e = L[i + 1].p - L[i].p;
        if (Math.sign(e) !== Math.sign(d) || Math.abs(e) <= 2) ok++;
      }
    }
    m.leapResolution = leaps ? ok / leaps : 1;
    m.range = Math.max(...L.map((n) => n.p)) - Math.min(...L.map((n) => n.p));
    m.uniquePitches = new Set(L.map((n) => n.p)).size;
    let sim = 0;
    if (history && history.length) {
      const mine = ngrams(L, 4);
      for (const h of history) {
        const o2 = ngrams(h, 4);
        let inter = 0,
          uni = new Set([...mine.keys(), ...o2.keys()]).size;
        mine.forEach((v, k) => {
          if (o2.has(k)) inter++;
        });
        sim = Math.max(sim, uni ? inter / uni : 0);
      }
    }
    m.similarity = sim;
    const voices = Object.values(P.acc).flatMap((v) => v.B || []);
    const onsets = new Set(L.map((n) => n.t));
    m.independence =
      voices.filter((n) => !onsets.has(n.t)).length / (voices.length || 1);
    m.collisions =
      voices.filter((n) =>
        L.some((x) => x.p === n.p && x.t < n.t + n.d && n.t < x.t + x.d),
      ).length / (voices.length || 1);
    m.sync = voices.every(
      (n) => n.t >= 0 && n.d > 0 && n.t + n.d <= o.bars * o.barT,
    );
    m.harmony =
      st.filter((n) => {
        const s = harmonyAt(P.H, n.t);
        return s.structural.concat(s.tensions).includes(pc(n.p));
      }).length / (st.length || 1);
    const tensions = L.filter(
      (n, i) => L[i + 1] && !harmonyAt(P.H, n.t).structural.includes(pc(n.p)),
    );
    m.resolved =
      tensions.filter((n) => {
        const x = L[L.indexOf(n) + 1];
        return (
          Math.abs(x.p - n.p) <= 3 &&
          harmonyAt(P.H, x.t).structural.includes(pc(x.p))
        );
      }).length / (tensions.length || 1);
    const lines = new Map();
    let jumps = 0;
    for (const n of P.poly) {
      if (Math.abs(lines.get(n.voice) - n.p) > 7) jumps++;
      lines.set(n.voice, n.p);
    }
    m.voiceLeading = 1 - jumps / (P.poly.length || 1);
    let height = 0;
    const contour = ngrams(
      L.map((n, i) => ({ p: (height += i ? Math.sign(n.p - L[i - 1].p) : 0) })),
      3,
    );
    m.development =
      [...contour.values()].filter((x) => x > 1).length / (contour.size || 1);
    const rt = o.ctl.rep / 100;
    const ideal = 0.2 + rt * 0.5;
    let score =
      m.chordOnStrong * 30 +
      (1 - Math.abs(m.repetition - ideal) * 1.5) * 20 +
      Math.min(1, m.rhythmVar) * 15 +
      Math.min(1, m.silence * 8) * 10 +
      m.leapResolution * 10 +
      (m.range >= 7 && m.range <= 28 ? 10 : 0) +
      Math.min(1, m.uniquePitches / 6) * 5 -
      sim * 30;
    score +=
      m.harmony * 14 +
      m.resolved * 7 +
      m.voiceLeading * 4 +
      m.development * 8 +
      (m.independence * o.ctl.indep) / 10 -
      m.collisions * 30 -
      (sim * o.ctl.orig) / 3;
    const pass =
      m.sync &&
      m.harmony >= 0.65 &&
      m.chordOnStrong >= 0.7 &&
      m.range >= 5 &&
      m.range <= 32 &&
      m.uniquePitches >= 3 &&
      m.leapResolution >= 0.5 &&
      sim < 0.45 &&
      m.repetition <= 0.9 &&
      m.rhythmVar >= 0.2 &&
      m.collisions < 0.35 &&
      (L.length < 18 || m.development > 0);
    return {
      score: Math.round(score),
      pass,
      metrics: m,
      heuristic: true,
      nota: "Puntuación heurística de apoyo; no mide calidad artística.",
    };
  }

  /* ---------- COMPOSICIÓN (API principal) ---------- */
  const DEFAULT_CTL = {
    mel: 50,
    harm: 50,
    poly: 30,
    sync: 40,
    dens: 50,
    rest: 50,
    dis: 40,
    tens: 40,
    orig: 50,
    rep: 50,
    vari: 50,
    hum: 20,
    bass: 50,
    indep: 40,
    rich: 50,
    chrom: 20,
  };
  function compose(opt) {
    opt = opt || {};
    const seed = opt.seed ?? 1,
      ctl = { ...DEFAULT_CTL, ...(opt.ctl || {}) };
    const ts = opt.ts || [4, 4],
      ternary = !!opt.ternary,
      R0 = mkRng(seed);
    let E = emotion(
      opt.emotion || "oscura",
      opt.emotion2 || null,
      (opt.mix || 0) / 100,
      R0,
    );
    const identity = G.normalize(opt.identity?.mix).length
      ? opt.identity
      : null;
    if (identity) E = G.shape({ identity }, E);
    const scaleId =
      opt.scaleId || R0.w(E.scales.length ? E.scales : [["minor", 1]]);
    const barT = (ts[0] * PPQ * 4) / ts[1],
      pulse = ts[1] === 8 && ts[0] % 3 === 0 ? PPQ * 1.5 : (PPQ * 4) / ts[1],
      g = ternary ? PPQ / 3 : PPQ / 4;
    const base = {
      freedom:Guard.level(opt),
      identity,
      seed,
      octave: opt.octave || 0,
      inversions: !!opt.inversions,
      mix: opt.mix || 0,
      key: pc(opt.key ?? 0),
      scaleId,
      bars: opt.bars || 8,
      ts,
      barT,
      pulse,
      g,
      bpm: opt.bpm || 100,
      ctl,
      swing: opt.swing || 0,
      humanize: ctl.hum,
      modulate: opt.modulate || "none",
      structure: opt.structure,
      emotion: E.names,
      ternary,
    };
    const tries = opt.tries || 5;
    let best = null;
    const hist = opt.history || [],
      reviews = [];
    for (let k = 0; k < tries; k++) {
      const R = mkRng(seed * 1009 + k * 7919 + 13);
      const o = { ...base };
      const H = opt.harmony || buildHarmony(o, R, E);
      const lead = genLead(o, R, E, H);
      const P = { o, H, lead, E, poly: [], acc: {} };
      Guard.line(P)
      P.poly = Guard.layer(P,polyLayer(lead, H, E, ctl, R, o),'poly')
      for (const name of opt.acc || [])
        P.acc[name] = { B: accompany(P, name, "B") };
      const ev = evaluate(P, hist);
      if (identity) {
        ev.identity = G.evaluate(P);
        ev.score += ev.identity.bonus;
      }
      reviews.push({ pass: ev.pass, score: ev.score, fit: ev.identity?.fit });
      P.eval = ev;
      P.attempt = k;
      if (
        !best ||
        (ev.pass && !best.eval.pass) ||
        (ev.pass === best.eval.pass && ev.score > best.eval.score)
      )
        best = P;
    }
    (opt.acc || []).forEach((name) => {
      best.acc[name] = {};
      ["A", "B", "C"].forEach(
        (V) => (best.acc[name][V] = accompany(best, name, V)),
      );
    });
    best.reviews = reviews;
    best.o.camelot = camelot(
      best.o.key,
      SC[baseScale(best.o.scaleId)][2] === 3,
    );
    return attach(best);
  }
  function attach(best) {
    best.render = () => ({
      lead: finalize(best.lead, best.o),
      poly: finalize(best.poly, best.o),
      acc: Object.fromEntries(
        Object.entries(best.acc).map(([k, v]) => [
          k,
          Object.fromEntries(
            Object.entries(v).map(([V, n]) => [V, finalize(n, best.o)]),
          ),
        ]),
      ),
    });
    return best;
  }

  /* regenerar región respetando notas bloqueadas */
  function regenerateRegion(P, t0, t1, seed) {
    const o = P.o,
      Q = compose({
        ...o,
        seed,
        emotion: o.emotion[0],
        emotion2: o.emotion[1],
        harmony: P.H,
      });
    for (const part of ["lead", "poly"]) {
      const keep = P[part].filter(
        (n) =>
          n.lock ||
          P.lockedBars?.includes(Math.floor(n.t / o.barT)) ||
          n.t < t0 ||
          n.t >= t1,
      );
      const fresh = Q[part]
        .filter(
          (n) =>
            n.t >= t0 &&
            n.t < t1 &&
            !P.lockedBars?.includes(Math.floor(n.t / o.barT)) &&
            !keep.some(
              (l) =>
                (part === "lead" || n.p === l.p) &&
                n.t < l.t + l.d &&
                n.t + n.d > l.t,
            ),
        )
        .map((n) => ({ ...n, d: Math.min(n.d, t1 - n.t) }));
      P[part] = keep.concat(fresh).sort((a, b) => a.t - b.t);
    }
    for (const name in P.acc)
      for (const v in P.acc[name])
        P.acc[name][v] = P.acc[name][v]
          .filter((n) => n.t < t0 || n.t >= t1)
          .concat(
            accompany(P, name, v, seed)
              .filter((n) => n.t >= t0 && n.t < t1)
              .map((n) => ({ ...n, d: Math.min(n.d, t1 - n.t) })),
          )
          .sort((a, b) => a.t - b.t);
    P.eval = evaluate(P, []);
    return P;
  }

  /* ---------- 8. ANÁLISIS ---------- */
  function detectKey(notes) {
    const h = Array(12).fill(0);
    notes.forEach((n) => (h[pc(n.p)] += n.d));
    const tot = h.reduce((a, b) => a + b, 0) || 1;
    const corr = (x, y) => {
      const mx = x.reduce((a, b) => a + b) / 12,
        my = y.reduce((a, b) => a + b) / 12;
      let a = 0,
        bx = 0,
        by = 0;
      for (let i = 0; i < 12; i++) {
        a += (x[i] - mx) * (y[i] - my);
        bx += (x[i] - mx) ** 2;
        by += (y[i] - my) ** 2;
      }
      return a / Math.sqrt(bx * by || 1);
    };
    const res = [];
    for (let k = 0; k < 12; k++) {
      const rot = (i) => h[pc(i + k)] / tot;
      const hv = [...Array(12).keys()].map(rot);
      res.push({ key: k, minor: false, r: corr(hv, PROFILE) });
      res.push({ key: k, minor: true, r: corr(hv, PROFILE_M) });
    }
    res.sort((a, b) => b.r - a.r);
    const ex = res.slice(0, 3).map((x) => Math.exp(x.r * 8)),
      s = ex.reduce((a, b) => a + b);
    return {
      candidates: res.slice(0, 3).map((x, i) => ({
        name: NOTE[x.key] + (x.minor ? " menor" : " mayor"),
        key: x.key,
        minor: x.minor,
        r: +x.r.toFixed(3),
        confianza: +(ex[i] / s).toFixed(2),
      })),
      ambiguo: res[0].r - res[1].r < 0.05,
    };
  }
  function analyzeChords(notes, o) {
    const T = [
        ["", [0, 4, 7]],
        ["m", [0, 3, 7]],
        ["7", [0, 4, 7, 10]],
        ["maj7", [0, 4, 7, 11]],
        ["m7", [0, 3, 7, 10]],
        ["dim", [0, 3, 6]],
        ["sus4", [0, 5, 7]],
        ["m7b5", [0, 3, 6, 10]],
      ],
      out = [],
      win = o.barT / 2,
      end = Math.max(...notes.map((n) => n.t + n.d));
    for (let t = 0; t < end; t += win) {
      const w = Array(12).fill(0);
      notes.forEach((n) => {
        const a = Math.max(t, n.t),
          b = Math.min(t + win, n.t + n.d);
        if (b > a) w[pc(n.p)] += b - a;
      });
      const tot = w.reduce((a, b) => a + b, 0);
      if (!tot) {
        out.push({ t, alts: [] });
        continue;
      }
      const c = [];
      for (let r = 0; r < 12; r++)
        T.forEach(([q, iv]) => {
          const set = iv.map((i) => pc(r + i));
          let sc = 0;
          for (let i = 0; i < 12; i++)
            sc += set.includes(i) ? w[i] : -w[i] * 0.6;
          sc /= tot;
          c.push({ name: NOTE[r] + q, root: r, q, score: sc });
        });
      c.sort((a, b) => b.score - a.score);
      const top = c.slice(0, 3),
        ex = top.map((x) => Math.exp(x.score * 4)),
        s = ex.reduce((a, b) => a + b);
      out.push({
        t,
        alts: top.map((x, i) => ({
          name: x.name,
          root: x.root,
          q: x.q,
          confianza: +(ex[i] / s).toFixed(2),
        })),
      });
    }
    return out;
  }
  function outOfScale(notes, key, scaleId) {
    const sp = scalePcs(key, scaleId);
    return notes.filter((n) => !sp.includes(pc(n.p)));
  }
  function harmonizeNotes(notes, o, seed, style) {
    /* Armoniza una melodía existente: elige acordes diatónicos/prestados que contengan sus notas fuertes */
    const R = mkRng(seed || 1),
      k = detectKey(notes).candidates[0],
      id = k.minor ? "minor" : "major",
      barT = o.barT,
      bars = Math.ceil(Math.max(...notes.map((n) => n.t + n.d)) / barT);
    const H = [];
    for (let b = 0; b < bars; b++) {
      const ns = notes.filter(
        (n) =>
          n.t >= b * barT &&
          n.t < (b + 1) * barT &&
          (n.t % o.pulse === 0 || n.d >= o.pulse),
      );
      const cands = candidateChords(k.key, id, style || "simple");
      let sc = cands
        .map((c) => {
          const cp = chordPcs(c.chord);
          let s = 0;
          ns.forEach((n) => {
            s += cp.includes(pc(n.p))
              ? n.d
              : c.tension &&
                  c.chord.ivs.some((i) => pc(c.chord.root + i) === pc(n.p))
                ? n.d * 0.6
                : -n.d * 0.5;
          });
          return {
            ...c,
            s: s / (ns.reduce((a, n) => a + n.d, 0) || 1) + c.bias + R() * 0.05,
          };
        })
        .sort((a, b) => b.s - a.s);
      const seg = {
        t: b * barT,
        d: barT,
        bar: b,
        key: k.key,
        lk: k.key,
        ls: id,
        chord: sc[0].chord,
        rich: 2,
        borrowed: !!sc[0].borrowed,
        secondary: false,
        alts: sc.slice(1, 3).map((x) => ({
          name: x.chord.name,
          confianza: +Math.max(0, Math.min(1, (x.s + 1) / 2)).toFixed(2),
        })),
        confianza: +Math.max(0, Math.min(1, (sc[0].s + 1) / 2)).toFixed(2),
      };
      if (seg.borrowed) seg.ls = id === "major" ? "minor" : "major";
      H.push(annotate(seg));
    }
    return H;
  }
  /* ---------- 9. REARMONIZACIÓN ---------- */
  function candidateChords(key, id, style) {
    const sc = SC[id],
      mn = sc[2] === 3,
      out = [];
    for (let d = 0; d < 7; d++)
      for (const r of [0, 1, 2]) {
        const ch = diatonic(sc, key, d, r);
        out.push({
          chord: ch,
          bias:
            (r === 1 ? 0.04 : 0) +
            (d === 0 ? 0.08 : 0) +
            (style === "simple" ? (r === 0 ? 0.1 : -0.05 * r) : 0) +
            (style === "jazz" ? r * 0.05 : 0) +
            (style === "cinematic" && r >= 2 ? 0.04 : 0),
        });
      }
    const bor = mn
      ? [
          [1, "maj7"],
          [5, ""],
          [8, "maj7"],
          [7, "7"],
        ]
      : [
          [5, "m"],
          [8, "maj7"],
          [10, "7"],
          [3, "maj7"],
          [1, "maj7"],
        ];
    if (style !== "simple")
      bor.forEach(([s, q]) =>
        out.push({
          chord: mk(key + s, q),
          borrowed: true,
          bias:
            (style === "dark" || style === "experimental"
              ? 0.12
              : style === "cinematic"
                ? 0.08
                : 0.03) - 0.03,
        }),
      );
    if (style === "jazz" || style === "emotional" || style === "experimental") {
      for (let d = 1; d < 7; d++) {
        const t = diatonic(sc, key, d, 1);
        out.push({ chord: mk(t.root + 7, "7"), secondary: true, bias: 0.05 });
        out.push({
          chord: mk(t.root + 1, "7"),
          tension: true,
          bias: style === "jazz" ? 0.08 : 0.0,
        });
      }
    }
    return out;
  }
  function reharmonize(P, style, seed) {
    const R = mkRng(seed || 1),
      o = P.o,
      k = o.key,
      id = baseScale(o.scaleId),
      cands = candidateChords(k, id, style),
      L = P.lead;
    const H = P.H.map((s, i) => {
      const ns = L.filter(
          (n) => n.t >= s.t && n.t < s.t + s.d && (n.strong || n.d >= o.pulse),
        ),
        tot = ns.reduce((a, n) => a + n.d, 0) || 1;
      const edge = i === 0 || i === P.H.length - 1;
      const sc = cands
        .map((c) => {
          if (edge && pc(c.chord.root - k) !== 0) return { ...c, s: -9 };
          const cp = chordPcs(c.chord);
          let f = 0;
          ns.forEach((n) => (f += cp.includes(pc(n.p)) ? n.d : -n.d * 0.7));
          const same =
            c.chord.name === s.chord.name
              ? style === "simple"
                ? 0
                : -0.15
              : 0;
          return { ...c, s: f / tot + c.bias + same + R() * 0.08 };
        })
        .sort((a, b) => b.s - a.s);
      const w = sc[0],
        ns2 = {
          ...s,
          chord: w.chord,
          borrowed: !!w.borrowed,
          secondary: !!w.secondary,
          ls: w.borrowed ? (SC[id][2] === 3 ? "phrygian" : "minor") : s.ls,
          lk: k,
          confianza: +Math.max(0, Math.min(1, (w.s + 1) / 2)).toFixed(2),
        };
      if (w.secondary) {
        ns2.lk = w.chord.root;
        ns2.ls = "mixolydian";
      } else if (!w.borrowed) ns2.ls = s.ls;
      return annotate(ns2);
    });
    return H;
  }

  /* ---------- 14. MODO COMPOSITOR ASISTIDO (no sobrescribe: devuelve propuestas) ---------- */
  function continueMelody(P, bars, seed) {
    const o = { ...P.o, bars, seed };
    const R = mkRng(seed),
      H = buildHarmony(o, R, P.E),
      lead = genLead(o, R, P.E, H);
    const off = P.o.bars * P.o.barT;
    return {
      harmony: H.map((s) =>
        annotate({ ...s, t: s.t + off, bar: s.bar + P.o.bars }),
      ),
      notes: lead.map((n) => ({ ...n, t: n.t + off, bar: n.bar + P.o.bars })),
    };
  }
  function answerTo(P, seed) {
    const R = mkRng(seed),
      L = P.lead.slice(0, Math.max(3, Math.ceil(P.lead.length / 2)));
    const half = P.o.bars * P.o.barT;
    return L.map((n) => {
      const seg = harmonyAt(P.H, n.t + (half % (P.o.bars * P.o.barT))),
        q =
          nearestIn(
            n.p + (R.chance(0.5) ? -2 : 2),
            seg.structural.concat(seg.tensions),
            3,
          ) ?? n.p;
      return { ...n, t: n.t + half, p: q, fn: "respuesta", lock: false };
    });
  }

  /* ---------- 15. MIDI (formato 1, ticks exactos) ---------- */
  const vlq = (v) => {
    v = Math.max(0, Math.round(v));
    const o = [v & 127];
    while ((v >>= 7)) o.unshift((v & 127) | 128);
    return o;
  };
  function trackBytes(events) {
    events.sort((a, b) => a.t - b.t || a.o - b.o);
    let last = 0,
      b = [];
    events.forEach((e) => {
      b.push(...vlq(e.t - last), ...e.d);
      last = e.t;
    });
    b.push(0, 0xff, 0x2f, 0);
    return [
      0x4d,
      0x54,
      0x72,
      0x6b,
      (b.length >>> 24) & 255,
      (b.length >>> 16) & 255,
      (b.length >>> 8) & 255,
      b.length & 255,
      ...b,
    ];
  }
  function toMidi(tracks, o) {
    const meta = [];
    const mpq = Math.round(60000000 / o.bpm);
    meta.push({
      t: 0,
      o: 0,
      d: [0xff, 0x51, 3, (mpq >> 16) & 255, (mpq >> 8) & 255, mpq & 255],
    });
    const dd = { 2: 1, 4: 2, 8: 3, 16: 4 }[o.ts[1]] ?? 2;
    meta.push({ t: 0, o: 0, d: [0xff, 0x58, 4, o.ts[0], dd, 24, 8] });
    const trs = [trackBytes(meta)];
    tracks.forEach((tr, ti) => {
      const ev = [];
      const nm = [...tr.name.normalize("NFD").replace(/[^\x20-\x7e]/g, "")].map(
        (c) => c.charCodeAt(0),
      );
      ev.push({ t: 0, o: 0, d: [0xff, 0x03, nm.length, ...nm] });
      const ch = tr.ch ?? (ti % 15) + (ti % 15 >= 9 ? 1 : 0);
      if (ch !== 9 && tr.prog !== undefined)
        ev.push({ t: 0, o: 1, d: [0xc0 | ch, tr.prog] });
      if (ti >= 15)
        ev.push({ t: 0, o: 0, d: [0xff, 0x21, 1, Math.floor(ti / 15)] });
      if (tr.notes.some((n) => n.slide)) {
        // RPN 0 configura un rango de dos octavas, solo en pistas de bajo monofónicas.
        for (const [cc, val] of [
          [101, 0],
          [100, 0],
          [6, 24],
          [38, 0],
          [101, 127],
          [100, 127],
        ])
          ev.push({ t: 0, o: 1, d: [0xb0 | ch, cc, val] });
        tr.notes.forEach((n, i) => {
          const prev = tr.notes[i - 1];
          if (!prev?.slide || n.t - prev.t - prev.d >= 240 || prev.p === n.p)
            return;
          const length = Math.max(
            1,
            Math.round(Math.min(0.075 * o.bpm * 8, n.d * 0.35)),
          );
          for (let j = 0; j <= length; j++) {
            const bend = clamp(
              Math.round(
                8192 + (8192 * (prev.p - n.p) * (1 - j / length)) / 24,
              ),
              0,
              16383,
            );
            ev.push({
              t: n.t + j,
              o: 2.5,
              d: [0xe0 | ch, bend & 127, bend >> 7],
            });
          }
        });
      }
      tr.notes.forEach((n) => {
        const p = clamp(Math.round(n.p), 0, 127),
          v = clamp(Math.round(n.v || 90), 1, 127);
        ev.push({ t: Math.round(n.t), o: 3, d: [0x90 | ch, p, v] });
        ev.push({ t: Math.round(n.t + n.d), o: 2, d: [0x80 | ch, p, 0] });
      });
      trs.push(trackBytes(ev));
    });
    const hd = [
      0x4d,
      0x54,
      0x68,
      0x64,
      0,
      0,
      0,
      6,
      0,
      1,
      0,
      trs.length,
      (PPQ >> 8) & 255,
      PPQ & 255,
    ];
    return new Uint8Array([...hd, ...trs.flat()]);
  }
  function parseMidi(u8) {
    let p = 0;
    const r32 = () =>
        ((u8[p++] << 24) | (u8[p++] << 16) | (u8[p++] << 8) | u8[p++]) >>> 0,
      r16 = () => (u8[p++] << 8) | u8[p++];
    p += 4;
    r32();
    const fmt = r16(),
      nt = r16(),
      ppq = r16();
    const out = { fmt, ppq, tracks: [], bpm: null, ts: null };
    for (let i = 0; i < nt; i++) {
      p += 4;
      const len = r32(),
        end = p + len;
      let t = 0,
        run = 0;
      const open = new Map(),
        notes = [];
      let name = "";
      while (p < end) {
        let d = 0,
          b;
        do {
          b = u8[p++];
          d = (d << 7) | (b & 127);
        } while (b & 128);
        t += d;
        let s = u8[p];
        if (s & 128) {
          run = s;
          p++;
        } else s = run;
        if (s === 0xff) {
          const ty = u8[p++];
          let l = 0,
            bb;
          do {
            bb = u8[p++];
            l = (l << 7) | (bb & 127);
          } while (bb & 128);
          const data = u8.slice(p, p + l);
          p += l;
          if (ty === 3) name = String.fromCharCode(...data);
          if (ty === 0x51)
            out.bpm = Math.round(
              60000000 / ((data[0] << 16) | (data[1] << 8) | data[2]),
            );
          if (ty === 0x58) out.ts = [data[0], 1 << data[1]];
        } else {
          const hi = s & 0xf0,
            ch = s & 15;
          if (hi === 0x90 || hi === 0x80) {
            const n = u8[p++],
              v = u8[p++];
            const k = ch * 128 + n;
            if (hi === 0x90 && v > 0) {
              if (!open.has(k)) open.set(k, []);
              open.get(k).push({ t, v });
            } else {
              const st = open.get(k)?.shift();
              if (st) notes.push({ t: st.t, d: t - st.t, p: n, v: st.v, ch });
            }
          } else if (hi === 0xc0 || hi === 0xd0) p++;
          else p += 2;
        }
      }
      p = end;
      out.tracks.push({
        name,
        notes: notes.sort((a, b) => a.t - b.t || a.p - b.p),
      });
    }
    return out;
  }
  function exportProject(P, sel) {
    const rd = P.render(),
      tr = [];
    const lead = rd.lead,
      poly = rd.poly;
    if (!sel || sel.includes("lead"))
      tr.push({ name: "Melodia", notes: lead, ch: 0, prog: 80 });
    if (!sel || sel.includes("poly"))
      tr.push({
        name: "Polifonia",
        notes: (sel ? lead.concat(poly) : poly).sort((a, b) => a.t - b.t),
        ch: 2,
        prog: 80,
      });
    const chordsN = chordNotes(P);
    if (sel?.includes("chords") || (!sel && !rd.acc.chords))
      tr.push({
        name: "Acordes",
        notes: finalize(chordsN, P.o),
        ch: 1,
        prog: 4,
      });
    Object.entries(rd.acc).forEach(([name, vs]) => {
      if (sel && !sel.includes(name)) return;
      tr.push({
        name: name + " " + (P.variants?.[name] || "A"),
        notes: vs[P.variants?.[name] || "A"],
        ch: INST[name].ch,
        prog: INST[name].prog,
      });
    });
    tr.forEach((track, i) => (track.ch = (i % 15) + (i % 15 >= 9 ? 1 : 0)));
    return toMidi(tr, P.o);
  }
  function chordNotes(P) {
    return P.H.flatMap((s) => {
      let p = 48 + pc(s.structural[s.inv]);
      if (p > 55) p -= 12;
      const tones = s.structural
        .slice(s.inv)
        .concat(
          s.structural.slice(0, s.inv),
          chordPcs(s.chord).slice(s.structural.length),
        );
      return tones.map((x, voice) => {
        p += pc(x - p);
        return { t: s.t, d: s.d, p, v: 78, voice, role: "chord" };
      });
    });
  }
  function harmonicMapJSON(P) {
    return JSON.stringify(
      {
        key: NOTE[P.o.key],
        scale: P.o.scaleId,
        camelot: P.o.camelot,
        bpm: P.o.bpm,
        ppq: PPQ,
        ts: P.o.ts,
        segments: P.H.map((s) => ({
          t: s.t,
          d: s.d,
          bar: s.bar,
          localKey: NOTE[s.lk],
          localScale: s.ls,
          chord: s.chord.name,
          roman: s.roman,
          root: NOTE[s.root],
          degree: s.degree,
          function: s.function,
          cadence: s.cadence,
          inversion: s.inv,
          structural: s.structural.map((x) => NOTE[x]),
          tensions: s.tensions.map((x) => NOTE[x]),
          avoid: s.avoid.map((x) => NOTE[x]),
          passing: s.passing.map((x) => NOTE[x]),
          borrowed: s.borrowed,
          secondaryDominant: s.secondary,
        })),
      },
      null,
      1,
    );
  }
  const progressionText = (P) => P.H.map((s) => s.chord.name).join(" | ");

  return {
    attach,
    parallelKey,
    chordNotes,
    nearestIn,
    baseScale,
    PPQ,
    NOTE,
    SC,
    QUAL,
    EMO,
    INST,
    STRUCT,
    DEFAULT_CTL,
    mkRng,
    pc,
    scalePcs,
    diatonic,
    mk,
    chordPcs,
    roman,
    voicing,
    buildHarmony,
    annotate,
    harmonyAt,
    compose,
    accompany,
    finalize,
    timeMap,
    evaluate,
    regenerateRegion,
    detectKey,
    analyzeChords,
    outOfScale,
    harmonizeNotes,
    reharmonize,
    continueMelody,
    answerTo,
    toMidi,
    parseMidi,
    exportProject,
    harmonicMapJSON,
    progressionText,
    camelot,
    relativeKey,
    circleOfFifths,
    intervalName,
    emotion,
    candidateChords,
    stepScale,
  };
})();
if (typeof module !== "undefined") module.exports = MUSA;
