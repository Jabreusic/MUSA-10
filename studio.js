"use strict";
const Studio = ((M) => {
  const { pc, NOTE, SC, harmonyAt, nearestIn, annotate, mk, chordPcs } = M;
  const copy = (P) => M.attach(JSON.parse(JSON.stringify(P)));
  const order = (a, b) => a.t - b.t || a.p - b.p;
  const fits = (n, s) => s.structural.concat(s.tensions).includes(pc(n.p));
  function classify(n, s) {
    const x = pc(n.p);
    return x === s.root
      ? "fundamental"
      : s.structural.includes(x)
        ? "estructural"
        : s.tensions.includes(x)
          ? "tensión"
          : s.scalePcs.includes(x)
            ? "paso"
            : "cromática";
  }
  function analyze(P) {
    const notes = [...P.lead, ...P.poly].sort(order),
      key = M.detectKey(notes);
    const scales = key.candidates
      .flatMap((k) =>
        Object.keys(SC).map((id) => ({
          name: NOTE[k.key] + " " + id,
          miss: M.outOfScale(notes, k.key, id).length,
        })),
      )
      .sort((a, b) => a.miss - b.miss)
      .slice(0, 4);
    const windows = M.analyzeChords(notes, P.o);
    let previous,
      changes = [];
    for (const w of windows) {
      const end = w.t + P.o.barT / 2,
        ns = notes.filter((n) => n.t < end && n.t + n.d > w.t);
      const stacks = ns.map(
        (n) =>
          new Set(
            ns
              .filter(
                (x) =>
                  x.t <= Math.max(n.t, w.t) && x.t + x.d > Math.max(n.t, w.t),
              )
              .map((x) => pc(x.p)),
          ),
      );
      w.explicit = [];
      for (const set of stacks)
        if (set.size >= 3)
          for (let r of set)
            for (const q in M.QUAL) {
              const ch = mk(r, q),
                tones = chordPcs(ch);
              if (
                tones.length === set.size &&
                tones.every((x) => set.has(x)) &&
                !w.explicit.includes(ch.name)
              )
                w.explicit.push(ch.name);
            }
      if (w.t % (P.o.barT * 2) === 0) {
        const local = notes.filter(
          (n) => n.t >= w.t && n.t < w.t + P.o.barT * 2,
        );
        if (local.length >= 4) {
          const k = M.detectKey(local);
          if (!k.ambiguo) {
            const name = k.candidates[0].name;
            if (previous && previous !== name)
              changes.push([w.t / P.o.barT + 1, name]);
            previous = name;
          }
        }
      }
    }
    const conflicts = [],
      tensions = [],
      outside = [];
    for (const n of notes)
      for (const s of P.H) {
        if (n.t >= s.t + s.d || n.t + n.d <= s.t) continue;
        if (!s.scalePcs.includes(pc(n.p))) outside.push(n);
        if (s.tensions.includes(pc(n.p))) tensions.push(n);
        if (
          !fits(n, s) &&
          Math.min(s.t + s.d, n.t + n.d) - Math.max(n.t, s.t) >= P.o.pulse / 2
        )
          conflicts.push(n);
      }
    const paths = [0, 1, 2].map((rank) => {
      let prev = null,
        sum = 0,
        count = 0;
      const H = windows.map((w) => {
        const s = harmonyAt(P.H, w.t);
        const candidates = w.alts
          .map((a) => ({
            ...a,
            weight:
              a.confianza +
              (s.scalePcs.includes(a.root) ? 0.06 : 0) +
              (prev && pc(prev.root - a.root) === 7 ? 0.08 : 0),
          }))
          .sort((a, b) => b.weight - a.weight);
        const choice = candidates[rank] || candidates[0];
        if (choice) {
          sum += choice.confianza;
          count++;
        }
        const chord = choice ? mk(choice.root, choice.q) : prev || s.chord;
        prev = chord;
        return annotate({
          t: w.t,
          d: P.o.barT / 2,
          bar: Math.floor(w.t / P.o.barT),
          lk: s.lk,
          ls: s.ls,
          key: P.o.key,
          chord,
          borrowed: chordPcs(chord).some((x) => !s.scalePcs.includes(x)),
        });
      });
      for (
        let t = (H.length * P.o.barT) / 2;
        t < P.o.barT * P.o.bars;
        t += P.o.barT / 2
      )
        H.push({
          ...harmonyAt(P.H, t),
          t,
          d: P.o.barT / 2,
          bar: Math.floor(t / P.o.barT),
        });
      return { H, confidence: sum / (count || 1) };
    });
    return {
      key,
      scales,
      windows,
      changes,
      tensions,
      outside,
      conflicts,
      paths,
    };
  }
  function buildTrack(P, name, seed) {
    P.acc[name] = Object.fromEntries(
      ["A", "B", "C"].map((v) => [v, M.accompany(P, name, v, seed)]),
    );
  }
  function refresh(P) {
    for (const name in P.acc) buildTrack(P, name, P.seeds?.[name]);
    P.eval = M.evaluate(P, []);
    return P;
  }
  const styles = {
    simple: "Sencilla",
    dark: "Oscura",
    cinematic: "Cinematográfica",
    jazz: "Jazzística",
    emotional: "Emocional",
    experimental: "Experimental",
    replace: "Sustituir acordes",
    invert: "Cambiar inversiones",
    borrow: "Intercambio modal",
    secondary: "Dominantes secundarias",
    key: "Cambiar tonalidad",
    mode: "Cambiar modo",
    mod: "Modulación progresiva",
  };
  function lab(original, style, target = 0, mode = "minor", path) {
    const P = copy(original),
      o = P.o;
    if (style === "key" || style === "mode") {
      if (P.H.some((s) => s.lock))
        throw Error(
          "Desbloquea los acordes antes de cambiar la tonalidad o el modo.",
        );
      if (style === "key") o.key = target;
      else o.scaleId = mode;
      o.camelot = M.camelot(o.key, SC[M.baseScale(o.scaleId)][2] === 3);
    }
    const id = M.baseScale(o.scaleId),
      mid = Math.floor(P.H.length / 2);
    P.H = P.H.map((s, i) => {
      if (s.lock) return s;
      if (path) return s;
      if (style === "invert")
        return { ...s, inv: (s.inv + 1) % s.structural.length };
      if (style === "secondary") {
        const nx = P.H[i + 1];
        if (i % 2 === P.H.length % 2 && nx && nx.root !== o.key) {
          const dom = annotate({
            ...s,
            lk: nx.root,
            ls: nx.chord.ivs[1] === 3 ? "harmonic" : "major",
            chord: mk(nx.root + 7, "7"),
            secondary: true,
            borrowed: false,
            inv: 0,
            cadence: null,
            tritone: false,
          });
          dom.roman = "V7/" + M.roman(nx.chord, o.key);
          return dom;
        }
        return s;
      }
      const mod = style === "mod",
        changed = ["mode", "key"].includes(style);
      if (mod && i < mid - 1) return s;
      const k = mod ? target : changed ? o.key : s.lk,
        ls = mod ? mode : changed ? o.scaleId : s.ls,
        base = M.baseScale(ls);
      let pool = M.candidateChords(k, base, style);
      const parallel = SC[base][2] === 3 ? "major" : "minor";
      if (style === "borrow")
        pool = Array.from({ length: 7 }, (_, d) => ({
          chord: M.diatonic(SC[parallel], k, d, 1),
          borrowed: true,
          bias: 0,
        })).filter((c) =>
          chordPcs(c.chord).some((x) => !M.scalePcs(k, base).includes(x)),
        );
      if (style === "replace")
        pool = pool.filter((c) => c.chord.root !== s.root);
      if (style === "experimental")
        pool.push(
          ...["aug", "dim7", "7#9", "sus2"].map((q) => ({
            chord: mk(s.root, q),
            bias: 0.22,
          })),
        );
      if (style === "cinematic")
        pool.push(
          ...[0, 5, 7].map((x) => ({ chord: mk(k + x, "add9"), bias: 0.16 })),
        );
      if (style === "jazz")
        pool.push(
          ...[0, 5].map((x) => ({ chord: mk(k + x, "maj13"), bias: 0.13 })),
        );
      if (mod && i === mid - 1) pool = [{ chord: mk(k + 7, "7"), bias: 0 }];
      if ((mod && i === mid) || (changed && i === P.H.length - 1))
        pool = [{ chord: M.diatonic(SC[base], k, 0, 1), bias: 0 }];
      const ns = P.lead
        .concat(P.poly)
        .filter((n) => n.t < s.t + s.d && n.t + n.d > s.t);
      for (const c of pool) {
        const ctx = annotate({
          lk: k,
          ls: c.borrowed ? parallel : ls,
          chord: c.chord,
        });
        let score = c.bias - (c.chord.name === s.chord.name ? 0.12 : 0);
        if (style === "dark" && c.chord.ivs[1] === 3) score += 0.18;
        if (style === "emotional" && [5, 8, 9].includes(pc(c.chord.root - k)))
          score += 0.17;
        for (const n of ns) {
          const overlap = Math.min(n.t + n.d, s.t + s.d) - Math.max(n.t, s.t);
          score +=
            (overlap / s.d) *
            (n.voice ? 0.55 : 1) *
            (chordPcs(c.chord).includes(pc(n.p))
              ? 1
              : fits(n, ctx)
                ? 0.38
                : -1.3);
        }
        c.score = score;
      }
      const best = pool.sort((a, b) => b.score - a.score)[0];
      return annotate({
        t: s.t,
        d: s.d,
        bar: s.bar,
        key: o.key,
        lk: k,
        ls: best.borrowed ? parallel : ls,
        chord: best.chord,
        borrowed: !!best.borrowed,
        modulating: mod && i === mid,
        secondary:
          !!best.secondary && pc(best.chord.root - P.H[i + 1]?.root) === 7,
      });
    });
    if (path)
      P.H = path.flatMap((s) => {
        const cuts = [
          s.t,
          ...original.H.map((x) => x.t).filter((t) => t > s.t && t < s.t + s.d),
          s.t + s.d,
        ];
        return cuts.slice(1).map((t, i) => {
          const old = harmonyAt(original.H, cuts[i]);
          return { ...(old.lock ? old : s), t: cuts[i], d: t - cuts[i] };
        });
      });
    return refresh(P);
  }
  const actions = {
    extend: "Continúa mi melodía",
    harm: "Armoniza estas notas",
    blocks: "Convierte la frase en acordes",
    answer: "Crea una respuesta",
    dark: "Hazla más oscura",
    hook: "Hazla más memorable",
    tense: "Añade tensión",
    resolve: "Mejora la resolución",
    second: "Crea una segunda voz",
    simple: "Simplifica",
    rhythm: "Cambia solo el ritmo",
    pitch: "Cambia solo las notas",
    ending: "Final alternativo",
    develop: "Desarrolla el motivo",
    section: "Acompaña esta sección",
  };
  function assist(original, action, a, b, name = "piano", seed = 23) {
    const P = copy(original),
      { o, H, lead } = P,
      inRange = (n) => n.t >= a && n.t < b,
      ns = lead.filter(inRange);
    if (action === "section") {
      const old = P.acc[name] || {};
      buildTrack(P, name, seed);
      for (const v in P.acc[name])
        P.acc[name][v] = (old[v] || [])
          .filter((n) => !inRange(n))
          .concat(
            P.acc[name][v]
              .filter(inRange)
              .map((n) => ({ ...n, d: Math.min(n.d, b - n.t) })),
          )
          .sort(order);
      return P;
    }
    if (!ns.length) throw Error("Selecciona una región con melodía.");
    const editable = (n) => inRange(n) && !n.lock;
    if (action === "extend" || action === "answer") {
      const off = o.barT * o.bars,
        bars = Math.ceil((b - a) / o.barT);
      const extra = M.continueMelody(P, bars, seed);
      H.push(...extra.harmony);
      o.bars += bars;
      if (action === "extend") {
        extra.notes.forEach((n, i) => {
          if (i < 3 && ns[i])
            n.p = nearestIn(ns[i].p, harmonyAt(H, n.t).structural, 6);
        });
        lead.push(...extra.notes);
      } else
        ns.forEach((n, i) => {
          const t = off + n.t - a,
            s = harmonyAt(H, t);
          lead.push({
            ...n,
            t,
            d: Math.min(n.d, s.t + s.d - t),
            bar: Math.floor(t / o.barT),
            lock: false,
            p: nearestIn(
              i === ns.length - 1 ? n.p : 2 * ns[0].p - n.p,
              i === ns.length - 1 ? [s.root] : s.structural,
              6,
            ),
            fn: "respuesta",
          });
        });
      return refresh(P);
    }
    if (action === "simple")
      P.lead = lead.filter(
        (n, i) => !editable(n) || n.strong || i % 2 === 0 || n === ns.at(-1),
      );
    if (["harm", "blocks", "second"].includes(action)) {
      P.poly = P.poly.filter((n) => !editable(n));
      let prev;
      for (const n of ns.filter(editable)) {
        const s = harmonyAt(H, n.t);
        let top = n.p - 3;
        const tones = s.structural.filter((x) => x !== pc(n.p));
        const count = action === "blocks" ? tones.length : 1;
        for (let j = 0; j < count; j++) {
          const target =
            action === "second" && prev
              ? Math.min(
                  top,
                  prev - Math.sign(n.p - ns[ns.indexOf(n) - 1]?.p || 0) * 2,
                )
              : top;
          let p = nearestIn(target, tones, 6);
          if (p > top) p -= 12;
          tones.splice(tones.indexOf(pc(p)), 1);
          prev = p;
          top = p - 2;
          const d = Math.min(n.d, s.t + s.d - n.t);
          if (
            !P.poly.some((x) => x.p === p && x.t < n.t + d && x.t + x.d > n.t)
          )
            P.poly.push({
              ...n,
              p,
              d,
              voice: j + 1,
              v: Math.max(1, n.v - 16),
              fn: "armonía",
              role: "harm",
            });
        }
      }
    }
    const motif = ns
      .slice(0, Math.min(4, Math.ceil(ns.length / 2)))
      .map((n) => n.p);
    for (const [i, n] of ns.entries()) {
      if (!editable(n)) continue;
      const s = harmonyAt(H, n.t),
        last = i === ns.length - 1;
      const snap = (target, set = s.structural) =>
        nearestIn(Math.max(18, Math.min(112, target)), set, 6);
      if (action === "dark") n.p = snap(n.p - 7);
      if (action === "hook" && i >= motif.length)
        n.p = snap(motif[i % motif.length], s.structural.concat(s.tensions));
      if (action === "develop" && i >= motif.length)
        n.p = snap(2 * motif[0] - motif[i % motif.length] + 2);
      if (action === "tense" && !last && i % 2 === 0 && s.tensions.length)
        n.p = snap(ns[i + 1].p + 1, s.tensions);
      if (action === "resolve" && last) n.p = snap(n.p, [s.root]);
      if (action === "pitch")
        n.p = snap(
          n.p + (i % 2 ? 4 : -3),
          s.structural.filter((x) => x !== pc(n.p)),
        );
      if (action === "ending" && i >= ns.length - 4)
        n.p = snap(
          n.p + (last ? 0 : 4),
          last ? [s.structural[1]] : s.structural,
        );
      if (action === "rhythm") {
        const delay = i % 2 ? Math.min(Math.floor(n.d / 3), o.g) : 0;
        n.t += delay;
        n.d = Math.max(1, Math.floor((n.d - delay) * (i % 2 ? 1 : 0.72)));
      }
    }
    return refresh(P);
  }
  function tracks(P) {
    const r = P.render();
    const list = [
      { name: "Melodía", notes: r.lead, prog: 80 },
      { name: "Voces", notes: r.poly, prog: 80 },
    ];
    if (P.playChords)
      list.push({
        name: "Mapa",
        notes: M.finalize(M.chordNotes(P), P.o),
        prog: 0,
      });
    for (const [key, v] of Object.entries(r.acc)) {
      const variant = P.variants?.[key] || "A";
      list.push({
        name: key + " " + variant,
        notes: v[variant],
        prog: M.INST[key].prog,
      });
    }
    return list
      .filter((x) => x.notes.length)
      .map((x, i) => ({ ...x, ch: (i % 15) + (i % 15 >= 9 ? 1 : 0) }));
  }
  return {
    copy,
    order,
    analyze,
    lab,
    assist,
    actions,
    styles,
    tracks,
    classify,
    buildTrack,
    refresh,
  };
})(typeof module === "undefined" ? MUSA : require("./musa-core.js"));
if (typeof module !== "undefined") module.exports = Studio;
