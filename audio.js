"use strict";
const AudioEngine = (() => {
  const seconds = (tick, bpm) => (tick * 60) / (480 * bpm);
  function schedule(ctx, tracks, bpm, start) {
    const master = ctx.createGain();
    master.gain.value = 0.55 / Math.sqrt(tracks.length || 1);
    master.connect(ctx.destination);
    const events = [];
    for (const track of tracks) {
      const bass = [38, 39].includes(track.prog),
        pad = [48, 89, 94].includes(track.prog);
      // Espectros cortos para dejar espacio a la voz principal.
      const harmonics = pad
        ? [0, 1, 0.34, 0.19, 0.085, 0.055, 0.03]
        : track.prog === 4
          ? [0, 1, 0.16, 0.08, 0.02, 0.035]
          : track.prog === 14
            ? [0, 1, 0, 0.08, 0.22, 0, 0, 0.05]
            : null;
      const wave =
        harmonics &&
        ctx.createPeriodicWave(
          new Float32Array(harmonics.length),
          new Float32Array(harmonics),
        );
      let previous;
      for (const n of track.notes) {
        const t = start + seconds(n.t, bpm),
          d = seconds(n.d, bpm),
          end = t + d;
        if (
          track.soundFont &&
          SoundFont.play(
            ctx,
            master,
            track.soundFont,
            n.p,
            n.v,
            t,
            d,
            0.8,
            null,
            previous?.slide && n.t - previous.t - previous.d < 240 ? previous.p : null,
          )
        ) {
          events.push({ track: track.name, t, end, p: n.p, v: n.v });
          previous = n;
          continue;
        }
        const osc = ctx.createOscillator(),
          env = ctx.createGain();
        const hz = (p) => 440 * 2 ** ((p - 69) / 12);
        if (wave) osc.setPeriodicWave(wave);
        else osc.type = bass ? "sine" : "triangle";
        osc.frequency.setValueAtTime(hz(n.p), t);
        if (bass && previous?.slide && n.t - previous.t - previous.d < 240) {
          osc.frequency.setValueAtTime(hz(previous.p), t);
          osc.frequency.exponentialRampToValueAtTime(
            hz(n.p),
            t + Math.min(0.075, d * 0.35),
          );
        }
        const peak =
          (n.v / 127) *
          (bass ? 0.68 : pad ? 0.095 : track.prog === 80 ? 0.65 : 0.24);
        env.gain.setValueAtTime(0, t);
        env.gain.linearRampToValueAtTime(
          peak,
          t + Math.min(d * 0.2, pad ? 0.14 : 0.008),
        );
        env.gain.exponentialRampToValueAtTime(
          peak * (bass || pad ? 0.8 : 0.36),
          end - Math.min(0.06, d * 0.3),
        );
        env.gain.linearRampToValueAtTime(0, end);
        osc.connect(env);
        env.connect(master);
        osc.start(t);
        osc.stop(end);
        events.push({ track: track.name, t, end, p: n.p, v: n.v });
        previous = n;
      }
    }
    return { events, master };
  }
  async function wav(tracks, bpm) {
    const rate = 24000,
      duration = seconds(
        Math.max(...tracks.flatMap((t) => t.notes.map((n) => n.t + n.d))),
        bpm,
      );
    const ctx = new OfflineAudioContext(
      1,
      Math.ceil(duration * rate) + 1,
      rate,
    );
    const { events } = schedule(ctx, tracks, bpm, 0);
    const samples = (await ctx.startRendering()).getChannelData(0);
    const buffer = new ArrayBuffer(44 + samples.length * 2),
      view = new DataView(buffer);
    const put = (at, s) =>
      [...s].forEach((c, i) => view.setUint8(at + i, c.charCodeAt(0)));
    const u32 = (at, n) => view.setUint32(at, n, true),
      u16 = (at, n) => view.setUint16(at, n, true);
    put(0, "RIFF");
    u32(4, buffer.byteLength - 8);
    put(8, "WAVEfmt ");
    u32(16, 16);
    u16(20, 1);
    u16(22, 1);
    u32(24, rate);
    u32(28, rate * 2);
    u16(32, 2);
    u16(34, 16);
    put(36, "data");
    u32(40, samples.length * 2);
    let max = 1;
    for (const s of samples) max = Math.max(max, Math.abs(s));
    samples.forEach((s, i) =>
      view.setInt16(44 + i * 2, Math.round((s / max) * 32760), true),
    );
    return { buffer, events };
  }
  return { seconds, schedule, wav };
})();
