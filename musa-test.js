"use strict";
const M = require("./musa-core.js");
const fs = require("fs");
const res = [],
  log = (n, ok, det) => {
    res.push({
      n,
      ok,
      det,
      estado: ok === null ? "NO VERIFICADO" : ok ? "PASS" : "FAIL",
    });
    console.log(
      (ok === null ? "PEND " : ok ? "PASS " : "FAIL ") +
        n +
        (det ? " — " + det : ""),
    );
  };
const EM = Object.keys(M.EMO),
  ACC = Object.keys(M.INST),
  pc = M.pc;
const allAcc = [
  "808",
  "bass",
  "piano",
  "rhodes",
  "pad",
  "strings",
  "bells",
  "pluck",
  "arp",
  "counter",
];
const comps = [];
const t0 = Date.now();
for (let i = 0; i < 120; i++)
  comps.push(
    M.compose({
      seed: 100 + i,
      key: i % 12,
      emotion: EM[i % EM.length],
      emotion2: i % 3 === 0 ? EM[(i + 5) % EM.length] : null,
      mix: i % 3 === 0 ? 40 : 0,
      bars: [4, 8, 8, 16][i % 4],
      ctl: {
        mel: 20 + ((i * 7) % 80),
        harm: (i * 13) % 100,
        poly: (i * 11) % 100,
        rich: (i * 17) % 100,
        sync: (i * 3) % 100,
        dis: (i * 5) % 100,
        tens: (i * 19) % 100,
        rest: (i * 23) % 100,
        dens: 30 + ((i * 9) % 60),
        hum: (i % 4) * 15,
        chrom: (i * 29) % 100,
        indep: (i * 31) % 100,
        bass: (i * 37) % 100,
      },
      modulate:
        i % 8 === 0
          ? ["relative", "dominant", "subdominant", "parallel"][
              ((i / 8) % 4) | 0
            ]
          : "none",
      acc: allAcc.slice(0, 3 + (i % 8)),
      swing: (i % 5) * 0.1,
      ts: i % 10 === 9 ? [3, 4] : [4, 4],
      bpm: 80 + (i % 60),
      history: [],
    }),
  );
console.log(
  "Generadas",
  comps.length,
  "composiciones en",
  Date.now() - t0,
  "ms",
);
const bad = [];
// 1. 12 tonalidades
const keys = new Set(comps.map((c) => c.o.key));
const okKeys = [...Array(12).keys()].every((k) =>
  comps.some((c) => c.o.key === k && c.lead.length > 0),
);
log(
  "1. Generación en las 12 tonalidades",
  okKeys && keys.size === 12,
  keys.size + " tonalidades",
);
// 2. notas simultáneas reales
const withPoly = comps.filter((c) => c.o.ctl.poly >= 40);
let sim = 0;
withPoly.forEach((c) => {
  const L = c.lead,
    P = c.poly;
  if (P.some((n) => L.some((l) => l.t < n.t + n.d && n.t < l.t + l.d))) sim++;
});
log(
  "2. Notas simultáneas reales (polifonía)",
  sim === withPoly.length && withPoly.length > 20,
  sim +
    "/" +
    withPoly.length +
    " composiciones con polifonía≥40% tienen notas superpuestas",
);
const mono = comps.filter((c) => c.o.ctl.poly === 0);
// 3. acordes e inversiones correctas
let chOK = 0,
  chN = 0,
  invSeen = new Set();
comps.forEach((c) =>
  c.H.forEach((s) => {
    chN++;
    const q = M.QUAL[s.chord.q];
    const exp = q
      .map((i) => pc(s.chord.root + i))
      .sort()
      .join();
    const got = [...new Set(s.chord.ivs.map((i) => pc(s.chord.root + i)))]
      .sort()
      .join();
    if (
      exp === [...new Set(q.map((i) => pc(s.chord.root + i)))].sort().join() &&
      got === exp
    )
      chOK++;
  }),
);
let vOK = 0,
  vN = 0;
