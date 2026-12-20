"use strict";
// Decisiones sobre el acorde local. Los proyectos manuales conservan su mapa.
const HarmonyGuard = (() => {
  const M = () =>
    typeof module === "undefined" ? MUSA : require("./musa-core");
  const pc = (x) => ((x % 12) + 12) % 12;
  const level = (o) =>
    ["creative", "experimental"].includes(o.freedom) ? o.freedom : "safe";
  const chord = (s) => [...new Set(s.chord.ivs.map((i) => pc(s.root + i)))];
  const near = (x, y) => [1, 11].includes(pc(x - y));
  const split = (n, H) => H.filter((s) => n.t < s.t + s.d && n.t + n.d > s.t);
  const overlap = (a, b) => Math.min(a.t + a.d, b.t + b.d) - Math.max(a.t, b.t);
  const strong = (n, o) => n.strong || n.t % o.pulse === 0;
  function palette(s, mode) {
    const core = s.structural.slice(0, 3),
      all = chord(s);
    if (mode === "experimental") return [...new Set(all.concat(s.tensions))];
    const clean = all
      .concat(s.tensions)
      .filter((p) => !core.some((x) => near(p, x)));
    if (mode === "creative") return [...new Set(core.concat(clean))];
    return [
      ...new Set(
        core.concat(
          clean.filter((x) => all.includes(x) && pc(x - s.root) === 10),
        ),
      ),
    ];
  }
  function harmony(o, H) {
    const m = M(),
      mode = level(o);
    if (mode === "experimental") return H;
    return H.map((s) => {
      if (s.lock) return s;
      const q = s.chord.q;
      let next = q;
      if (mode === "safe") {
        const third = s.chord.ivs[1];
        if (third === 3) next = q === "m7" ? "m7" : "m";
        else if (third === 4) next = q === "7" ? "7" : "";
        if (q === "dim" || q === "dim7" || q === "m7b5") next = "dim";
        if (q === "aug") next = "";
      } else if (q === "7b9" || q === "7#9") next = "7";
      if (next === q) return s;
      const changed = m.annotate({ ...s, chord: m.mk(s.root, next) });
      if (s.secondary) changed.roman = s.roman;
      return changed;
    });
  }
  function closest(target, tones, lo = 12, hi = 112, ref = null, penalty = 0) {
    let best = null,
      cost = Infinity;
    for (const x of tones) {
      for (let p = lo + pc(x - lo); p <= hi; p += 12) {
        const c =
          Math.abs(p - target) +
          (ref == null || !penalty
            ? 0
            : penalty * Math.abs(p - ref) +
              Math.max(0, Math.abs(p - ref) - 7) * 2);
        if (c < cost) {
          cost = c;
          best = p;
        }
      }
    }
    return best;
  }
  function passing(n, a, b, s, o) {
    if (
      !a ||
      !b ||
      n.d > o.g * 1.1 ||
      strong(n, o) ||
      b.t - n.t > o.g * 2 ||
      n.t - a.t - a.d > o.g
    )
      return false;
    const l = Math.abs(a.p - n.p),
      r = Math.abs(n.p - b.p);
    return l > 0 && r > 0 && l <= 2 && r <= 2 && chord(s).includes(pc(b.p));
  }
  function line(P, action = "auto") {
    const { lead: L, o, H } = P,
      m = M(),
      mode = level(o);
    const original = L.map((n) => n.p),
      targets = new Map();
    for (let i = 0; i < L.length; i++) {
      const n = L[i],
        s = m.harmonyAt(H, n.t),
        a = L[i - 1],
        b = L[i + 1];
      if (n.lock) continue;
      const cp = chord(s),
        base = palette(s, mode),
        anchor = strong(n, o) || !a || !b;
      const resolve = action === "resolve";
      if (resolve && cp.includes(pc(n.p)) && b) continue;
      const step = passing(n, a, b, s, o);
      const allowed = base.filter((x) => cp.includes(x));
      let tones = anchor || resolve ? allowed : base;
      if (!b && mode !== "experimental") tones = s.structural.slice(0, 2);
      if (mode === "safe") tones = tones.filter((x) => cp.includes(x));
      if (
        action === "auto" &&
        !anchor &&
        step &&
        (mode !== "safe" || !cp.some((x) => near(n.p, x)))
      )
        tones = [pc(n.p)];
      if (
        mode === "experimental" &&
        action === "auto" &&
        n.d <= o.g &&
        b &&
        Math.abs(n.p - b.p) <= 2
      )
        tones = [pc(n.p)];
      if (mode === "creative" && !anchor && action === "auto" && n.d > o.pulse)
        tones = allowed;
      let target = n.p;
      if (action === "auto" && a && mode !== "experimental") {
        const key = [s.root, s.chord.q, n.t % o.barT, original[i]].join("/");
        if (targets.has(key)) target = targets.get(key);
        if (i > 1 && Math.abs(a.p - L[i - 2].p) > 7)
          target = a.p - Math.sign(a.p - L[i - 2].p) * 2;
        if (Math.abs(target - a.p) > 7 && mode === "safe")
          target = a.p + Math.sign(target - a.p) * 5;
        targets.set(key, target);
      }
      const fixed = closest(
        target,
        tones.length ? tones : s.structural,
        24,
        108,
        a?.p,
        mode === "safe" ? 0.16 : 0,
      );
      if (fixed !== null && fixed !== n.p) {
        n.p = fixed;
        n.fn = cp.includes(pc(fixed)) ? "acorde" : "tensión";
      }
      if (!cp.includes(pc(n.p)) && step)
        n.fn = a.p === b.p ? "bordadura" : "paso";
      if (!b && cp.includes(pc(n.p))) n.fn = "resolución";
    }
    return L;
  }
  function layer(P, notes, kind, action = "auto") {
    const { o, H } = P,
      m = M(),
      mode = level(o),
      bass = kind === "bass",
      poly = kind === "poly";
    const out = [],
      last = new Map(),
      voices = new Map(),
      onsets = new Map();
    const events =
      action === "auto"
        ? notes
        : notes.flatMap((n) => {
            if (n.lock) return [n];
            const starts = [
              n.t,
              ...H.filter((s) => s.t > n.t && s.t < n.t + n.d).map((s) => s.t),
            ];
            return starts.map((t, i) => ({
              ...n,
              t,
              d: (starts[i + 1] ?? n.t + n.d) - t,
              ...(i ? { id: null, sourceId: null } : {}),
            }));
          });
    for (const n of [...events].sort((a, b) => a.t - b.t || a.p - b.p)) {
      const s = m.harmonyAt(H, n.t),
        x = { ...n },
        idx = onsets.get(n.t) || 0;
      onsets.set(n.t, idx + 1);
      const key = action === "voices" || n.voice == null ? idx : n.voice;
      if (n.lock) {
        out.push(x);
        continue;
      }
      const prior = voices.get(key);
      let allowed = palette(s, mode);
      if (bass) {
        if (n.t === s.t || (action === "bass" && strong(n, o)))
          allowed = [o.inversions ? s.structural[s.inv] : s.root];
        else if (
          mode === "experimental" &&
          ["anticipación", "aproximación"].includes(n.fn)
        )
          allowed = [pc(n.p)];
        else allowed = allowed.filter((t) => chord(s).includes(t));
      } else if (
        action === "resolve" ||
        (strong(n, o) && mode !== "experimental")
      )
        allowed = allowed.filter((t) => chord(s).includes(t));
      const foreign = P.lead.filter((l) => overlap(n, l) > 0);
      if (!bass && mode !== "experimental") {
        const consonant = allowed.filter(
          (t) =>
            !foreign.some((l) => near(l.p, t) && overlap(n, l) >= o.g * 0.75),
        );
        if (consonant.length) allowed = consonant;
      }
      const hi =
        poly && foreign.length
          ? Math.max(30, Math.min(...foreign.map((l) => l.p)) - 2)
          : bass
            ? 67
            : 108;
      const lo = bass ? 12 : poly ? 28 : 36;
      const center =
        action === "voices" && prior != null ? 0.65 * prior + 0.35 * n.p : n.p;
      const guide =
        action === "voices" ? 0.8 : bass || kind === "arp" ? 0 : 0.18;
      const floor =
        action === "voices" && idx ? Math.max(lo, out.at(-1)?.p + 1 || lo) : lo;
      x.p =
        closest(
          center,
          allowed.length ? allowed : [s.root],
          floor,
          hi,
          prior,
          guide,
        ) ?? n.p;
      x.d = Math.min(n.d, s.t + s.d - n.t);
      if (x.d <= 0) continue;
      if (bass && mode === "safe" && x.d < o.g * 0.7) x.slide = false;
      const previous = last.get(bass ? "bass" : x.p);
      if (previous && previous.t + previous.d > x.t) {
        if (previous.t === x.t) {
          previous.d = Math.max(previous.d, x.d);
          continue;
        }
        previous.d = x.t - previous.t;
      }
      last.set(bass ? "bass" : x.p, x);
      voices.set(key, x.p);
      out.push(x);
    }
    return out;
  }
  function diagnose(P, tracks) {
    const { H, o } = P,
      m = M(),
      byNote = new Map(),
      items = [],
      problems = [];
    const names = ["acorde", "tensión compatible", "revisar", "conflicto"];
    const label = (p) => m.NOTE[pc(p)] + (Math.floor(p / 12) - 1);
    const threshold = Math.min(o.g, o.pulse / 3);
    function add(x, rank, msg, t, d) {
      x.rank = Math.max(x.rank, rank);
      if (msg && !x.explanations.includes(msg)) {
        x.explanations.push(msg);
        if (rank === 3) problems.push({ track: x.track, p: x.n.p, t, d, msg });
      }
    }
    for (const [track, notes] of Object.entries(tracks)) {
      const sorted = [...notes].sort((a, b) => a.t - b.t);
      const previous = new Map(),
        following = new Map(),
        next = new Map();
      for (let j = sorted.length - 1; j >= 0; j--) {
        const n = sorted[j];
        following.set(n, next.get(n.voice));
        next.set(n.voice, n);
      }
      for (const [i, n] of sorted.entries()) {
        const x = { n, track, rank: 0, explanations: [] };
        byNote.set(n, x);
        items.push(x);
        const a = previous.get(n.voice),
          b = following.get(n);
        previous.set(n.voice, n);
        for (const s of split(n, H)) {
          const t = Math.max(n.t, s.t),
            d = overlap(n, s),
            cp = chord(s),
            pitch = pc(n.p),
            ch = s.chord.name;
          if (cp.includes(pitch)) {
            if (
              ["808", "bass", "sub", "synth"].includes(track) &&
              n.t === s.t &&
              pitch !== (o.inversions ? s.structural[s.inv] : s.root)
            )
              add(
                x,
                2,
                "El bajo inicia " +
                  ch +
                  " en " +
                  label(n.p) +
                  ". Comprueba la inversión prevista.",
                t,
                d,
              );
            continue;
          }
          const transit = a?.t < n.t && b?.t > n.t && passing(n, a, b, s, o);
          const resolves =
            b &&
            b.t > n.t &&
            b.t <= n.t + n.d + o.g &&
            Math.abs(n.p - b.p) <= 2 &&
            chord(m.harmonyAt(H, b.t)).includes(pc(b.p));
          const compatible =
            s.tensions.includes(pitch) &&
            !s.structural.some((y) => near(y, pitch));
          if (transit)
            add(
              x,
              2,
              a.p === b.p
                ? "Bordadura breve que vuelve a " + label(b.p)
                : "Paso por grado conjunto hacia " + label(b.p),
              t,
              d,
            );
          else if (
            compatible &&
            !["808", "bass", "sub", "synth"].includes(track)
          )
            add(x, 1, "Tensión disponible sobre " + ch, t, d);
          else if (d < threshold || (resolves && d <= o.pulse / 2))
            add(
              x,
              2,
              resolves
                ? "Disonancia breve que resuelve en " + label(b.p)
                : "Ataque breve ajeno a " + ch,
              t,
              d,
            );
          else
            add(
              x,
              3,
              label(n.p) +
                " (" +
                track +
                ") " +
                (n.t < s.t
                  ? "se prolonga sobre el cambio a "
                  : "queda fuera de ") +
                ch +
                (strong(n, o) ? " en tiempo fuerte" : "") +
                " durante " +
                d +
                " ticks. " +
                (resolves
                  ? "La resolución en " +
                    label(b.p) +
                    " llega después de un roce prolongado."
                  : "Revisa su resolución por grado conjunto."),
              t,
              d,
            );
        }
      }
    }
    items.sort((a, b) => a.n.t - b.n.t);
    for (let i = 0; i < items.length; i++) {
      const a = items[i];
      for (
        let j = i + 1;
        j < items.length && items[j].n.t < a.n.t + a.n.d;
        j++
      ) {
        const b = items[j],
          d = overlap(a.n, b.n),
          distance = Math.abs(a.n.p - b.n.p);
        if (distance % 12 !== 1) continue;
        const t = b.n.t,
          s = m.harmonyAt(H, t),
          cp = chord(s);
        const intentional = cp.includes(pc(a.n.p)) && cp.includes(pc(b.n.p));
        const rank =
          intentional ||
          d < threshold ||
          (d <= o.g && (a.rank === 2 || b.rank === 2))
            ? 2
            : 3;
        const msg =
          label(a.n.p) +
          " (" +
          a.track +
          ") y " +
          label(b.n.p) +
          " (" +
          b.track +
          ") forman " +
          (distance === 1
            ? "una segunda menor"
            : "una novena menor o su extensión") +
          " sobre " +
          s.chord.name +
          " durante " +
          d +
          " ticks" +
          (intentional
            ? ". Ambas están escritas en el acorde."
            : rank === 2
              ? ". Roce breve."
              : ". Revisa la duración o mueve una voz por grado conjunto.");
        add(a, rank, msg, t, d);
        add(b, rank, msg, t, d);
      }
    }
    for (const x of items) x.type = names[x.rank];
    return { byNote, items, problems };
  }
  return { level, harmony, line, layer, diagnose, closest, palette };
})();
if (typeof module !== "undefined") module.exports = HarmonyGuard;
