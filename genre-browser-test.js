"use strict";
const { chromium } = require("playwright"),
  fs = require("node:fs"),
  assert = require("node:assert/strict");
const { pathToFileURL } = require("node:url");
async function main() {
  const browser = await chromium.launch({ channel: "chrome", headless: true });
  try {
    const page = await browser.newPage({
      viewport: { width: 1440, height: 900 },
    });
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.goto(
      pathToFileURL(require("path").resolve("MUSA HTML/MUSA.html")).href,
    );
    page.setDefaultTimeout(8000);
    await page.selectOption("#key", "2");
    await page.selectOption("#scale", "minor");
    await page.fill("#bpm", "110");
    await page.locator("#bpm").blur();
    const profiles = await page.evaluate(() =>
      Object.keys(GENRE_INTELLIGENCE_ENGINE.profiles),
    );
    for (const genre of profiles) {
      await page.selectOption("#genre", genre);
      assert(
        await page.evaluate(
          (id) =>
            S.ideas.length === 3 &&
            S.ideas.every(
              (x) =>
                x.project.o.identity.mix[0].id === id &&
                x.project.o.key === 2 &&
                x.project.o.scaleId === "minor" &&
                x.project.o.bpm === 110,
            ),
          genre,
        ),
        genre,
      );
    }
    await page.selectOption("#genre", "dembow");
    await page.click("#fusion > summary");
    await page.selectOption("#genre2", "dancehall");
    await page.selectOption("#genre3", "modern");
    await page.locator("#weight1").fill("60");
    await page.locator("#weight2").fill("30");
    await page.locator("#weight3").fill("10");
    for (const [k, v] of Object.entries({
      Lead: "trap",
      Chords: "trapsoul",
      Bass: "dancehall",
      Counter: "drill",
    }))
      await page.selectOption("#role" + k, v);
    await page.fill("#mixName", "Ejemplo");
    await page.click("#saveMix");
    await page.click("#loadMix");
    await page.click("#audition0");
    await page.waitForFunction(() => S.playing?.source === "idea0");
    await page.click("#stopAll");
    await page.click("#apply0");
    const cfg = await page.evaluate(() => Composer.project().o.identity);
    assert.deepEqual(
      cfg.mix.map((a) => a.weight),
      [0.6, 0.3, 0.1],
    );
    assert.equal(cfg.roles.lead, "trap");
    await page.click("#personal summary");
    await page.click("#likeSong");
    await page.click("#rejectSong");
    const before = await page.evaluate(() => JSON.stringify(S.notes));
    await page
      .locator("#personalMidi")
      .setInputFiles(require("path").resolve("demo-proyecto.mid"));
    await page.waitForFunction(() =>
      el("personalInfo").textContent.includes("Último MIDI"),
    );
    assert.equal(await page.evaluate(() => JSON.stringify(S.notes)), before);
    await page.reload();
    assert.equal(
      await page.evaluate(
        () => Composer.project().o.identity.memory.liked.count,
      ),
      2,
    );
    assert.equal(
      await page.evaluate(
        () => Composer.project().o.identity.memory.rejected.count,
      ),
      1,
    );
    await page.click("#personal summary");
    await page.click("#favoriteMix");
    assert.equal(await page.inputValue("#roleBass"), "dancehall");
    assert.equal(await page.inputValue("#genre"), "dembow");
    await page.click("#fusion > summary");
    await page.click("#fusion details summary");
    await page.click("#copyCells");
    await page.fill("#customName", "Patrón de prueba");
    await page.fill("#customRhythm", "0 4 9 / 1 6 12");
    await page.fill("#customSteps", "0 2 -2 / 0 3 -3");
    await page.click("#addGenre");
    await page.reload();
    assert(
      await page.evaluate(
        () =>
          GENRE_INTELLIGENCE_ENGINE.profiles[S.genre].genre ===
          "Patrón de prueba",
      ),
    );
    const report = await page.evaluate(async () => {
      const ids = ["dembow", "reggaeton", "trap", "drill"];
      const tracks = [
        { name: "Voz", prog: 80, notes: [] },
        { name: "Bajo", prog: 38, notes: [] },
        { name: "Teclas", prog: 4, notes: [] },
      ];
      const samples = [];
      for (const [i, id] of ids.entries()) {
        const p = MUSA.compose({
          seed: 417,
          key: 2,
          scaleId: "minor",
          bpm: 110,
          bars: 4,
          acc: ["808", "keys", "counter"],
          identity: { mix: [{ id, weight: 1 }] },
          tries: 8,
        });
        const r = p.render();
        const offset = 4320 * i;
        [r.lead, r.acc["808"].B, r.acc.keys.B].forEach((line, j) => {
          for (const n of line)
            if (n.t < 3840)
              tracks[j].notes.push({
                ...n,
                t: n.t + offset,
                d: Math.min(n.d, 3840 - n.t),
              });
        });
        samples.push({ id, start: offset / 880 });
      }
      const { buffer } = await AudioEngine.wav(tracks, 110);
      const bytes = new Uint8Array(buffer);
      let b64 = "";
      for (let i = 0; i < bytes.length; i += 12000)
        b64 += btoa(String.fromCharCode(...bytes.slice(i, i + 12000)));
      return { samples, b64 };
    });
    const audio = Buffer.from(report.b64, "base64");
    fs.writeFileSync("Comparativa-MUSA10.wav", audio);
    assert.deepEqual(errors, []);
    const result = {
      profiles: profiles.length,
      config: cfg.mix,
      roles: cfg.roles,
      learned: 2,
      rejected: 1,
      errors,
      samples: report.samples,
      bytes: audio.length,
    };
    console.log(result);
    fs.writeFileSync(
      "genre-browser-results.json",
      JSON.stringify(result, null, 2),
    );
  } finally {
    await browser.close();
  }
}
main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