for (const c of comps.slice(0, 60))
  for (const s of c.H) {
    const v = M.voicing(s.chord, null, 48, 76, "closed");
    vN++;
    const cp = M.chordPcs(s.chord);
    const core = [
      ...new Set(
        s.chord.ivs.filter((i) => i < 12).map((i) => pc(s.chord.root + i)),
      ),
    ];
    const bassPc = pc(v.ps[0]);
    const expBass = core[v.inv];
    invSeen.add(v.inv);
    if (
      v.ps.every((p) => cp.includes(pc(p))) &&
      bassPc === expBass &&
      v.ps
        .slice()
        .sort((a, b) => a - b)
        .join() === v.ps.join()
    )
      vOK++;
  }
log(
  "3. Acordes e inversiones correctas",
  chOK === chN && vOK === vN && invSeen.size >= 3,
  `acordes ${chOK}/${chN}, voicings ${vOK}/${vN}, inversiones vistas: ${[...invSeen]}`,
);
// 4. correspondencia acordes activos / acompañamientos
let accBad = 0,
  accN = 0;
comps.forEach((c) => {
  const R = c.render();
  Object.entries(c.acc).forEach(([name, vs]) => {
    if (["counter"].includes(name)) return;
    ["A", "B", "C"].forEach((V) =>
      vs[V].forEach((n) => {
        accN++;
        const s = M.harmonyAt(c.H, n.t),
          sn = M.harmonyAt(c.H, n.t + Math.max(0, n.d - 1)),
          cp = M.chordPcs(s.chord);
        const nextS = M.harmonyAt(c.H, n.t + M.PPQ),
          ok =
            cp.includes(pc(n.p)) ||
            s.tensions.includes(pc(n.p)) ||
            n.fn === "aproximación" ||
            n.fn === "anticipación" ||
            n.slide ||
            M.chordPcs(nextS.chord).includes(pc(n.p)) ||
            (M.SC[s.ls] &&
              s.scalePcs.includes(pc(n.p)) &&
              ["arpegio"].includes(n.fn)) ||
            ["suspensión"].includes(n.fn);
        if (!ok) {
          accBad++;
          if (bad.length < 5)
            bad.push({
              name,
              V,
              fn: n.fn,
              p: n.p,
              chord: s.chord.name,
              t: n.t,
            });
        }
      }),
    );
  });
});
log(
  "4. Acompañamientos coinciden con el acorde activo",
  accBad === 0,
  `${accN - accBad}/${accN} notas` +
    (accBad ? " ejemplos: " + JSON.stringify(bad) : ""),
);
// 5. bajo se adapta a los cambios: en cada inicio de acorde suena la fundamental
let bOK = 0,
  bN = 0,
  bCross = 0;
comps.forEach((c) => {
  ["808", "bass"].forEach((nm) => {
    const a = c.acc[nm];
    if (!a) return;
    ["A", "B", "C"].forEach((V) => {
      const b = a[V];
      c.H.forEach((s) => {
        bN++;
        const n = b.find((x) => x.t <= s.t && x.t + x.d > s.t);
        if (n && pc(n.p) === s.root) bOK++;
        else if (b.some((x) => x.t === s.t && pc(x.p) === s.root)) bOK++;
      });
      b.forEach((n) => {
        const sg = M.harmonyAt(c.H, n.t),
          end = sg.t + sg.d;
        if (
          n.t + n.d > end + 1 &&
          !M.chordPcs(M.harmonyAt(c.H, end).chord).includes(pc(n.p))
        )
          bCross++;
      });
    });
  });
});
log(
  "5. Bajo adaptado a cambios armónicos",
  bOK === bN && bCross === 0,
  `raíz presente en ${bOK}/${bN} cambios; notas sostenidas en conflicto: ${bCross}`,
);
// 6. acordes prestados
let borrowed = 0,
  bOk = 0;
