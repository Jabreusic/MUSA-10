"use strict";
const assert = require("node:assert/strict"),
  I = require("./intonation"),
  SF = require("./soundfont");
function close(a, b, tolerance = 1e-9) {
  assert(Math.abs(a - b) < tolerance, a + " vs " + b);
}
close(I.hz(69), 440);
close(I.hz(60), 261.6255653005986);
for (let n = 0; n < 128; n++) {
  if (n < 127) close(I.hz(n + 1) / I.hz(n), 2 ** (1 / 12));
  if (n < 116) close(I.hz(n + 12) / I.hz(n), 2);
}
const noop = () => {},
  param = { setValueAtTime: noop, linearRampToValueAtTime: noop };
let playbackRate;
const ctx = {
  createGain: () => ({ gain: param, connect: noop }),
  createStereoPanner: () => ({ pan: {}, connect: noop }),
  createBufferSource: () => ({
    connect: noop,
    start: noop,
    stop: noop,
    playbackRate: { setValueAtTime: (r) => (playbackRate = r) },
  }),
};
let tests = 0;
for (const root of [33, 48, 60, 69, 78]) {
  for (const error of [-23, 0, 17, 49]) {
    const z = {
      rate: 44100,
      cents: -7,
      scale: 100,
      root,
      lo: 0,
      hi: 127,
      vl: 1,
      vh: 127,
    };
    const f = I.hz(root) * 2 ** ((error - z.cents) / 1200);
    const data = Float32Array.from(
      { length: z.rate },
      (_, i) => 0.6 * Math.sin((2 * Math.PI * i * f) / z.rate),
    );
    const patch = {
      program: { regions: [z] },
      bank: {
        sample: () => ({ sampleRate: 44100, getChannelData: () => data }),
      },
    };
    const check = I.check(ctx, patch);
    patch.adjust = check.adjust;
    if (error === 49) {
      assert.equal(check.results[0].status, "revisar-raíz");
      assert.equal(check.adjust.get(z), 0);
      continue;
    }
    close(check.adjust.get(z), -error, 0.4);
    for (const step of [-12, -1, 0, 1, 7, 12]) {
      SF.play(ctx, null, patch, root + step, 96, 0, 1);
      close(1200 * Math.log2((f * playbackRate) / I.hz(root + step)), 0, 0.4);
      tests++;
    }
  }
}
console.log({ notes: 128, transpositions: tests });
