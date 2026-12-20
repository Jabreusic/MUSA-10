"use strict";
// ============================================================================
// MUSA 10 · ESCRITURA PIANÍSTICA / INSTRUMENTAL REAL (VoicingCraft)
// Acordes largos, repeticiones tipo Still D.R.E. (voice-leading), acordes
// cortados/staccato con silencios, arpegios partidos con notas largas arriba.
// ============================================================================
const VoicingCraft = (() => {
  const STYLES = [
    ["varied", "🎛 Variado inteligente (3 técnicas distintas por clic)"],
    ["big_stack", "🔥 Bloques en 2–3 octavas (ritmo + bajo conectado)"],
    ["lush_chain", "🌊 Acordes largos + pasos + adornos agudos"],
    ["still_dre", "🎹 Repetición rítmica (tipo Still D.R.E.)"],
    ["chopped", "✂️ Acordes cortados / staccato con silencios"],
    ["arp_long", "✨ Arpegio partido + notas largas arriba"],
    ["fifths_top", "⚡ Quintas y octavas (1–5–8) + melodía"],
    ["gospel_walk", "⛪ Acordes ricos + bajo caminante (Gospel / R&B)"],
    ["montuno_oct", "🌴 Montuno / Octavas sincopadas (Caribe)"],
    ["house_piano", "🪩 Piano House / Rítmico club"],
    ["ballad_flow", "🎶 Balada / Piano emocional continuo (1–5–8–10)"],
    ["plugg_sparkle", "💎 PluggnB / Acordes maj9 + brillos agudos"],
    ["ostinato_dark", "🦇 Ostinato oscuro / Cinematográfico"],
    ["mono", "🎵 Solo melodía (1 voz)"],
  ];

  function rng(seed) {
    let x = (seed | 0) ^ 0x9e3779b9;
    return () => {
      x = Math.imul(x ^ (x >>> 16), 0x85ebca6b);
      x = Math.imul(x ^ (x >>> 13), 0xc2b2ae35);
      return ((x ^ (x >>> 16)) >>> 0) / 4294967296;
    };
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

  function nearest(target, pcs, lo = 33, hi = 92) {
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

  // Conducción de voces real (voice-leading): busca la inversión de 3 notas
  // más cercana al acorde anterior para transiciones suaves tipo Still D.R.E.
  function voiceLeadTriad(prev, ch, lo = 57, hi = 78) {
    const tones = tonesIn(ch, lo, hi);
    if (tones.length < 3) return [60, 64, 67];
    let best = tones.slice(0, 3),
      bestCost = Infinity;
    for (let i = 0; i <= tones.length - 3; i++) {
      const cand = [tones[i], tones[i + 1], tones[i + 2]];
      // Evita voicings demasiado abiertos (> 12 semitonos) para el ostinato cerrado
      if (cand[2] - cand[0] > 12) continue;
      let cost = 0;
      if (prev && prev.length === 3) {
        cost =
          Math.abs(cand[0] - prev[0]) +
          Math.abs(cand[1] - prev[1]) +
          Math.abs(cand[2] - prev[2]);
      } else {
        cost = Math.abs(cand[1] - 67);
      }
      if (cost < bestCost) {
        bestCost = cost;
        best = cand;
      }
    }
    return best;
  }

  function mkNote(p, s, d, v, role = "chord") {
    return {
      id: typeof id === "function" ? id() : Math.random().toString(36).slice(2),
      p: clamp(Math.round(p), 31, 94),
      s: +s.toFixed(2),
      d: Math.max(0.5, +d.toFixed(2)),
      v: clamp(Math.round(v), 38, 120),
      voice: role === "chord" ? 1 : 0,
      role,
      locked: false,
      fn: role,
    };
  }

  // ===== A. BLOQUES EN 2-3 OCTAVAS (estilo Synpluck Blip: stack completo + bajo conectado) =====
  function buildBigStack(mapChords, seed) {
    const R = rng(seed * 829 + 13);
    const out = [];
    const hitPatterns = [
      [
        [0, 1.8],
        [4, 1.8],
        [7, 1.8],
        [10, 1.8],
        [14, 1.8],
      ],
      [
        [0, 1.8],
        [3, 1.8],
        [6, 1.8],
        [10, 1.8],
        [13, 1.8],
      ],
      [
        [0, 2.2],
        [4, 1.8],
        [8, 1.8],
        [11, 1.8],
        [14, 1.8],
      ],
    ];
    const pat = hitPatterns[Math.floor(R() * hitPatterns.length)];

    mapChords.forEach((ch, ci) => {
      const nextCh = mapChords[(ci + 1) % mapChords.length];
      const pcs = chordPcs(ch);
      const bassLow = nearest(41, [pc(ch.root)], 34, 47);
      const bassMid = bassLow + 12;
      const midTriad = tonesIn(ch, 56, 70).slice(0, 3);
      const hiTones = tonesIn(ch, 72, 86);
      // La nota superior del stack canta una línea clara a lo largo de los golpes
      const topLine = [
        hiTones[(ci + seed) % hiTones.length],
        hiTones[(ci + seed + 1) % hiTones.length],
        hiTones[(ci + seed + 1) % hiTones.length],
        hiTones[(ci + seed + 2) % hiTones.length],
        hiTones[(ci + seed + 2) % hiTones.length],
      ];

      pat.forEach(([off, dur], idx) => {
        if (off >= ch.d) return;
        const vel = idx === 0 ? 100 : 88;
        // Bajo doblado en 2 octavas (C3 + C4)
        out.push(mkNote(bassLow, ch.s + off, dur, vel - 4, "chord"));
        out.push(mkNote(bassMid, ch.s + off, dur, vel - 6, "chord"));
        // Cuerpo medio (tríada en octava 4-5)
        midTriad.forEach((p, ti) =>
          out.push(mkNote(p, ch.s + off, dur, vel - 6 - ti * 3, "chord")),
        );
        // Voz superior del bloque (melodía integrada en octava 5-6)
        const pTop = topLine[idx % topLine.length];
        out.push(mkNote(pTop, ch.s + off, dur, vel + 4, "lead"));
        // Duplica la 5ª o 3ª debajo de la nota superior para que suene gordo
        const support = nearest(pTop - 5, pcs, 65, pTop - 3);
        if (support && support !== pTop) {
          out.push(mkNote(support, ch.s + off, dur, vel - 4, "chord"));
        }
      });

      // Notas de paso rápidas en el bajo conectando hacia el siguiente acorde
      if (ch.d >= 16) {
        const nextBass = nearest(41, [pc(nextCh.root)], 34, 47);
        const bridge = Math.round((bassLow + nextBass) / 2);
        out.push(mkNote(bridge, ch.s + 12, 1.1, 82, "chord"));
      }
    });
    return out;
  }

  // ===== B. ACORDES LARGOS ENCADENADOS + ACORDES DE PASO + ADORNOS AGUDOS =====
  function buildLushChain(mapChords, seed) {
    const out = [];
    let prevTop = null;

    mapChords.forEach((ch, ci) => {
      const nextCh = mapChords[(ci + 1) % mapChords.length];
      const pcs = chordPcs(ch);
      const nextPcs = chordPcs(nextCh);
      const voice4 = tonesIn(ch, 55, 76).slice(0, 4);
      // Añade la 9ª para ese color rico tipo maj7/m9/add9
      const ninth = nearest(voice4[voice4.length - 1] + 2, [pc(ch.root + 2)], 68, 84);
      const richVoice = [...new Set([...voice4, ninth])].slice(0, 5);
      const topHi = richVoice[richVoice.length - 1];
      prevTop = topHi;

      if (ci % 2 === 0 && ch.d >= 16) {
        // Compás par: Acorde largo (pasos 0–8) + nota de paso (paso 6) + 2 acordes cortos de transición (8–11 y 11–14) + anticipación del siguiente acorde (14–16)!
        richVoice.forEach((p, ti) =>
          out.push(mkNote(p, ch.s, 7.8, 84 - ti * 2, ti === richVoice.length - 1 ? "lead" : "chord")),
        );
        // Nota de paso aguda antes del cambio
        const stepNote = nearest(topHi + 2, nextPcs.concat(pcs), topHi + 1, topHi + 5);
        out.push(mkNote(stepNote, ch.s + 6, 1.8, 86, "lead"));

        // Acorde corto de paso 1 (pasos 8–11)
        const pass1 = tonesIn(nextCh, 54, 78).slice(0, 4);
        pass1.forEach((p, ti) =>
          out.push(mkNote(p, ch.s + 8, 2.8, 82 - ti * 2, ti === pass1.length - 1 ? "lead" : "chord")),
        );
        // Acorde corto de paso 2 (pasos 11–14) con variación en la voz superior
        pass1.forEach((p, ti) => {
          const pp = ti === pass1.length - 1 ? p + 2 : p;
          out.push(mkNote(pp, ch.s + 11, 2.8, 84 - ti * 2, ti === pass1.length - 1 ? "lead" : "chord"));
        });
        // Anticipación del siguiente acorde 2 pasos antes del compás siguiente (14–16)
        const nextRich = tonesIn(nextCh, 56, 80).slice(0, 5);
        nextRich.forEach((p, ti) =>
          out.push(mkNote(p, ch.s + 14, 1.9, 86 - ti * 2, ti === nextRich.length - 1 ? "lead" : "chord")),
        );
      } else {
        // Compás impar: Acorde sostenido EXTRA LARGO (todo el compás) + adorno escalonado de 2 notas agudas al final (pasos 12 y 14)!
        richVoice.forEach((p, ti) =>
          out.push(mkNote(p, ch.s, Math.max(4, ch.d - 0.2), 86 - ti * 2, ti === richVoice.length - 1 ? "lead" : "chord")),
        );
        if (ch.d >= 16) {
          const orn1 = nearest(topHi + 2, pcs.concat([pc(ch.root + 2), pc(ch.root + 4)]), topHi + 1, topHi + 5);
          const orn2 = nearest(orn1 + 2, pcs.concat([pc(ch.root + 3), pc(ch.root + 5)]), orn1 + 1, orn1 + 4);
          out.push(mkNote(orn1, ch.s + 12, 3.8, 90, "lead"));
          out.push(mkNote(orn2, ch.s + 14, 1.8, 94, "lead"));
        }
      }
    });
    return out;
  }

  // ===== 1. REPETICIÓN RÍTMICA TIPO STILL D.R.E. (Voice-leading en corcheas + bajo largo) =====
  function buildStillDre(mapChords, seed) {
    const R = rng(seed * 733 + 19);
    const out = [];
    let prevTriad = null;
    const grids = [
      [0, 2, 4, 6, 8, 10, 12, 14], // 8 corcheas clásicas Still D.R.E.
      [0, 2, 4, 6, 8, 10, 12, 13.5, 14], // Con doble golpe al final
      [0, 2, 4, 6, 8, 10, 12], // Pausa dramática en la última corchea
      [0, 1.5, 2, 4, 6, 8, 10, 12, 14], // Con mordente en el inicio
    ];
    const subdivide = grids[Math.floor(R() * grids.length)];
    const hiShift = R() > 0.5 ? 0 : 4;

    mapChords.forEach((ch, ci) => {
      const nextCh = mapChords[(ci + 1) % mapChords.length];
      const triad = voiceLeadTriad(prevTriad, ch, 56 + hiShift, 77 + hiShift);
      const nextTriad = voiceLeadTriad(triad, nextCh, 56 + hiShift, 77 + hiShift);
      prevTriad = triad;

      // Mano izquierda: octava grave LARGA sosteniendo todo el compás
      const bassRoot = nearest(43, [pc(ch.root)], 34, 49);
      out.push(mkNote(bassRoot, ch.s, Math.max(4, ch.d - 0.5), 94, "chord"));
      out.push(mkNote(bassRoot + 12, ch.s, Math.max(4, ch.d - 0.5), 78, "chord"));

      // Mano derecha: tríada cerrada repetida en corcheas secas con dinámica real
      subdivide.forEach((off, idx) => {
        if (off >= ch.d) return;
        // Anticipación clásica tipo Still D.R.E. en las últimas 2 corcheas del compás par
        const anticipate = ci % 2 === 1 && off >= ch.d - 4 && nextCh !== ch;
        const activeTriad = anticipate ? nextTriad : triad;
        const accent = off % 4 === 0 ? 96 : off % 2 === 0 ? 80 : 72;
        const dur = off === 13.5 ? 0.45 : 1.15; // Seco, percusivo, con aire entre golpes
        activeTriad.forEach((p, ti) => {
          out.push(
            mkNote(
              p,
              ch.s + off,
              dur,
              accent - (2 - ti) * 4,
              ti === 2 ? "lead" : "chord",
            ),
          );
        });
      });
    });
    return out;
  }

  // ===== 2. ACORDES LARGOS + MELODÍA SOSTENIDA CON RESPIRACIÓN =====
  function buildLongChords(mapChords, seed) {
    const R = rng(seed * 911 + 17);
    const out = [];
    let prevTriad = null;

    mapChords.forEach((ch, ci) => {
      const triad = voiceLeadTriad(prevTriad, ch, 50, 69);
      prevTriad = triad;
      const bassRoot = nearest(41, [pc(ch.root)], 33, 48);
      const fifth = nearest(bassRoot + 7, [pc(ch.root + 7)], 40, 56);

      // Mano izquierda: bajo largo + quinta abierta larga
      out.push(mkNote(bassRoot, ch.s, Math.max(4, ch.d - 0.4), 88, "chord"));
      out.push(mkNote(fifth, ch.s + 0.2, Math.max(4, ch.d - 0.6), 74, "chord"));

      // Acorde abierto LARGO con micro-arpegio humano en el ataque
      triad.forEach((p, ti) => {
        out.push(
          mkNote(
            p,
            ch.s + 0.35 + ti * 0.25,
            Math.max(4, ch.d - 0.9 - ti * 0.25),
            76 - ti * 3,
            "chord",
          ),
        );
      });

      // Melodía superior con NOTAS LARGAS (4 a 8 pasos) + pequeño adorno al final
      const topTones = tonesIn(ch, 69, 84);
      const p1 = topTones[clamp((ci + seed) % topTones.length, 0, topTones.length - 1)];
      const p2 = topTones[clamp((ci + seed + 1) % topTones.length, 0, topTones.length - 1)];
      const p3 = topTones[clamp((ci + seed + 2) % topTones.length, 0, topTones.length - 1)];

      if (ch.d >= 16) {
        // Nota larga principal (6 u 8 pasos) -> respiración -> segunda nota larga + adorno
        const d1 = R() > 0.45 ? 6 : 8;
        out.push(mkNote(p1, ch.s + 2, d1, 92, "lead"));
        out.push(mkNote(p2, ch.s + 2 + d1 + 0.5, 4.5, 86, "lead"));
        if (ci % 2 === 1) {
          out.push(mkNote(p3, ch.s + 14, 1.8, 82, "lead"));
        }
      } else {
        out.push(mkNote(p1, ch.s + 1, Math.max(3, ch.d - 1.5), 90, "lead"));
      }
    });
    return out;
  }

  // ===== 3. ACORDES CORTADOS / STACCATO CON SILENCIOS REALES (COMPING) =====
  function buildChoppedChords(mapChords, seed) {
    const R = rng(seed * 617 + 29);
    const out = [];
    let prevTriad = null;
    // Patrones reales con SILENCIOS marcados entre golpes de acorde
    const chopPatterns = [
      [
        [0, 1.5],
        [3, 1.2],
        [6, 1.5],
        [10, 1.5],
        [14, 1.2],
      ],
      [
        [0, 2.5],
        [6, 1.2],
        [8, 1.5],
        [12, 2.2],
      ],
      [
        [0, 1.2],
        [2, 1.2],
        [8, 1.5],
        [11, 1.2],
        [14, 1.5],
      ],
      [
        [0, 1.4],
        [4, 1.4],
        [10, 1.4],
        [12, 1.4],
      ],
      [
        [0, 2.0],
        [3, 1.2],
        [8, 2.0],
        [14, 1.2],
      ],
    ];
    const pat = chopPatterns[Math.floor(R() * chopPatterns.length)];

    mapChords.forEach((ch, ci) => {
      const triad = voiceLeadTriad(prevTriad, ch, 53, 72);
      prevTriad = triad;
      const bassRoot = nearest(43, [pc(ch.root)], 34, 49);
      const topTones = tonesIn(ch, 70, 84);

      pat.forEach(([off, dur], idx) => {
        if (off >= ch.d) return;
        const vel = idx === 0 ? 100 : off === 8 ? 92 : 84;
        // Golpe seco de bajo + tríada cortada al unísono
        if (idx === 0 || idx === 2 || idx === pat.length - 1) {
          out.push(mkNote(bassRoot, ch.s + off, dur, vel, "chord"));
        }
        triad.forEach((p, ti) => {
          out.push(mkNote(p, ch.s + off, dur, vel - ti * 4, "chord"));
        });
      });

      // Pequeña respuesta melódica en los huecos/silencios del compás
      const fillPos = ch.d >= 16 ? (ci % 2 === 0 ? 12 : 4.5) : ch.d - 2;
      const pTop = topTones[(ci + seed) % topTones.length];
      out.push(mkNote(pTop, ch.s + fillPos, 1.6, 88, "lead"));
    });
    return out;
  }

  // ===== 4. ARPEGIO PARTIDO + NOTAS LARGAS ARRIBA =====
  function buildArpLong(mapChords, seed) {
    const out = [];
    mapChords.forEach((ch, ci) => {
      const bassRoot = nearest(44, [pc(ch.root)], 36, 50);
      const fifth = nearest(bassRoot + 7, [pc(ch.root + 7)], 43, 58);
      const third = nearest(bassRoot + 15, chordPcs(ch), 52, 66);
      const oct = bassRoot + 12;
      const arpSeq =
        (ci + seed) % 2 === 0
          ? [bassRoot, fifth, oct, third, oct, fifth, oct, third]
          : [bassRoot, fifth, third, oct, fifth, third, fifth, bassRoot];

      // Mano izquierda: arpegio fluido en corcheas con sustain natural
      arpSeq.forEach((p, i) => {
        const off = i * 2;
        if (off >= ch.d) return;
        out.push(mkNote(p, ch.s + off, 2.4, i === 0 ? 88 : 74, "chord"));
      });

      // Mano derecha: notas LARGAS cantables arriba (6–8 pasos)
      const topTones = tonesIn(ch, 70, 86);
      const p1 = topTones[(ci + seed) % topTones.length];
      const p2 = topTones[(ci + seed + 2) % topTones.length];
      out.push(mkNote(p1, ch.s, Math.min(8, ch.d * 0.5), 94, "lead"));
      if (ch.d >= 12) {
        out.push(mkNote(p2, ch.s + 8, Math.min(7.5, ch.d - 8.5), 88, "lead"));
      }
    });
    return out;
  }

  // ===== 5. QUINTAS OSCURAS (1-5-8) + MELODÍA SOSTENIDA =====
  function buildFifthsTop(mapChords, seed) {
    const out = [];
    mapChords.forEach((ch, ci) => {
      const bassRoot = nearest(41, [pc(ch.root)], 33, 48);
      const fifth = nearest(bassRoot + 7, [pc(ch.root + 7)], 40, 56);
      const oct = bassRoot + 12;
      const hits = ch.d >= 16 && (ci + seed) % 2 === 1 ? [0, 10] : [0];
      hits.forEach((off, hi) => {
        const dur = Math.max(3, (hits[hi + 1] ?? ch.d) - off - 0.5);
        out.push(mkNote(bassRoot, ch.s + off, dur, 94, "chord"));
        out.push(mkNote(fifth, ch.s + off + 0.1, dur, 84, "chord"));
        out.push(mkNote(oct, ch.s + off + 0.2, dur, 78, "chord"));
      });
      // Top-line oscura con nota larga + tensión corta
      const topTones = tonesIn(ch, 65, 81);
      const p1 = topTones[(ci + seed) % topTones.length];
      const p2 = topTones[(ci + seed + 1) % topTones.length];
      out.push(mkNote(p1, ch.s + 2, 5.5, 92, "lead"));
      if (ch.d >= 14) {
        out.push(mkNote(p2, ch.s + 10, 4.5, 86, "lead"));
        out.push(mkNote(p1 - 1, ch.s + 14.5, 1.3, 80, "lead"));
      }
    });
    return out;
  }

  // ===== 6. GOSPEL / R&B WALKING CHORDS (Acordes ricos + pasos de bajo) =====
  function buildGospelWalk(mapChords, seed) {
    const out = [];
    let prev = null;
    mapChords.forEach((ch, ci) => {
      const nextCh = mapChords[(ci + 1) % mapChords.length];
      const triad = voiceLeadTriad(prev, ch, 54, 74);
      prev = triad;
      const seventh = nearest(triad[2] + 3, [pc(ch.root + 10), pc(ch.root + 11), pc(ch.root + 2)], 62, 80);
      const rich = [...new Set([...triad, seventh])];
      const bass1 = nearest(43, [pc(ch.root)], 34, 48);
      const nextBass = nearest(43, [pc(nextCh.root)], 34, 48);
      const walkBass = Math.round((bass1 + nextBass) / 2);

      // Acorde cálido principal con micro-strum
      out.push(mkNote(bass1, ch.s, 9.5, 90, "chord"));
      rich.forEach((p, ti) => out.push(mkNote(p, ch.s + ti * 0.25, 9.2, 82 - ti * 3, "chord")));
      // Paso cromático/diatónico de bajo y re-ataque del acorde en el pulso 3.5
      if (ch.d >= 16) {
        out.push(mkNote(walkBass, ch.s + 10, 5.5, 86, "chord"));
        rich.forEach((p, ti) =>
          out.push(mkNote(p + (ti === rich.length - 1 ? 2 : 0), ch.s + 10 + ti * 0.2, 5.4, 80, ti === rich.length - 1 ? "lead" : "chord")),
        );
      }
    });
    return out;
  }

  // ===== 7. MONTUNO / OCTAVAS SINCOPADAS CARIBEÑAS =====
  function buildMontunoOct(mapChords, seed) {
    const out = [];
    const hits = seed % 2 === 0 ? [2, 6, 10, 14] : [3, 6, 10, 14];
    mapChords.forEach((ch) => {
      const tones = tonesIn(ch, 55, 74);
      const r = tones[0],
        t3 = tones[1] || r + 3,
        t5 = tones[2] || r + 7;
      out.push(mkNote(r, ch.s, 1.6, 94, "chord"));
      out.push(mkNote(r + 12, ch.s, 1.6, 92, "lead"));
      hits.forEach((off) => {
        if (off >= ch.d) return;
        out.push(mkNote(t3, ch.s + off, 1.5, 84, "chord"));
        out.push(mkNote(t5, ch.s + off, 1.5, 86, "lead"));
        out.push(mkNote(r + 12, ch.s + off, 1.5, 78, "chord"));
      });
    });
    return out;
  }

  // ===== 8. PIANO HOUSE / CLUB BAILABLE =====
  function buildHousePiano(mapChords, seed) {
    const out = [];
    let prev = null;
    const pats = [
      [0, 3, 6, 10, 12, 14],
      [0, 3, 6, 8, 11, 14],
      [0, 2, 6, 10, 14],
    ];
    const pat = pats[seed % pats.length];
    mapChords.forEach((ch) => {
      const triad = voiceLeadTriad(prev, ch, 58, 76);
      prev = triad;
      const bass = nearest(45, [pc(ch.root)], 36, 50);
      pat.forEach((off, idx) => {
        if (off >= ch.d) return;
        const dur = idx % 2 === 0 ? 1.8 : 1.3;
        out.push(mkNote(bass, ch.s + off, dur, 92, "chord"));
        triad.forEach((p, ti) =>
          out.push(mkNote(p, ch.s + off, dur, 88 - ti * 3, ti === 2 ? "lead" : "chord")),
        );
      });
    });
    return out;
  }

  // ===== 9. BALADA EMOCIONAL CONTINUA (1-5-8-10 + melodía cantable) =====
  function buildBalladFlow(mapChords, seed) {
    const out = [];
    mapChords.forEach((ch, ci) => {
      const r = nearest(43, [pc(ch.root)], 34, 48);
      const fifth = nearest(r + 7, [pc(ch.root + 7)], 41, 56);
      const oct = r + 12;
      const tenth = nearest(oct + 3, chordPcs(ch), oct + 2, oct + 6);
      const seq = [r, fifth, oct, tenth, oct, fifth, tenth, oct];
      seq.forEach((p, i) => {
        const off = i * 2;
        if (off >= ch.d) return;
        out.push(mkNote(p, ch.s + off, 3.2, i === 0 ? 86 : 72, "chord"));
      });
      const hi = tonesIn(ch, 70, 86);
      const p1 = hi[(ci + seed) % hi.length];
      const p2 = hi[(ci + seed + 1) % hi.length];
      const p3 = hi[(ci + seed + 2) % hi.length];
      out.push(mkNote(p1, ch.s, 6, 92, "lead"));
      if (ch.d >= 14) {
        out.push(mkNote(p2, ch.s + 6, 4, 86, "lead"));
        out.push(mkNote(p3, ch.s + 10, 5.5, 90, "lead"));
      }
    });
    return out;
  }

  // ===== 10. PLUGGNB / ACORDES MAJ9 + BRILLOS AGUDOS =====
  function buildPluggSparkle(mapChords, seed) {
    const out = [];
    mapChords.forEach((ch, ci) => {
      const voice = tonesIn(ch, 54, 74).slice(0, 4);
      const ninth = nearest(voice[voice.length - 1] + 2, [pc(ch.root + 2)], 66, 82);
      const full = [...new Set([...voice, ninth])];
      // Acordes maj9/m9 flotantes largos
      full.forEach((p, ti) =>
        out.push(mkNote(p, ch.s + ti * 0.2, Math.max(4, ch.d - 0.8), 76 - ti * 2, "chord")),
      );
      // Brillos rápidos (sparkles) en octava aguda
      const hi = tonesIn(ch, 76, 92);
      const sparkSteps = [0, 3, 5, 8, 10, 13, 14];
      sparkSteps.forEach((off, i) => {
        if (off >= ch.d) return;
        const p = hi[(i + ci + seed) % hi.length];
        out.push(mkNote(p, ch.s + off, 1.4, i % 2 === 0 ? 88 : 76, "lead"));
      });
    });
    return out;
  }

  // ===== 11. OSTINATO OSCURO / CINEMATOGRÁFICO =====
  function buildOstinatoDark(mapChords, seed) {
    const out = [];
    mapChords.forEach((ch, ci) => {
      const bass = nearest(38, [pc(ch.root)], 31, 45);
      out.push(mkNote(bass, ch.s, Math.max(4, ch.d - 0.3), 98, "chord"));
      out.push(mkNote(bass + 12, ch.s, Math.max(4, ch.d - 0.3), 84, "chord"));
      const mid = tonesIn(ch, 58, 74).slice(0, 3);
      const motif = seed % 2 === 0 ? [0, 1, 2, 1] : [2, 1, 0, 1];
      for (let off = 0; off < ch.d; off += 2) {
        const p = mid[motif[(off / 2) % motif.length] % mid.length];
        out.push(mkNote(p, ch.s + off, 1.5, off % 4 === 0 ? 86 : 72, "lead"));
      }
      if (ci % 2 === 1 && ch.d >= 16) {
        out.push(mkNote(mid[mid.length - 1] + 12, ch.s + 8, 7.5, 88, "lead"));
      }
    });
    return out;
  }

  // Punto de entrada para las 3 ideas A / B / C
  function craftIdea(ideaIndex, style, mapChords, baseNotes, seed) {
    if (!mapChords || !mapChords.length || style === "mono") {
      return { notes: baseNotes, label: "Solo melodía" };
    }
    const pool = [
      "big_stack",
      "lush_chain",
      "still_dre",
      "chopped",
      "arp_long",
      "gospel_walk",
      "house_piano",
      "ballad_flow",
      "plugg_sparkle",
      "ostinato_dark",
      "montuno_oct",
      "fifths_top",
    ];
    // En modo "varied", siempre ofrece 3 técnicas distintas y rota según la semilla
    const shift = Math.abs(seed || 0) % 4;
    const trio =
      shift === 0
        ? ["big_stack", "lush_chain", "still_dre"]
        : shift === 1
          ? ["lush_chain", "gospel_walk", "chopped"]
          : shift === 2
            ? ["big_stack", "ballad_flow", "ostinato_dark"]
            : ["plugg_sparkle", "house_piano", "arp_long"];
    const chosen = style === "varied" ? trio[ideaIndex % 3] : style;

    if (chosen === "big_stack") {
      return {
        notes: buildBigStack(mapChords, seed + ideaIndex),
        label: "Bloques 2–3 octavas",
        desc: "Acordes completos en 2–3 octavas moviéndose juntos con melodía arriba y bajo conectado.",
      };
    }
    if (chosen === "lush_chain") {
      return {
        notes: buildLushChain(mapChords, seed + ideaIndex),
        label: "Acordes largos + pasos",
        desc: "Acordes ricos (maj7/m9) encadenados con acordes cortos de paso, anticipación y adornos agudos.",
      };
    }
    if (chosen === "gospel_walk") {
      return {
        notes: buildGospelWalk(mapChords, seed + ideaIndex),
        label: "Gospel / R&B caminante",
        desc: "Acordes extendidos con pasos de bajo conectando hacia el siguiente compás.",
      };
    }
    if (chosen === "montuno_oct") {
      return {
        notes: buildMontunoOct(mapChords, seed + ideaIndex),
        label: "Montuno caribeño",
        desc: "Octavas y terceras sincopadas al estilo tumbao latino.",
      };
    }
    if (chosen === "house_piano") {
      return {
        notes: buildHousePiano(mapChords, seed + ideaIndex),
        label: "Piano House / Club",
        desc: "Tríadas brillantes con ritmo bailable de club.",
      };
    }
    if (chosen === "ballad_flow") {
      return {
        notes: buildBalladFlow(mapChords, seed + ideaIndex),
        label: "Balada emocional",
        desc: "Arpegio continuo 1–5–8–10 en graves con melodía cantable arriba.",
      };
    }
    if (chosen === "plugg_sparkle") {
      return {
        notes: buildPluggSparkle(mapChords, seed + ideaIndex),
        label: "PluggnB brillante",
        desc: "Acordes maj9/m9 flotantes con arpegio rápido en octava aguda.",
      };
    }
    if (chosen === "ostinato_dark") {
      return {
        notes: buildOstinatoDark(mapChords, seed + ideaIndex),
        label: "Ostinato oscuro",
        desc: "Célula hipnótica constante sobre octavas graves cinematográficas.",
      };
    }

    if (chosen === "still_dre") {
      return {
        notes: buildStillDre(mapChords, seed + ideaIndex),
        label: "Repetición Still D.R.E.",
        desc: "Tríadas repetidas en corcheas con conducción de voces + bajo en octava larga.",
      };
    }
    if (chosen === "long_chords") {
      return {
        notes: buildLongChords(mapChords, seed + ideaIndex),
        label: "Acordes largos + melodía",
        desc: "Acordes sostenidos con notas largas expresivas y espacio para respirar.",
      };
    }
    if (chosen === "chopped") {
      return {
        notes: buildChoppedChords(mapChords, seed + ideaIndex),
        label: "Acordes cortados",
        desc: "Golpes staccato con silencios reales entre acordes y respuesta aguda.",
      };
    }
    if (chosen === "arp_long") {
      return {
        notes: buildArpLong(mapChords, seed + ideaIndex),
        label: "Arpegio + notas largas",
        desc: "Arpegio partido en graves con melodía larga y cantable arriba.",
      };
    }
    if (chosen === "fifths_top") {
      return {
        notes: buildFifthsTop(mapChords, seed + ideaIndex),
        label: "Quintas (1–5–8) + melodía",
        desc: "Quintas y octavas largas abajo con top-line oscura arriba.",
      };
    }
    return { notes: baseNotes, label: "Melodía" };
  }

  return { STYLES, craftIdea };
})();