comps.forEach((c) =>
  c.H.forEach((s) => {
    if (s.borrowed) {
      borrowed++;
      const R = c.acc;
      const bn = (c.acc["808"] || c.acc["bass"] || c.acc["piano"] || {}).A;
      if (
        !bn ||
        bn.some(
          (n) =>
            n.t >= s.t &&
            n.t < s.t + s.d &&
            M.chordPcs(s.chord).includes(pc(n.p)),
        )
      )
        bOk++;
    }
  }),
);
log(
  "6. Acordes prestados respetados por acompañamientos",
  borrowed > 5 && bOk === borrowed,
  `${bOk}/${borrowed} segmentos prestados`,
);
// 7. relativas
let relOK = true;
for (let k = 0; k < 12; k++) {
  const r = M.relativeKey(k, false),
    back = M.relativeKey(r.key, true);
  const a = M.scalePcs(k, "major").join(),
    b = M.scalePcs(r.key, "minor").join();
  if (a !== b || back.key !== k) relOK = false;
  if (
    M.camelot(k, false).slice(0, -1) !== M.camelot(r.key, true).slice(0, -1) ||
    M.camelot(k, false).slice(-1) !== "B"
  )
    relOK = false;
}
log("7. Compatibilidad entre tonalidades relativas (escalas y Camelot)", relOK);
// 8. modulaciones coherentes
let mN = 0,
  mOK = 0;
comps.forEach((c) => {
  if (c.o.modulate === "none" || c.o.bars < 4) return;
  mN++;
  const i = c.H.findIndex((s) => s.modulating);
  if (i < 1) return;
  const nk = c.H[i].lk,
    pre = c.H[i - 1];
  const dom = pc(nk + 7);
  if (
    pre.root === dom &&
    c.H.slice(i).every((s) => s.lk === nk || s.secondary || s.tritone)
  )
    mOK++;
});
log(
  "8. Modulaciones coherentes (dominante preparatoria + nueva tónica)",
  mN > 5 && mOK === mN,
  `${mOK}/${mN}`,
);
// 9. sincronización
let syncOK = true,
  why = "";
comps.forEach((c) => {
  const R = c.render();
  const grid = new Set();
  R.lead.concat(R.poly).forEach((n) => {});
  c.lead.forEach((n, i) => {
    if (R.lead.find((x) => x.gt === n.t) === undefined) {
      syncOK = false;
      why = "nota perdida";
    }
  });
  // misma función timeMap para toda pista: dos notas del mismo tick de rejilla deben tener el mismo tick final
  const map = new Map();
  [R.lead, R.poly, ...Object.values(R.acc).map((v) => v.A)].forEach((tr) =>
    tr.forEach((n) => {
      if (map.has(n.gt) && map.get(n.gt) !== n.t) {
        syncOK = false;
        why = "desfase en tick " + n.gt;
      }
      map.set(n.gt, n.t);
    }),
  );
});
log(
  "9. Sincronización entre pistas (transporte único)",
  syncOK,
  why || "todas las pistas usan la misma función de tiempo",
);
// 10. MIDI polifónico
let midiOK = true,
  midiWhy = "";
for (const c of comps.slice(0, 40)) {
  const bytes = M.exportProject(c, ["poly"]);
  const p = M.parseMidi(bytes);
  const R = c.render();
  if (p.ppq !== 480 || p.bpm !== c.o.bpm) {
    midiOK = false;
    midiWhy = "cabecera";
  }
  const polyTrack = p.tracks.find((t) => t.name === "Polifonia");
  const exp = R.lead.concat(R.poly).sort((a, b) => a.t - b.t || a.p - b.p);
  if (
    !polyTrack ||
    polyTrack.notes.length !== exp.length ||
    polyTrack.notes.some(
      (n, i) =>
        n.t !== exp[i].t ||
        n.p !== exp[i].p ||
        n.d !== exp[i].d ||
        n.v !== exp[i].v,
    )
  ) {
    midiOK = false;
    midiWhy = "notas distintas en " + c.o.seed;
    break;
  }
}
log(
  "10. Exportación MIDI polifónica (ida y vuelta exacta)",
  midiOK,
  midiWhy || "posición, duración, nota y velocidad idénticas en 40 proyectos",
);
// 11. semillas
const a = M.compose({
    seed: 4242,
    key: 3,
    emotion: "epica",
    bars: 8,
    acc: ["808", "piano"],
  }),
  b = M.compose({
    seed: 4242,
    key: 3,
    emotion: "epica",
    bars: 8,
    acc: ["808", "piano"],
  }),
  d = M.compose({
    seed: 4243,
    key: 3,
    emotion: "epica",
    bars: 8,
    acc: ["808", "piano"],
  });
