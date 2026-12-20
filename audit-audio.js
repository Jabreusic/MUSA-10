"use strict";
const { chromium } = require("playwright"),
  fs = require("fs"),
  path = require("path"),
  assert = require("assert/strict");
const before = process.argv.includes("--before");
async function main() {
  const browser = await chromium.launch({ channel: "chrome", headless: true });
  try {
    const page = await browser.newPage();
    await page.goto(
      require("url").pathToFileURL(
        path.resolve(
          (before ? "respaldo/pre-auditoria/" : "MUSA HTML/") + "MUSA.html",
        ),
      ).href,
    );
    const results = await page.evaluate(async () => {
      const voicesToTest = [
        "piano",
        "keys",
        "bell",
        "pluck",
        "lead",
        "flute",
        "808",
        "padLayer",
        "counterLayer",
      ];
      const rate = 24000,
        rows = [];
      for (const voice of voicesToTest) {
        const bass = voice === "808",
          notes = bass ? [33, 34, 38, 45] : [57, 60, 69, 70, 81];
        audio = null;
        active808 = null;
        _nb = null;
        window.AudioContext = function () {
          return new OfflineAudioContext(1, rate * notes.length, rate);
        };
        FX.delay = 0;
        FX.reverb = 0;
        audioInit();
        reverbSend.gain.cancelScheduledValues(0);
        reverbSend.gain.value = 0;
        delaySend.gain.cancelScheduledValues(0);
        delaySend.gain.value = 0;
        S.voice = voice;
        for (const [i, n] of notes.entries()) {
          if (bass || voice.endsWith("Layer"))
            accTone(
              n,
              i,
              0.86,
              96,
              bass ? "bass" : voice.replace("Layer", ""),
              0.75,
            );
          else tone(n, i, 0.86, 96);
        }
        const audioData = (await audio.startRendering()).getChannelData(0);
        for (const [i, n] of notes.entries()) {
          const hz = 440 * 2 ** ((n - 69) / 12);
          const measure = (a, b) => {
            const start = Math.round(rate * (i + a)),
              end = Math.round(rate * (i + b)),
              mid = (end + start) / 2;
            let max = -1,
              best;
            // Barrido de frecuencia alrededor de la fundamental y detección de batidos.
            for (let cents = -60; cents <= 60; cents++) {
              const step = (2 * Math.PI * hz * 2 ** (cents / 1200)) / rate;
              let x = 0,
                y = 0;
              for (let j = start; j < end; j += 2) {
                const weight =
                    1 + Math.cos(((j - mid) * 2 * Math.PI) / (end - start)),
                  v = weight * audioData[j];
                x += Math.sin(step * j) * v;
                y += Math.cos(step * j) * v;
              }
              const energy = x * x + y * y;
              if (energy > max) {
                best = cents;
                max = energy;
              }
            }
            return { cents: best, signal: Math.sqrt(max) / (end - start) };
          };
          const steady = measure(0.18, 0.78),
            early = measure(0.045, 0.28);
          rows.push({
            voice,
            n,
            hz,
            measured: hz * 2 ** (steady.cents / 1200),
            ...steady,
            early: early.cents,
          });
        }
      }
      return rows;
    });
    fs.writeFileSync(
      "audit-audio-" + (before ? "before" : "safe") + ".json",
      JSON.stringify(results, null, 2),
    );
    for (const name of new Set(results.map((x) => x.voice))) {
      const list = results.filter((x) => x.voice === name);
      console.log(
        name,
        "cents",
        list.map((x) => x.cents),
        "ataque",
        list.map((x) => x.early),
      );
    }
    if (!before)
      assert(
        results.every((x) => Math.abs(x.cents) <= 3 && x.signal > 0.00001),
      );
  } finally {
    await browser.close();
  }
}
main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
