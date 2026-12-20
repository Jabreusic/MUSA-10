"use strict";
// ============================================================================
// MUSA 10 · CONOCIMIENTO MUSICAL EXPANDIDO (Recetas reales + Timbres dedicados)
// ============================================================================
const Recipes = (() => {
  // 1. Timbres sintetizados adicionales para que MUSA sepa cómo suena cada pieza
  function playVoice(preset, p, time, d, vel, a, out) {
    const freq = Intonation.hz(p);
    const amp = 0.28 * vel;
    const end = time + Math.max(d, 0.08);

    if (preset === "requinto") {
      // Guitarra Requinto de Bachata: cuerda metálica brillante + transiente de púa
      const o1 = track(a.createOscillator()),
        o2 = track(a.createOscillator()),
        o3 = track(a.createOscillator());
      const g2 = a.createGain(),
        g3 = a.createGain(),
        filt = a.createBiquadFilter(),
        peak = a.createBiquadFilter();
      o1.type = "sawtooth";
      o1.frequency.value = freq;
      o2.type = "triangle";
      o2.frequency.value = freq * 2;
      g2.gain.value = 0.36 * vel;
      o3.type = "sine";
      o3.frequency.value = freq * 3;
      g3.gain.value = 0.16 * vel;

      filt.type = "lowpass";
      filt.Q.value = 2.2;
      filt.frequency.setValueAtTime(Math.min(7200, 3200 + vel * 3400), time);
      filt.frequency.exponentialRampToValueAtTime(
        Math.max(1150, freq * 2.6),
        time + Math.min(0.24, Math.max(0.08, d * 0.7)),
      );
      peak.type = "peaking";
      peak.frequency.value = 3400;
      peak.Q.value = 1.6;
      peak.gain.value = 4.5;

      const rel = 0.24;
      out.gain.setValueAtTime(0.0001, time);
      out.gain.linearRampToValueAtTime(amp * 0.92, time + 0.003);
      out.gain.exponentialRampToValueAtTime(
        Math.max(0.0001, amp * 0.34),
        time + Math.min(0.18, d),
      );
      out.gain.exponentialRampToValueAtTime(Math.max(0.0001, amp * 0.16), end);
      out.gain.exponentialRampToValueAtTime(0.0001, end + rel);

      o1.connect(filt);
      o2.connect(g2);
      g2.connect(filt);
      o3.connect(g3);
      g3.connect(filt);
      filt.connect(peak);
      peak.connect(out);

      // Click metálico de uña/púa
      const ns = track(a.createBufferSource());
      ns.buffer = noiseBuffer(a);
      const nf = a.createBiquadFilter(),
        ng = a.createGain();
      nf.type = "bandpass";
      nf.frequency.value = 4400;
      nf.Q.value = 1.8;
      ng.gain.setValueAtTime(0.08 * vel, time);
      ng.gain.exponentialRampToValueAtTime(0.0001, time + 0.014);
      ns.connect(nf);
      nf.connect(ng);
      ng.connect(out);
      ns.start(time);
      ns.stop(time + 0.02);

      const rs = a.createGain(),
        ds = a.createGain();
      rs.gain.value = 0.36;
      ds.gain.value = 0.28;
      out.connect(rs);
      rs.connect(reverbSend);
      out.connect(ds);
      ds.connect(delaySend);
      [o1, o2, o3].forEach((o) => {
        o.start(time);
        o.stop(end + rel + 0.03);
      });
      return true;
    }

    if (preset === "guitar") {
      // Guitarra acústica / nylon urbana: cuerpo cálido y pulsación orgánica
      const o1 = track(a.createOscillator()),
        o2 = track(a.createOscillator()),
        g2 = a.createGain(),
        filt = a.createBiquadFilter(),
        body = a.createBiquadFilter();
      o1.type = "triangle";
      o1.frequency.value = freq;
      o2.type = "sawtooth";
      o2.frequency.value = freq;
      g2.gain.value = 0.22 * vel;

      filt.type = "lowpass";
      filt.Q.value = 1.1;
      filt.frequency.setValueAtTime(2200 + vel * 1600, time);
      filt.frequency.exponentialRampToValueAtTime(
        680,
        time + Math.max(0.14, d * 0.85),
      );
      body.type = "peaking";
      body.frequency.value = 260;
      body.Q.value = 1.4;
      body.gain.value = 3.5;

      const rel = 0.32;
      out.gain.setValueAtTime(0.0001, time);
      out.gain.linearRampToValueAtTime(amp * 0.95, time + 0.005);
      out.gain.exponentialRampToValueAtTime(
        Math.max(0.0001, amp * 0.28),
        end,
      );
      out.gain.exponentialRampToValueAtTime(0.0001, end + rel);

      o1.connect(filt);
      o2.connect(g2);
      g2.connect(filt);
      filt.connect(body);
      body.connect(out);

      const rs = a.createGain();
      rs.gain.value = 0.34;
      out.connect(rs);
      rs.connect(reverbSend);
      [o1, o2].forEach((o) => {
        o.start(time);
        o.stop(end + rel + 0.03);
      });
      return true;
    }

    if (preset === "brass") {
      // Brass / Mambo Urbano: golpe nasal brillante con apertura rápida de filtro
      const o1 = track(a.createOscillator()),
        o2 = track(a.createOscillator()),
        g2 = a.createGain(),
        filt = a.createBiquadFilter();
      o1.type = "sawtooth";
      o1.frequency.value = freq;
      o2.type = "sawtooth";
      o2.frequency.value = freq * 1.003;
      g2.gain.value = 0.65;

      filt.type = "lowpass";
      filt.Q.value = 2.4;
      filt.frequency.setValueAtTime(420, time);
      filt.frequency.exponentialRampToValueAtTime(
        2600 + vel * 1800,
        time + 0.026,
      );
      filt.frequency.exponentialRampToValueAtTime(
        1450,
        time + Math.max(0.08, d),
      );

      const rel = 0.11;
      out.gain.setValueAtTime(0.0001, time);
      out.gain.linearRampToValueAtTime(amp * 0.78, time + 0.016);
      out.gain.exponentialRampToValueAtTime(
        Math.max(0.0001, amp * 0.64),
        end,
      );
      out.gain.exponentialRampToValueAtTime(0.0001, end + rel);

      o1.connect(filt);
      o2.connect(g2);
      g2.connect(filt);
      filt.connect(out);

      const rs = a.createGain();
      rs.gain.value = 0.28;
      out.connect(rs);
      rs.connect(reverbSend);
      [o1, o2].forEach((o) => {
        o.start(time);
        o.stop(end + rel + 0.03);
      });
      return true;
    }

    if (preset === "strings") {
      // Cuerdas oscuras de Drill / Trap cinematográfico
      const o1 = track(a.createOscillator()),
        o2 = track(a.createOscillator()),
        g2 = a.createGain(),
        filt = a.createBiquadFilter();
      o1.type = "sawtooth";
      o1.frequency.value = freq;
      o2.type = "triangle";
      o2.frequency.value = freq * 2;
      g2.gain.value = 0.24;

      filt.type = "lowpass";
      filt.Q.value = 0.9;
      filt.frequency.setValueAtTime(900, time);
      filt.frequency.linearRampToValueAtTime(
        1750 + vel * 900,
        time + Math.min(0.18, d * 0.5),
      );

      const att = Math.min(0.065, d * 0.25),
        rel = 0.38;
      out.gain.setValueAtTime(0.0001, time);
      out.gain.linearRampToValueAtTime(amp * 0.68, time + att);
      out.gain.exponentialRampToValueAtTime(
        Math.max(0.0001, amp * 0.56),
        end,
      );
      out.gain.exponentialRampToValueAtTime(0.0001, end + rel);

      o1.connect(filt);
      o2.connect(g2);
      g2.connect(filt);
      filt.connect(out);

      const rs = a.createGain();
      rs.gain.value = 0.55;
      out.connect(rs);
      rs.connect(reverbSend);
      [o1, o2].forEach((o) => {
        o.start(time);
        o.stop(end + rel + 0.03);
      });
      return true;
    }

    return false;
  }

  // 2. Utilidades musicales para construir frases idiomáticas reales
  function nearestTone(target, pcs, lo = 36, hi = 92) {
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

  function chordTonesInRange(ch, lo, hi) {
    const pcs = [...new Set(ch.voicing.map((x) => pc(x)))];
    const out = [];
    for (let p = lo; p <= hi; p++) if (pcs.includes(pc(p))) out.push(p);
    return out.length ? out : [60, 64, 67];
  }

  function buildProgression(specs, key) {
    return specs.map(([deg, q, roman, fn], bar) => {
      const root = pc(key + deg);
      const obj = buildChordObj(root, q, roman, fn);
      return { ...obj, s: bar * 16, d: 16 };
    });
  }

  function makeIdea(name, desc, theory, notes, map, bars, kind = "lead") {
    return {
      name,
      desc,
      theory,
      notes: notes
        .filter((n) => n.s >= 0 && n.s < bars * 16 && n.d > 0)
        .map((n) =>
          mk(
            clamp(Math.round(n.p), 28, 96),
            +n.s.toFixed(2),
            Math.max(0.5, +n.d.toFixed(2)),
            clamp(Math.round(n.v || 90), 35, 122),
            n.role || "lead",
          ),
        ),
      map,
      bars,
      kind,
    };
  }

  // 3. Generadores especializados por pieza musical
  function genRequinto(key, bars, variant) {
    const progs = [
      [
        [0, "m", "i", "Tónica Bachata"],
        [5, "m", "iv", "Subdominante"],
        [7, "7", "V7", "Dominante"],
        [0, "m", "i", "Resolución"],
      ],
      [
        [0, "m", "i", "Tónica"],
        [8, "maj", "bVI", "Romántico"],
        [3, "maj", "bIII", "Relativo"],
        [7, "7", "V7", "Tensión"],
      ],
      [
        [0, "maj", "I", "Tónica Mayor"],
        [7, "maj", "V", "Dominante"],
        [9, "m", "vi", "Sentimiento"],
        [5, "maj", "IV", "Subdominante"],
      ],
    ];
    const map = buildProgression(progs[variant], key);
    const notes = [];
    // Patrones reales de arpegio sincopado de requinto dominicano (cuerdas agudas)
    const arpSteps = [
      [0, 2, 3, 4, 6, 8, 10, 11, 12, 14], // A: Arpegio clásico bachatú
      [0, 1, 2, 4, 6, 7, 8, 10, 12, 13, 14], // B: Mambo / repique rápido
      [0, 3, 4, 6, 8, 10, 12, 14, 15], // C: Melódico con apoyatura
    ][variant];

    for (let b = 0; b < bars; b++) {
      const ch = map[b % map.length];
      const tones = chordTonesInRange(ch, 64, 84);
      const mid = Math.floor(tones.length / 2);
      const idxOrder =
        variant === 0
          ? [0, 1, 2, 3, 2, 1, 2, 3, 2, 1]
          : variant === 1
            ? [2, 3, 2, 1, 2, 3, 4, 3, 2, 3, 1]
            : [1, 2, 3, 2, 4, 3, 2, 1, 2];

      arpSteps.forEach((st, i) => {
        const ti = clamp(mid - 1 + idxOrder[i % idxOrder.length] - 1, 0, tones.length - 1);
        let p = tones[ti];
        // Bordadura / hammer-on típico de requinto en el segundo ataque del compás
        if (i === 1 && variant === 1) p = tones[ti] - 1;
        // Remate agudo en el compás 4
        if (b === bars - 1 && i >= arpSteps.length - 3) {
          p = tones[clamp(tones.length - 1 - (arpSteps.length - 1 - i), 0, tones.length - 1)];
        }
        const nextSt = arpSteps[i + 1] ?? 16;
        const dur = Math.min(2, Math.max(0.75, (nextSt - st) * 0.85));
        notes.push({
          p,
          s: b * 16 + st,
          d: dur,
          v: st % 4 === 0 ? 102 : 84,
        });
      });
    }
    const titles = [
      ["A · Requinto Clásico", "Arpegio tradicional sobre i–iv–V7–i."],
      ["B · Repique / Mambo", "Ataques rápidos con bordadura de púa en i–bVI–bIII–V7."],
      ["C · Bachata Romántica", "Tono mayor cálido (I–V–vi–IV) y fraseo cantable."],
    ][variant];
    return makeIdea(
      titles[0],
      titles[1],
      "Requinto RD · 132 BPM · Cuerda metálica aguda con arpegio sincopado.",
      notes,
      map,
      bars,
    );
  }

  function genRapPiano(key, bars, variant) {
    const progs = [
      [
        [0, "m9", "i9", "Tónica oscura"],
        [0, "m7", "i7", "Cliché descendente"],
        [8, "maj7", "bVImaj7", "Peso emocional"],
        [7, "7b9", "V7b9", "Tensión calle"],
      ],
      [
        [0, "m7", "i7", "Tónica"],
        [5, "m9", "iv9", "Nostalgia"],
        [8, "maj7", "bVImaj7", "Color"],
        [7, "7", "V7", "Vuelta"],
      ],
      [
        [0, "m9", "i9", "Tónica"],
        [10, "maj7", "bVIImaj7", "Paso"],
        [8, "maj7", "bVImaj7", "Caída"],
        [7, "7", "V7", "Resolución"],
      ],
    ];
    const map = buildProgression(progs[variant], key);
    const notes = [];
    for (let b = 0; b < bars; b++) {
      const ch = map[b % map.length];
      const rootBass = nearestTone(41, [pc(ch.root)], 36, 49);
      // Mano izquierda (bajo del piano con octava)
      notes.push({ p: rootBass, s: b * 16, d: 14, v: 86, role: "chord" });
      if (variant !== 2) {
        notes.push({ p: rootBass + 12, s: b * 16 + 0.25, d: 13.5, v: 72, role: "chord" });
      }
      // Mano derecha (acorde abierto con micro-arpegio humano)
      const right = chordTonesInRange(ch, 55, 72).slice(0, 4);
      right.forEach((p, idx) => {
        notes.push({
          p,
          s: b * 16 + idx * 0.25,
          d: variant === 1 ? 7.5 : 13.5,
          v: 78 - idx * 3,
          role: "chord",
        });
      });
      // Re-ataque rítmico estilo Boom Bap / Rap triste en el pulso 3 o 4
      if (variant === 1) {
        right.slice(1).forEach((p, idx) => {
          notes.push({
            p,
            s: b * 16 + 10 + idx * 0.2,
            d: 5.5,
            v: 74,
            role: "chord",
          });
        });
      }
      // Adorno melódico agudo característico de piano de rap
      const top = chordTonesInRange(ch, 70, 84);
      const melodySteps =
        variant === 0 ? [6, 10, 14] : variant === 1 ? [4, 7, 12, 14] : [8, 11, 14];
      melodySteps.forEach((st, i) => {
        const p = top[clamp((b + i) % top.length, 0, top.length - 1)];
        notes.push({ p, s: b * 16 + st, d: 2.2, v: 88, role: "lead" });
      });
    }
    const titles = [
      ["A · Piano Rap Triste", "Cliché menor oscuro con arpegio lento y adornos agudos."],
      ["B · Boom Bap Calle", "Acordes m7/m9 con re-ataque sincopado en el pulso 3."],
      ["C · Cadencia Andaluza Rap", "Caída clásica i–bVII–bVI–V7 con espacio para barras."],
    ][variant];
    return makeIdea(
      titles[0],
      titles[1],
      "Piano de Rap · 90 BPM · Mano izquierda grave + acordes abiertos y adornos.",
      notes,
      map,
      bars,
      "poly",
    );
  }

  function genDembowRiff(key, bars, variant) {
    const progs = [
      [
        [0, "m", "i", "Pedal RD"],
        [0, "m", "i", "Pedal RD"],
        [1, "maj", "bII", "Tensión Frigia"],
        [0, "m", "i", "Cierre"],
      ],
      [
        [0, "m", "i", "Bajo Mundo"],
        [0, "m", "i", "Bajo Mundo"],
        [0, "m", "i", "Bajo Mundo"],
        [10, "maj", "bVII", "Empuje"],
      ],
      [
        [0, "5", "i5", "Oscuro"],
        [0, "5", "i5", "Oscuro"],
        [8, "maj", "bVI", "Contraste"],
        [7, "5", "V5", "Giro"],
      ],
    ];
    const map = buildProgression(progs[variant], key);
    const scalePcs = MODES[variant === 0 ? "phrygian" : "minor"].iv.map((x) => pc(key + x));
    const patterns = [
      [
        [0, 0, 1.2],
        [3, 0, 1.2],
        [6, 1, 1.5],
        [10, 0, 1.2],
        [12, 0, 1.2],
      ],
      [
        [0, 0, 1],
        [3, 2, 1],
        [6, 0, 1.5],
        [11, 1, 1],
        [14, 0, 1.2],
      ],
      [
        [0, 0, 1.2],
        [2, 0, 1],
        [6, 4, 1.5],
        [10, 3, 1.2],
        [12, 0, 1.5],
      ],
    ];
    const pat = patterns[variant];
    const baseMidi = nearestTone(62, [pc(key)], 57, 69);
    const notes = [];
    for (let b = 0; b < bars; b++) {
      // Compás de respuesta deja más espacio para la voz
      const activePat = b % 2 === 1 ? pat.slice(0, 4) : pat;
      activePat.forEach(([st, deg, dur]) => {
        const target = baseMidi + (MODES[variant === 0 ? "phrygian" : "minor"].iv[deg % 7] || 0);
        const p = nearestTone(target, scalePcs, 55, 76);
        notes.push({ p, s: b * 16 + st, d: dur, v: st === 0 ? 108 : 94 });
      });
    }
    const titles = [
      ["A · Bajo Mundo / La 42", "Riff frigio corto (1–b2) con mucho espacio para chanteo."],
      ["B · Callejero 3+3+2", "Golpes secos sincronizados al palito del dembow RD."],
      ["C · Dembow Agresivo", "Salto a 5ª y respuesta corta de 2 compases."],
    ][variant];
    return makeIdea(
      titles[0],
      titles[1],
      "Dembow RD · 120 BPM · Célula corta repetitiva lista para bajo pisando los 4 kicks.",
      notes,
      map,
      bars,
    );
  }

  function genMamboBrass(key, bars, variant) {
    const progs = [
      [
        [0, "m", "i", "Tónica Mambo"],
        [10, "maj", "bVII", "Bajando"],
        [8, "maj", "bVI", "Empuje"],
        [7, "7", "V7", "Cierre"],
      ],
      [
        [0, "m", "i", "Tónica"],
        [0, "m", "i", "Vamp"],
        [5, "m", "iv", "Subdominante"],
        [7, "7", "V7", "Dominante"],
      ],
      [
        [0, "maj", "I", "Fiestero"],
        [5, "maj", "IV", "Sube"],
        [7, "7", "V7", "Mambo"],
        [0, "maj", "I", "Cierre"],
      ],
    ];
    const map = buildProgression(progs[variant], key);
    const steps = [
      [0, 3, 6, 10, 12, 14],
      [0, 2, 6, 8, 11, 14],
      [0, 3, 6, 8, 12, 15],
    ][variant];
    const notes = [];
    for (let b = 0; b < bars; b++) {
      const ch = map[b % map.length];
      const tones = chordTonesInRange(ch, 60, 77);
      steps.forEach((st, i) => {
        const p = tones[(i + b) % tones.length];
        notes.push({ p, s: b * 16 + st, d: 1.25, v: st % 4 === 0 ? 108 : 95 });
        // Doble voz de brass en acentos fuertes
        if (i === 0 || i === 2 || i === 4) {
          const p2 = tones[clamp(((i + b) % tones.length) + 1, 0, tones.length - 1)];
          if (p2 !== p) notes.push({ p: p2, s: b * 16 + st, d: 1.25, v: 88, role: "chord" });
        }
      });
    }
    const titles = [
      ["A · Mambo de Calle", "Brass staccato sincopado sobre cadencia andaluza."],
      ["B · Merengue Urbano", "Golpes de metal en vamp i–iv–V7 con respuesta."],
      ["C · Mambo Fiestero", "Tono mayor brillante con doble voz de trompetas."],
    ][variant];
    return makeIdea(
      titles[0],
      titles[1],
      "Mambo Urbano RD · 136 BPM · Metales sincopados con ataque rápido.",
      notes,
      map,
      bars,
      "poly",
    );
  }

  function genMontuno(key, bars, variant) {
    const progs = [
      [
        [0, "m", "i", "Tónica"],
        [10, "maj", "bVII", "Paso"],
        [8, "maj", "bVI", "Bajada"],
        [7, "7", "V7", "Dominante"],
      ],
      [
        [0, "m7", "i7", "Tónica"],
        [5, "m7", "iv7", "Subdominante"],
        [7, "7", "V7", "Dominante"],
        [0, "m7", "i7", "Vuelta"],
      ],
      [
        [0, "maj", "I", "Tónica"],
        [5, "maj", "IV", "Subdominante"],
        [7, "7", "V7", "Dominante"],
        [5, "maj", "IV", "Vuelta"],
      ],
    ];
    const map = buildProgression(progs[variant], key);
    const notes = [];
    // Tumbao de montuno: octava en el 1, tercera/quinta en contratiempos (2, 6, 10, 14)
    for (let b = 0; b < bars; b++) {
      const ch = map[b % map.length];
      const tones = chordTonesInRange(ch, 57, 74);
      const r = tones[0],
        t3 = tones[1] || r + 3,
        t5 = tones[2] || r + 7;
      // Golpe en octavas + respuesta de tríada
      notes.push({ p: r, s: b * 16, d: 1.5, v: 96, role: "chord" });
      notes.push({ p: r + 12, s: b * 16, d: 1.5, v: 92, role: "lead" });
      [2, 6, 10, 14].forEach((st, idx) => {
        notes.push({ p: t3, s: b * 16 + st, d: 1.5, v: 86, role: "chord" });
        notes.push({ p: t5, s: b * 16 + st, d: 1.5, v: 84, role: "lead" });
        if (idx === 1 && variant === 1) {
          notes.push({ p: r + 12, s: b * 16 + 8, d: 1.5, v: 90, role: "lead" });
        }
      });
    }
    const titles = [
      ["A · Montuno Andaluz", "Tumbao caribeño en octavas y terceras (i–bVII–bVI–V7)."],
      ["B · Salsa Urbana", "Patrón sincopado sobre i7–iv7–V7."],
      ["C · Montuno Mayor", "Brillante y bailable (I–IV–V7–IV)."],
    ][variant];
    return makeIdea(
      titles[0],
      titles[1],
      "Montuno de Piano · 98 BPM · Octavas y contratiempos caribeños.",
      notes,
      map,
      bars,
      "poly",
    );
  }

  function genGuitarUrbana(key, bars, variant) {
    const progs = [
      [
        [0, "m", "i", "Tónica"],
        [8, "maj", "bVI", "Melancólico"],
        [3, "maj", "bIII", "Abierto"],
        [10, "maj", "bVII", "Vuelta"],
      ],
      [
        [0, "m7", "i7", "Sad Trap"],
        [5, "m7", "iv7", "Nostalgia"],
        [8, "maj7", "bVImaj7", "Color"],
        [7, "7", "V7", "Tensión"],
      ],
      [
        [0, "m", "i", "Tónica"],
        [10, "maj", "bVII", "Descenso"],
        [8, "maj", "bVI", "Emoción"],
        [7, "maj", "V", "Resolución"],
      ],
    ];
    const map = buildProgression(progs[variant], key);
    const notes = [];
    for (let b = 0; b < bars; b++) {
      const ch = map[b % map.length];
      const bass = nearestTone(46, [pc(ch.root)], 40, 53);
      const strings = chordTonesInRange(ch, 55, 74).slice(0, 4);
      // Bordón grave de guitarra en 0 y 8
      notes.push({ p: bass, s: b * 16, d: 7.5, v: 90, role: "chord" });
      notes.push({ p: bass, s: b * 16 + 8, d: 7.5, v: 82, role: "chord" });
      // Arpegio fluido en corcheas
      const seq = variant === 0 ? [0, 1, 2, 3, 2, 1, 2, 3] : [0, 2, 1, 3, 2, 3, 1, 2];
      seq.forEach((idx, i) => {
        const p = strings[idx % strings.length];
        notes.push({ p, s: b * 16 + i * 2, d: 2.4, v: i % 2 === 0 ? 86 : 76, role: "lead" });
      });
    }
    const titles = [
      ["A · Guitarra Sad Trap", "Arpegio acústico con bordón grave sobre i–bVI–bIII–bVII."],
      ["B · Guitarra R&B / Urbana", "Cuerdas cálidas con 7mas y movimiento constante."],
      ["C · Guitarra Española / Andaluza", "Caída flamenca urbana i–bVII–bVI–V."],
    ][variant];
    return makeIdea(
      titles[0],
      titles[1],
      "Guitarra Urbana · 122 BPM · Bordón en graves + arpegio natural de cuerdas.",
      notes,
      map,
      bars,
      "poly",
    );
  }

  function genTrapDark(key, bars, variant) {
    const progs = [
      [
        [0, "m", "i", "Oscuro"],
        [8, "maj7", "bVImaj7", "Tensión b6"],
        [0, "m", "i", "Vuelta"],
        [7, "7b9", "V7b9", "Giro"],
      ],
      [
        [0, "m", "i", "Hipnótico"],
        [1, "maj7", "bIImaj7", "Frigio"],
        [0, "m", "i", "Hipnótico"],
        [8, "maj", "bVI", "Caída"],
      ],
      [
        [0, "m", "i", "Minimal"],
        [0, "m", "i", "Minimal"],
        [8, "maj", "bVI", "Sombra"],
        [7, "m", "v", "Oscuro"],
      ],
    ];
    const map = buildProgression(progs[variant], key);
    const scalePcs = MODES[variant === 1 ? "phrygian" : "harmonic"].iv.map((x) => pc(key + x));
    const notes = [];
    for (let b = 0; b < bars; b++) {
      const ch = map[b % map.length];
      const tones = chordTonesInRange(ch, 60, 79);
      const steps = variant === 0 ? [0, 3, 6, 8, 12] : variant === 1 ? [0, 4, 7, 10, 14] : [0, 6, 10, 14];
      steps.forEach((st, i) => {
        let p = tones[(i + b) % tones.length];
        // Tensión de semitono típica de Trap (b6->5 o b2->1)
        if (i === steps.length - 1) p = nearestTone(p + 1, scalePcs, 60, 81);
        notes.push({ p, s: b * 16 + st, d: variant === 2 ? 3.5 : 2.5, v: i === 0 ? 96 : 82 });
      });
    }
    const titles = [
      ["A · Campana Oscura Trap", "Arpegio hipnótico sobre i–bVI con tensión b6→5."],
      ["B · Trap Frigio Oscuro", "Semitono b2→1 con espacio para 808 Spinz."],
      ["C · Trap Minimalista", "Notas largas y espaciadas para dejar aire al beat."],
    ][variant];
    return makeIdea(
      titles[0],
      titles[1],
      "Trap Oscuro · 140 BPM · Semitonos oscuros y espacio amplio para 808.",
      notes,
      map,
      bars,
    );
  }

  function genDrillPiano(key, bars, variant) {
    const progs = [
      [
        [0, "m", "i", "Frío"],
        [0, "m", "i", "Tensión"],
        [8, "maj", "bVI", "Sombra"],
        [7, "7b9", "V7b9", "Amenaza"],
      ],
      [
        [0, "m", "i", "Drill RD"],
        [1, "maj", "bII", "Choque"],
        [0, "m", "i", "Drill RD"],
        [7, "5", "V5", "Cierre"],
      ],
      [
        [0, "m", "i", "Cuerdas"],
        [5, "m", "iv", "Dramático"],
        [8, "maj", "bVI", "Oscuro"],
        [7, "7", "V7", "Vuelta"],
      ],
    ];
    const map = buildProgression(progs[variant], key);
    const notes = [];
    for (let b = 0; b < bars; b++) {
      const ch = map[b % map.length];
      const lo = chordTonesInRange(ch, 48, 64);
      const hi = chordTonesInRange(ch, 60, 76);
      // Golpe grave dramático en el 1
      notes.push({ p: lo[0], s: b * 16, d: 6, v: 98, role: "chord" });
      if (lo[1]) notes.push({ p: lo[1], s: b * 16, d: 6, v: 84, role: "chord" });
      // Motivo frío sincopado de Drill
      [0, 3, 6, 10, 14].forEach((st, i) => {
        const p = hi[(i === 2 ? 0 : i) % hi.length];
        notes.push({ p, s: b * 16 + st, d: 2, v: st === 0 ? 96 : 82, role: "lead" });
      });
    }
    const titles = [
      ["A · Piano Frío Drill", "Acordes graves dramáticos + motivo oscuro sincopado."],
      ["B · Drill RD / NY", "Tensión frigia i–bII lista para 808 con slides."],
      ["C · Drill Cinematográfico", "Progresión menor oscura ideal con cuerdas y piano."],
    ][variant];
    return makeIdea(
      titles[0],
      titles[1],
      "Drill RD/NY · 142 BPM · Registro grave frío y síncopa tensa.",
      notes,
      map,
      bars,
      "poly",
    );
  }

  function genNeoSoul(key, bars, variant) {
    const progs = [
      [
        [0, "m9", "i9", "Tónica Neo-Soul"],
        [5, "7", "IV13", "Color Dórico"],
        [10, "maj7", "bVIImaj7", "Flotante"],
        [7, "7#9", "V7#9", "Jazz Turnaround"],
      ],
      [
        [2, "m9", "ii9", "Preparación"],
        [7, "7", "V13", "Dominante"],
        [0, "maj9", "Imaj9", "Reposo cálido"],
        [9, "m9", "vi9", "Suave"],
      ],
      [
        [0, "m9", "i9", "Trap Soul"],
        [8, "maj9", "bVImaj9", "Aterciopelado"],
        [5, "m9", "iv9", "Profundo"],
        [7, "7b9", "V7b9", "Resolución"],
      ],
    ];
    const map = buildProgression(progs[variant], key);
    const notes = [];
    for (let b = 0; b < bars; b++) {
      const ch = map[b % map.length];
      const tones = chordTonesInRange(ch, 50, 72).slice(0, 5);
      // Acorde suave con micro-strum de Rhodes
      tones.forEach((p, idx) => {
        notes.push({ p, s: b * 16 + idx * 0.35, d: 11.5, v: 78 - idx * 3, role: "chord" });
      });
      // Respuesta elegante en el compás
      const top = tones[tones.length - 1] + (variant === 0 ? 2 : 0);
      notes.push({ p: top, s: b * 16 + 12, d: 3.5, v: 76, role: "lead" });
    }
    const titles = [
      ["A · Neo-Soul Dórico", "Acordes m9 y maj7 con micro-strum de Rhodes."],
      ["B · R&B Jazz (ii–V–I)", "Progresión cálida y elegante con 9nas."],
      ["C · Trap Soul Nocturno", "Acordes m9 profundos y sensuales."],
    ][variant];
    return makeIdea(
      titles[0],
      titles[1],
      "Rhodes Neo-Soul / R&B · 120 BPM · Voicings ricos con 9nas y micro-strum.",
      notes,
      map,
      bars,
      "poly",
    );
  }

  function genReggaetonPluck(key, bars, variant) {
    const progs = [
      [
        [0, "m7", "i7", "Perreo"],
        [8, "maj7", "bVImaj7", "Melódico"],
        [3, "maj7", "bIIImaj7", "Brillo"],
        [10, "maj", "bVII", "Vuelta"],
      ],
      [
        [0, "m", "i", "Andaluza"],
        [10, "maj", "bVII", "Bajada"],
        [8, "maj", "bVI", "Tensión"],
        [7, "7", "V7", "Cierre"],
      ],
      [
        [0, "m7", "i7", "Moderno"],
        [5, "m7", "iv7", "Suave"],
        [10, "maj", "bVII", "Abierto"],
        [3, "maj", "bIII", "Resolución"],
      ],
    ];
    const map = buildProgression(progs[variant], key);
    const notes = [];
    const steps = [0, 3, 6, 8, 11, 14];
    for (let b = 0; b < bars; b++) {
      const ch = map[b % map.length];
      const tones = chordTonesInRange(ch, 60, 77);
      steps.forEach((st, i) => {
        const p = tones[(i + b) % tones.length];
        notes.push({ p, s: b * 16 + st, d: 2, v: st % 8 === 0 ? 96 : 84 });
      });
    }
    const titles = [
      ["A · Perreo Moderno", "Pluck en tresillo 3+3+2 sobre i–bVI–bIII–bVII."],
      ["B · Reguetón Clásico", "Cadencia andaluza bailable y pegadiza."],
      ["C · Reguetón Melódico", "Fraseo suave ideal para coro o intro."],
    ][variant];
    return makeIdea(
      titles[0],
      titles[1],
      "Reguetón · 94 BPM · Melodía cantable en tresillo 3+3+2.",
      notes,
      map,
      bars,
    );
  }

  // Helper para recetas basadas en VoicingCraft + progresiones reales
  function makeCraftedGen(progList, craftStyle, titles, theoryBase) {
    return (key, bars, variant) => {
      const map = buildProgression(progList[variant % progList.length], key);
      const t = titles[variant % titles.length];
      let notes;
      if (typeof VoicingCraft !== "undefined") {
        notes = VoicingCraft.craftIdea(variant, craftStyle, map, [], key * 13 + variant * 41).notes;
      } else {
        notes = map.flatMap((ch) =>
          ch.voicing.map((p) => ({ p, s: ch.s, d: ch.d - 0.5, v: 82, role: "chord" })),
        );
      }
      return makeIdea(t[0], t[1], theoryBase, notes, map, bars, "poly");
    };
  }

  const genStillDreWest = makeCraftedGen(
    [
      [[0, "m", "i", "West Coast"], [0, "m", "i", "Sostén"], [7, "m", "v", "Cambio 1 nota"], [7, "m", "v", "Cierre"]],
      [[0, "m", "i", "Tónica"], [10, "maj", "bVII", "Paso"], [8, "maj", "bVI", "Peso"], [7, "m", "v", "Vuelta"]],
      [[0, "m", "i", "Calle"], [5, "m", "iv", "Subdominante"], [7, "m", "v", "Tensión"], [0, "m", "i", "Cierre"]],
    ],
    "still_dre",
    [
      ["A · Still D.R.E. Clásico", "Tríadas en corcheas con voice-leading y octava grave larga."],
      ["B · West Coast Bounce", "Ostinato cerrado bajando por i–bVII–bVI–v."],
      ["C · G-Funk Piano", "Repetición seca con anticipación antes del compás."],
    ],
    "West Coast / Dr. Dre · 93 BPM · Ostinato de tríadas con conducción de voces.",
  );

  const genBoomBapJazz = makeCraftedGen(
    [
      [[2, "m9", "ii9", "Jazz"], [7, "7", "V13", "Dominante"], [0, "maj9", "Imaj9", "Tónica"], [9, "7#9", "VI7#9", "Turnaround"]],
      [[0, "m9", "i9", "Calle"], [5, "m9", "iv9", "Nostalgia"], [8, "maj7", "bVImaj7", "Color"], [7, "7b9", "V7b9", "Tensión"]],
      [[0, "m7", "i7", "MPC"], [10, "maj7", "bVIImaj7", "Suave"], [8, "maj7", "bVImaj7", "Caída"], [7, "7", "V7", "Cierre"]],
    ],
    "chopped",
    [
      ["A · Boom Bap Jazz (ii–V–I)", "Acordes 9nas cortados con silencios tipo MPC."],
      ["B · NY 90s Calle", "Chops menores oscuros con respuesta aguda."],
      ["C · Lo-Fi Boom Bap", "Comping relajado con aire para batería."],
    ],
    "Boom Bap / Jazz-Hop · 90 BPM · Acordes cortados con silencios reales.",
  );

  const genDancehallAfro = makeCraftedGen(
    [
      [[0, "m7", "i7", "Afro"], [10, "maj", "bVII", "Brillo"], [8, "maj7", "bVImaj7", "Cálido"], [7, "m7", "v7", "Groove"]],
      [[0, "maj", "I", "Tropical"], [7, "maj", "V", "Alegre"], [9, "m7", "vi7", "Melódico"], [5, "maj7", "IVmaj7", "Vuelta"]],
      [[0, "m", "i", "Dancehall"], [5, "m", "iv", "Riddim"], [0, "m", "i", "Vamp"], [10, "maj", "bVII", "Cierre"]],
    ],
    "big_stack",
    [
      ["A · Afrobeats Moderno", "Bloques rítmicos cálidos sobre i7–bVII–bVI–v7."],
      ["B · Afro Tropical Mayor", "Acordes alegres en 2–3 octavas con bajo conectado."],
      ["C · Dancehall Riddim", "Groove sincopado caribeño con empuje."],
    ],
    "Dancehall / Afrobeats · 106 BPM · Bloques sincopados tropicales.",
  );

  const genBolero = makeCraftedGen(
    [
      [[0, "m", "i", "Bolero"], [0, "m7", "i7", "Descenso"], [5, "m", "iv", "Sentimiento"], [7, "7", "V7", "Resolución"]],
      [[0, "maj7", "Imaj7", "Romántico"], [9, "m7", "vi7", "Dulce"], [2, "m7", "ii7", "Puente"], [7, "7", "V7", "Cierre"]],
      [[0, "m", "i", "Nostalgia"], [8, "maj7", "bVImaj7", "Color"], [2, "m7b5", "ii°", "Drama"], [7, "7b9", "V7b9", "Tensión"]],
    ],
    "ballad_flow",
    [
      ["A · Bolero Clásico", "Arpegio cálido con bordón sobre i–i7–iv–V7."],
      ["B · Bolero Mayor", "Progresión romántica Imaj7–vi7–ii7–V7."],
      ["C · Bolero Dramático", "Acordes menores profundos con tensión V7b9."],
    ],
    "Bolero / Guitarra Romántica · 86 BPM · Arpegio fluido con melodía cantable.",
  );

  const genPluggnb = makeCraftedGen(
    [
      [[0, "maj9", "Imaj9", "Brillante"], [9, "m9", "vi9", "Flotante"], [5, "maj9", "IVmaj9", "Dulce"], [7, "7", "V13", "Vuelta"]],
      [[5, "maj9", "IVmaj9", "Dreamy"], [4, "m7", "iii7", "Paso"], [2, "m9", "ii9", "Suave"], [0, "maj9", "Imaj9", "Reposo"]],
      [[0, "m9", "i9", "Plugg"], [8, "maj9", "bVImaj9", "Color"], [3, "maj9", "bIIImaj9", "Brillo"], [10, "maj7", "bVIImaj7", "Cierre"]],
    ],
    "plugg_sparkle",
    [
      ["A · PluggnB Dreamy", "Acordes maj9 flotantes con brillos agudos."],
      ["B · PluggnB Melódico", "Descenso IVmaj9–iii7–ii9–Imaj9 brillante."],
      ["C · Plugg Nocturno", "Menor 9 con arpegios rápidos en octava alta."],
    ],
    "PluggnB · 134 BPM · Acordes maj9/m9 + chispas rápidas agudas.",
  );

  const genPhonk = makeCraftedGen(
    [
      [[0, "m", "i", "Phonk"], [0, "m", "i", "Vamp"], [1, "maj", "bII", "Oscuro"], [0, "m", "i", "Cierre"]],
      [[0, "m", "i", "Drift"], [8, "maj", "bVI", "Tensión"], [7, "m", "v", "Pesado"], [1, "maj", "bII", "Choque"]],
      [[0, "5", "i5", "Memphis"], [0, "5", "i5", "Hipnótico"], [5, "m", "iv", "Caída"], [7, "7b9", "V7b9", "Giro"]],
    ],
    "ostinato_dark",
    [
      ["A · Drift Phonk", "Ostinato hipnótico frigio sobre bajos graves."],
      ["B · Memphis Oscuro", "Célula repetitiva agresiva i–bVI–v–bII."],
      ["C · Phonk Minimal", "Quintas oscuras con respuesta cinematográfica."],
    ],
    "Phonk · 130 BPM · Ostinato oscuro hipnótico con octavas graves.",
  );

  const genLofiChill = makeCraftedGen(
    [
      [[0, "maj7", "Imaj7", "Chill"], [9, "m9", "vi9", "Nostalgia"], [2, "m9", "ii9", "Cálido"], [7, "7", "V13", "Vuelta"]],
      [[5, "maj7", "IVmaj7", "Lluvia"], [4, "m7", "iii7", "Suave"], [2, "m9", "ii9", "Reposo"], [0, "maj9", "Imaj9", "Hogar"]],
      [[0, "m9", "i9", "Noche"], [8, "maj9", "bVImaj9", "Tarde"], [5, "m9", "iv9", "Calma"], [7, "7", "V7", "Cierre"]],
    ],
    "lush_chain",
    [
      ["A · Lo-Fi Café", "Acordes maj7/m9 largos con pasos suaves y adornos."],
      ["B · Lo-Fi Lluvia", "Caída IVmaj7–iii7–ii9–Imaj9 relajada."],
      ["C · Lo-Fi Nocturno", "Acordes m9 encadenados con anticipación."],
    ],
    "Lo-Fi Chill · 78 BPM · Acordes largos nostálgicos con pasos suaves.",
  );

  const genGospelSoul = makeCraftedGen(
    [
      [[5, "maj7", "IVmaj7", "Gospel"], [4, "m7", "iii7", "Paso"], [2, "m9", "ii9", "Cálido"], [0, "maj9", "Imaj9", "Gloria"]],
      [[0, "maj9", "Imaj9", "Soul"], [9, "7#9", "VI7#9", "Tensión"], [2, "m9", "ii9", "Movimiento"], [7, "7", "V13", "Resolución"]],
      [[0, "m9", "i9", "Iglesia"], [5, "7", "IV13", "Dórico"], [8, "maj9", "bVImaj9", "Emoción"], [7, "7#9", "V7#9", "Cierre"]],
    ],
    "gospel_walk",
    [
      ["A · Gospel Clásico", "Acordes extendidos con bajo caminante IV–iii–ii–I."],
      ["B · Soul Turnaround", "Progresión I–VI7–ii9–V13 con pasos cromáticos."],
      ["C · Gospel Menor", "Voicings ricos con 9nas y 13nas expresivas."],
    ],
    "Gospel / Soul · 88 BPM · Acordes extendidos con pasos de bajo.",
  );

  const genTrapSoul = makeCraftedGen(
    [
      [[8, "maj9", "bVImaj9", "Nocturno"], [10, "maj7", "bVIImaj7", "Flotante"], [0, "m9", "i9", "Tónica"], [7, "m9", "v9", "Suave"]],
      [[0, "m9", "i9", "Sensual"], [5, "m9", "iv9", "Profundo"], [8, "maj9", "bVImaj9", "Color"], [7, "7b9", "V7b9", "Giro"]],
      [[0, "m9", "i9", "Lento"], [3, "maj9", "bIIImaj9", "Luz"], [8, "maj7", "bVImaj7", "Sombra"], [10, "maj", "bVII", "Vuelta"]],
    ],
    "lush_chain",
    [
      ["A · Trap Soul Nocturno", "Acordes m9/maj9 sostenidos con adornos finos."],
      ["B · R&B Oscuro", "Encadenado sensual i9–iv9–bVImaj9–V7b9."],
      ["C · Late Night Vibe", "Acordes flotantes con anticipación de compás."],
    ],
    "Trap Soul · 116 BPM · Acordes nocturnos encadenados.",
  );

  const genCinematic = makeCraftedGen(
    [
      [[0, "m", "i", "Épico"], [8, "maj", "bVI", "Grandeza"], [3, "maj", "bIII", "Horizonte"], [7, "maj", "V", "Clímax"]],
      [[0, "m", "i", "Tensión"], [5, "m", "iv", "Drama"], [8, "maj7", "bVImaj7", "Emoción"], [7, "7b9", "V7b9", "Suspenso"]],
      [[0, "m", "i", "Cine"], [10, "maj", "bVII", "Avance"], [5, "m", "iv", "Peso"], [0, "m", "i", "Final"]],
    ],
    "ostinato_dark",
    [
      ["A · Épico / Trailer", "Ostinato dramático con octavas graves en i–bVI–bIII–V."],
      ["B · Cine Oscuro", "Cuerdas tensas con clímax en V7b9."],
      ["C · Banda Sonora", "Pulso constante cinematográfico."],
    ],
    "Cinematográfico · 110 BPM · Cuerdas épicas y bajos profundos.",
  );

  const genHouseClub = makeCraftedGen(
    [
      [[0, "m7", "i7", "House"], [10, "maj", "bVII", "Subida"], [8, "maj7", "bVImaj7", "Club"], [10, "maj", "bVII", "Giro"]],
      [[0, "m9", "i9", "Deep House"], [5, "m7", "iv7", "Groove"], [8, "maj7", "bVImaj7", "Brillo"], [7, "m7", "v7", "Vuelta"]],
      [[9, "m7", "vi7", "Vocal House"], [5, "maj7", "IVmaj7", "Energía"], [0, "maj", "I", "Euforia"], [7, "maj", "V", "Drop"]],
    ],
    "house_piano",
    [
      ["A · Piano House 90s", "Tríadas brillantes con ritmo clásico de club."],
      ["B · Deep House", "Acordes m7/m9 bailables con groove constante."],
      ["C · Vocal House", "Progresión eufórica lista para drop."],
    ],
    "House / Club · 124 BPM · Piano rítmico bailable.",
  );

  const genAmapiano = makeCraftedGen(
    [
      [[0, "m9", "i9", "Amapiano"], [10, "maj7", "bVIImaj7", "Profundo"], [8, "maj9", "bVImaj9", "Groove"], [7, "m7", "v7", "Vuelta"]],
      [[0, "m9", "i9", "Log"], [5, "m9", "iv9", "Suave"], [0, "m9", "i9", "Hipnótico"], [10, "maj7", "bVIImaj7", "Cierre"]],
      [[2, "m9", "ii9", "Private School"], [7, "7", "V13", "Jazz"], [0, "maj9", "Imaj9", "Cálido"], [9, "m9", "vi9", "Sutil"]],
    ],
    "lush_chain",
    [
      ["A · Amapiano Profundo", "Acordes m9 suaves con pasos de transición."],
      ["B · Amapiano Hipnótico", "Vamp de teclas con espacio para log drum."],
      ["C · Private School Piano", "Color jazz-house sudafricano con 9nas."],
    ],
    "Amapiano · 113 BPM · Teclas profundas con 9nas y espacio para log drum.",
  );

  const genSynthwave = makeCraftedGen(
    [
      [[0, "m", "i", "80s"], [8, "maj", "bVI", "Neon"], [3, "maj", "bIII", "Retro"], [10, "maj", "bVII", "Drive"]],
      [[0, "m", "i", "Synth"], [5, "m", "iv", "Nostalgia"], [8, "maj", "bVI", "Brillo"], [7, "maj", "V", "Clímax"]],
      [[5, "maj7", "IVmaj7", "Sunset"], [7, "maj", "V", "Luz"], [9, "m", "vi", "Emoción"], [0, "maj", "I", "Final"]],
    ],
    "arp_long",
    [
      ["A · Neon Drive 80s", "Arpegio analógico en graves + melodía larga arriba."],
      ["B · Dark Synthwave", "Progresión ochentera oscura i–iv–bVI–V."],
      ["C · Retro Sunset", "Acordes cálidos nostálgicos con arpegio continuo."],
    ],
    "Synthwave 80s · 118 BPM · Arpegio retro + notas largas arriba.",
  );

  const genBaladaPop = makeCraftedGen(
    [
      [[0, "maj", "I", "Pop"], [7, "maj", "V", "Abierto"], [9, "m", "vi", "Emoción"], [5, "maj", "IV", "Coro"]],
      [[9, "m", "vi", "Balada"], [5, "maj", "IV", "Creciente"], [0, "maj", "I", "Luz"], [7, "maj", "V", "Vuelta"]],
      [[0, "m", "i", "Sentida"], [8, "maj", "bVI", "Profunda"], [3, "maj", "bIII", "Alivio"], [10, "maj", "bVII", "Final"]],
    ],
    "ballad_flow",
    [
      ["A · Balada Pop (I–V–vi–IV)", "Piano fluido 1–5–8–10 con melodía cantable."],
      ["B · Balada Emotiva", "Empieza en menor relativo (vi–IV–I–V)."],
      ["C · Balada Oscura", "Tono menor intenso con arpegio continuo."],
    ],
    "Balada Pop · 76 BPM · Arpegio abierto de piano + melodía cantable.",
  );

  // ===== 5 ESTILOS DE PRODUCTORES DOMINICANOS (Chael, Leo RD, Nico Clínico, KM Polanco, JMX) =====
  const genChaelStyle = makeCraftedGen(
    [
      [[0, "m", "i", "Chael Club"], [0, "m", "i", "Empuje"], [1, "maj", "bII", "Detroit/Frigio"], [7, "5", "V5", "Corte"]],
      [[0, "m", "i", "Dembow Global"], [8, "maj", "bVI", "Subida"], [7, "7", "V7", "Mambo"], [0, "m", "i", "Drop"]],
      [[0, "5", "i5", "Car Audio"], [10, "maj", "bVII", "Rebote"], [8, "maj", "bVI", "Peso"], [7, "5", "V5", "Giro"]],
    ],
    "big_stack",
    [
      ["A · Chael Club / 42", "Bloques agresivos de dembow + fusión Detroit/trap listos para 808 pesado."],
      ["B · Chael Mambo-Dembow", "Base sólida de merengue urbano con metales y cortes de discoteca."],
      ["C · Chael Car Audio", "Golpes sincopados en 2–3 octavas diseñados para reventar bajos."],
    ],
    "Estilo Chael Produciendo · 120 BPM · Dembow global + trap/Detroit y pegada de discoteca.",
  );

  const genLeoRdStyle = makeCraftedGen(
    [
      [[0, "m", "i", "Leo RD"], [8, "maj", "bVI", "Hook Viral"], [3, "maj", "bIII", "Brillo"], [10, "maj", "bVII", "Empuje"]],
      [[0, "m", "i", "Norte RD"], [10, "maj", "bVII", "Movimiento"], [8, "maj", "bVI", "Gancho"], [7, "7", "V7", "Cierre"]],
      [[0, "m7", "i7", "Nueva Escuela"], [5, "m", "iv", "Melódico"], [8, "maj", "bVI", "Color"], [7, "5", "V5", "Vuelta"]],
    ],
    "house_piano",
    [
      ["A · Leo RD Hook Viral", "Sintetizador enérgico y pegadizo sobre i–bVI–bIII–bVII."],
      ["B · Dembow del Norte", "Fraseo bailable con energía constante y bajo profundo."],
      ["C · Leo RD Nueva Escuela", "Acordes rítmicos brillantes listos para voz comercial."],
    ],
    "Estilo Leo RD · 120 BPM · Melodías virales enérgicas y bajos profundos.",
  );

  const genNicoClinicoStyle = makeCraftedGen(
    [
      [[0, "m9", "i9", "Estructura"], [8, "maj7", "bVImaj7", "Pop Urbano"], [3, "maj7", "bIIImaj7", "Luz"], [7, "7", "V7", "Resolución"]],
      [[0, "m7", "i7", "Clásico RD"], [5, "m9", "iv9", "Sentimiento"], [10, "maj7", "bVIImaj7", "Puente"], [3, "maj7", "bIIImaj7", "Cierre"]],
      [[0, "maj9", "Imaj9", "Comercial"], [7, "maj", "V", "Abierto"], [9, "m9", "vi9", "Melódico"], [5, "maj7", "IVmaj7", "Coro"]],
    ],
    "lush_chain",
    [
      ["A · Nico Clínico Urbano", "Progresión construida con acordes largos, pasos y acabado pop-urbano."],
      ["B · Nico Rap Melódico", "Armonía cuidada con 9nas y adornos finos al estilo clásico RD."],
      ["C · Nico Comercial Mayor", "Estructura limpia y radial (I–V–vi–IV) con voicings ricos."],
    ],
    "Estilo Nico Clínico · 100 BPM · Producción estructurada, armonía cuidada y acabado profesional.",
  );

  const genKmPolancoStyle = makeCraftedGen(
    [
      [[0, "m", "i", "Barrio"], [0, "m", "i", "Crudo"], [1, "maj", "bII", "Tensión"], [0, "m", "i", "Cierre"]],
      [[0, "5", "i5", "Herrera/Capotillo"], [0, "5", "i5", "Pesado"], [8, "maj", "bVI", "Caída"], [7, "5", "V5", "Empuje"]],
      [[0, "m", "i", "Calle RD"], [10, "maj", "bVII", "Perreo"], [1, "maj", "bII", "Oscuro"], [0, "m", "i", "Vuelta"]],
    ],
    "chopped",
    [
      ["A · KM Polanco Barrio", "Acordes secos y crudos con silencios pesados para chanteo callejero."],
      ["B · KM Perreo Pesado", "Quintas oscuras cortadas con pegada underground de calle."],
      ["C · KM Calle Frigia", "Tensión cruda i–bVII–bII–i con aire real para batería y bajo."],
    ],
    "Estilo KM Polanco · 118 BPM · Sonido crudo de barrio, pegada pesada y espacio vocal.",
  );

  const genJmxStyle = makeCraftedGen(
    [
      [[0, "m9", "i9", "Dimenzion X"], [5, "m9", "iv9", "Alma Rap"], [8, "maj7", "bVImaj7", "Consciente"], [7, "7b9", "V7b9", "Cierre"]],
      [[0, "m7", "i7", "Rap 2000s RD"], [0, "m7", "i7", "Cliché"], [8, "maj7", "bVImaj7", "Peso"], [7, "7", "V7", "Vuelta"]],
      [[2, "m9", "ii9", "Jazz Rap RD"], [7, "7", "V13", "Dominante"], [0, "maj9", "Imaj9", "Reposo"], [9, "m9", "vi9", "Nostalgia"]],
    ],
    "gospel_walk",
    [
      ["A · JMX Dimenzion X", "Piano/teclas con alma de hip-hop dominicano y pasos de bajo."],
      ["B · JMX Rap Consciente", "Acordes profundos m7/maj7 ideales para barras clásicas RD."],
      ["C · JMX Jazz-Rap RD", "Voicings cálidos ii9–V13–Imaj9 con toque orgánico."],
    ],
    "Estilo JMX (Dimenzion X) · 90 BPM · Hip-Hop dominicano clásico con alma y acordes profundos.",
  );

  // 4. Catálogo maestro de 29 piezas organizadas por categoría
  const CATEGORIES = [
    ["all", "Todas (29)"],
    ["prods", "🏆 Productores RD (5)"],
    ["rd", "🇩🇴 RD / Caribe"],
    ["urban", "🔥 Rap / Trap / Drill"],
    ["rnb", "🎷 R&B / Soul / Lo-Fi"],
    ["world", "🌍 Pop / Club / Cine"],
  ];

  const catalog = [
    // 🏆 Productores RD
    { id: "prod_chael", cat: "prods", icon: "🔥", label: "Estilo Chael", short: "Dembow global + Detroit", bpm: 120, mode: "phrygian", voice: "brass", genre: "dembow", acc: ["bass", "drums"], gen: genChaelStyle },
    { id: "prod_leord", cat: "prods", icon: "⚡", label: "Estilo Leo RD", short: "Dembow viral + synth", bpm: 120, mode: "minor", voice: "pluck", genre: "dembow", acc: ["bass", "drums"], gen: genLeoRdStyle },
    { id: "prod_nico", cat: "prods", icon: "🎹", label: "Estilo Nico Clínico", short: "Urbano estructurado", bpm: 100, mode: "minor", voice: "piano", genre: "reggaeton", acc: ["bass", "keys"], gen: genNicoClinicoStyle },
    { id: "prod_km", cat: "prods", icon: "💀", label: "Estilo KM Polanco", short: "Calle crudo / barrio", bpm: 118, mode: "phrygian", voice: "pluck", genre: "dembow", acc: ["bass", "drums"], gen: genKmPolancoStyle },
    { id: "prod_jmx", cat: "prods", icon: "🎤", label: "Estilo JMX", short: "Hip-Hop RD Dimenzion X", bpm: 90, mode: "minor", voice: "piano", genre: "boombap", acc: ["bass", "drums"], gen: genJmxStyle },
    // 🇩🇴 RD / Caribe
    { id: "requinto_bachata", cat: "rd", icon: "🎸", label: "Requinto de Bachata", short: "Arpegio metálico RD", bpm: 132, mode: "harmonic", voice: "requinto", genre: "dembow", acc: ["bass", "guitar"], gen: genRequinto },
    { id: "riff_dembow", cat: "rd", icon: "🇩🇴", label: "Riff Dembow RD", short: "Bajo Mundo / 42", bpm: 120, mode: "phrygian", voice: "pluck", genre: "dembow", acc: ["bass", "drums"], gen: genDembowRiff },
    { id: "mambo_brass", cat: "rd", icon: "🎺", label: "Mambo Urbano Brass", short: "Metales de calle RD", bpm: 136, mode: "minor", voice: "brass", genre: "dembow", acc: ["bass", "drums"], gen: genMamboBrass },
    { id: "montuno_piano", cat: "rd", icon: "🎹", label: "Montuno Caribeño", short: "Piano salsa / tumbao", bpm: 98, mode: "minor", voice: "piano", genre: "reggaeton", acc: ["bass"], gen: genMontuno },
    { id: "reggaeton_pluck", cat: "rd", icon: "🌴", label: "Reguetón / Perreo", short: "Pluck tresillo 3+3+2", bpm: 94, mode: "minor", voice: "pluck", genre: "reggaeton", acc: ["bass", "keys", "drums"], gen: genReggaetonPluck },
    { id: "dancehall_afro", cat: "rd", icon: "🥥", label: "Dancehall / Afrobeats", short: "Bloques tropicales", bpm: 106, mode: "minor", voice: "pluck", genre: "afro", acc: ["bass", "guitar", "drums"], gen: genDancehallAfro },
    { id: "bolero_guitar", cat: "rd", icon: "🌹", label: "Bolero / Romántica", short: "Guitarra cálida RD", bpm: 86, mode: "harmonic", voice: "guitar", genre: "reggaeton", acc: ["bass"], gen: genBolero },

    // 🔥 Rap / Trap / Drill
    { id: "piano_rap", cat: "urban", icon: "🎹", label: "Piano de Rap Triste", short: "Acordes calle + adornos", bpm: 90, mode: "minor", voice: "piano", genre: "rap", acc: ["bass", "drums"], gen: genRapPiano },
    { id: "still_dre_west", cat: "urban", icon: "🔥", label: "Still D.R.E. / West Coast", short: "Ostinato voice-leading", bpm: 93, mode: "minor", voice: "piano", genre: "boombap", acc: ["bass", "drums"], gen: genStillDreWest },
    { id: "boombap_jazz", cat: "urban", icon: "🎤", label: "Boom Bap / Jazz-Hop", short: "Acordes cortados MPC", bpm: 90, mode: "dorian", voice: "keys", genre: "boombap", acc: ["bass", "drums"], gen: genBoomBapJazz },
    { id: "trap_dark", cat: "urban", icon: "🦇", label: "Melodía Trap Oscuro", short: "Campana + semitonos", bpm: 140, mode: "harmonic", voice: "bell", genre: "trap", acc: ["bass", "pad", "drums"], gen: genTrapDark },
    { id: "drill_piano", cat: "urban", icon: "🥶", label: "Piano / Strings Drill", short: "Frío y dramático", bpm: 142, mode: "hungarian", voice: "strings", genre: "drill", acc: ["bass", "drums"], gen: genDrillPiano },
    { id: "guitar_urbana", cat: "urban", icon: "🎸", label: "Guitarra Sad Trap", short: "Acústica / corrido", bpm: 122, mode: "minor", voice: "guitar", genre: "trap", acc: ["bass", "pad"], gen: genGuitarUrbana },
    { id: "pluggnb_dream", cat: "urban", icon: "💎", label: "PluggnB Melódico", short: "Maj9 + brillos agudos", bpm: 134, mode: "major", voice: "bell", genre: "pluggnb", acc: ["bass", "pad"], gen: genPluggnb },
    { id: "phonk_dark", cat: "urban", icon: "💀", label: "Phonk / Memphis", short: "Ostinato oscuro", bpm: 130, mode: "phrygian", voice: "bell", genre: "phonk", acc: ["bass", "drums"], gen: genPhonk },

    // 🎷 R&B / Soul / Lo-Fi
    { id: "neosoul_rhodes", cat: "rnb", icon: "🎷", label: "Rhodes Neo-Soul", short: "Acordes 9nas suaves", bpm: 120, mode: "dorian", voice: "keys", genre: "trapsoul", acc: ["sub", "pad"], gen: genNeoSoul },
    { id: "lofi_chill", cat: "rnb", icon: "☕", label: "Piano Lo-Fi Chill", short: "Maj7/m9 nostálgicos", bpm: 78, mode: "major", voice: "piano", genre: "boombap", acc: ["sub"], gen: genLofiChill },
    { id: "gospel_soul", cat: "rnb", icon: "⛪", label: "Acordes Gospel / Soul", short: "Pasos cromáticos ricos", bpm: 88, mode: "major", voice: "keys", genre: "trapsoul", acc: ["bass", "pad"], gen: genGospelSoul },
    { id: "trapsoul_night", cat: "rnb", icon: "🌙", label: "Trap Soul Nocturno", short: "Acordes largos + pasos", bpm: 116, mode: "minor", voice: "keys", genre: "trapsoul", acc: ["sub", "pad"], gen: genTrapSoul },

    // 🌍 Pop / Club / Cine
    { id: "cinematic_str", cat: "world", icon: "🎬", label: "Cuerdas Cinematográficas", short: "Épico / banda sonora", bpm: 110, mode: "minor", voice: "strings", genre: "drill", acc: ["sub", "pad"], gen: genCinematic },
    { id: "house_club", cat: "world", icon: "🪩", label: "Piano House / Club", short: "Acordes bailables 124", bpm: 124, mode: "minor", voice: "piano", genre: "afro", acc: ["bass", "drums"], gen: genHouseClub },
    { id: "amapiano_keys", cat: "world", icon: "🎹", label: "Amapiano Keys", short: "Teclas profundas 9nas", bpm: 113, mode: "dorian", voice: "keys", genre: "amapiano", acc: ["sub", "pad"], gen: genAmapiano },
    { id: "synthwave_80s", cat: "world", icon: "✨", label: "Synthwave / Retro 80s", short: "Arpegio + notas largas", bpm: 118, mode: "minor", voice: "lead", genre: "trap", acc: ["bass", "pad"], gen: genSynthwave },
    { id: "balada_pop", cat: "world", icon: "🎶", label: "Balada Pop Piano", short: "Emocional 1–5–8–10", bpm: 76, mode: "major", voice: "piano", genre: "trapsoul", acc: ["strings"], gen: genBaladaPop },
  ];

  function addVoiceOptions() {
    const sel = el("voice");
    if (!sel) return;
    const extras = [
      ["requinto", "Requinto Bachata (cuerda metálica)"],
      ["guitar", "Guitarra acústica / nylon"],
      ["brass", "Brass / Mambo urbano"],
      ["strings", "Cuerdas oscuras (Drill/Trap)"],
    ];
    for (const [val, text] of extras) {
      if (!Array.from(sel.options).some((o) => o.value === val)) {
        sel.add(new Option(text, val));
      }
    }
  }

  const recipeTakes = Object.create(null);

  function varyIdeaByTake(idea, take) {
    if (!take) return idea;
    const shiftOct = take % 3 === 2 ? 12 : 0;
    const notes = idea.notes.map((n, i) => {
      const bar = Math.floor(n.s / 16);
      const local = n.s % 16;
      const ch = idea.map[bar % idea.map.length] || idea.map[0];
      const pcs = [...new Set(ch.voicing.map((x) => pc(x)))];
      let p = n.p;
      let s = n.s;
      if (n.role !== "chord") {
        // En tomas sucesivas varía altura dentro del acorde y sutilmente la síncopa
        const delta = ((i + take) % 2 === 0 ? 1 : -1) * (take % 2 === 1 ? 3 : 5);
        p = nearestTone(clamp(n.p + delta + (i % 4 === 0 ? shiftOct : 0), 50, 88), pcs, 48, 88);
        if (local > 0 && local < 14 && (i + take) % 3 === 0) {
          s = bar * 16 + clamp(local + (take % 2 === 0 ? 1 : -1), 0, 15);
        }
      }
      return { ...n, p, s: +s.toFixed(2) };
    });
    return {
      ...idea,
      name: `${idea.name} · Toma #${take + 1}`,
      notes,
    };
  }

  function run(recipeId) {
    const rec = catalog.find((r) => r.id === recipeId);
    if (!rec) return null;
    stop();
    const take = recipeTakes[recipeId] || 0;
    recipeTakes[recipeId] = take + 1;
    const bars = clamp(S.seedBars || 4, 2, 8);
    S.bpm = rec.bpm;
    S.mode = rec.mode;
    S.voice = rec.voice;
    if (el("genre") && Array.from(el("genre").options).some((o) => o.value === rec.genre)) {
      S.genre = rec.genre;
    }
    syncSettings();
    updateDelayTime();

    const ideas = [0, 1, 2].map((v) => {
      const raw = rec.gen(S.key, bars, (v + take) % 3);
      return varyIdeaByTake(raw, take);
    });
    S.ideas = ideas;
    S.chords = clone(ideas[0].map);
    history();
    S.notes = clone(ideas[0].notes).map((n) => ({ ...n, id: id() }));
    S.bars = clamp(Math.max(bars, phraseBars(S.notes)), 2, 32);
    S.name = `${rec.icon} ${rec.label}`;
    if (typeof AccEngine !== "undefined") {
      for (const k in ACC.enabled) if (ACC.enabled[k]) AccEngine.nextTake(k);
    }
    rebuildAccLayers();
    showBank(`${rec.icon} ${rec.label} (A / B / C${take ? " · Toma #" + (take + 1) : ""})`);
    refresh(true);
    setStatus(`${rec.label} aplicado al lienzo en ${NAMES[S.key]} · ${rec.bpm} BPM. También puedes probar B o C en el banco.`);
    return rec;
  }

  function init() {
    addVoiceOptions();
  }

  return { catalog, CATEGORIES, playVoice, run, init };
})();