log(
  "11. Reproducibilidad por semilla",
  JSON.stringify(a.lead) === JSON.stringify(b.lead) &&
    JSON.stringify(a.acc) === JSON.stringify(b.acc) &&
    JSON.stringify(a.lead) !== JSON.stringify(d.lead),
);
// 12. diversidad
const sig = (c) =>
  c.lead
    .slice(1, 13)
    .map((n, i) => n.p - c.lead[i].p)
    .join();
const sigs = new Set(comps.map(sig));
let maxSim = 0;
const gr = comps.map((c) => {
  const s = new Set();
  for (let i = 1; i + 4 <= c.lead.length; i++)
    s.add(
      c.lead
        .slice(i - 1, i + 4)
        .map((n, j, a) => (j ? n.p - a[j - 1].p : 0))
        .join(),
    );
  return s;
});
for (let i = 0; i < 60; i++)
  for (let j = i + 1; j < 60; j++) {
    let it = 0;
    gr[i].forEach((x) => {
      if (gr[j].has(x)) it++;
    });
    const u = new Set([...gr[i], ...gr[j]]).size;
    maxSim = Math.max(maxSim, it / u);
  }
const structs = new Set(comps.map((c) => c.lead.structure)),
  progs = new Set(comps.map((c) => M.progressionText(c)));
log(
  "12. Diversidad entre composiciones",
  sigs.size >= 115 && structs.size >= 4 && maxSim < 0.5,
  `${sigs.size}/120 melodías distintas, ${structs.size} estructuras, ${progs.size} progresiones distintas, similitud máxima de 4-gramas ${maxSim.toFixed(2)}`,
);
// 13. notas bloqueadas
let lockOK = true;
{
  const P = M.compose({ seed: 77, key: 5, emotion: "romantica", bars: 8 });
  P.lead.forEach((n, i) => {
    if (i % 4 === 0) n.lock = true;
  });
  const before = P.lead.filter((n) => n.lock).map((n) => JSON.stringify(n));
  M.regenerateRegion(P, 0, P.o.bars * P.o.barT, 999);
  const after = P.lead.filter((n) => n.lock).map((n) => JSON.stringify(n));
  lockOK = before.length > 0 && before.every((x) => after.includes(x));
  const outside = P.lead.filter((n) => !n.lock);
  P.lead.forEach((n) => (n.lock = true));
  const snap = JSON.stringify(P.lead);
  M.regenerateRegion(P, 0, 3840, 5);
  lockOK = lockOK && snap === JSON.stringify(P.lead);
}
log("13. Conservación de notas bloqueadas al regenerar", lockOK);
// 14. Comparación directa del original y la actualización en Chrome.
const regression =
  fs.existsSync("musa10-results.json") &&
  fs.statSync("musa10-results.json").mtimeMs >=
    fs.statSync("MUSA HTML/MUSA.html").mtimeMs
    ? JSON.parse(fs.readFileSync("musa10-results.json", "utf8"))
    : null;
log(
  "14. Recorridos de regresión de MUSA 10 en Chrome",
  regression
    ? regression.errors.length === 0 &&
        regression.results.length === 2 &&
        regression.results.every((x) => x.genres.length === 8 && x.saved > 0)
    : null,
  regression
    ? "Original y actualización, ocho géneros, banco, importación MIDI, deshacer, rehacer y guardado"
    : "Ejecuta primero musa10-test.js",
);
// 15. reproducido = piano roll = exportado
let cOK = true;
for (const c of comps.slice(0, 30)) {
  const R = c.render(),
    roll = c.render();
  const p = M.parseMidi(M.exportProject(c));
  const t = p.tracks.find((t) => t.name === "Melodia");
  if (
    JSON.stringify(R.lead.map((n) => [n.t, n.d, n.p, n.v])) !==
      JSON.stringify(roll.lead.map((n) => [n.t, n.d, n.p, n.v])) ||
    t.notes.length !== R.lead.length ||
    t.notes.some(
      (n, i) =>
        n.t !== R.lead[i].t || n.d !== R.lead[i].d || n.p !== R.lead[i].p,
    )
  ) {
    cOK = false;
    break;
  }
}
log(
  "15. Reproducción = Piano Roll = MIDI (misma función render)",
  cOK,
  "contraste de datos del núcleo, ver también la prueba de navegador",
);
// extra: calidad de melodía
const ev = comps.map((c) => c.eval),
  passRate = ev.filter((e) => e.pass).length / ev.length;
