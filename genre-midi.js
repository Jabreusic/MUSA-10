"use strict";
// Importación estadística. No cambia el lienzo ni almacena el archivo.
const GenreMidi = (() => {
  function decode(bytes) {
    const b = new Uint8Array(bytes);
    let i = 0,
      end = b.length;
    function byte() {
      if (i >= end) throw Error("MIDI incompleto");
      return b[i++];
    }
    const u16 = () => byte() * 256 + byte(),
      u32 = () => u16() * 65536 + u16();
    function vlq() {
      let n = 0;
      for (let j = 0; j < 4; j++) {
        const v = byte();
        n = n * 128 + (v & 127);
        if (v < 128) return n;
      }
      throw Error("Evento MIDI inválido");
    }
    if (u32() !== 0x4d546864) throw Error("Se esperaba un archivo .mid");
    const len = u32(),
      fmt = u16(),
      tracks = u16(),
      ppq = u16();
    if (len < 6 || fmt > 1 || !ppq || ppq > 32767)
      throw Error("Usa MIDI 0 o 1 con división PPQ.");
    i = 8 + len;
    const notes = [],
      open = new Map();
    let ts = [4, 4];
    for (let tr = 0; tr < tracks; tr++) {
      end = b.length;
      if (u32() !== 0x4d54726b) throw Error("Pista MIDI inválida");
      const size = u32();
      end = i + size;
      if (end > b.length) throw Error("Pista truncada");
      let t = 0,
        run = 0;
      open.clear();
      while (i < end) {
        t += vlq();
        let s = byte();
        if (s < 128) {
          i--;
          s = run;
        }
        if (s === 255) {
          const type = byte(),
            count = vlq();
          if (type === 88 && count >= 2 && b[i] && b[i + 1] < 6)
            ts = [b[i], 2 ** b[i + 1]];
          i += count;
        } else if (s === 240 || s === 247) {
          const count = vlq();
          i += count;
        } else {
          if (s < 128 || s >= 240) throw Error("Evento MIDI desconocido");
          run = s;
          const op = s >> 4,
            ch = s & 15,
            p = byte(),
            v = op === 12 || op === 13 ? 0 : byte(),
            k = ch * 128 + p;
          if (ch === 9) continue;
          if (op === 9 && v) open.set(k, { t, p, v, track: tr * 16 + ch });
          else if ((op === 8 || op === 9) && open.has(k)) {
            const n = open.get(k);
            open.delete(k);
            if (t > n.t)
              notes.push({
                ...n,
                t: Math.round((n.t * 480) / ppq),
                d: Math.max(1, Math.round(((t - n.t) * 480) / ppq)),
              });
          }
        }
        if (i > end) throw Error("Longitud de evento MIDI inválida");
      }
    }
    if (!notes.length) throw Error("El MIDI no contiene notas tonales.");
    return { ts, notes: notes.sort((a, b) => a.t - b.t || b.p - a.p) };
  }
  function analyze(bytes) {
    const G =
      typeof module === "undefined"
        ? GENRE_INTELLIGENCE_ENGINE
        : require("./genre-engine.js");
    const M = typeof module === "undefined" ? MUSA : require("./musa-core.js");
    const { ts, notes } = decode(bytes),
      barT = (ts[0] * 1920) / ts[1],
      pulse = 1920 / ts[1];
    const groups = new Map(),
      frames = new Map();
    for (const n of notes) {
      if (!groups.has(n.track)) groups.set(n.track, []);
      groups.get(n.track).push(n);
      const slot = Math.round(n.t / 30);
      if (!frames.has(slot)) frames.set(slot, []);
      frames.get(slot).push(n);
    }
    const mean = (a) => a.reduce((s, n) => s + n.p, 0) / a.length;
    const sorted = [...groups.values()].sort((a, b) => mean(b) - mean(a));
    const lead = sorted[0].filter((n, i, a) => !i || n.t !== a[i - 1].t);
    const bass =
      sorted.length > 1 && mean(sorted.at(-1)) < 55 ? sorted.at(-1) : [];
    const H = [];
    for (const frame of frames.values()) {
      const pcs = new Set(frame.map((n) => n.p % 12));
      if (pcs.size < 3) continue;
      let best = null;
      for (const root of pcs)
        for (const q of Object.keys(M.QUAL)) {
          const chord = M.mk(root, q),
            tones = M.chordPcs(chord);
          if (
            tones.length >= 3 &&
            tones.every((p) => pcs.has(p)) &&
            (!best || tones.length > best.size)
          )
            best = { chord, size: tones.length };
        }
      if (best) H.push(best);
    }
    const last = lead.at(-1),
      bars = Math.max(1, Math.ceil((last.t + last.d) / barT));
    if (bars > 4096)
      throw Error("Selecciona un fragmento de hasta 4096 compases.");
    const f = G.features({ lead, H, o: { barT, pulse, bars } }, bass);
    if (!H.length) {
      delete f.chords;
      delete f.complexity;
    }
    if (!bass.length) {
      delete f.bass;
      delete f.bassSteps;
      delete f.movement;
      delete f.independence;
    }
    return { f, notes: notes.length, chords: H.length, bass: bass.length };
  }
  return { decode, analyze };
})();
if (typeof module !== "undefined") module.exports = GenreMidi;
