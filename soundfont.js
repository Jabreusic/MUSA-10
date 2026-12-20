"use strict";
const SoundFont = (() => {
  function parse(buffer) {
    const view = new DataView(buffer),
      u16 = (i) => view.getUint16(i, true),
      i16 = (i) => view.getInt16(i, true),
      u32 = (i) => view.getUint32(i, true),
      u8 = (i) => view.getUint8(i);
    const str = (i, n) =>
      String.fromCharCode(...new Uint8Array(buffer, i, n))
        .split("\0")[0]
        .trim();
    const fail = () => {
      throw Error("Banco SF2 incompleto o incompatible");
    };
    if (buffer.byteLength < 12 || str(0, 4) !== "RIFF" || str(8, 4) !== "sfbk")
      fail();
    const chunks = {};
    function scan(start, end, depth) {
      for (let i = start; i + 8 <= end; ) {
        const id = str(i, 4),
          size = u32(i + 4),
          pos = i + 8;
        if (pos + size > end) fail();
        if (id === "LIST" && depth === 0) scan(pos + 4, pos + size, 1);
        else chunks[id] = { pos, size };
        i = pos + size + (size % 2);
      }
    }
    if (8 + u32(4) > buffer.byteLength) fail();
    scan(12, 8 + u32(4), 0);
    const pcm = chunks.smpl;
    if (!pcm || !pcm.size || str(pcm.pos, 4) === "OggS") fail();
    const lengths = {
      phdr: 38,
      pbag: 4,
      pgen: 4,
      inst: 22,
      ibag: 4,
      igen: 4,
      shdr: 46,
    };
    for (const k in lengths)
      if (!chunks[k] || chunks[k].size % lengths[k]) fail();
    const count = (k) => chunks[k].size / lengths[k];
    function pos(k, i) {
      if (i < 0 || i >= count(k)) fail();
      return chunks[k].pos + lengths[k] * i;
    }
    function zones(k, index) {
      const prefix = k === "inst" ? "i" : "p",
        offset = k === "inst" ? 20 : 24,
        bag = prefix + "bag",
        gen = prefix + "gen",
        target = k === "inst" ? 53 : 41;
      const result = [];
      let global = {};
      for (
        let b = u16(pos(k, index) + offset);
        b < u16(pos(k, index + 1) + offset);
        b++
      ) {
        const g = {};
        for (let j = u16(pos(bag, b)); j < u16(pos(bag, b + 1)); j++) {
          const ptr = pos(gen, j),
            id = u16(ptr);
          g[id] = [41, 43, 44, 53].includes(id) ? u16(ptr + 2) : i16(ptr + 2);
        }
        if (target in g) result.push({ ...global, ...g });
        else global = g;
      }
      return result;
    }
    const programs = [],
      cache = new Map();
    for (let p = 0; p < count("phdr") - 1; p++) {
      const h = pos("phdr", p),
        regions = [];
      for (const a of zones("phdr", p)) {
        if (!cache.has(a[41])) cache.set(a[41], zones("inst", a[41]));
        for (const b of cache.get(a[41])) {
          const ptr = pos("shdr", b[53]),
            sum = (id, def = 0) => (a[id] || 0) + (b[id] ?? def);
          const low = (id) => Math.max((a[id] || 0) & 255, (b[id] || 0) & 255);
          const high = (id) =>
            Math.min((a[id] ?? 32512) >> 8, (b[id] ?? 32512) >> 8);
          const start = u32(ptr + 20) + sum(0) + 32768 * sum(4),
            end = u32(ptr + 24) + sum(1) + 32768 * sum(12);
          const loopA = u32(ptr + 28) + sum(2) + 32768 * sum(45) - start,
            loopB = u32(ptr + 32) + sum(3) + 32768 * sum(50) - start;
          const rate = u32(ptr + 36),
            root = b[58] >= 0 ? b[58] : u8(ptr + 40),
            type = u16(ptr + 44);
          if (
            low(43) > high(43) ||
            low(44) > high(44) ||
            start < 0 ||
            end <= start ||
            end * 2 > pcm.size ||
            !rate ||
            type & 32768
          )
            continue;
          const secs = (id, def) =>
            Math.max(0.002, Math.min(8, 2 ** (sum(id, def) / 1200)));
          regions.push({
            start,
            end,
            rate,
            loopA,
            loopB,
            loop:
              !!(b[54] & 1) &&
              loopA >= 0 &&
              loopB <= end - start &&
              loopB > loopA,
            lo: low(43),
            hi: high(43),
            vl: low(44),
            vh: high(44),
            root: root > 127 ? 60 : root,
            unpitched: root === 255,
            scale: sum(56, 100),
            cents: sum(51) * 100 + sum(52) + view.getInt8(ptr + 41),
            pan: Math.max(-1, Math.min(1, sum(17) / 500)),
            gain: Math.min(2, 10 ** (-sum(48) / 200)),
            attack: secs(34, -12000),
            decay: secs(36, -12000),
            sustain: Math.min(1, 10 ** (-sum(37) / 200)),
            release: secs(38, -12000),
          });
        }
      }
      if (regions.length)
        programs.push({
          name: str(h, 20) || "Programa " + u16(h + 20),
          number: u16(h + 20),
          bank: u16(h + 22),
          regions,
        });
    }
    if (!programs.length) fail();
    const buffers = new Map();
    function sample(ctx, r) {
      const key = [r.start, r.end, r.rate].join("/");
      if (buffers.has(key)) return buffers.get(key);
      const data = ctx.createBuffer(
        1,
        r.end - r.start,
        Math.max(8000, Math.min(96000, r.rate)),
      );
      const channel = data.getChannelData(0);
      for (let j = 0; j < channel.length; j++)
        channel[j] = i16(pcm.pos + 2 * (r.start + j)) / 32768;
      buffers.set(key, data);
      return data;
    }
    return { programs, sample };
  }
  function preview(program) {
    const z =
      program.regions.find(
        (r) => r.lo <= 60 && r.hi >= 60 && r.vl <= 94 && r.vh >= 94,
      ) ||
      program.regions.find((r) => r.vh >= 70) ||
      program.regions[0];
    return {
      p: Math.min(z.hi, Math.max(z.lo, 60)),
      v: Math.min(z.vh, Math.max(z.vl, 94)),
    };
  }
  function play(
    ctx,
    destination,
    patch,
    p,
    v,
    time,
    d,
    level = 1,
    track = null,
    slideFrom = null,
  ) {
    const { program, bank } = patch;
    const matches = program.regions.filter(
      (z) => p >= z.lo && p <= z.hi && v >= z.vl && v <= z.vh,
    );
    if (!matches.length) return false;
    for (const z of matches) {
      const src = ctx.createBufferSource(),
        env = ctx.createGain(),
        pan = ctx.createStereoPanner();
      src.buffer = bank.sample(ctx, z);
      const pitch = (k) =>
        Math.min(
          128,
          (2 **
            (((k - z.root) * z.scale + z.cents + (patch.adjust?.get(z) || 0)) /
              1200) *
            z.rate) /
            src.buffer.sampleRate,
        );
      src.playbackRate.setValueAtTime(pitch(slideFrom ?? p), time);
      if (slideFrom != null)
        src.playbackRate.exponentialRampToValueAtTime(
          pitch(p),
          time + Math.min(0.075, d * 0.35),
        );
      if (z.loop) {
        src.loop = true;
        src.loopStart = z.loopA / src.buffer.sampleRate;
        src.loopEnd = z.loopB / src.buffer.sampleRate;
      }
      const amp = (level * z.gain * (v / 127)) / Math.sqrt(matches.length);
      const end = time + d,
        peak = time + Math.min(d * 0.6, z.attack),
        release = Math.max(0.025, Math.min(1, z.release));
      env.gain.setValueAtTime(0, time);
      env.gain.linearRampToValueAtTime(amp, peak);
      env.gain.linearRampToValueAtTime(
        amp * z.sustain,
        Math.min(end, peak + z.decay),
      );
      env.gain.setValueAtTime(amp * z.sustain, end);
      env.gain.linearRampToValueAtTime(0, end + release);
      pan.pan.value = z.pan;
      src.connect(env);
      env.connect(pan);
      pan.connect(destination);
      if (track) track(src);
      src.start(time);
      src.stop(end + release + 0.005);
    }
    return true;
  }
  return { parse, preview, play };
})();
if (typeof module !== "undefined") module.exports = SoundFont;
