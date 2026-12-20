"use strict";
// ============================================================================
// MUSA 10 · MOTOR EXPANDIDO DE ACOMPAÑAMIENTOS (Estilos reales + Regeneración)
// ============================================================================
const AccEngine = (() => {
  const styles = Object.create(null); // key -> styleId ("auto" por defecto)
  const takes = Object.create(null); // key -> número de regeneración (0, 1, 2, ...)
  // Patrón de Kick de 32 pasos (2 compases de 16, estilo Channel Rack FL)
  const kickGrid = [
    1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0,
    1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0,
  ];
  let kickBars = 2; // 1 (16 pasos) o 2 (32 pasos: 2 filas de 16)
  let kickBassMode = "exact"; // "exact" | "bounce" | "slide"
  let kickSyncDrums = false;

  function rng(seed) {
    let x = (seed | 0) ^ 0x9e3779b9;
    return () => {
      x = Math.imul(x ^ (x >>> 16), 0x85ebca6b);
      x = Math.imul(x ^ (x >>> 13), 0xc2b2ae35);
      return ((x ^ (x >>> 16)) >>> 0) / 4294967296;
    };
  }

  function family(k) {
    if (k === "drums") return "drums";
    if (["bass", "sub", "synth"].includes(k)) return "bass";
    if (["piano", "keys", "rhodes", "chords"].includes(k)) return "keys";
    if (["guitar", "pluck", "arp", "bells", "ostinato"].includes(k)) return "pluck";
    if (["pad", "strings", "texture"].includes(k)) return "pad";
    return "counter";
  }

  const CATALOG = {
    bass: [
      ["auto", "Auto (según género)"],
      ["custom_kick", "🥁 Desde mi patrón de Kick"],
      ["dembow_kick", "🇩🇴 Dembow pisa 4 kicks"],
      ["dembow_bounce", "🇩🇴 Dembow Bajo Mundo (rebote)"],
      ["chael_club", "🔥 Estilo Chael (4 kicks + Detroit)"],
      ["trap_808", "🔥 808 Trap largo (pocos golpes)"],
      ["drill_slide", "🥶 808 Drill con slides"],
      ["reggaeton_tumbao", "🌴 Tumbao Reguetón"],
      ["bachata_bass", "🎸 Bajo de Bachata"],
      ["rap_walk", "🎤 Bajo Rap / JMX Boom Bap"],
    ],
    keys: [
      ["auto", "Auto (según género)"],
      ["rap_sad", "🎹 Piano de Rap (calle / triste)"],
      ["montuno", "🎹 Montuno Caribeño (octavas)"],
      ["neosoul", "🎷 Neo-Soul / R&B (9nas + strum)"],
      ["stabs_rd", "🇩🇴 Stabs urbanos (3+3+2)"],
      ["ballad_arp", "✨ Arpegio abierto emocional"],
      ["offbeat", "🌴 Contratiempo Reggae / Island"],
    ],
    pluck: [
      ["auto", "Auto (según género)"],
      ["requinto", "🎸 Requinto de Bachata"],
      ["sad_arp", "🎸 Arpegio Guitarra Sad Trap"],
      ["tresillo", "🌴 Pluck Tresillo (3+3+2)"],
      ["mambo_riff", "🎺 Riff / Mambo sincopado"],
      ["hypnotic", "🔥 Arpegio hipnótico oscuro"],
    ],
    pad: [
      ["auto", "Auto (según género)"],
      ["cinematic", "🎬 Colchón cinematográfico"],
      ["pulse_dark", "🥶 Pulso oscuro (Drill / Trap)"],
      ["swell", "🌊 Entrada progresiva"],
      ["octave_high", "✨ Cuerdas agudas flotantes"],
    ],
    counter: [
      ["auto", "Auto (según género)"],
      ["call_resp", "💬 Pregunta y respuesta (llena huecos)"],
      ["harmony_3rd", "🎶 Dueto en 3ª / 6ª"],
      ["high_echo", "✨ Eco agudo en octava"],
      ["mambo_answer", "🎺 Respuesta rítmica Mambo"],
    ],
    drums: [
      ["auto", "Auto (según género)"],
      ["dembow_rd", "🇩🇴 Dembow RD (4 kicks + palito)"],
      ["dembow_42", "🇩🇴 Dembow Bajo Mundo / Leo RD"],
      ["chael_dembow", "🔥 Estilo Chael (Club + Merengue)"],
      ["km_barrio", "💀 Estilo KM Polanco (Barrio crudo)"],
      ["trap_sparse", "🔥 Trap moderno (2–3 kicks)"],
      ["trap_rolls", "🔥 Trap con Hi-Hat Rolls 1/32"],
      ["drill_rd", "🥶 Drill RD / NY (snare 8 y 14)"],
      ["reggaeton", "🌴 Reguetón / Perreo"],
      ["boombap", "🎤 Rap RD / JMX Boom Bap"],
      ["bachata_perc", "🎸 Percusión Bachata (bongó/güira)"],
    ],
  };

  function stylesFor(k) {
    return CATALOG[family(k)] || CATALOG.keys;
  }

  function getStyle(k) {
    return styles[k] || "auto";
  }

  function setStyle(k, styleId) {
    styles[k] = styleId || "auto";
    if (!takes[k]) takes[k] = 1;
  }

  function getTake(k) {
    return takes[k] || 0;
  }

  function nextTake(k) {
    takes[k] = (takes[k] || 0) + 1;
    return takes[k];
  }

  function resetAll() {
    for (const k in takes) delete takes[k];
  }

  function chordPcs(ch) {
    return [...new Set((ch.voicing || [48, 52, 55]).map((x) => pc(x)))];
  }

  function tonesIn(ch, lo, hi) {
    const pcs = chordPcs(ch);
    const out = [];
    for (let p = lo; p <= hi; p++) if (pcs.includes(pc(p))) out.push(p);
    return out.length ? out : [lo + 4, lo + 7, lo + 12];
  }

  function nearest(target, pcs, lo = 24, hi = 96) {
    let best = target,
      dist = 999;
    for (let p = lo; p <= hi; p++) {
      if (!pcs.includes(pc(p))) continue;
      const d = Math.abs(p - target);
      if (d < dist) {
        dist = d;
        best = p;
      }
    }
    return best;
  }

  // ===== GENERADOR DE BAJO DESDE PATRÓN DE KICK DIBUJADO (16 o 32 PASOS) =====
  function kickStepsForBar(b) {
    const offset = kickBars === 2 && b % 2 === 1 ? 16 : 0;
    const active = [];
    for (let i = 0; i < 16; i++) if (kickGrid[offset + i]) active.push(i);
    return active;
  }

  function buildBassFromKick(k, variantIdx, take) {
    const R = rng((take + 1) * 9103 + variantIdx * 271 + S.key * 19);
    const lo = k === "sub" ? 28 : k === "synth" ? 36 : 33;
    const hi = lo + 14;
    const out = [];
    for (let b = 0; b < S.bars; b++) {
      const ch = chordAtStep(b * 16);
      const rootP = nearest(lo + 4, [pc(ch.root)], lo, hi);
      const fifthP = nearest(rootP + 7, [pc(ch.root + 7)], lo, hi + 5);
      const octP = clamp(rootP + 12, lo, 62);

      const activeSteps = kickStepsForBar(b);
      if (!activeSteps.length) continue;
      let steps = activeSteps.slice();
      // Modo bounce añade rebotes cortos en huecos típicos si no estaban marcados
      if (kickBassMode === "bounce" || variantIdx === 2) {
        for (const extra of [6, 14]) {
          if (!steps.includes(extra) && (extra === 14 || b % 2 === 1))
            steps.push(extra);
        }
        steps.sort((a, c) => a - c);
      }

      steps.forEach((st, i) => {
        const next = steps[i + 1] ?? 16;
        const avail = Math.max(1, next - st);
        const isLast = i === steps.length - 1;
        const isKickHit = activeSteps.includes(st);
        let p = rootP;
        let slideFrom = null;

        if (kickBassMode === "slide") {
          if (isLast && (b % 2 === 1 || variantIdx > 0)) {
            p = R() > 0.45 ? octP : fifthP;
            slideFrom = rootP;
          }
        } else if (kickBassMode === "bounce") {
          if (!isKickHit) p = st === 14 ? fifthP : R() > 0.5 ? fifthP : octP;
          else if (isLast && b === S.bars - 1 && take > 0) p = fifthP;
        } else {
          // exact: pisa cada kick en fundamental; cada toma varía el giro de cierre (5ª / octava / 3ª)
          const turn = (take + variantIdx) % 3;
          if (isLast && b % 2 === 1 && turn === 1) p = fifthP;
          else if (isLast && b === S.bars - 1 && turn === 2) p = octP;
          else if (i === steps.length - 2 && b === S.bars - 1 && turn === 2) p = fifthP;
        }

        const gate =
          kickBassMode === "slide"
            ? 0.94
            : kickBassMode === "bounce"
              ? 0.62
              : avail <= 2
                ? 0.72
                : 0.64;
        out.push({
          p: clamp(p, 24, 62),
          s: b * 16 + st,
          d: Math.max(0.6, +(avail * gate).toFixed(2)),
          v: isKickHit ? (st === 0 ? 116 : 106) : 90,
          slideFrom,
        });
      });
    }
    return out;
  }

  function applyKickToDrums() {
    if (!kickSyncDrums || !ACC.layers.drums) return;
    for (let v = 0; v < 3; v++) {
      const rest = (ACC.layers.drums[v] || []).filter((n) => n.p !== 36);
      for (let b = 0; b < S.bars; b++) {
        for (const st of kickStepsForBar(b)) {
          rest.push({ p: 36, s: b * 16 + st, d: 0.75, v: st === 0 ? 118 : 110 });
        }
      }
      ACC.layers.drums[v] = accSafe(rest, S.bars * 16);
    }
  }

  // ===== GENERADOR EXPANDIDO DE BAJO / 808 =====
  function buildBass(k, variantIdx, styleId, take) {
    if (styleId === "custom_kick") return buildBassFromKick(k, variantIdx, take);
    const R = rng((take + 1) * 7919 + variantIdx * 313 + S.key * 17 + k.length * 41);
    const lo = k === "sub" ? 28 : k === "synth" ? 36 : 33;
    const hi = lo + 14;
    const out = [];

    const pools = {
      dembow_kick: [
        [0, 4, 8, 12],
        [0, 4, 8, 12, 14],
        [0, 4, 8, 12, 15],
      ],
      dembow_bounce: [
        [0, 4, 6, 8, 12, 14],
        [0, 3, 4, 8, 12, 14],
        [0, 4, 8, 10, 12, 14],
      ],
      chael_club: [
        [0, 4, 8, 12, 14, 15],
        [0, 3, 4, 8, 11, 12, 14],
        [0, 4, 8, 10, 12, 15],
      ],
      trap_808: [
        [0, 10],
        [0, 7, 10],
        [0, 6, 12],
        [0, 10, 14],
      ],
      drill_slide: [
        [0, 6, 10, 14],
        [0, 7, 11, 14],
        [0, 3, 10, 13, 15],
      ],
      reggaeton_tumbao: [
        [0, 6, 8, 14],
        [0, 3, 6, 8, 14],
        [0, 6, 11, 14],
      ],
      bachata_bass: [
        [0, 6, 8, 12, 14],
        [0, 4, 6, 8, 12, 14],
        [0, 6, 8, 10, 14],
      ],
      rap_walk: [
        [0, 4, 7, 10, 14],
        [0, 6, 8, 10, 12],
        [0, 3, 8, 12, 14],
      ],
    };

    const effective =
      styleId !== "auto"
        ? styleId
        : S.genre === "dembow"
          ? variantIdx === 0
            ? "dembow_kick"
            : "dembow_bounce"
          : S.genre === "drill" || S.genre === "nydrill"
            ? "drill_slide"
            : S.genre === "reggaeton" || S.genre === "modern"
              ? "reggaeton_tumbao"
              : S.genre === "rap" || S.genre === "boombap"
                ? "rap_walk"
                : "trap_808";

    const pool = pools[effective] || pools.trap_808;
    const baseSteps = pool[(variantIdx + take) % pool.length];

    for (let b = 0; b < S.bars; b++) {
      const ch = chordAtStep(b * 16);
      const rootP = nearest(lo + 4, [pc(ch.root)], lo, hi);
      const fifthP = nearest(rootP + 7, [pc(ch.root + 7)], lo, hi + 5);
      const thirdP = nearest(rootP + 3, chordPcs(ch), lo, hi + 5);
      // En el compás 4 añadimos un pequeño giro o variación rítmica según la toma
      let steps = baseSteps.slice();
      if (b === S.bars - 1 && R() > 0.35 && !steps.includes(14)) steps.push(14);
      if (take > 0 && R() > 0.55 && steps.length > 3 && effective !== "dembow_kick") {
        steps = steps.filter((_, idx) => idx === 0 || R() > 0.2);
      }
      steps.sort((a, c) => a - c);

      steps.forEach((st, i) => {
        const next = steps[i + 1] ?? 16;
        const avail = Math.max(1, next - st);
        const isLast = i === steps.length - 1;
        let p = rootP;
        let slideFrom = null;

        if (effective === "dembow_kick") {
          p = isLast && b % 2 === 1 && st > 12 ? fifthP : rootP;
        } else if (effective === "dembow_bounce") {
          p = isLast ? (R() > 0.45 ? fifthP : rootP + (R() > 0.5 ? 12 : 0)) : rootP;
        } else if (effective === "drill_slide") {
          if (isLast || (i === steps.length - 2 && b % 2 === 1)) {
            p = R() > 0.4 ? rootP + 12 : fifthP;
            slideFrom = rootP;
          }
        } else if (effective === "bachata_bass") {
          p = st === 6 || st === 14 ? fifthP : st === 12 && b % 2 === 1 ? thirdP : rootP;
        } else if (effective === "rap_walk") {
          p = i === 0 ? rootP : i === steps.length - 1 ? fifthP : R() > 0.5 ? thirdP : fifthP;
        } else if (effective === "reggaeton_tumbao") {
          p = st === 6 || st === 14 ? fifthP : rootP;
        } else {
          // trap_808
          if (isLast && b % 2 === 1 && R() > 0.4) p = R() > 0.5 ? fifthP : rootP + 12;
        }

        const gate =
          effective === "dembow_kick" || effective === "dembow_bounce"
            ? 0.58
            : effective === "trap_808" || effective === "drill_slide"
              ? 0.92
              : 0.78;
        out.push({
          p: clamp(p, 24, 62),
          s: b * 16 + st,
          d: Math.max(0.75, +(avail * gate).toFixed(2)),
          v: st === 0 ? 112 : 96 + Math.round(R() * 10),
          slideFrom,
        });
      });
    }
    return out;
  }

  // ===== GENERADOR EXPANDIDO DE PIANO / KEYS / RHODES =====
  function buildKeys(k, variantIdx, styleId, take) {
    const R = rng((take + 1) * 5381 + variantIdx * 211 + S.key * 23 + k.length * 19);
    const out = [];
    const effective =
      styleId !== "auto"
        ? styleId
        : S.genre === "dembow"
          ? "stabs_rd"
          : S.genre === "rap" || S.genre === "boombap"
            ? "rap_sad"
            : S.genre === "trapsoul"
              ? "neosoul"
              : S.genre === "reggaeton"
                ? "stabs_rd"
                : variantIdx === 0
                  ? "neosoul"
                  : variantIdx === 1
                    ? "ballad_arp"
                    : "stabs_rd";

    for (let b = 0; b < S.bars; b++) {
      const ch = chordAtStep(b * 16);
      const tones = tonesIn(ch, 50, 74);
      const inv = (take + variantIdx + (b % 2)) % Math.max(1, tones.length - 3);
      const voice = tones.slice(inv, inv + 4);

      if (effective === "rap_sad") {
        const bass = nearest(42, [pc(ch.root)], 36, 49);
        out.push({ p: bass, s: b * 16, d: 14, v: 84 });
        voice.forEach((p, idx) =>
          out.push({ p, s: b * 16 + idx * 0.25, d: 13.5, v: 76 - idx * 3 }),
        );
        const top = tonesIn(ch, 68, 84);
        const ornSteps = take % 2 === 0 ? [6, 10, 14] : [4, 8, 12, 14];
        ornSteps.forEach((st, i) => {
          const p = top[(i + take + b) % top.length];
          out.push({ p, s: b * 16 + st, d: 2, v: 82 });
        });
      } else if (effective === "montuno") {
        const r = tones[0],
          t3 = tones[1] || r + 3,
          t5 = tones[2] || r + 7;
        const hits = take % 2 === 0 ? [2, 6, 10, 14] : [3, 6, 10, 14];
        out.push({ p: r, s: b * 16, d: 1.5, v: 90 });
        out.push({ p: r + 12, s: b * 16, d: 1.5, v: 88 });
        hits.forEach((st) => {
          out.push({ p: t3, s: b * 16 + st, d: 1.5, v: 82 });
          out.push({ p: t5, s: b * 16 + st, d: 1.5, v: 80 });
        });
      } else if (effective === "neosoul") {
        const hits = variantIdx === 0 ? [0] : variantIdx === 1 ? [0, 10] : [0, 6, 12];
        hits.forEach((st, hi) => {
          const next = hits[hi + 1] ?? 16;
          voice.forEach((p, idx) =>
            out.push({
              p,
              s: b * 16 + st + idx * 0.3,
              d: Math.max(2, next - st - 1),
              v: 76 - idx * 3 + Math.round(R() * 6),
            }),
          );
        });
      } else if (effective === "stabs_rd") {
        const pat = [
          [0, 3, 6, 10, 12],
          [0, 6, 11, 14],
          [3, 6, 11, 14],
        ][(variantIdx + take) % 3];
        pat.forEach((st) => {
          voice.slice(0, 3).forEach((p, idx) =>
            out.push({ p, s: b * 16 + st, d: 1.5, v: 84 - idx * 4 }),
          );
        });
      } else if (effective === "offbeat") {
        [2, 6, 10, 14].forEach((st) => {
          voice.slice(0, 3).forEach((p) =>
            out.push({ p, s: b * 16 + st, d: 1.25, v: 82 }),
          );
        });
      } else {
        // ballad_arp
        const seq = take % 2 === 0 ? [0, 1, 2, 3, 2, 1, 2, 3] : [0, 2, 1, 3, 2, 3, 1, 0];
        seq.forEach((idx, i) => {
          out.push({
            p: voice[idx % voice.length],
            s: b * 16 + i * 2,
            d: 2.8,
            v: i % 2 === 0 ? 84 : 74,
          });
        });
      }
    }
    return out;
  }

  // ===== GENERADOR EXPANDIDO DE GUITARRA / PLUCK / ARP =====
  function buildPluck(k, variantIdx, styleId, take) {
    const R = rng((take + 1) * 3571 + variantIdx * 173 + S.key * 31 + k.length * 13);
    const out = [];
    const effective =
      styleId !== "auto"
        ? styleId
        : k === "guitar"
          ? variantIdx === 0
            ? "sad_arp"
            : "requinto"
          : S.genre === "dembow"
            ? "mambo_riff"
            : S.genre === "reggaeton"
              ? "tresillo"
              : "hypnotic";

    for (let b = 0; b < S.bars; b++) {
      const ch = chordAtStep(b * 16);
      if (effective === "requinto") {
        const tones = tonesIn(ch, 64, 84);
        const steps = [
          [0, 2, 3, 4, 6, 8, 10, 11, 12, 14],
          [0, 1, 2, 4, 6, 7, 8, 10, 12, 14],
          [0, 3, 4, 6, 8, 10, 12, 14, 15],
        ][(variantIdx + take) % 3];
        steps.forEach((st, i) => {
          const p = tones[(i + take + b) % tones.length];
          out.push({ p, s: b * 16 + st, d: 1.25, v: st % 4 === 0 ? 96 : 80 });
        });
      } else if (effective === "sad_arp") {
        const bass = nearest(46, [pc(ch.root)], 40, 53);
        const hi = tonesIn(ch, 55, 74).slice(0, 4);
        out.push({ p: bass, s: b * 16, d: 7.5, v: 86 });
        out.push({ p: bass, s: b * 16 + 8, d: 7.5, v: 78 });
        const order = (take + variantIdx) % 2 === 0 ? [0, 1, 2, 3, 2, 1, 2, 3] : [0, 2, 1, 3, 2, 3, 1, 2];
        order.forEach((idx, i) =>
          out.push({ p: hi[idx % hi.length], s: b * 16 + i * 2, d: 2.2, v: 80 }),
        );
      } else if (effective === "tresillo") {
        const tones = tonesIn(ch, 60, 77);
        const steps = take % 2 === 0 ? [0, 3, 6, 8, 11, 14] : [0, 3, 6, 10, 14];
        steps.forEach((st, i) =>
          out.push({ p: tones[(i + b + take) % tones.length], s: b * 16 + st, d: 1.8, v: 84 }),
        );
      } else if (effective === "mambo_riff") {
        const tones = tonesIn(ch, 60, 76);
        const steps = [
          [0, 3, 6, 10, 12],
          [0, 2, 6, 10, 14],
          [0, 3, 6, 11, 14],
        ][(variantIdx + take) % 3];
        steps.forEach((st, i) =>
          out.push({ p: tones[(i + take) % tones.length], s: b * 16 + st, d: 1.2, v: 92 }),
        );
      } else {
        // hypnotic
        const tones = tonesIn(ch, 60, 81);
        const stepSize = variantIdx === 2 ? 1 : 2;
        for (let st = 0; st < 16; st += stepSize) {
          if (R() < 0.16) continue;
          const idx = ((st / stepSize) + take + b) % tones.length;
          out.push({ p: tones[Math.floor(idx)], s: b * 16 + st, d: stepSize * 0.9, v: 78 });
        }
      }
    }
    return out;
  }

  // ===== GENERADOR EXPANDIDO DE PAD / STRINGS =====
  function buildPad(k, variantIdx, styleId, take) {
    const out = [];
    const effective =
      styleId !== "auto"
        ? styleId
        : variantIdx === 0
          ? "cinematic"
          : variantIdx === 1
            ? "swell"
            : "pulse_dark";
    const lo = effective === "octave_high" ? 64 : 52;
    const hi = effective === "octave_high" ? 84 : 72;

    for (let b = 0; b < S.bars; b++) {
      const ch = chordAtStep(b * 16);
      const tones = tonesIn(ch, lo, hi);
      const shift = take % Math.max(1, tones.length - 2);
      const voice = tones.slice(shift, shift + 3);
      if (effective === "pulse_dark") {
        [0, 8].forEach((st) =>
          voice.forEach((p) => out.push({ p, s: b * 16 + st, d: 7, v: 74 })),
        );
      } else if (effective === "swell") {
        voice.forEach((p, idx) =>
          out.push({ p, s: b * 16 + 4 + idx * 0.5, d: 11, v: 72 }),
        );
      } else {
        voice.forEach((p) => out.push({ p, s: b * 16, d: 15.5, v: 72 }));
      }
    }
    return out;
  }

  // ===== GENERADOR EXPANDIDO DE CONTRAMELODÍA =====
  function buildCounter(k, variantIdx, styleId, take) {
    const R = rng((take + 1) * 6133 + variantIdx * 97 + S.key * 11);
    const out = [];
    const effective =
      styleId !== "auto"
        ? styleId
        : variantIdx === 0
          ? "call_resp"
          : variantIdx === 1
            ? "harmony_3rd"
            : "high_echo";

    if (effective === "harmony_3rd" && S.notes.length) {
      const interval = take % 2 === 0 ? 3 : 8;
      S.notes.forEach((n, i) => {
        if (i % 2 === 1 && variantIdx === 0) return;
        const ch = chordAtStep(n.s);
        const p = nearest(n.p + interval, chordPcs(ch), 55, 88);
        out.push({ p, s: n.s, d: n.d, v: Math.max(55, n.v - 14) });
      });
      return out;
    }

    if (effective === "high_echo" && S.notes.length) {
      S.notes
        .filter((_, i) => i % 2 === take % 2)
        .forEach((n) => {
          const s = n.s + 2;
          if (s >= S.bars * 16) return;
          const ch = chordAtStep(s);
          const p = nearest(n.p + 12, chordPcs(ch), 66, 90);
          out.push({ p, s, d: Math.min(2, n.d), v: 72 });
        });
      return out;
    }

    // call_resp o mambo_answer: llena espacios vacíos de la melodía
    for (let b = 0; b < S.bars; b++) {
      const ch = chordAtStep(b * 16);
      const tones = tonesIn(ch, 66, 84);
      const candidates =
        effective === "mambo_answer" ? [3, 6, 11, 14] : [4, 8, 10, 12, 14];
      candidates.forEach((st, i) => {
        const pos = b * 16 + st;
        const busy = S.notes.some((n) => Math.abs(n.s - pos) < 1.5);
        if (busy && effective === "call_resp") return;
        if (R() < 0.25) return;
        const p = tones[(i + take + b) % tones.length];
        out.push({ p, s: pos, d: effective === "mambo_answer" ? 1.25 : 2, v: 78 });
      });
    }
    return out;
  }

  // ===== GENERADOR EXPANDIDO DE BATERÍA (CON REGENERACIÓN REAL) =====
  const DRUM_PATTERNS = {
    dembow_rd: [
      { K: "x...x...x...x...", S: "...x..x....x..x.", R: "..x...x...x...x.", H: "x.x.x.x.x.x.x.x." },
      { K: "x...x...x...x...", S: "...x..x....x..x.", R: "...x..x....x..x.", H: "x.x.x.x.x.x.x.x." },
      { K: "x...x...x...x.x.", S: "...x..x....x..x.", R: "..x...x...x...x.", M: "xoxoxoxoxoxoxoxo" },
    ],
    dembow_42: [
      { K: "x...x...x...x.x.", S: "...x..x....x..x.", B: "..x.......x.....", M: "xoxoxoxoxoxoxoxo" },
      { K: "x...x...x...x...", C: "...x..x....x..x.", R: "..x...x...x...x.", H: "xoxoxoxoxoxoxoxo" },
      { K: "x...x...x..xx...", S: "...x..x....x..x.", B: "....x.......x...", H: "x.x.x.x.x.x.x.x." },
    ],
    chael_dembow: [
      { K: "x...x...x...x...", S: "...x..x....x..x.", C: "...x..x....x..x.", R: "x..x..x.x..x..x.", H: "xoxoxoxoxoxoxoxo" },
      { K: "x...x...x...x.x.", S: "...x..x....x..x.", B: "..x...x...x...x.", H: "x.x.x.x.x.x.x.xr" },
      { K: "x...x...x..x..x.", C: "...x..x....x..x.", R: "..x...x...x...x.", M: "xoxoxoxoxoxoxoxo" },
    ],
    km_barrio: [
      { K: "x...x...x...x...", S: "...x..x....x..x.", R: "..x...x...x...x." },
      { K: "x...x...x...x.x.", S: "...x..x....x..x.", R: "...x..x....x..x." },
      { K: "x...x...x...x...", C: "...x..x....x..x.", B: "x.......x......." },
    ],
    trap_sparse: [
      { K: "x.........x.....", C: "........x.......", H: "x.x.x.x.x.x.x.x.", O: ".............o.." },
      { K: "x......x..x.....", C: "........x.......", H: "x.x.x.x.x.x.x.x." },
      { K: "x...........x...", C: "........x.......", H: "x.x.x.x.x.x.x.t.", O: "......o........." },
    ],
    trap_rolls: [
      { K: "x......x..x.....", C: "........x.......", H: "xoxoxoxrxoxoxoxr" },
      { K: "x.........x.....", C: "........x.......", H: "x.x.xrx.x.x.xrxr", O: ".............o.." },
      { K: "x.........x...x.", C: "........x.......", H: "x.x.t.t.x.x.xrx." },
    ],
    drill_rd: [
      { K: "x......x..x.....", S: "........x.....x.", R: "...o...........o", H: "x.x.x.x.x.x.t.t." },
      { K: "x......x....x...", S: "........x.....x.", H: "x.x.x.x.x.x.x.xr" },
      { K: "x.........x.....", C: "........x.....x.", R: "...o.......o....", H: "x..x..x.x..x..x." },
    ],
    reggaeton: [
      { K: "x...x...x...x...", S: "...x..x....x..x.", H: "x.x.x.x.x.x.x.x." },
      { K: "x...x...x...x...", S: "...x..x....x..x.", R: "...o..o....o..o.", M: "xoxoxoxoxoxoxoxo" },
      { K: "x...x...x...x...", C: "...x..x....x..x.", B: "..x.......x.....", H: "x.x.x.x.x.x.x.x." },
    ],
    boombap: [
      { K: "x.....x...x.....", S: "....x.......x...", H: "xoxoxoxoxoxoxoxo" },
      { K: "x......x..x.....", S: "....x.......x...", R: ".......o.......o", H: "x.x.x.x.x.x.x.x." },
      { K: "x.........x..x..", S: "....x.......x..o", O: ".............o..", H: "x.x.x.x.x.x.x.x." },
    ],
    bachata_perc: [
      { K: "x...x...x...x...", R: "x..x..x.x..x..x.", M: "xoxoxoxoxoxoxoxo", B: "......x.......x." },
      { K: "x...x...x...x...", R: "x.x.x.x.x.x.x.x.", M: "x.x.x.x.x.x.x.x.", S: "............x..." },
      { K: "x...x...x...x...", R: "..x...x...x...x.", M: "xoxoxoxoxoxoxoxo", B: "....x.......x..." },
    ],
  };

  const DRUM_MIDI = { K: 36, S: 38, C: 39, H: 42, O: 46, R: 37, B: 56, M: 70 };

  function buildDrums(variantIdx, styleId, take) {
    const R = rng((take + 1) * 4217 + variantIdx * 131 + S.bars * 19);
    const effective =
      styleId !== "auto"
        ? styleId
        : S.genre === "dembow"
          ? variantIdx === 1
            ? "dembow_42"
            : "dembow_rd"
          : S.genre === "trap" || S.genre === "atlanta" || S.genre === "detroit"
            ? variantIdx === 1
              ? "trap_rolls"
              : "trap_sparse"
            : S.genre === "drill" || S.genre === "nydrill"
              ? "drill_rd"
              : S.genre === "reggaeton" || S.genre === "modern"
                ? "reggaeton"
                : "boombap";

    const pool = DRUM_PATTERNS[effective] || DRUM_PATTERNS.trap_sparse;
    const base = pool[(variantIdx + take) % pool.length];
    const out = [];

    for (let b = 0; b < S.bars; b++) {
      const isFillBar = b === S.bars - 1;
      for (const [ch, str] of Object.entries(base)) {
        const midi = DRUM_MIDI[ch];
        if (!midi) continue;
        for (let st = 0; st < 16; st++) {
          const c = str[st];
          if (!c || c === ".") continue;
          const pos = b * 16 + st;
          if (c === "r") {
            out.push({ p: midi, s: pos, d: 0.45, v: 82 });
            out.push({ p: midi, s: pos + 0.5, d: 0.45, v: 68 });
          } else if (c === "t") {
            out.push({ p: midi, s: pos, d: 0.3, v: 84 });
            out.push({ p: midi, s: pos + 0.33, d: 0.3, v: 68 });
            out.push({ p: midi, s: pos + 0.66, d: 0.3, v: 74 });
          } else {
            const vel = c === "o" ? 64 : ch === "K" ? 114 : ch === "S" || ch === "C" ? 104 : 84;
            out.push({ p: midi, s: pos, d: 0.75, v: vel });
          }
        }
      }
      // Fill musical real en el último compás según la toma
      if (isFillBar && take > 0) {
        const fillType = (take + variantIdx) % 3;
        if (fillType === 0) {
          out.push({ p: 38, s: b * 16 + 14, d: 0.5, v: 92 });
          out.push({ p: 38, s: b * 16 + 15, d: 0.5, v: 102 });
        } else if (fillType === 1) {
          out.push({ p: 37, s: b * 16 + 13, d: 0.5, v: 86 });
          out.push({ p: 37, s: b * 16 + 14.5, d: 0.5, v: 94 });
        } else if (R() > 0.25) {
          out.push({ p: 46, s: b * 16 + 14, d: 1.5, v: 88 });
        }
      }
    }
    return accSafe(out, S.bars * 16);
  }

  // Punto de entrada para Composer.layers() / regenerar pista
  function generate(k, variantIdx) {
    const styleId = getStyle(k);
    const take = getTake(k);
    // Si está en "auto" y sin regenerar (take === 0), deja pasar el motor base
    if (styleId === "auto" && take === 0) return null;

    const fam = family(k);
    if (fam === "drums") {
      const dr = buildDrums(variantIdx, styleId, take);
      if (kickSyncDrums) {
        const noK = dr.filter((n) => n.p !== 36);
        for (let b = 0; b < S.bars; b++)
          for (const st of kickStepsForBar(b))
            noK.push({ p: 36, s: b * 16 + st, d: 0.75, v: st === 0 ? 118 : 110 });
        return accSafe(noK, S.bars * 16);
      }
      return dr;
    }
    if (fam === "bass") return accSafe(buildBass(k, variantIdx, styleId, take), S.bars * 16);
    if (fam === "keys") return accSafe(buildKeys(k, variantIdx, styleId, take), S.bars * 16);
    if (fam === "pluck") return accSafe(buildPluck(k, variantIdx, styleId, take), S.bars * 16);
    if (fam === "pad") return accSafe(buildPad(k, variantIdx, styleId, take), S.bars * 16);
    return accSafe(buildCounter(k, variantIdx, styleId, take), S.bars * 16);
  }

  function enhanceCard(card, k) {
    // 1. Selector de estilo de ejecución por instrumento
    const wrap = document.createElement("div");
    wrap.style.cssText = "display:flex;gap:6px;align-items:center";
    const sel = document.createElement("select");
    sel.style.cssText = "font-size:11px;padding:5px 7px;flex:1";
    sel.setAttribute("aria-label", "Estilo de " + k);
    for (const [id, label] of stylesFor(k)) sel.add(new Option(label, id));
    sel.value = getStyle(k);
    sel.onchange = () => {
      stop();
      setStyle(k, sel.value);
      ACC.layers[k] = [0, 1, 2].map((v) => generate(k, v));
      renderAcc();
      drawRoll();
    };
    const badge = document.createElement("span");
    badge.style.cssText =
      "font-size:10px;color:var(--accent);font-weight:700;white-space:nowrap";
    badge.textContent = getTake(k) > 0 ? "Toma #" + (getTake(k) + 1) : "Base";
    wrap.append(sel, badge);

    const choices = card.querySelector(".acc-choices");
    if (choices) card.insertBefore(wrap, choices);

    // 1b. En tarjetas de Bajo / 808 / Sub: Secuenciador visual FL-style (16 o 32 pasos)
    if (family(k) === "bass") {
      const box = document.createElement("div");
      box.className = "kick-seq-box";
      box.innerHTML = `
        <div class="kick-seq-head">
          <span>🥁 Dibuja tu Kick (estilo FL) → genera el bajo</span>
          <div class="kick-seq-presets">
            <button type="button" data-kl="1" class="${kickBars === 1 ? "active" : ""}">16</button>
            <button type="button" data-kl="2" class="${kickBars === 2 ? "active" : ""}">32 (2×16)</button>
            <button type="button" data-kp="dembow">🇩🇴 Dembow</button>
            <button type="button" data-kp="trap">🔥 Trap</button>
            <button type="button" data-kp="drill">🥶 Drill</button>
            <button type="button" data-kp="copy">C1→C2</button>
            <button type="button" data-kp="clear">Limpiar</button>
          </div>
        </div>
        <div class="kick-seq-rows"></div>
        <div class="kick-seq-foot">
          <select aria-label="Modo de bajo sobre kick">
            <option value="exact">Pisar cada kick (firme)</option>
            <option value="bounce">Pisar + rebote (Bajo Mundo)</option>
            <option value="slide">808 largo + slides (Trap/Drill)</option>
          </select>
          <label class="toggle-line" style="font-size:10.5px"><input type="checkbox"${kickSyncDrums ? " checked" : ""}> Usar este kick en batería</label>
          <button type="button" class="primary">⚡ Generar bajo</button>
        </div>
      `;
      const rowsWrap = box.querySelector(".kick-seq-rows");
      const modeSel = box.querySelector("select");
      const syncChk = box.querySelector('input[type="checkbox"]');
      const genBtn = box.querySelector(".kick-seq-foot button");
      modeSel.value = kickBassMode;

      const regenerateFromKick = (bumpTake = false) => {
        stop();
        styles[k] = "custom_kick";
        if (bumpTake) nextTake(k);
        else if (!takes[k]) takes[k] = 1;
        ACC.enabled[k] = true;
        ACC.layers[k] = [0, 1, 2].map((v) => generate(k, v));
        if (kickSyncDrums) applyKickToDrums();
        renderAcc();
        drawRoll();
      };

      const paintGrid = () => {
        rowsWrap.replaceChildren();
        for (let bar = 0; bar < kickBars; bar++) {
          if (kickBars === 2) {
            const lbl = document.createElement("div");
            lbl.className = "kick-seq-row-lbl";
            lbl.textContent = bar === 0 ? "Compás 1 (pasos 1–16)" : "Compás 2 (pasos 17–32)";
            rowsWrap.append(lbl);
          }
          const grid = document.createElement("div");
          grid.className = "kick-seq-grid";
          for (let i = 0; i < 16; i++) {
            const idx = bar * 16 + i;
            const b = document.createElement("button");
            b.type = "button";
            const isGroupB = Math.floor(i / 4) % 2 === 1;
            b.className =
              "kick-step" +
              (isGroupB ? " grp-b" : "") +
              (kickGrid[idx] ? " on" : "");
            b.textContent = i + 1;
            b.title = `Compás ${bar + 1} · Paso ${i + 1}`;
            b.onclick = () => {
              kickGrid[idx] = kickGrid[idx] ? 0 : 1;
              paintGrid();
              try {
                if (kickGrid[idx] && typeof accTone === "function") {
                  const a = audioInit();
                  if (a.state === "suspended") a.resume();
                  accTone(36, a.currentTime + 0.01, 0.12, 112, "drums", 0.75);
                }
              } catch {}
              regenerateFromKick(false);
            };
            grid.append(b);
          }
          rowsWrap.append(grid);
        }
      };
      paintGrid();

      box.querySelectorAll("[data-kl]").forEach((lb) => {
        lb.onclick = () => {
          kickBars = +lb.dataset.kl;
          box.querySelectorAll("[data-kl]").forEach((x) =>
            x.classList.toggle("active", +x.dataset.kl === kickBars),
          );
          paintGrid();
          regenerateFromKick(false);
        };
      });

      const presets = {
        dembow: [0, 4, 8, 12, 16, 20, 24, 28],
        trap: [0, 7, 10, 16, 26, 30],
        drill: [0, 6, 10, 14, 16, 22, 26],
        clear: [],
      };
      box.querySelectorAll("[data-kp]").forEach((pb) => {
        pb.onclick = () => {
          if (pb.dataset.kp === "copy") {
            for (let i = 0; i < 16; i++) kickGrid[16 + i] = kickGrid[i];
          } else {
            kickGrid.fill(0);
            for (const st of presets[pb.dataset.kp] || []) kickGrid[st] = 1;
          }
          paintGrid();
          regenerateFromKick(false);
        };
      });
      modeSel.onchange = () => {
        kickBassMode = modeSel.value;
        regenerateFromKick(false);
      };
      syncChk.onchange = () => {
        kickSyncDrums = syncChk.checked;
        if (kickSyncDrums) applyKickToDrums();
        renderAcc();
      };
      genBtn.onclick = () => regenerateFromKick(true);

      if (choices) card.insertBefore(box, choices);
    }

    // 2. Botón de regenerar REAL en TODAS las pistas (incluida batería!)
    const btns = card.querySelector(".acc-buttons");
    if (btns) {
      // Reemplaza o añade botón de regenerar pista con variación real
      const existing = Array.from(btns.querySelectorAll("button")).find((b) =>
        b.textContent.includes("Regenerar"),
      );
      const b = existing || document.createElement("button");
      b.textContent = "↻ Otra variación";
      b.title = "Genera una variación nueva real de esta pista";
      b.onclick = () => {
        stop();
        nextTake(k);
        ACC.layers[k] = [0, 1, 2].map((v) => generate(k, v));
        renderAcc();
        drawRoll();
      };
      if (!existing) btns.append(b);
    }
  }

  return {
    stylesFor,
    getStyle,
    setStyle,
    getTake,
    nextTake,
    resetAll,
    generate,
    enhanceCard,
  };
})();
