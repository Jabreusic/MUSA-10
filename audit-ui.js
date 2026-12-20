"use strict";
const MusicalAudit = (() => {
  const colors = ["#70da97", "#73baff", "#ffda62", "#ff706e"],
    Guard = HarmonyGuard;
  const low = (k) => ["bass", "sub", "synth"].includes(k);
  const key = (k) => (k === "bass" ? "808" : k === "synth" ? "bass" : k);
  let cache = null,
    comparison = null;
  const status = (text) => (el("auditStatus").textContent = text);
  function capture() {
    const q = Composer.project();
    const active = selectedAccTracks(),
      extras = active.filter((x) => x.key !== "drums");
    return {
      q,
      notes: clone(S.notes),
      chords: clone(S.chords),
      extras,
      drums: active.filter((x) => x.key === "drums"),
      withChords: !active.length && el("auditionChords").checked,
      settings: Composer.settings(),
      tuning: SFPlayer.tuning(),
    };
  }
  function asTicks(n, performed = true) {
    const x = performed ? Composer.timed(n) : n,
      u = Composer.unit();
    return {
      ...n,
      t: Math.round(x.s * u),
      d: Math.round(x.d * u),
      lock: !!n.locked,
      original: n,
    };
  }
  function evaluate(a) {
    const tracks = { Melodía: [], Voces: [] },
      u = Composer.unit();
    for (const n of a.notes)
      tracks[n.role === "chord" ? "Voces" : "Melodía"].push(asTicks(n));
    for (const x of a.extras) tracks[x.key] = x.notes.map((n) => asTicks(n));
    if (a.withChords)
      tracks.Ciclo = a.chords.flatMap((c) =>
        c.voicing.map((p) => asTicks({ p, s: c.s, d: Math.max(1, c.d - 0.4) })),
      );
    const H = a.q.H.map((s) => {
      const z = Composer.timed({ s: s.t / u, d: s.d / u });
      return { ...s, t: Math.round(z.s * u), d: Math.round(z.d * u) };
    });
    for (const n of Object.values(tracks).flat())
      n.strong = Math.round(n.s * u) % a.q.o.pulse === 0;
    const result = Guard.diagnose({ ...a.q, H }, tracks);
    const lookup = new Map();
    for (const x of result.items) lookup.set(x.n.original, x);
    return { ...result, lookup };
  }
  function invalidate() {
    cache = null;
  }
  function report() {
    return (cache ??= evaluate({ ...capture(), notes: S.notes }));
  }
  function color(n) {
    return colors[report().lookup.get(n)?.rank ?? 0];
  }
  function selected() {
    const x = report().lookup.get(selectedNote());
    el("noteWhy").textContent = x
      ? [midiName(x.n.p), x.type, ...x.explanations].join(" · ")
      : "";
  }
  function show(r) {
    const issues = el("issues");
    issues.replaceChildren();
    const seen = new Set();
    for (const entry of r.problems) {
      const id = entry.t + " " + entry.msg;
      if (seen.has(id)) continue;
      seen.add(id);
      const button = document.createElement("button");
      button.textContent =
        "C." +
        (1 + Math.floor(entry.t / (16 * Composer.unit()))) +
        " · " +
        entry.t +
        " ticks · " +
        entry.msg;
      button.onclick = () => {
        const x = r.items.find(
          (a) =>
            a.n.p === entry.p &&
            a.track === entry.track &&
            a.explanations.includes(entry.msg),
        );
        S.selected = x?.n.original.id || null;
        S.cursor = entry.t / Composer.unit();
        VIEW.scrollLeft = Math.max(0, gridX(S.cursor) - VIEW.clientWidth / 3);
        VIEW.scrollTop = Math.max(0, rowY(entry.p) - VIEW.clientHeight / 2);
        refreshSelection();
        refreshCursor();
        drawRoll();
        el("noteWhy").textContent = entry.msg;
      };
      issues.append(button);
    }
    return seen.size;
  }
  function regionNotes(list) {
    const u = Composer.unit();
    return list.map(({ original, ...n }, i) => ({
      ...n,
      id: n.sourceId || n.id || id(),
      s: n.t / u,
      d: n.d / u,
      role: n.role === "lead" ? "melody" : n.role,
      locked: !!n.lock,
      slideFrom: list[i - 1]?.slide ? list[i - 1].p : null,
    }));
  }
  function repair(a, action) {
    const q = Studio.copy(a.q);
    const b = {
      ...a,
      q,
      notes: clone(a.notes),
      extras: clone(a.extras),
      chords: clone(a.chords),
      tuning: new Map(a.tuning),
    };
    if (action === "tune") {
      let changed = 0,
        unverified = 0,
        total = 0;
      for (const [patch] of a.tuning) {
        const { results, adjust } = Intonation.check(audioInit(), patch);
        b.tuning.set(patch, adjust);
        total += results.length;
        changed += results.filter((r) => r.adjust).length;
        unverified += results.filter(
          (r) => !["corregible", "centrada"].includes(r.status),
        ).length;
      }
      b.info = total
        ? changed +
          " de " +
          total +
          " zonas ajustadas. " +
          unverified +
          " sin corrección por incertidumbre, percusión o transposición."
        : "Los sintetizadores internos ya usan A4 = 440 Hz. No hay SoundFonts asignados.";
      return b;
    }
    if (action !== "bass") {
      if (action === "harmony") {
        // Una nota ligada solo se divide si deja de encajar al cambiar el acorde.
        q.lead = q.lead.flatMap((n) => {
          if (n.lock) return [n];
          const cuts = q.H.filter(
            (s) =>
              s.t > n.t &&
              s.t < n.t + n.d &&
              !MUSA.chordPcs(s.chord).includes(pc(n.p)),
          ).map((s) => s.t);
          return [n.t, ...cuts].map((t, i) => ({
            ...n,
            t,
            d: (cuts[i] ?? n.t + n.d) - t,
            sourceId: i ? null : n.sourceId,
          }));
        });
      }
      if (action !== "voices") Guard.line(q, action);
      q.poly = Guard.layer(q, q.poly, "poly", action);
      b.notes = sorted(
        regionNotes(q.lead).concat(
          regionNotes(q.poly).map((n) => ({ ...n, role: "chord" })),
        ),
      );
    }
    if (action === "voices" || action === "harmony") {
      let previous;
      for (const c of b.chords) {
        if (!c.locked) {
          const s = MUSA.harmonyAt(q.H, Math.round(c.s * Composer.unit()));
          const v = MUSA.voicing(s.chord, previous, 47, 76, "closed");
          c.voicing = v.ps;
          c.inv = Math.max(0, s.structural.indexOf(pc(c.voicing[0])));
        }
        previous = c.voicing;
      }
    }
    for (const tr of b.extras) {
      if (
        (action === "bass" && !low(tr.key)) ||
        (action === "voices" && low(tr.key))
      )
        continue;
      const kind = MUSA.INST[key(tr.key)].k;
      if (action === "voices" && !["comp", "sus"].includes(kind)) continue;
      const raw = tr.notes.map((n) => asTicks(n, false));
      const fixed = Guard.layer(q, raw, kind, action);
      tr.notes = regionNotes(fixed);
    }
    if (action === "bass" && !b.extras.some((x) => low(x.key)))
      throw Error(
        "Activa el 808, el sub o el bajo synth para revisar esa pista.",
      );
    return b;
  }
  const archive = "musa10_audit_original";
  const identity = () =>
    JSON.stringify([
      S.key,
      S.bpm,
      S.mode,
      S.bars,
      S.notes.map((n) => [n.p, n.s, n.d, n.v]),
      S.chords.map((c) => [c.root, c.quality, c.s, c.d, c.voicing]),
    ]);
  function fingerprint() {
    return JSON.stringify([
      S.notes,
      S.chords,
      S.bars,
      S.bpm,
      S.key,
      S.mode,
      ACC.enabled,
      ACC.variants,
      Composer.settings(),
      selectedAccTracks().map((t) => t.notes),
      el("auditionChords").checked,
      [...SFPlayer.tuning().keys()].map((p) => p.label),
    ]);
  }
  function propose(action) {
    stop();
    const a = capture(),
      b = repair(a, action);
    comparison = { a, b, token: fingerprint(), action };
    for (const k of ["hearA", "hearB", "commitB"]) el(k).disabled = false;
    el("restoreA").disabled = true;
    const count = show(evaluate(a)),
      after = show(evaluate(b));
    status(
      b.info ||
        "Posibles conflictos · A: " +
          count +
          " · B: " +
          after +
          ". Se muestran los de B. El lienzo sigue en A.",
    );
  }
  function get(side) {
    if (!comparison || fingerprint() !== comparison.token)
      throw Error(
        "El lienzo o las capas cambiaron. Vuelve a preparar la propuesta para conservar esos cambios.",
      );
    return comparison[side];
  }
  function listen(side) {
    const a = get(side);
    return play(
      a.notes,
      "main",
      a.q.o.bars,
      a.extras.concat(a.drums),
      a.withChords,
      a.chords,
      a.tuning,
    );
  }
  function commit(side) {
    if (!comparison && side === "a") {
      const saved = JSON.parse(localStorage.getItem(archive) || "null");
      if (!saved || saved.canvas !== identity())
        throw Error("El lienzo cambió desde la última corrección.");
      stop();
      history();
      Object.assign(ACC, saved.acc);
      restore(saved.snapshot);
      el("restoreA").disabled = true;
      status("Original restaurado desde el almacenamiento local.");
      return;
    }
    const a = get(side);
    stop();
    history();
    const original = JSON.parse(snapshot());
    original.notes = comparison.a.notes;
    original.chords = comparison.a.chords;
    original.repairs = { ...original.repairs };
    for (const x of comparison.a.extras)
      original.repairs[x.key] = {
        variant: ACC.variants[x.key],
        map: JSON.stringify(original.chords),
        notes: x.notes,
      };
    S.notes = clone(a.notes);
    S.chords = clone(a.chords);
    SFPlayer.setTuning(a.tuning);
    if (comparison.action !== "tune") {
      S.repairs = { ...S.repairs };
      for (const x of a.extras)
        S.repairs[x.key] = {
          variant: ACC.variants[x.key],
          map: JSON.stringify(S.chords),
          notes: clone(x.notes),
        };
    }
    S.selected = null;
    rebuildAccLayers();
    refresh();
    comparison.token = fingerprint();
    el("commitB").disabled = side === "b";
    el("restoreA").disabled = side === "a";
    status(
      (side === "b" ? "Propuesta aplicada" : "Original restaurado") +
        " · " +
        show(report()) +
        " posibles conflictos.",
    );
    if (comparison.action !== "tune" && side === "b") {
      try {
        localStorage.setItem(
          archive,
          JSON.stringify({
            canvas: identity(),
            snapshot: JSON.stringify(original),
            acc: { enabled: ACC.enabled, variants: ACC.variants },
          }),
        );
      } catch {
        status(
          "Propuesta aplicada. Almacenamiento local lleno o bloqueado. A está disponible solo en esta sesión.",
        );
      }
    }
  }
  function bind(id, fn) {
    el(id).onclick = async () => {
      try {
        await fn();
      } catch (e) {
        status(e.message);
      }
    };
  }
  function init() {
    try {
      if (
        JSON.parse(localStorage.getItem(archive) || "null")?.canvas ===
        identity()
      )
        el("restoreA").disabled = false;
    } catch {}
    bind("detectHarmony", () => {
      invalidate();
      const r = report();
      const count = show(r);
      status(
        count +
          " posibles conflictos · " +
          r.items.filter((x) => x.rank === 2).length +
          " notas para revisar · " +
          r.items.length +
          " notas analizadas en el lienzo y las pistas tonales activas.",
      );
      drawRoll();
    });
    for (const [id, action] of Object.entries({
      tuneAudio: "tune",
      fixHarmony: "harmony",
      fixBass: "bass",
      resolveNotes: "resolve",
      leadVoices: "voices",
    }))
      bind(id, () => propose(action));
    for (const side of ["A", "B"])
      bind("hear" + side, () => listen(side.toLowerCase()));
    bind("commitB", () => commit("b"));
    bind("restoreA", () => commit("a"));
    el("auditionChords").addEventListener("change", () => {
      invalidate();
      drawRoll();
    });
  }
  function urbanSeeds() {
    for (const idea of S.ideas) {
      const q = Composer.project(idea.notes, idea.bars);
      Guard.line(q);
      const pitches = new Map(q.lead.map((n) => [n.sourceId, n.p]));
      for (const n of idea.notes)
        if (pitches.has(n.id)) n.p = pitches.get(n.id);
    }
  }
  function urbanLayer(k, v, notes) {
    const saved = S.repairs?.[k];
    if (saved?.variant === v && saved.map === JSON.stringify(S.chords))
      return clone(saved.notes);
    if (!S.chords.length) return notes;
    const q = Composer.project(S.notes, Math.max(S.bars, S.seedBars));
    return regionNotes(
      Guard.layer(
        q,
        notes.map((n) => asTicks(n, false)),
        MUSA.INST[key(k)].k,
      ),
    );
  }
  return { init, selected, invalidate, report, color, urbanSeeds, urbanLayer };
})();
