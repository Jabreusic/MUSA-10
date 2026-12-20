"use strict";
// Las posiciones de cada célula son dieciseisavos relativos al compás.
// El contorno expresa desplazamientos en grados, no alturas MIDI.
const GENRE_INTELLIGENCE_ENGINE = (() => {
  const M = () =>
    typeof module === "undefined" ? MUSA : require("./musa-core.js");
  const profiles = Object.create(null);
  const resources = {
    progressions: {
      pedal: [
        [0, 0, 6, 0],
        [0, 0, 3, 4],
        [0, 6, 0, 6],
      ],
      shadow: [
        [0, 5, 3, 4],
        [0, 5, 6, 4],
        [0, 3, 5, 4],
      ],
      cold: [
        [0, 1, 0, 4],
        [0, 0, 5, 1],
        [0, 6, 1, 0],
      ],
      island: [
        [0, 4, 5, 3],
        [0, 3, 6, 4],
        [0, 6, 5, 6],
      ],
      soul: [
        [1, 4, 0, 5],
        [3, 2, 5, 1],
        [0, 3, 1, 4],
      ],
      vamp: [
        [0, 3, 0, 3],
        [0, 0, 3, 6],
        [0, 6, 3, 0],
      ],
      song: [
        [0, 5, 2, 6],
        [3, 0, 4, 5],
        [0, 4, 5, 3],
      ],
      outside: [
        [0, 1, 5, 3],
        [0, 6, 2, 1],
        [0, 2, 5, 1],
      ],
    },
    ornaments: {
      neighbor: [1, 0],
      sigh: [2, 1, 0],
      turn: [1, -1, 0],
      chromatic: [-1, 0],
      bite: [1, 0, -1],
      flutter: [0, 1, 0, 2],
    },
    arpeggios: {
      up: [0, 1, 2, 3],
      down: [3, 2, 1, 0],
      broken: [0, 2, 1, 3],
      answer: [2, 1, 0, 1],
    },
    voicings: {
      compact: "closed",
      spread: "open",
      guides: "shell",
      lush: "rich",
    },
    resolutions: { close: [0], open: [1, 2], delayed: [1, 0] },
    answers: { echo: [0, 0], invert: [1, -1], lift: [0, 7], fall: [0, -2] },
    bass: {
      bounce: [
        [0, 0],
        [6, 0],
        [12, 2],
      ],
      step: [
        [0, 0],
        [3, 2],
        [7, 1],
        [10, 0],
        [14, 2],
      ],
      slide: [
        [0, 0],
        [7, 2],
        [10, 3],
        [14, 1],
      ],
      sub: [
        [0, 0],
        [10, 2],
      ],
      walk: [
        [0, 0],
        [4, 1],
        [7, 2],
        [10, 3],
        [13, 2],
      ],
      skip: [
        [0, 0],
        [3, 3],
        [6, 2],
        [11, 0],
        [14, 1],
      ],
      tumbao: [
        [0, 0],
        [6, 2],
        [10, 3],
        [14, 2],
      ],
      log: [
        [0, 0],
        [5, 2],
        [7, 3],
        [11, 1],
        [13, 2],
        [15, 3],
      ],
      off: [
        [0, 0],
        [6, 2],
        [8, 0],
        [14, 2],
      ],
      run: [
        [0, 0],
        [2, 1],
        [5, 2],
        [8, 0],
        [12, 2],
        [14, 1],
      ],
    },
  };
  // id | nombre | escalas | registro,puerta,riqueza,repetición,cromatismo,compases | ritmo | pasos | estrategia | armonía | bajo | acordes | respuesta | timbres
  const rows = `dembow|Dembow dominicano|minor dorian pentMin|66 36 0 91 9 1|0 3 6 10 12/0 3 6 11 14|0 0 2 -2 0/0 3 -3 0 4|pedal|pedal|bounce|compact|echo|pluck brass
trap|Trap latino|harmonic phrygian minor|69 83 2 63 30 4|0 5 10/0 4 7 13|0 -2 -2 1/2 -1 -3 1|descend|shadow|sub|spread|fall|bell pad
atlanta|Atlanta Trap|minor pentMin phrygian|79 48 1 87 20 2|0 6 7 12/2 8 14|0 0 -2 0/0 2 -2|bell|pedal|sub|compact|echo|bell pluck
detroit|Detroit Trap|minor blues harmonic|70 29 1 52 87 2|0 1 5 7 9 14 15/1 4 5 10 11 13|0 1 -1 3 -2 1 -1/1 -2 1 0 2 -3|jagged|outside|skip|guides|invert|piano bells
drill|UK Drill|phrygian hungarian harmonic|55 45 1 85 74 2|0 3 7 8 14/0 2 7 11 15|0 1 -1 0 -3/0 -1 1 3 -3|menace|cold|slide|spread|invert|piano strings
nydrill|NY Drill|harmonic minor phrygian|64 56 2 82 54 2|0 4 6 9 12/0 4 6 11 12|0 0 -2 2 -1/0 -1 1 3 -3|octaves|shadow|slide|spread|lift|piano strings
reggaeton|Reguetón clásico|minor dorian major|67 65 0 78 8 2|0 3 6 8 12/0 3 6 10 14|0 1 1 -1 -1/0 2 1 -1 -2|sing|island|off|compact|invert|pluck guitar
modern|Reguetón moderno|minor major dorian|71 89 2 58 11 4|0 4 7 10 14/0 6 9 12|0 1 2 -1 -1/0 -1 -2 1|arch|song|sub|lush|fall|keys pad
dancehall|Dancehall|mixolydian minor pentMin|64 51 0 84 10 2|2 5 8 11 15/2 6 8 11|0 -1 1 0 2/0 2 -2 0|offbeat|vamp|skip|compact|echo|pluck bass
reggae|Reggae|major mixolydian minor|63 72 1 69 12 4|2 6 10 14/2 7 10 14|0 1 -1 2/0 -2 1 1|skank|island|walk|compact|fall|keys guitar
boombap|Rap Boom Bap|dorian blues minor|62 68 2 64 45 2|0 3 5 10 13/0 2 7 10|0 2 -1 -2 1/0 -1 3 -2|chop|soul|walk|guides|invert|keys rhodes
gfunk|G-Funk|mixolydian dorian blues|81 78 1 65 31 2|0 2 6 7 11 14/0 3 7 9 14|0 3 -1 -1 2 -3/0 -2 3 -1 1|whistle|vamp|step|guides|lift|lead synth
jersey|Jersey Club|minor pentMin major|72 23 0 90 8 1|0 2 4 8 10 12 14/0 2 4 9 11 13|0 0 0 2 0 -2 0/0 0 2 0 0 -2|stutter|pedal|bounce|compact|echo|pluck bells
afrobeat|Afrobeat|dorian mixolydian pentMin|65 47 1 88 8 2|0 3 5 7 10 13/1 3 6 9 11 14|0 2 -1 -1 3 -3/0 1 2 -2 -1 0|interlock|vamp|tumbao|guides|invert|guitar brass
afro|Afrobeats|major pentMaj dorian|72 64 1 72 6 2|0 3 7 10 12 15/1 4 6 10 13|0 1 2 -1 0 -2/0 2 -1 1 -2|lilt|song|skip|spread|fall|pluck guitar
amapiano|Amapiano|dorian minor major|67 85 3 79 23 4|2 6 9 14/0 5 11 14|0 2 -1 -1/0 -1 2 -1|float|soul|log|lush|echo|keys sub
trapsoul|R&B|major dorian melodic|69 92 3 47 48 4|0 5 7 11 14/1 4 9 12 15|0 1 -1 2 -1/0 2 -1 -1 -1|turn|soul|walk|lush|invert|keys rhodes
pluggnb|PluggnB|lydian major pentMaj|77 74 3 63 24 2|0 2 5 8 11 13 15/0 3 4 7 10 14|0 2 2 -1 -2 1 -2/0 3 1 -2 -2 1|sparkle|song|step|lush|lift|bell keys
phonk|Phonk|phrygian minor blues|61 37 0 94 40 1|0 2 6 8 10 14/0 3 6 8 11 14|0 -1 1 0 -1 1/0 0 -3 3 0 -3|ostinato|cold|bounce|compact|echo|bell bass
latinfunk|Latin Funk|dorian mixolydian major|68 39 2 70 37 2|0 3 4 6 9 12 15/1 3 6 8 10 12 14|0 2 -2 1 -1 3 -2/0 -1 1 2 -2 1 -1|clave|vamp|tumbao|guides|invert|lead brass
merengue|Merengue urbano|major mixolydian harmonic|73 50 0 77 14 1|0 2 4 5 6 8 10 12 14/0 1 2 4 6 8 9 10 12 14|0 1 1 -1 2 -1 -1 -1 0/0 2 -1 1 -2 2 1 -1 -2 1|run|island|run|compact|echo|lead brass
bachata|Bachata urbana|major minor harmonic|70 78 1 67 20 4|0 2 4 6 9 11 14/0 2 5 7 10 12 15|0 2 2 -2 1 -1 -2/0 2 -1 2 -1 -1 -1|requinto|song|off|spread|fall|pluck guitar
experimental|Hip-hop experimental|whole dimWH lydian|66 58 3 26 80 4|0 1 6 11 13/2 3 5 9 10 15|0 4 -1 -5 3/0 -3 1 4 -2 3|fracture|outside|log|spread|invert|lead texture`;
  const nums = (str) => str.split(" ").map(Number);
  const avg = (a) => a.reduce((s, n) => s + n, 0) / (a.length || 1);
  const limit = (x, l = 0, h = 1) => Math.max(l, Math.min(h, x));
  const vocab = [
    ["", "m", "sus2", "5"],
    ["7", "m7", "maj7", "dim7"],
    ["9", "m9", "maj9", "m7b5"],
    ["maj13", "m11", "m13", "maj9"],
  ];
  function register(line) {
    const [
      id,
      genre,
      scales,
      spec,
      rhythm,
      steps,
      shape,
      progression,
      bass,
      voicing,
      response,
      timbres,
    ] = line.split("|");
    const [reg, gate, rich, repeat, chrom, bars] = nums(spec);
    const cells = rhythm.split("/").map(nums),
      intervals = steps.split("/").map(nums);
    profiles[id] = {
      id,
      genre,
      preferredScales: scales.split(" "),
      preferredModes: scales
        .split(" ")
        .filter((x) =>
          ["dorian", "mixolydian", "lydian", "phrygian", "locrian"].includes(x),
        ),
      harmonicComplexity: { rich, progression },
      melodicIntervals: { patterns: intervals },
      chordVocabulary: vocab[rich],
      bassBehavior: { pattern: bass, glide: bass === "slide" },
      rhythmicCells: cells,
      noteDurationWeights: { gate: gate / 100 },
      syncopation: { offbeats: avg(cells.flat().map((x) => +(x % 4 !== 0))) },
      motifLength: { bars, choices: id === "dembow" ? [1, 2, 4] : [bars] },
      repetitionPatterns: [repeat / 100, response],
      tensionBehavior: {
        chrom: chrom / 100,
        resolution: ["menace", "descend", "bell"].includes(shape)
          ? "delayed"
          : "close",
      },
      registerPreferences: { lead: reg },
      voicingPreferences: { style: voicing },
      melodicContour: { shape },
      instrumentRoles: {
        lead: timbres.split(" ")[0],
        color: timbres.split(" ")[1],
      },
      genreValidationRules: {
        density: avg(cells.map((a) => a.length)),
        step: avg(intervals.flat().map(Math.abs)),
      },
    };
  }
  rows.split("\n").forEach(register);
  function derive(data) {
    const { base, id, name, rhythm, steps } = data;
    if (
      !/^local_[0-9]+$/.test(id) ||
      !Object.hasOwn(profiles, base) ||
      !name.trim() ||
      name.length > 45
    )
      throw Error("Elige un perfil base y escribe un nombre.");
    const cells = rhythm.split("/").map((x) =>
      x
        .trim()
        .split(/[,\s]+/)
        .map(Number),
    );
    const intervals = steps.split("/").map((x) =>
      x
        .trim()
        .split(/[,\s]+/)
        .map(Number),
    );
    if (
      cells.length !== 2 ||
      intervals.length !== 2 ||
      cells.some(
        (a, i) =>
          a.length < 2 ||
          a.length > 16 ||
          a.length !== intervals[i].length ||
          a.some(
            (n, j) =>
              !Number.isInteger(n) ||
              n < 0 ||
              n > 15 ||
              (j > 0 && n <= a[j - 1]),
          ),
      ) ||
      intervals.flat().some((x) => !Number.isInteger(x) || Math.abs(x) > 7)
    )
      throw Error(
        "Escribe dos células separadas por /. Usa posiciones crecientes de 0 a 15 y un paso de −7 a 7 por ataque.",
      );
    const p = JSON.parse(JSON.stringify(profiles[base]));
    p.genre = name.trim();
    p.rhythmicCells = cells;
    p.melodicIntervals.patterns = intervals;
    p.genreValidationRules = {
      density: avg(cells.map((c) => c.length)),
      step: avg(intervals.flat().map(Math.abs)),
    };
    p.syncopation.offbeats = avg(cells.flat().map((x) => +(x % 4 !== 0)));
    p.custom = true;
    profiles[id] = p;
  }

  function normalize(input) {
    const entries = new Map();
    for (const { id, weight } of input || [])
      if (profiles[id] && Number.isFinite(weight) && weight > 0)
        entries.set(id, (entries.get(id) || 0) + weight);
    const a = [...entries].slice(0, 3),
      total = a.reduce((s, e) => s + e[1], 0);
    return a.map(([id, w]) => ({ id, weight: w / total }));
  }
  function mix(o, role) {
    const id = o.identity.roles?.[role];
    return profiles[id] ? [{ id, weight: 1 }] : normalize(o.identity.mix);
  }
  function blend(o, role, fn) {
    return mix(o, role).reduce((s, x) => s + x.weight * fn(profiles[x.id]), 0);
  }
  function pick(o, role, bar) {
    const choices = mix(o, role);
    // Reparto ponderado de unidades musicales completas.
    const deficits = choices.map(() => 0);
    let winner = 0;
    for (let b = 0; b <= bar; b++) {
      choices.forEach((x, i) => (deficits[i] += x.weight));
      winner = deficits.indexOf(Math.max(...deficits));
      deficits[winner]--;
    }
    return profiles[choices[winner].id];
  }
  function shape(o, e) {
    const p = pick(o, "lead", 0),
      f = (fn) => blend(o, "lead", fn);
    return {
      ...e,
      reg: Math.round(
        f((x) => x.registerPreferences.lead) +
          0.4 * (e.reg - 65) +
          (o.identity.register || 0),
      ),
      dis: limit(0.55 * e.dis + 0.45 * f((x) => x.tensionBehavior.chrom)),
      rich:
        blend(o, "chords", (x) => x.harmonicComplexity.rich) * 0.7 +
        e.rich * 0.3,
      leg: limit(0.55 * e.leg + 0.45 * f((x) => x.noteDurationWeights.gate)),
      sync: limit(0.5 * e.sync + 0.5 * f((x) => x.syncopation.offbeats)),
      scales: p.preferredScales.map((x) => [x, 1]),
    };
  }
  function harmony(o, H, R) {
    const m = M(),
      progressions = {};
    let prev;
    for (const [i, s] of H.entries()) {
      const p = pick(o, "chords", s.bar),
        family = p.harmonicComplexity.progression;
      const series = (progressions[family] ??= R.pick(
        resources.progressions[family],
      ));
      if (
        !s.lock &&
        !s.cadence &&
        !s.modulating &&
        !s.secondary &&
        !s.borrowed &&
        !H[i - 1]?.secondary &&
        i < H.length - 1
      ) {
        const sc = m.SC[m.baseScale(s.ls)];
        const degree = i === 0 ? 0 : series[s.bar % series.length];
        const jazz = o.identity.jazz || 0;
        const rich = limit(
          Math.round(
            blend(o, "chords", (x) => x.harmonicComplexity.rich) * (1 - jazz) +
              3 * jazz +
              (o.ctl.rich - 50) / 40 +
              R() -
              0.5,
          ),
          0,
          3,
        );
        let ch = m.diatonic(sc, s.lk, degree, rich);
        if (degree === 4 && sc[2] === 3 && ["cold", "shadow"].includes(family))
          ch = m.mk(s.lk + 7, rich ? "7b9" : "");
        if (p.id === "dembow" && degree === 0 && sc[2] === 3 && sc.includes(10))
          ch = m.mk(s.lk, "m7");
        if (family === "outside" && R.chance(0.32))
          ch = m.mk(ch.root, R.pick(["aug", "dim7", "sus2"]));
        if (p.id === "gfunk" && degree === 0 && sc[2] === 4)
          ch = m.mk(ch.root, "7");
        if (p.id === "trap" && degree === 0 && sc[2] === 3)
          ch = m.mk(ch.root, "m9");
        if (p.id === "pluggnb" && degree === 0 && sc[2] === 4)
          ch = m.mk(ch.root, "maj7#11");
        if (jazz && R.chance(jazz)) ch = m.diatonic(sc, s.lk, degree, 3);
        s.deg = degree;
        s.chord = ch;
        s.rich = rich;
        m.annotate(s);
      }
      if (!s.lock && prev && i < H.length - 1) {
        const bass = prev.structural[prev.inv],
          dist = (x) => Math.abs(m.pc(x - bass + 6) - 6);
        s.inv = s.structural.reduce(
          (a, x, j) => (dist(x) + (j ? 1 : 0) < dist(s.structural[a]) ? j : a),
          0,
        );
      }
      prev = s;
    }
    return H;
  }
  function cell(o, b, L, R) {
    const p = pick(o, "lead", b),
      m = M(),
      shape = p.melodicContour.shape;
    const len = o.identity.length || p.motifLength.bars;
    const answer =
      (b % len === len - 1 && len > 1) ||
      (len === 1 && b % 2 === 1) ||
      L === "R";
    const repeat = limit(p.repetitionPatterns[0] * 0.68 + o.ctl.rep * 0.0032);
    const contrast = ["B", "B'", "C", "T"].includes(L);
    const idx =
      ((Math.abs(o.seed) % 2) +
        Number(contrast) +
        Number(answer && R.chance(1 - repeat * 0.6))) %
      2;
    const cell = p.rhythmicCells[idx],
      steps = p.melodicIntervals.patterns[idx];
    let slots = cell.slice();
    if (o.ctl.dens > 65 && R.chance((o.ctl.dens - 55) / 45))
      slots.push((slots[1] + 1) % 16);
    if (o.ctl.dens < 35 && slots.length > 3) slots.splice(1, 1);
    if (o.ctl.sync > 72 && slots[0] === 0 && R.chance(0.55)) slots[0] = 1;
    if (o.ctl.sync < 25)
      slots = slots.map((x) => (x % 4 === 3 && x < 15 ? x + 1 : x));
    if (o.ctl.rest > 65 && slots.length > 3) slots.pop();
    if (shape === "fracture" && b % 2) slots = slots.map((x) => (x + 5) % 16);
    if (shape === "stutter" && b % 2 && R.chance(0.6)) slots.push(15);
    if (
      (b || answer) &&
      R.chance((o.ctl.vari / 100) * (1 - repeat)) &&
      slots.length > 3
    )
      slots.splice(slots.length - 2, 1);
    const starts = [
      ...new Set(
        slots
          .map((x) => Math.round((x * o.barT) / 16 / o.g) * o.g)
          .filter((t) => t < o.barT),
      ),
    ].sort((a, b) => a - b);
    const gate = limit(
      0.55 * p.noteDurationWeights.gate +
        0.45 * blend(o, "lead", (x) => x.noteDurationWeights.gate) +
        (50 - o.ctl.rest) / 350,
      0.16,
      1,
    );
    const rhythm = starts.map((s, i) => ({
      s,
      d: Math.max(
        o.g,
        Math.round((((starts[i + 1] ?? o.barT) - s) * gate) / o.g) * o.g,
      ),
    }));
    const c = starts.map((_, i) => {
      let x = steps[i % steps.length];
      if ((answer || L === "T") && p.repetitionPatterns[1] === "invert") x = -x;
      if (answer && i === 0) x += resources.answers[p.repetitionPatterns[1]][1];
      if ((L === "D" || L === "A'") && i === 1) x += 1;
      if (i > 0 && R.chance(((1 - repeat) * o.ctl.mel) / 190))
        x += R.pick([-1, 1]);
      return x;
    });
    return { rhythm, c, p, answer };
  }
  function articulate(o, H, lead, R) {
    const m = M(),
      anchors = {};
    for (const [i, n] of lead.entries()) {
      const b = n.bar,
        p = pick(o, "lead", b),
        style = p.melodicContour.shape,
        s = m.harmonyAt(H, n.t),
        next = lead[i + 1];
      const phase = (n.t % o.barT) / o.barT,
        attack = lead[i - 1]?.bar !== b;
      const home = m.nearestIn(
        Math.round(p.registerPreferences.lead + (o.identity.register || 0)),
        [s.root],
        6,
      );
      const safe = (pitch, set = s.structural) => m.nearestIn(pitch, set, 6);
      const index = anchors[b] ?? 0;
      anchors[b] = index + 1;
      const target = s.structural.concat(s.tensions);
      if (i === lead.length - 1) continue;
      if (!p.custom)
        switch (style) {
          case "pedal":
            if (attack || index === 1 || index === 3) n.p = home;
            else if (index === 2) n.p = safe(home + (b % 2 ? 7 : 4));
            break;
          case "descend":
            if (index < 3) n.p = safe(home + 12 - 4 * index, target);
            break;
          case "menace":
            if (attack || index === 2) n.p = home;
            else if (index === 1) {
              n.p = home + 1;
              n.fn = "bordadura";
              n.d = Math.min(n.d, o.g);
            }
            break;
          case "octaves":
            if (attack || index === 1) n.p = home + (index === 1 ? 12 : 0);
            break;
          case "stutter":
            if (index % 3 !== 2) n.p = home;
            break;
          case "bell":
            if (index < 2) n.p = home;
            break;
          case "requinto":
          case "sparkle": {
            const arp =
                resources.arpeggios[style === "requinto" ? "broken" : "up"],
              x = s.structural[arp[index % 4] % s.structural.length];
            n.p = home + m.pc(x - s.root);
            break;
          }
          case "whistle":
            if (index === 1) n.p = safe(home + 7);
            break;
          case "float":
            if (attack && s.tensions.length) n.p = safe(home + 3, s.tensions);
            break;
          case "ostinato":
            n.p = safe(home + [0, -1, 0][index % 3], target);
            break;
          case "arch":
            n.p = safe(
              home + Math.round(6 * Math.sin(Math.PI * phase)),
              target,
            );
            break;
          case "turn":
            if (index === 2 && lead[i - 2]) n.p = safe(lead[i - 2].p, target);
            break;
          case "chop":
            if (index === 2) n.d = Math.min(n.d, o.g);
            break;
          case "skank":
          case "offbeat":
            if (n.t % o.pulse) n.v = Math.min(127, n.v + 9);
            break;
          case "interlock":
            if (index % 3 === 0) n.p = home;
            break;
          case "run":
            if (phase > 0.75) n.p = safe(home + 2, target);
            break;
          case "fracture":
            if (index % 3 === 2) n.p = safe(n.p + (b % 2 ? -8 : 8));
            break;
          case "clave":
            if ([0, 3, 6, 10, 12].includes(phase * 16))
              n.v = Math.min(127, n.v + 10);
            break;
          case "sing":
          case "lilt":
            if (index === 1) n.p = safe(lead[i - 1].p + 2, target);
            break;
        }
      if (p.id === "dembow" && index === 2) {
        const character = o.identity.character;
        if (character === "comic") {
          n.p = home + 12;
          n.d = Math.min(n.d, o.g);
        }
        if (character === "happy") n.p = safe(home + 7 + (b % 2 ? 5 : 0));
        if (character === "hard") {
          n.v = Math.min(127, n.v + 15);
          n.p = home - 12;
        }
      }
      if (
        p.tensionBehavior.resolution === "delayed" &&
        n.strong &&
        index === 1 &&
        s.tensions.length &&
        R.chance(0.45)
      ) {
        n.p = safe(n.p, s.tensions);
        n.fn = "tensión";
      }
      n.d = Math.min(
        n.d,
        Math.max(
          1,
          Math.round((next.t - n.t) * p.noteDurationWeights.gate * 1.25),
        ),
      );
    }
    for (let i = lead.length - 2; i > 0; i--) {
      const n = lead[i],
        nx = lead[i + 1],
        p = pick(o, "lead", n.bar);
      if (n.bar !== nx.bar || n.strong || n.t % o.barT === 0) continue;
      if (R.chance(p.tensionBehavior.chrom * (0.25 + o.ctl.chrom / 100))) {
        n.p = nx.p + (p.id === "detroit" ? -1 : 1);
        n.fn = "cromático";
        n.d = Math.min(n.d, o.g);
      }
    }
    return lead;
  }
  function bass(P, name, V, R) {
    const m = M(),
      { H, o } = P,
      out = [];
    for (const [si, s] of H.entries()) {
      const end = s.t + s.d;
      for (let start = s.t; start < end; ) {
        const bar = Math.floor(start / o.barT),
          p = pick(o, "bass", bar);
        const boundary = Math.min(end, (bar + 1) * o.barT);
        let pattern = resources.bass[p.bassBehavior.pattern].map((x) =>
          x.slice(),
        );
        if (p.id === "dembow")
          pattern =
            V === "A"
              ? [
                  [0, 0],
                  [4, 0],
                  [8, 0],
                  [12, 0],
                ]
              : V === "C"
                ? [
                    [0, 0],
                    [4, 0],
                    [6, 0],
                    [8, 0],
                    [12, 0],
                    [14, 2],
                  ]
                : bar % 2
                  ? [
                      [0, 0],
                      [4, 0],
                      [8, 0],
                      [12, 0],
                      [14, 4],
                    ]
                  : [
                      [0, 0],
                      [4, 0],
                      [8, 0],
                      [12, 0],
                      [14, 2],
                    ];
        if (p.id === "nydrill")
          pattern = [
            [0, 0],
            [3, 3],
            [9, 2],
            [12, 3],
            [15, 1],
          ];
        if (p.id === "reggae")
          pattern = [
            [0, 0],
            [6, 1],
            [9, 2],
            [12, 3],
            [14, 1],
          ];
        if (V === "A" && pattern.length > 3 && p.id !== "dembow")
          pattern = pattern.filter((_, i) => i % 2 === 0);
        if (V === "C" && p.id !== "dembow")
          pattern.push([p.id === "drill" ? 13 : 15, R.pick([1, 2, 3])]);
        const root = s.structural[o.inversions ? s.inv : 0];
        const base = m.nearestIn(
          name === "sub" ? 32 : name === "bass" ? 43 : 38,
          [root],
          6,
        );
        const points = new Map();
        for (const [step, degree] of pattern) {
          const t = start + Math.round((step * o.barT) / 16 / o.g) * o.g;
          if (t >= boundary || points.has(t)) continue;
          const tone =
            degree === 0
              ? root
              : degree === 3
                ? root
                : degree === 4
                  ? m.pc(s.root + 10)
                  : (s.structural[degree] ?? s.root);
          const x = s.structural.concat(s.tensions).includes(tone)
            ? tone
            : s.root;
          const pitch = base + (degree === 3 ? 12 : m.pc(x - root));
          points.set(t, pitch);
        }
        const times = [...points.keys()].sort((a, b) => a - b);
        times.forEach((t, i) => {
          const available = (times[i + 1] ?? boundary) - t;
          const gate = p.bassBehavior.glide
            ? 1
            : p.id === "dembow"
              ? 0.58
              : p.id === "reggae"
                ? 0.82
                : 0.71;
          const d = Math.max(
            1,
            Math.round(
              available *
                limit(
                  gate +
                    { A: 0.09, B: 0, C: -0.09 }[V] +
                    (o.ctl.bass - 50) / 600,
                  0.25,
                  1,
                ),
            ),
          );
          const slide =
            p.bassBehavior.glide &&
            i > 0 &&
            (i + 1 < times.length || si + 1 < H.length);
          out.push({
            p: points.get(t),
            t,
            d: slide ? available : d,
            v: i ? 88 : 103,
            role: "bass",
            voice: 0,
            fn: i ? "motivo de bajo" : "fundamental",
            bar,
            slide,
          });
        });
        start = boundary;
      }
    }
    return out;
  }
  function colorLayer(P, name, V, R, notes) {
    const m = M(),
      { o, H } = P,
      kind = m.INST[name].k;
    if (kind === "counter") {
      for (const n of notes) {
        const p = pick(o, "counter", Math.floor(n.t / o.barT)),
          s = m.harmonyAt(H, n.t);
        const dest =
          p.id === "drill"
            ? 85
            : p.id === "nydrill"
              ? 52
              : p.registerPreferences.lead - 5;
        n.p = m.nearestIn(
          dest + (n.p % 7) - 3,
          s.structural.concat(s.tensions),
          6,
        );
        if (p.id === "afrobeat" || p.id === "bachata")
          n.d = Math.min(n.d, o.g * 2);
      }
    }
    if (kind === "comp") {
      const result = [];
      for (const s of H) {
        const p = pick(o, "chords", s.bar);
        if (
          ![
            "reggae",
            "latinfunk",
            "dancehall",
            "afrobeat",
            "jersey",
            "dembow",
          ].includes(p.id)
        ) {
          result.push(...notes.filter((n) => n.t >= s.t && n.t < s.t + s.d));
          continue;
        }
        const slots =
          p.id === "reggae"
            ? [2, 6, 10, 14]
            : p.id === "latinfunk"
              ? [0, 3, 6, 10, 12]
              : p.rhythmicCells[V === "B" ? 1 : 0];
        const ps = m.voicing(
          s.chord,
          null,
          49,
          72,
          V === "C" ? "rich" : "closed",
          R,
        ).ps;
        for (let b = s.bar; b * o.barT < s.t + s.d; b++)
          for (const [i, slot] of slots.entries()) {
            if (V === "A" && i % 2) continue;
            const t = b * o.barT + Math.round((slot * o.barT) / 16 / o.g) * o.g;
            if (t < s.t || t >= s.t + s.d) continue;
            ps.slice(V === "C" ? 0 : -3).forEach((pitch, voice) =>
              result.push({
                p: pitch,
                t,
                d: Math.min(o.g * (V === "C" ? 1 : 1.5), s.t + s.d - t),
                v: 72,
                voice,
                fn: "contratiempo",
                role: "comp",
                bar: b,
              }),
            );
          }
      }
      return result;
    }
    return notes;
  }

  function histogram(values) {
    const h = {};
    for (const v of values) h[v] = (h[v] || 0) + 1 / values.length;
    return h;
  }
  function features(P, bass = []) {
    const { lead: L, o, H } = P;
    const steps = L.slice(1).map((n, i) => n.p - L[i].p);
    const at = (n) => Math.round(((n.t % o.barT) / o.barT) * 16);
    const rhythm = L.map(at),
      hits = new Set(L.map((n) => n.t));
    const bars = Array.from({ length: o.bars }, () => []);
    for (const n of L) bars[Math.floor(n.t / o.barT)]?.push(at(n));
    const repeat = bars
      .slice(1)
      .map((bar, i) => avg(bar.map((x) => +bars[i].includes(x))));
    const avgDif = (notes) =>
      avg(notes.slice(1).map((n, i) => Math.abs(n.p - notes[i].p)));
    return {
      density: L.length / o.bars,
      register: avg(L.map((n) => n.p)),
      interval: avgDif(L),
      sync: avg(L.map((n) => +(n.t % o.pulse !== 0))),
      repetition: avg(repeat),
      silence: limit(1 - L.reduce((a, n) => a + n.d, 0) / (o.bars * o.barT)),
      complexity: avg(H.map((s) => s.chord.ivs.length)),
      movement: avgDif(bass),
      independence: avg(bass.map((n) => +!hits.has(n.t))),
      intervals: histogram(steps),
      rhythm: histogram(rhythm),
      bass: histogram(bass.map(at)),
      bassSteps: histogram(bass.slice(1).map((n, i) => n.p - bass[i].p)),
      chords: histogram(H.map((s) => s.chord.q || "maj")),
    };
  }
  const scales = {
    density: 6,
    register: 16,
    interval: 6,
    sync: 1,
    repetition: 1,
    silence: 1,
    complexity: 4,
    movement: 8,
    independence: 1,
  };
  function similarity(a, b) {
    const scores = [];
    for (const [k, d] of Object.entries(scales))
      if (Number.isFinite(a[k]) && Number.isFinite(b[k]))
        scores.push(limit(1 - Math.abs(a[k] - b[k]) / d));
    for (const k of ["rhythm", "intervals", "bass", "bassSteps", "chords"])
      if (b[k] && Object.keys(b[k]).length) {
        const overlap = Object.keys(b[k]).reduce(
          (s, n) => s + Math.min(a[k]?.[n] || 0, b[k][n]),
          0,
        );
        scores.push(overlap, overlap);
      }
    return avg(scores);
  }
  function learn(memory, features, positive, mixKey) {
    const k = positive ? "liked" : "rejected";
    const set = (memory[k] ??= { count: 0, means: {}, mixes: {} });
    ++set.count;
    set.counts ??= {};
    for (const [key, value] of Object.entries(features)) {
      const n = (set.counts[key] = (set.counts[key] || 0) + 1);
      if (typeof value === "number")
        set.means[key] = ((set.means[key] || 0) * (n - 1) + value) / n;
      else {
        const h = (set.means[key] ??= {});
        for (const bin of new Set([...Object.keys(h), ...Object.keys(value)]))
          h[bin] = ((h[bin] || 0) * (n - 1) + (value[bin] || 0)) / n;
      }
    }
    if (mixKey) set.mixes[mixKey] = (set.mixes[mixKey] || 0) + 1;
    return memory;
  }
  function signature(identity) {
    return JSON.stringify({
      mix: normalize(identity.mix).map((x) => [
        x.id,
        Math.round(100 * x.weight),
      ]),
      roles: identity.roles || {},
    });
  }
  function evaluate(P, observed) {
    const { o } = P,
      identity = o.identity,
      low =
        observed ?? P.acc["808"]?.B ?? bass(P, "808", "B", M().mkRng(o.seed));
    const f = features(P, low);
    const goal = (fn) => blend(o, "lead", fn);
    const expected = {
      density: goal((p) => p.genreValidationRules.density),
      register:
        goal((p) => p.registerPreferences.lead) + (identity.register || 0),
      interval: goal((p) => p.genreValidationRules.step) * 1.8,
      sync: goal((p) => p.syncopation.offbeats),
      repetition: goal((p) => p.repetitionPatterns[0]),
      silence: goal((p) => 1 - p.noteDurationWeights.gate),
      complexity: 3 + blend(o, "chords", (p) => p.harmonicComplexity.rich),
      movement: blend(o, "bass", (p) =>
        p.bassBehavior.glide ? 8 : p.bassBehavior.pattern === "sub" ? 3 : 5,
      ),
      independence: 0.45,
    };
    const metrics = Object.fromEntries(
      Object.entries(scales).map(([k, d]) => [
        k,
        limit(1 - Math.abs(expected[k] - f[k]) / d),
      ]),
    );
    metrics.cell = avg(
      P.lead.map(
        (n) =>
          +pick(o, "lead", n.bar).rhythmicCells.some((c) =>
            c.includes(Math.round(((n.t % o.barT) / o.barT) * 16)),
          ),
      ),
    );
    if (!low.length) {
      delete metrics.movement;
      delete metrics.independence;
    }
    const fit = avg(Object.values(metrics));
    const preference = (k) => {
      const memory = identity.memory?.[k];
      if (!memory?.count) return 0;
      return (
        similarity(f, memory.means) +
        (0.08 * (memory.mixes[signature(identity)] || 0)) / memory.count
      );
    };
    const personal = preference("liked") - preference("rejected");
    return {
      fit,
      personal,
      metrics,
      bonus: fit * 85 + personal * (identity.influence ?? 50),
    };
  }
  function recognize(P, observed = []) {
    const actual = features(P, observed);
    const overlap = (a, b) =>
      Object.entries(a).reduce((s, [k, v]) => s + Math.min(v, b[k] || 0), 0);
    return Object.entries(profiles)
      .map(([id, p]) => {
        const q = {
          ...P,
          o: { ...P.o, identity: { mix: [{ id, weight: 1 }] } },
        };
        const fit = evaluate(q, observed).fit;
        const rhythm = overlap(
          actual.rhythm,
          histogram(p.rhythmicCells.flat()),
        );
        const bassFit = observed.length
          ? overlap(
              actual.bass,
              histogram(
                bass(q, "808", "B", M().mkRng(1)).map((n) =>
                  Math.round(((n.t % P.o.barT) / P.o.barT) * 16),
                ),
              ),
            )
          : fit;
        return {
          id,
          name: p.genre,
          fit: 0.48 * fit + 0.35 * rhythm + 0.17 * bassFit,
        };
      })
      .sort((a, b) => b.fit - a.fit);
  }
  return {
    profiles,
    resources,
    register,
    derive,
    normalize,
    pick,
    mix,
    blend,
    shape,
    harmony,
    cell,
    articulate,
    bass,
    colorLayer,
    evaluate,
    features,
    learn,
    signature,
    similarity,
    recognize,
  };
})();
if (typeof module !== "undefined") module.exports = GENRE_INTELLIGENCE_ENGINE;