const strongOK =
  comps.reduce((a, c) => a + c.eval.metrics.chordOnStrong, 0) / comps.length;
let leapAll =
  comps.reduce((a, c) => a + c.eval.metrics.leapResolution, 0) / comps.length;
log(
  "Extra. Evaluador interno: composiciones aprobadas",
  passRate > 0.8,
  `${(passRate * 100).toFixed(0)}% aprobadas, notas fuertes con función armónica ${(strongOK * 100).toFixed(0)}%, resolución de saltos ${(leapAll * 100).toFixed(0)}% (métricas heurísticas)`,
);
// extra: análisis
let kOK = 0;
comps.slice(0, 48).forEach((c) => {
  if (c.o.modulate !== "none") return;
  const k = M.detectKey(c.lead.concat(c.acc["808"] ? [] : [])).candidates;
  const ref = M.SC[M.SC[c.o.scaleId] ? c.o.scaleId : "minor"];
  if (
    k
      .slice(0, 3)
      .some(
        (x) =>
          pc(x.key + (x.minor ? 3 : 0)) ===
          pc(
            c.o.key + (M.SC[c.o.scaleId] && M.SC[c.o.scaleId][2] === 3 ? 3 : 0),
          ),
      )
  )
    kOK++;
});
log(
  "Extra. Detección de tonalidad (top-3 contiene la real)",
  kOK >= 30,
  kOK + "/" + comps.slice(0, 48).filter((c) => c.o.modulate === "none").length,
);
// extra: polifonía 0 = monofónica
log(
  "Extra. Polifonía 0% produce melodía monofónica",
  mono.length > 0 ? mono.every((c) => c.poly.length === 0) : true,
  mono.length + " casos",
);
// extra: variantes A/B/C distintas con mismo mapa
let abc = 0,
  abcN = 0;
comps.slice(0, 40).forEach((c) =>
  Object.entries(c.acc).forEach(([nm, v]) => {
    abcN++;
    const k = (x) => JSON.stringify(x.map((n) => [n.t, n.d, n.p]));
    if (k(v.A) !== k(v.B) && k(v.B) !== k(v.C) && k(v.A) !== k(v.C)) abc++;
  }),
);
log(
  "Extra. Variantes A/B/C realmente distintas",
  abc === abcN,
  abc + "/" + abcN,
);
// extra: reharmonización conserva melodía
{
  const c = M.compose({ seed: 5, key: 9, emotion: "nostalgica", bars: 8 });
  const before = JSON.stringify(c.lead);
  const H2 = M.reharmonize(c, "jazz", 3),
    H3 = M.reharmonize(c, "dark", 3);
  log(
    "Extra. Reharmonización no modifica la melodía y ofrece alternativas",
    before === JSON.stringify(c.lead) &&
      M.progressionText({ H: H2 }) !== M.progressionText(c) &&
      M.progressionText({ H: H2 }) !== M.progressionText({ H: H3 }),
    M.progressionText(c) +
      " → jazz: " +
      M.progressionText({ H: H2 }) +
      " → oscura: " +
      M.progressionText({ H: H3 }),
  );
}
const fails = res.filter((r) => r.ok === false),
  pend = res.filter((r) => r.ok === null);
console.log(
  "\nRESUMEN: " +
    res.filter((r) => r.ok).length +
    "/" +
    res.length +
    " superadas; fallos: " +
    (fails.map((f) => f.n).join(" | ") || "ninguno") +
    "; no verificadas: " +
    pend.map((f) => f.n).join(" | "),
);
fs.writeFileSync(
  "test-results.json",
  JSON.stringify(
    {
      fecha: new Date().toISOString(),
      composiciones: comps.length,
      resultados: res,
    },
    null,
    1,
  ),
);

if (fails.length) process.exitCode = 1;
