"use strict";
const { chromium } = require("playwright"),
  fs = require("fs"),
  path = require("path"),
  assert = require("assert/strict");
async function main() {
  const browser = await chromium.launch({ channel: "chrome", headless: true });
  try {
    const page = await browser.newPage(),
      errors = [];
    page.on("pageerror", (e) => {
      console.error(e.message);
      errors.push(e.message);
    });
    page.setDefaultTimeout(4500);
    await page.goto(
      require("url").pathToFileURL(path.resolve("MUSA HTML/MUSA.html")).href,
    );
    assert.deepEqual(errors, []);
    const summary = await page.evaluate(
      async (ids) => {
        const ok = (b, msg) => {
          if (!b) throw Error(msg + " " + el("auditStatus").textContent);
        };
        ok(el("freedom").value === "safe", "modo");
        const click = async (k) => {
          ok(!el(k).disabled, k);
          await el(k).onclick();
        };
        S.bars = S.seedBars = 2;
        S.key = 0;
        S.mode = "major";
        S.chords = [0, 16].map((s) => ({
          ...buildChordObj(0, "maj", "I", "Tónica"),
          s,
          d: 16,
          voicing: [48, 52, 55],
        }));
        S.notes = [
          mk(60, 0, 4),
          mk(62, 4, 4),
          mk(61, 8, 4),
          mk(60, 8, 4, 80, "chord"),
          mk(64, 12, 4),
          mk(60, 16, 3),
          mk(62, 19, 1),
          mk(64, 20, 4),
        ];
        for (const k in ACC.enabled) ACC.enabled[k] = false;
        el("auditionChords").checked = false;
        FX.humanize = false;
        el("swing").value = 0;
        refresh();
        await click("detectHarmony");
        const r = MusicalAudit.report(),
          ranks = r.items.map((x) => x.rank);
        ok(new Set(ranks).size === 4 && r.problems.length, "colores " + ranks);
        const original = JSON.stringify(S.notes);
        for (const action of ["fixHarmony", "resolveNotes", "leadVoices"]) {
          await click(action);
          ok(JSON.stringify(S.notes) === original, "original");
          if (action === "fixHarmony") {
            for (const k of ["hearA", "hearB"]) {
              await click(k);
              stop();
            }
          }
          await click("commitB");
          ok(!el("restoreA").disabled, action);
          if (action === "fixHarmony")
            ok(MusicalAudit.report().problems.length === 0, "reparación");
          await click("restoreA");
          ok(JSON.stringify(S.notes) === original, "restaurar");
        }
        ACC.enabled.bass = true;
        refresh();
        currentLayer("bass")[0].p++;
        const wrong = currentLayer("bass")[0].p;
        await click("fixBass");
        await click("commitB");
        ok(currentLayer("bass")[0].p % 12 === 0, "bajo");
        await click("restoreA");
        ok(currentLayer("bass")[0].p === wrong, "bajo original");
        let events = 0;
        const probes = [];
        for (let i = 0; i < 100; i++) {
          const p = MUSA.compose({
            key: i % 12,
            bpm: 83 + (i % 63),
            seed: 901 + i,
            bars: 4,
            scaleId: i % 2 ? "major" : "minor",
            identity: { mix: [{ id: ids[i % ids.length], weight: 1 }] },
            acc: ["808", "keys", "pad", "counter"],
            ctl: { poly: 70 },
          });
          const notes = p.lead.concat(p.poly).map(Composer.note),
            extra = Object.entries(p.acc).map(([k, v]) => ({
              key: k === "808" ? "bass" : k,
              notes: v["ABC"[i % 3]].map(Composer.note),
            }));
          const queue = makeTransportQueue(notes, 4, extra).filter(
            (n) => n.type !== "click",
          );
          const midi = MUSA.parseMidi(
            Composer.midi(
              [
                { name: "principal", notes },
                ...extra.map((x) => ({ ...x, name: x.key })),
              ],
              p.o.bpm,
            ),
          );
          const tuple = (n) => [n.t, n.d, n.p, n.v].join(",");
          const played = queue
            .map((n) =>
              tuple({
                ...n,
                t: Math.round(n.s * Composer.unit()),
                d: Math.round(n.d * Composer.unit()),
              }),
            )
            .sort();
          ok(
            JSON.stringify(played) ===
              JSON.stringify(
                midi.tracks
                  .flatMap((x) => x.notes)
                  .map(tuple)
                  .sort(),
              ),
            "MIDI " + i,
          );
          events += queue.length;
          for (const bass of [false, true]) {
            const n = queue
              .filter((x) => (bass ? x.key === "bass" : x.type === "lead"))
              .sort((a, b) => b.d - a.d)[0];
            probes.push({
              i,
              bass,
              p: n.p,
              v: n.v,
              d: (((n.d * Composer.unit()) / 480) * 60) / p.o.bpm,
            });
          }
        }
        return { ranks, events, projects: 100, probes };
      },
      Object.keys(require("./genre-engine").profiles),
    );
    await page.evaluate(async () => {
      S.notes = [mk(61, 0, 18), mk(64, 20, 4)];
      S.chords[1] = {
        ...buildChordObj(7, "maj"),
        s: 16,
        d: 16,
        voicing: [43, 47, 50],
      };
      refresh();
      await el("fixHarmony").onclick();
      await el("commitB").onclick();
      if (!S.notes.some((n) => n.s === 16) || S.notes[0].p === 61)
        throw Error(el("auditStatus").textContent);
    });
    await page.reload();
    await page.evaluate(async () => {
      if (el("restoreA").disabled)
        throw Error(
          "No se recuperó A " +
            JSON.parse(localStorage.musa10_audit_original).canvas +
            " vs " +
            JSON.stringify([
              S.key,
              S.bpm,
              S.mode,
              S.bars,
              S.notes.map((n) => [n.p, n.s, n.d, n.v]),
              S.chords.map((c) => [c.root, c.quality, c.s, c.d, c.voicing]),
            ]),
        );
      await el("restoreA").onclick();
      if (S.notes[0].p !== 61 || S.notes[0].d !== 18)
        throw Error("Original tras recarga");
    });
    const file = require("./sf2-catalog.json").banks[0].name;
    await page
      .locator("#sfFiles")
      .setInputFiles(path.resolve("INSTRUMENTS/Biblioteca MUSA", file));
    await page.waitForFunction(() => !el("sfAssign").disabled);
    summary.tuning = await page.evaluate(async () => {
      await el("sfAssign").onclick();
      await el("tuneAudio").onclick();
      const info = el("auditStatus").textContent;
      if (!SFPlayer.tuning().size || !info.includes("zonas")) throw Error(info);
      await el("commitB").onclick();
      if (![...SFPlayer.tuning().values()].every((x) => x instanceof Map))
        throw Error("SF2 ajuste");
      await el("restoreA").onclick();
      return info;
    });
    await page.reload();
    summary.probes = await page.evaluate(async (ns) => {
      const rate = 24000;
      S.voice = "lead";
      for (let i = 0; i < ns.length; i += 20) {
        const block = ns.slice(i, i + 20);
        audio = null;
        _nb = null;
        bassVoices.clear();
        window.AudioContext = function () {
          return new OfflineAudioContext(1, rate * block.length, rate);
        };
        FX.delay = FX.reverb = 0;
        audioInit();
        for (const send of [reverbSend, delaySend]) {
          send.gain.cancelScheduledValues(0);
          send.gain.value = 0;
        }
        for (const [j, n] of block.entries()) {
          const d = Math.min(n.d, 0.8);
          if (n.bass) accTone(n.p, j, d, n.v, "bass", 0.75);
          else tone(n.p, j, d, n.v);
        }
        const data = (await audio.startRendering()).getChannelData(0);
        for (const [j, n] of block.entries()) {
          const f = 440 * 2 ** ((n.p - 69) / 12),
            len = Math.floor(rate * Math.min(0.79, n.d)),
            start = Math.floor(len * 0.15);
          let best = -1;
          for (let c = -80; c <= 80; c++) {
            const coef =
              2 * Math.cos((2 * Math.PI * f * 2 ** (c / 1200)) / rate);
            let a = 0,
              b = 0;
            for (let k = start; k < len; k++) {
              const w =
                1 - Math.cos((2 * Math.PI * (k - start)) / (len - start));
              const q = data[j * rate + k] * w + coef * a - b;
              b = a;
              a = q;
            }
            const e = a * a + b * b - coef * a * b;
            if (e > best) {
              best = e;
              n.cents = c;
              n.signal = Math.sqrt(e) / len;
            }
          }
        }
      }
      return ns;
    }, summary.probes);
    assert.deepEqual(errors, []);
    console.log(
      summary.events,
      summary.tuning,
      summary.probes
        .slice()
        .sort((a, b) => Math.abs(b.cents) - Math.abs(a.cents))
        .slice(0, 3),
    );
    fs.writeFileSync("audit-ui.json", JSON.stringify(summary, null, 2));
    assert(
      summary.probes.every((n) => n.signal > 1e-5 && Math.abs(n.cents) <= 5),
    );
  } finally {
    await browser.close();
  }
}
main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
