"use strict";
const { chromium } = require("playwright"),
  assert = require("node:assert/strict"),
  fs = require("node:fs"),
  path = require("node:path");
async function main() {
  const browser = await chromium.launch({ channel: "chrome", headless: true });
  try {
    const page = await browser.newPage();
    const errors = [];
    page.on("pageerror", (err) => {
      console.error(err);
      errors.push(err.message);
    });
    await page.goto(
      require("node:url").pathToFileURL(path.resolve("MUSA HTML/MUSA.html"))
        .href,
    );
    page.setDefaultTimeout(14000);
    await page.click("#sfPanel summary");
    await page.evaluate(() =>
      el("sfFolder").addEventListener(
        "change",
        (e) =>
          (window.testFiles = Array.from(e.target.files).filter((f) =>
            /\.sf2$/i.test(f.name),
          )),
        true,
      ),
    );
    await page
      .locator("#sfFolder")
      .setInputFiles(path.resolve("INSTRUMENTS/Biblioteca MUSA"));
    await page.waitForFunction(() =>
      el("sfStatus").textContent.includes("901 sonidos"),
    );
    await page.fill("#sfSearch", "korg triton");
    await page.click("#sfListen");
    await page.waitForFunction(() =>
      el("sfStatus").textContent.includes("Korg"),
    );
    await page.click("#sfAssign");
    await page.waitForFunction(() => !!SFPlayer.patch("lead"));
    await page.click("#apply0");
    await page.click("#playMain");
    await page.waitForFunction(() => S.playing?.source === "main");
    await page.click("#stopAll");
    const result = await page.evaluate(async () => {
      const result = {
        banks: 0,
        programs: 0,
        audible: 0,
        quiet: [],
        perBank: {},
      };
      for (const file of window.testFiles) {
        const bank = SoundFont.parse(await file.arrayBuffer());
        let audible = 0;
        for (const program of bank.programs) {
          const ctx = new OfflineAudioContext(1, 4800, 16000),
            { p, v } = SoundFont.preview(program);
          if (
            !SoundFont.play(
              ctx,
              ctx.destination,
              { bank, program },
              p,
              v,
              0,
              0.27,
            )
          )
            throw Error("Sin zona " + file.name);
          const data = (await ctx.startRendering()).getChannelData(0);
          const peak = data.reduce((max, x) => Math.max(max, Math.abs(x)), 0);
          if (peak > 1 / 32768) {
            result.audible++;
            audible++;
          } else
            result.quiet.push({
              file: file.name,
              sound: program.name,
              p,
              v,
              peak,
            });
          result.programs++;
        }
        result.perBank[file.name] = [audible, bank.programs.length];
        result.banks++;
      }
      return result;
    });
    const render = () =>
      page.evaluate(async () => {
        const { buffer } = await AudioEngine.wav(
          [
            {
              name: "test",
              prog: 80,
              soundFont: SFPlayer.patch("lead"),
              notes: [{ t: 0, p: 60, v: 94, d: 480 }],
            },
          ],
          120,
        );
        return new Int16Array(buffer, 44).reduce((s, x) => s + Math.abs(x), 0);
      });
    const withSF = await render();
    await page.reload();
    await page.click("#sfPanel summary");
    await page
      .locator("#sfFolder")
      .setInputFiles(path.resolve("INSTRUMENTS/Biblioteca MUSA"));
    await page.waitForFunction(() => !!SFPlayer.patch("lead"));
    assert.equal(await render(), withSF);
    await page.click("#sfClear");
    const internal = await render();
    assert(withSF > 0 && withSF !== internal);
    assert.equal(result.banks, 44);
    assert.equal(result.programs, 901);
    assert.deepEqual(errors, []);
    fs.writeFileSync(
      "sf2-results.json",
      JSON.stringify({ ...result, withSF, internal, errors }, null, 2),
    );
    console.log(
      result.banks,
      result.programs,
      result.audible,
      result.quiet.slice(0, 4),
    );
  } finally {
    await browser.close();
  }
}
main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
