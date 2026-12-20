const { chromium } = require("playwright");
const fs = require("node:fs"),
  path = require("node:path"),
  { pathToFileURL } = require("node:url");
const assert = require("node:assert/strict");
const url = (name) => pathToFileURL(path.resolve(name)).href;
async function test() {
  const browser = await chromium.launch({ channel: "chrome", headless: true });
  const errors = [];
  try {
    const results = [];
    for (const original of [true, false]) {
      const page = await browser.newPage({
        viewport: { width: 1440, height: 920 },
      });
      page.setDefaultTimeout(5500);
      page.on("pageerror", (e) => {
        errors.push(e.message);
        console.error(e);
      });
      await page.goto(
        url(original ? "respaldo/MUSA.html" : "MUSA HTML/MUSA.html"),
      );
      const f = page.mainFrame();
      await f.waitForSelector("#apply2");
      if (!original) {
        await page.screenshot({ path: "MUSA10-preview.png" });
        await page.selectOption("#engine", "genre");
      }
      const state = await f.evaluate(async () => {
        const ok = (v, msg) => {
          if (!v) throw Error(msg);
        };
        const checks = [];
        for (const genre of Object.keys(GENRES)) {
          el("genre").value = genre;
          el("genre").dispatchEvent(new Event("change"));
          ok(
            S.ideas.length === 3 && S.ideas.every((i) => i.notes.length > 0),
            genre,
          );
          checks.push(genre);
        }
        applyIdea(2);
        ok(S.notes.length, "idea C");
        const before = JSON.stringify(S.notes);
        undo();
        redo();
        ok(JSON.stringify(S.notes) === before, "undo/redo");
        saveIdea();
        ok(S.saved.length && el("loadSaved0"), "guardar");
        el("loadSaved0").click();
        el("varyPitch").click();
        ok(S.ideas.length, "variación");
        el("continueIdea").click();
        ok(S.ideas.length, "continuación");
        el("repeatMotif").click();
        ok(S.ideas.length, "motivo");
        el("quantizeMelody").click();
        el("accV_bass_2").click();
        ok(ACC.variants.bass === 2, "variante bajo");
        const bytes = midiBytes();
        ok(parseMidi(bytes.buffer).notes.length, "relectura MIDI");
        const count = S.notes.length;
        await play(S.notes, "main", S.bars, [], true);
        stop();
        return {
          genres: checks,
          notes: count,
          saved: S.saved.length,
          controls: document.querySelectorAll("button,input,select").length,
        };
      });
      await f
        .locator("#midiInput")
        .setInputFiles(path.resolve("demo-proyecto.mid"));
      await f.waitForFunction(() => S.name === "demo-proyecto");
      if (!original) {
        state.advanced = await page.evaluate(async () => {
          const ok = (v, m) => {
            if (!v) throw Error(m);
          };
          const click = async (id) => {
            await el(id).onclick();
            if (el("proMsg").textContent && id !== "analyze")
              throw Error(el("proMsg").textContent);
          };
          el("engine").value = "cycle";
          newSeeds();
          ok(S.ideas.length === 3 && S.ideas[0].project, "motor");
          applyIdea(0);
          const before = JSON.stringify(S.notes);
          await click("analyze");
          ok(S.ideas.length === 3, "análisis");
          await click("tryStyle");
          ok(S.ideas[0].project, "laboratorio");
          ok(JSON.stringify(S.notes) === before, "original");
          await click("lockRegion");
          await click("regenRegion");
          const locked = S.notes.filter((n) => n.locked);
          ok(
            locked.length &&
              locked.every((n) =>
                S.ideas[0].notes.some(
                  (x) => x.locked && x.s === n.s && x.p === n.p,
                ),
              ),
            "locks",
          );
          await click("lockRegion");
          for (const key of Object.keys(Studio.actions)) {
            el("action").value = key;
            await click("tryAction");
            ok(S.ideas[0].project, "acción " + key);
          }
          const report = [];
          for (const meter of ["4/4", "3/4", "6/8", "5/4", "7/8"]) {
            el("meter").value = meter;
            el("engine").value = "auto";
            newSeeds();
            applyIdea(1);
            const tracks = selectedAccTracks(),
              ns = makeTransportQueue(S.notes, S.bars, tracks).filter(
                (n) => n.type !== "click",
              );
            const midi = MUSA.parseMidi(
              Composer.midi(
                [
                  { name: "lienzo", notes: S.notes },
                  ...tracks.map((t) => ({ name: t.label, notes: t.notes })),
                ],
                S.bpm,
              ),
            );
            const tuple = (n) => [n.t, n.d, n.p, n.v].join(",");
            const tuples = ns
              .map((n) =>
                tuple({
                  ...n,
                  t: Math.round(n.s * Composer.unit()),
                  d: Math.round(n.d * Composer.unit()),
                }),
              )
              .sort();
            ok(
              midi.ts.join("/") === meter &&
                JSON.stringify(
                  midi.tracks
                    .flatMap((x) => x.notes)
                    .map(tuple)
                    .sort(),
                ) === JSON.stringify(tuples),
              "eventos " + meter,
            );
            ok(
              S.notes.every((n) => {
                const x = Composer.timed(n);
                return tuples.includes(
                  tuple({
                    ...n,
                    t: Math.round(x.s * Composer.unit()),
                    d: Math.round(x.d * Composer.unit()),
                  }),
                );
              }),
              "roll",
            );
            report.push([meter, tuples.length]);
          }
          el("meter").value = "4/4";
          S.seedBars = 32;
          newSeeds();
          applyIdea(0);
          ok(S.bars === 32, "32 compases");
          S.seedBars = 4;
          newSeeds();
          applyIdea(0);
          return {
            report,
            actions: Object.keys(Studio.actions).length,
            layers: Object.keys(ACC.layers).length,
          };
        });
        await page
          .locator("summary")
          .filter({ hasText: "Exportación avanzada" })
          .click();
        for (const format of [
          "all",
          "lead",
          "poly",
          "chord",
          "json",
          "txt",
          "wav",
        ]) {
          await page.selectOption("#fileType", format);
          const pending = page.waitForEvent("download");
          await page.click("#saveFile");
          const d = await pending,
            bytes = fs.readFileSync(await d.path());
          if (!bytes.length) throw Error(format);
          if (format === "wav") assert(bytes.slice(44).some((x) => x > 0));
          if (format === "json") assert(JSON.parse(bytes).segments.length);
          if (format === "all")
            assert(require("./musa-core").parseMidi(bytes).tracks.length > 2);
          state[format] = bytes.length;
        }
      }
      results.push({ original, ...state });
      await page.close();
    }
    assert.deepEqual(results[0].genres, results[1].genres);
    assert.deepEqual(errors, []);
    console.log(results);
    fs.writeFileSync(
      "musa10-results.json",
      JSON.stringify({ results, errors }, null, 2),
    );
  } finally {
    await browser.close();
  }
}
test().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
