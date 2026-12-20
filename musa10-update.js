const Composer = (() => {
  const M = MUSA,
    T = Studio;
  const val = (k) => el(k).value,
    num = (k) => +val(k);
  const names = [
    "Complejidad melódica",
    "Complejidad armónica",
    "Polifonía",
    "Síncopa",
    "Densidad",
    "Silencios",
    "Disonancia",
    "Tensión",
    "Originalidad",
    "Repetición",
    "Variación",
    "Humanización",
    "Movimiento bajo",
    "Independencia",
    "Riqueza",
    "Cromatismos",
  ];
  const modes = [
    "Mayor",
    "Menor natural",
    "Menor armónica",
    "Menor melódica",
    "Jónico",
    "Dórico",
    "Frigio",
    "Lidio",
    "Mixolidio",
    "Eólico",
    "Locrio",
    "Frigio dominante",
    "Pentatónica mayor",
    "Pentatónica menor",
    "Blues",
    "Disminuida T–S",
    "Disminuida S–T",
    "Tonos enteros",
    "Menor húngara",
  ];
  const variants = [
    ["A · Base", "Apoyos y espacio para la melodía."],
    ["B · Movimiento", "Variaciones rítmicas y conducción de voces."],
    ["C · Color", "Contrastes, fragmentos y tensiones según el acorde."],
  ];
  const instruments = {
    bass: "808",
    sub: "Sub bass",
    synth: "Bajo synth",
    piano: "Piano",
    keys: "Keys",
    rhodes: "Rhodes",
    pad: "Pad",
    strings: "Strings",
    bells: "Bells",
    pluck: "Pluck",
    guitar: "Guitarra",
    arp: "Arpegio",
    counter: "Contramelodía",
    texture: "Textura",
    chords: "Acordes rítmicos",
    ostinato: "Ostinato",
  };
  const inst = (k) => (k === "bass" ? "808" : k === "synth" ? "bass" : k);
  const sound = (k) =>
    ({
      comp: "keys",
      arp: "pluck",
      sus: "pad",
      counter: "counter",
      bass: "bass",
    })[M.INST[inst(k)]?.k] || k;
  const list = (a) => Object.fromEntries(a.map((x) => [x, x]));
  function fill(id, items, initial) {
    for (const [k, v] of Object.entries(items)) el(id).add(new Option(v, k));
    if (initial !== undefined) el(id).value = initial;
  }
  Object.keys(M.SC).forEach((k, i) => {
    if (!MODES[k]) MODES[k] = { name: modes[i], iv: M.SC[k] };
  });
  for (const [key, iv] of Object.entries(M.QUAL))
    if (key && !CHORD_QUALITIES[key]) {
      CHORD_QUALITIES[key] = { iv, suf: key };
      el("ceQuality").add(new Option(key, key));
    }
  for (const [key, label] of Object.entries(instruments))
    if (!ACC_TYPES[key]) {
      ACC_TYPES[key] = { label, color: "#7bc9ac", volume: 0.62, variants };
      ACC.volumes[key] = 0.62;
      ACC.variants[key] = 0;
      ACC.enabled[key] = false;
    }
  ACC.enabled.drums = false;
  fill("sectionTrack", instruments, "piano");
  fill("emo", list(Object.keys(M.EMO)), "oscura");
  fill("emo2", list(Object.keys(M.EMO)), "nostalgica");
  fill("meter", list(["4/4", "3/4", "6/8", "5/4", "7/8"]));
  fill("modulate", {
    none: "Sin cambio",
    relative: "Relativa",
    parallel: "Paralela",
    dominant: "Dominante",
    subdominant: "Subdominante",
  });
  fill("form", {
    auto: "Automática",
    AABA: "A A B A",
    "AA'BB'": "A A′ B B′",
    QR: "Pregunta / respuesta",
    MDR: "Desarrollo",
    RTC: "Contraste",
  });
  fill("style", T.styles);
  fill("action", T.actions);
  fill("dest", NAMES, 7);
  fill(
    "destMode",
    Object.fromEntries(Object.keys(M.SC).map((k, i) => [k, modes[i]])),
    "minor",
  );
  fill("fileType", {
    all: "MIDI · lienzo y capas activas",
    lead: "MIDI · voz principal",
    poly: "MIDI · melodía polifónica",
    chord: "MIDI · ciclo de acordes",
    json: "Mapa armónico JSON",
    txt: "Progresión TXT",
    wav: "WAV de referencia",
  });
  Object.entries(M.DEFAULT_CTL).forEach(([k, v], i) =>
    el("complexity").insertAdjacentHTML(
      "beforeend",
      '<label class="ctl">' +
        names[i] +
        '<input type="range" id="ctl_' +
        k +
        '" value="' +
        v +
        '"><output>' +
        v +
        "</output></label>",
    ),
  );
  const G = GENRE_INTELLIGENCE_ENGINE;
  const customKey = "musa10_user_genres_1";
  const customProfiles = readStored(customKey);
  for (const profile of Object.values(customProfiles)) {
    try {
      G.derive(profile);
    } catch {
      continue;
    }
  }
  const titles = Object.fromEntries(
    Object.entries(G.profiles).map(([k, p]) => [k, p.genre]),
  );
  const originalOptions = Array.from(el("genre").options).map((x) => [
    x.value,
    x.textContent,
  ]);
  function chooseGenres() {
    const current = S.genre;
    el("genre").replaceChildren();
    if (val("engine") === "genre") {
      for (const [k, v] of originalOptions) el("genre").add(new Option(v, k));
      if (!GENRES[current] && current) S.genre = "trap";
    } else
      fill("genre", {
        ...titles,
        rap: "Rap Calle · Boom Bap",
        "": "Libre · sin género",
      });
    el("genre").value = S.genre;
  }
  chooseGenres();
  fill("genre2", { "": "Sin segundo género", ...titles });
  fill("genre3", { "": "Sin tercer género", ...titles });
  const roles = {
    lead: "roleLead",
    bass: "roleBass",
    chords: "roleChords",
    counter: "roleCounter",
  };
  for (const id of Object.values(roles)) fill(id, { "": "Mezcla", ...titles });
  const memoryKey = "musa10_jabreu_identity_1",
    presetsKey = "musa10_genre_presets_1";
  function readStored(key) {
    try {
      return JSON.parse(localStorage.getItem(key)) || {};
    } catch {
      return {};
    }
  }
  let memory = readStored(memoryKey),
    presets = readStored(presetsKey);
  let userSetBpm = false,
    userSetScale = false,
    playTexture = "varied";
  function applyTexture(notes, mapChords, texture, seed = 1) {
    if (!notes.length || !mapChords.length || texture === "mono") return notes;
    const out = notes.map((n) => ({ ...n }));
    const exists = (p, s, d) =>
      out.some((x) => x.p === p && x.s < s + d && s < x.s + x.d);
    const addNote = (p, s, d, v) => {
      p = clamp(Math.round(p), 33, 92);
      if (d <= 0.25 || exists(p, s, d)) return;
      out.push({
        id: id(),
        p,
        s: +s.toFixed(2),
        d: +d.toFixed(2),
        v: clamp(Math.round(v), 42, 112),
        voice: 1,
        role: "chord",
        locked: false,
        fn: texture,
      });
    };
    const nearestBelow = (target, pcs, lo = 36, hi = 68) => {
      let best = null,
        dist = 999;
      for (let p = lo; p <= hi; p++) {
        if (!pcs.includes(pc(p))) continue;
        const d = Math.abs(p - target);
        if (d < dist) {
          dist = d;
          best = p;
        }
      }
      return best;
    };

    if (texture === "double") {
      // Doble voz en 3ª / 6ª debajo de la melodía principal
      notes.forEach((n, idx) => {
        if (n.role === "chord") return;
        const ch =
          mapChords.find((c) => n.s >= c.s && n.s < c.s + c.d) || mapChords[0];
        const pcs = [...new Set(ch.voicing.map((x) => pc(x)))];
        const offset = (idx + seed) % 3 === 0 ? 8 : 3;
        const p = nearestBelow(n.p - offset, pcs, 42, n.p - 2);
        if (p != null) addNote(p, n.s, n.d, n.v * 0.8);
      });
      return sorted(out);
    }

    mapChords.forEach((ch, ci) => {
      const leadHere = notes.filter(
        (n) => n.role !== "chord" && n.s >= ch.s && n.s < ch.s + ch.d,
      );
      const minLead = leadHere.length
        ? Math.min(...leadHere.map((n) => n.p))
        : 67;
      const ceiling = clamp(minLead - 2, 54, 70);
      const pcs = [...new Set(ch.voicing.map((x) => pc(x)))];
      const rootLow = nearestBelow(45, [pc(ch.root)], 36, 52) ?? 48;
      const fifth = nearestBelow(rootLow + 7, [pc(ch.root + 7)], 42, ceiling);

      if (texture === "fifths") {
        // Quintas abiertas + octava (1-5-8) con variación rítmica en compases pares/impares
        const hits =
          ch.d >= 16 && (ci + seed) % 2 === 1 ? [0, 10] : [0];
        hits.forEach((off, hi) => {
          const dur = Math.max(2, (hits[hi + 1] ?? ch.d) - off - 0.5);
          addNote(rootLow, ch.s + off, dur, 86);
          if (fifth != null) addNote(fifth, ch.s + off + 0.12, dur, 78);
          if (rootLow + 12 <= ceiling)
            addNote(rootLow + 12, ch.s + off + 0.24, dur, 74);
        });
      } else if (texture === "arp_var") {
        // Arpegio fluido con inversión y variación en compases 3-4
        const tones = [];
        for (let p = 44; p <= ceiling; p++)
          if (pcs.includes(pc(p))) tones.push(p);
        if (tones.length < 3) tones.push(rootLow, rootLow + 7, rootLow + 12);
        const step = ch.d >= 16 ? 2 : 1;
        const reverse = (ci + seed) % 2 === 1;
        for (let off = 0; off < ch.d; off += step) {
          const idx = Math.floor(off / step) % tones.length;
          const p = tones[reverse ? tones.length - 1 - idx : idx];
          addNote(p, ch.s + off, step * 1.15, off === 0 ? 84 : 72);
        }
      } else {
        // "triads": Tríadas completas + bajo del instrumento + variación de inversión
        const tones = [];
        for (let p = 48; p <= ceiling; p++)
          if (pcs.includes(pc(p))) tones.push(p);
        const shift = (ci + seed) % Math.max(1, tones.length - 2);
        const triad = tones.slice(shift, shift + 3);
        const hits =
          ch.d >= 16 && (ci + seed) % 2 === 1 ? [0, 8] : [0];
        hits.forEach((off, hi) => {
          const dur = Math.max(2, (hits[hi + 1] ?? ch.d) - off - 0.5);
          if (off === 0) addNote(rootLow, ch.s, Math.max(4, ch.d - 0.5), 84);
          triad.forEach((p, ti) =>
            addNote(p, ch.s + off + ti * 0.2, dur, 78 - ti * 4),
          );
        });
      }
    });
    return sorted(out);
  }
  function setTexture(t) {
    playTexture = t || "triads";
  }
  function getTexture() {
    return playTexture;
  }
  const GENRE_META = {
    dembow: { bpm: 118, voice: "pluck", emo: "callejera", emo2: "energica", base: "dembow" },
    trap: { bpm: 140, voice: "bell", emo: "oscura", emo2: "hipnotica", base: "trap" },
    atlanta: { bpm: 138, voice: "bell", emo: "oscura", emo2: "hipnotica", base: "trap" },
    detroit: { bpm: 148, voice: "piano", emo: "agresiva", emo2: "callejera", base: "trap" },
    drill: { bpm: 142, voice: "piano", emo: "amenazante", emo2: "oscura", base: "drill" },
    nydrill: { bpm: 144, voice: "strings", emo: "amenazante", emo2: "dramatica", base: "drill" },
    reggaeton: { bpm: 94, voice: "pluck", emo: "sensual", emo2: "energica", base: "reggaeton" },
    modern: { bpm: 96, voice: "keys", emo: "romantica", emo2: "sensual", base: "reggaeton" },
    dancehall: { bpm: 104, voice: "pluck", emo: "energica", emo2: "callejera", base: "afro" },
    reggae: { bpm: 84, voice: "keys", emo: "romantica", emo2: "nostalgica", base: "afro" },
    boombap: { bpm: 90, voice: "keys", emo: "nostalgica", emo2: "elegante", base: "boombap" },
    rap: { bpm: 92, voice: "piano", emo: "callejera", emo2: "nostalgica", base: "rap" },
    gfunk: { bpm: 94, voice: "lead", emo: "elegante", emo2: "callejera", base: "boombap" },
    jersey: { bpm: 140, voice: "pluck", emo: "energica", emo2: "callejera", base: "dembow" },
    afrobeat: { bpm: 112, voice: "guitar", emo: "energica", emo2: "triunfal", base: "afro" },
    afro: { bpm: 106, voice: "pluck", emo: "romantica", emo2: "energica", base: "afro" },
    amapiano: { bpm: 113, voice: "keys", emo: "hipnotica", emo2: "sensual", base: "afro" },
    trapsoul: { bpm: 120, voice: "keys", emo: "sensual", emo2: "melancolica", base: "trapsoul" },
    pluggnb: { bpm: 134, voice: "bell", emo: "romantica", emo2: "elegante", base: "trapsoul" },
    phonk: { bpm: 130, voice: "bell", emo: "oscura", emo2: "agresiva", base: "trap" },
    latinfunk: { bpm: 108, voice: "brass", emo: "energica", emo2: "triunfal", base: "afro" },
  };
  function baseGenre(id) {
    if (GENRES[id]) return GENRES[id];
    const m = GENRE_META[id];
    return (m && GENRES[m.base]) || GENRES.trap;
  }
  function onGenreChange(genreId) {
    const meta = GENRE_META[genreId];
    const p = G.profiles[genreId === "rap" ? "boombap" : genreId];
    if (meta) {
      if (!userSetBpm) S.bpm = meta.bpm;
      if (el("voice") && Array.from(el("voice").options).some((o) => o.value === meta.voice)) {
        S.voice = meta.voice;
      }
      if (el("emo") && M.EMO[meta.emo]) el("emo").value = meta.emo;
      if (el("emo2") && M.EMO[meta.emo2]) el("emo2").value = meta.emo2;
    } else if (p) {
      const leadV = p.instrumentRoles?.lead;
      if (leadV && el("voice") && Array.from(el("voice").options).some((o) => o.value === leadV)) {
        S.voice = leadV;
      }
    }
    if (!userSetScale && p?.preferredScales?.[0] && MODES[p.preferredScales[0]]) {
      S.mode = p.preferredScales[0];
    }
    syncSettings();
    updateDelayTime();
    describe();
    newSeeds();
    if (S.ideas[0]?.map?.length && !S.notes.length) {
      S.chords = clone(S.ideas[0].map);
    }
    refresh(false);
  }
  function identity() {
    if (val("engine") === "genre" || !S.genre) return null;
    const main = S.genre === "rap" ? "boombap" : S.genre;
    const mix = G.normalize(
      [main, val("genre2"), val("genre3")].map((id, i) => ({
        id,
        weight: num("weight" + (i + 1)),
      })),
    );
    if (!mix.length) mix.push({ id: main, weight: 1 });
    return {
      mix,
      roles: Object.fromEntries(
        Object.entries(roles).map(([k, id]) => [k, val(id)]),
      ),
      memory: clone(memory),
      influence: num("personalWeight"),
      length: num("motifBars"),
      register: num("identityRegister"),
      jazz: num("jazzWeight") / 100,
      character: val("dembowCharacter"),
    };
  }
  function describe() {
    const rule = identity();
    const hint = el("genreHint");
    if (!rule) {
      el("blendInfo").textContent =
        "Activa un perfil y uno de los dos modos de motivos.";
      return false;
    }
    const p = G.pick({ identity: rule }, "lead", 0),
      b = G.pick({ identity: rule }, "bass", 0);
    const weights = rule.mix
      .map((x) => titles[x.id] + " " + Math.round(x.weight * 1000) / 10 + "%")
      .join(" · ");
    el("blendInfo").textContent = weights;
    hint.style.display = "block";
    hint.textContent =
      weights +
      " · " +
      (rule.length || p.motifLength.bars) +
      " c. · " +
      MODES[p.preferredScales[0]].name +
      " sugerida · " +
      (b.bassBehavior.glide
        ? "808 con slides"
        : b.id === "dembow"
          ? "Bajo de llamada y respuesta"
          : "Bajo de " + b.genre);
    return true;
  }
  function updateStats() {
    const m = memory.liked?.means;
    const top = (h) =>
      Object.entries(h || {})
        .sort((a, b) => b[1] - a[1])
        .slice(0, 3)
        .map((x) => x[0])
        .join(", ");
    el("personalInfo").textContent =
      (memory.liked?.count || 0) +
      " favoritas (incluye MIDI) · " +
      (memory.rejected?.count || 0) +
      " rechazadas" +
      (m
        ? " · Intervalos en semitonos " +
          (top(m.intervals) || "—") +
          " · Acordes " +
          (top(m.chords) || "—") +
          " · Síncopa " +
          Math.round(m.sync * 100) +
          " %"
        : "");
    el("mixPresets").replaceChildren();
    fill(
      "mixPresets",
      Object.fromEntries(Object.keys(presets).map((k) => [k, k])),
    );
  }
  function genreEvents() {
    updateStats();
    click("copyCells", () => {
      const p = G.profiles[S.genre];
      if (!p) throw Error("Selecciona uno de los perfiles de género.");
      const fmt = (a) => a.map((x) => x.join(" ")).join(" / ");
      el("customName").value = p.genre + " · propio";
      el("customRhythm").value = fmt(p.rhythmicCells);
      el("customSteps").value = fmt(p.melodicIntervals.patterns);
    });
    click("addGenre", () => {
      if (!identity()) throw Error("Activa el motor de motivos primero.");
      const id = "local_" + Date.now();
      const data = {
        id,
        base: S.genre,
        name: val("customName").trim(),
        rhythm: val("customRhythm"),
        steps: val("customSteps"),
      };
      G.derive(data);
      customProfiles[id] = data;
      localStorage.setItem(customKey, JSON.stringify(customProfiles));
      titles[id] = data.name;
      for (const key of ["genre2", "genre3", ...Object.values(roles)])
        el(key).add(new Option(data.name, id));
      activate(id, {
        genre2: "",
        genre3: "",
        roleLead: "",
        roleBass: "",
        roleChords: "",
        roleCounter: "",
      });
      el("proMsg").textContent = "Perfil creado · " + data.name;
    });
    for (const id of [
      "genre2",
      "genre3",
      "weight1",
      "weight2",
      "weight3",
      ...Object.values(roles),
      "motifBars",
      "identityRegister",
      "personalWeight",
      "jazzWeight",
      "dembowCharacter",
    ]) {
      el(id).addEventListener("input", describe);
      el(id).onchange = () => {
        stop();
        override = {};
        describe();
        rebuildAccLayers();
        renderAcc();
        drawRoll();
        persist();
      };
    }
    el("engine").addEventListener("change", () => {
      chooseGenres();
      syncSettings();
      newSeeds();
      refresh(false);
    });
    for (const id of ["preferScale", "recommendVoice"])
      click(id, () => {
        const rule = identity();
        if (!rule) throw Error("Elige un género en modo de motivos.");
        const p = G.pick({ identity: rule }, "lead", 0);
        if (id === "preferScale") {
          el("scale").value = p.preferredScales[0];
          el("scale").onchange({ target: el("scale") });
        } else {
          S.voice = p.instrumentRoles.lead;
          syncSettings();
          persist();
        }
      });
    function storePreference(f, like, key) {
      const next = G.learn(clone(memory), f, like, key);
      localStorage.setItem(memoryKey, JSON.stringify(next));
      memory = next;
      updateStats();
    }
    for (const id of ["likeSong", "rejectSong"])
      click(id, () => {
        if (!S.notes.length) throw Error("Aplica una idea al lienzo primero.");
        const q = project(),
          bassKey = ["bass", "sub", "synth"].find((k) => ACC.enabled[k]);
        const low = bassKey
          ? currentLayer(bassKey).map((n) => ({ ...n, t: ticks(n.s) }))
          : [];
        const f = G.features(q, low);
        if (!low.length)
          for (const k of ["movement", "bass", "bassSteps", "independence"])
            delete f[k];
        storePreference(
          f,
          id === "likeSong",
          q.o.identity ? G.signature(q.o.identity) : null,
        );
      });
    click("learnMidi", () => el("personalMidi").click());
    el("personalMidi").onchange = async (e) => {
      const file = e.target.files[0];
      if (!file) return;
      try {
        const sample = GenreMidi.analyze(await file.arrayBuffer());
        storePreference(sample.f, true, null);
        el("personalInfo").textContent +=
          " · Último MIDI: " +
          sample.notes +
          " notas, " +
          sample.chords +
          " acordes, " +
          sample.bass +
          " notas graves.";
      } catch (err) {
        el("personalInfo").textContent = err.message;
      } finally {
        e.target.value = "";
      }
    };
    click("forget", async () => {
      if (await askConfirm("¿Borrar solo las estadísticas de Jabreu Music?")) {
        localStorage.removeItem(memoryKey);
        memory = {};
        updateStats();
      }
    });
    click("saveMix", async () => {
      const name = val("mixName").trim();
      if (
        !name ||
        !identity() ||
        ["__proto__", "constructor", "prototype"].includes(name)
      )
        throw Error("Indica un nombre para el perfil y elige un género.");
      if (
        Object.hasOwn(presets, name) &&
        !(await askConfirm("¿Sustituir este perfil?"))
      )
        return;
      const state = settings();
      for (const k of [
        "mixName",
        "mixPresets",
        "seed",
        "fileType",
        "action",
        "style",
        "dynamic",
        "beginBar",
        "endBar",
      ])
        delete state[k];
      presets[name] = { genre: S.genre, state };
      localStorage.setItem(presetsKey, JSON.stringify(presets));
      updateStats();
      el("mixPresets").value = name;
    });
    function activate(genre, state) {
      S.genre = genre;
      restore(state);
      chooseGenres();
      override = {};
      syncSettings();
      newSeeds();
      refresh(false);
    }
    click("loadMix", () => {
      const x = presets[val("mixPresets")];
      if (!x) throw Error("Guarda un perfil primero.");
      activate(x.genre, x.state);
    });
    click("favoriteMix", () => {
      const key = Object.entries(memory.liked?.mixes || {}).sort(
        (a, b) => b[1] - a[1],
      )[0]?.[0];
      if (!key) throw Error("Marca una favorita con la mezcla activa.");
      const { mix, roles: selection } = JSON.parse(key);
      const state = {
        engine: "auto",
        genre2: mix[1]?.[0] || "",
        genre3: mix[2]?.[0] || "",
      };
      mix.forEach((pair, i) => (state["weight" + (i + 1)] = pair[1]));
      for (const [key, id] of Object.entries(roles))
        state[id] = selection[key] || "";
      activate(mix[0][0], state);
    });
  }
  const controls = Array.from(
    el("proPanel").querySelectorAll("input:not([type=file]),select"),
  );
  function settings() {
    return Object.fromEntries(
      controls.map((x) => [x.id, x.type === "checkbox" ? x.checked : x.value]),
    );
  }
  function restore(obj) {
    for (const x of controls)
      if (Object.hasOwn(obj, x.id)) {
        if (x.type === "checkbox") x.checked = obj[x.id];
        else x.value = obj[x.id];
        if (x.type === "range") x.nextElementSibling.value = x.value;
      }
  }
  const meter = () => val("meter").split("/").map(Number);
  const unit = () => (120 * meter()[0]) / meter()[1];
  const ticks = (s) => Math.round(s * unit());
  const clock = () => ({
    humanize: FX.humanize ? num("ctl_hum") : 0,
    seed: num("seed"),
    swing: num("swing") / 100,
    ternary: el("division").selectedIndex === 1,
  });
  function timed(n) {
    const o = clock(),
      a = M.timeMap(ticks(n.s), o),
      b = M.timeMap(ticks(n.s + n.d), o);
    return { ...n, s: a / unit(), d: Math.max(1, b - a) / unit() };
  }
  function glide(previous, n) {
    if (!previous) return null;
    const prev = timed(previous);
    const gap = ticks(timed(n).s) - ticks(prev.s + prev.d);
    if (gap >= 240) return null;
    return previous.slide ? previous.p : n.slideFrom;
  }
  function rawTime(s) {
    let lo = Math.max(0, s - 2),
      hi = s + 2;
    for (let i = 0; i < 12; i++) {
      const x = (lo + hi) / 2;
      if (timed({ s: x, d: 1 }).s < s) lo = x;
      else hi = x;
    }
    return hi;
  }
  const mode = () =>
    ({ dominant: "phrygDom", pentMinor: "pentMin" })[S.mode] || S.mode;
  const ctl = () =>
    Object.fromEntries(
      Object.keys(M.DEFAULT_CTL).map((k) => [k, num("ctl_" + k)]),
    );
  const localSeeds = {},
    ideasHistory = [];
  let override = {},
    lockedBars = [];
  function config(bars, seed) {
    const c = ctl();
    c.dens = clamp(
      c.dens + ({ sparse: -20, normal: 0, detailed: 20 }[S.density] || 0),
      0,
      100,
    );
    return {
      seed,
      bars,
      identity: identity(),
      freedom: val("freedom"),
      key: S.key,
      scaleId: mode(),
      ts: meter(),
      bpm: S.bpm,
      ctl: c,
      emotion: val("emo"),
      emotion2: val("emo2"),
      mix: num("blend"),
      modulate: val("modulate"),
      structure: val("form"),
      octave: num("lowOct"),
      inversions: el("useInv").checked,
      ...clock(),
      seed,
    };
  }
  function context(c) {
    const chord = M.mk(c.root, c.quality === "maj" ? "" : c.quality),
      lk = c.lk ?? S.key,
      ls = c.ls || mode();
    return M.annotate({
      t: ticks(c.s),
      d: ticks(c.d),
      bar: Math.floor(c.s / 16),
      key: S.key,
      lk,
      ls,
      chord,
      lock: !!c.locked,
      secondary: !!c.secondary,
      modulating: !!c.modulating,
      inv: c.inv ?? Math.max(0, M.chordPcs(chord).indexOf(pc(c.voicing?.[0]))),
      borrowed:
        c.borrowed ??
        M.chordPcs(chord).some((x) => !M.scalePcs(lk, ls).includes(x)),
    });
  }
  function map(bars) {
    const H = S.chords.filter((c) => c.s < bars * 16).map(context);
    H.forEach((s, i) => (s.d = (H[i + 1]?.t ?? ticks(bars * 16)) - s.t));
    return H;
  }
  function project(notes = S.notes, bars = S.bars) {
    const cfg = config(bars, num("seed")),
      o = {
        ...cfg,
        emotion: [cfg.emotion, cfg.emotion2],
        barT: ticks(16),
        g: cfg.ternary ? 160 : 120,
        pulse: cfg.ts[1] === 8 ? (cfg.ts[0] === 6 ? 720 : 240) : 480,
        camelot: M.camelot(S.key, M.SC[M.baseScale(mode())][2] === 3),
      };
    const q = M.attach({
      o,
      H: map(bars),
      lead: [],
      poly: [],
      acc: {},
      E: M.emotion(cfg.emotion, cfg.emotion2, cfg.mix / 100),
      lockedBars,
    });
    let release = 0;
    for (const n of [...notes].sort((a, b) => a.s - b.s || b.p - a.p)) {
      const t = ticks(n.s),
        d = Math.max(1, ticks(n.s + n.d) - t),
        main = n.role !== "chord" && t >= release;
      const z = {
        p: n.p,
        v: n.v,
        t,
        d,
        lock: !!n.locked,
        bar: Math.floor(n.s / 16),
        voice: main ? 0 : n.voice || 1,
        role: main ? "lead" : "harm",
        sourceId: n.id,
        strong: t % o.pulse === 0,
        fn: n.fn || "manual",
      };
      if (main) {
        q.lead.push(z);
        release = t + d;
      } else q.poly.push(z);
    }
    if (!q.lead.length && q.poly.length) {
      const n = q.poly.shift();
      n.voice = 0;
      n.role = "lead";
      q.lead.push(n);
    }
    return q;
  }
  function note(n) {
    return {
      id: id(),
      p: n.p,
      s: n.t / unit(),
      d: n.d / unit(),
      v: n.v,
      voice: n.voice,
      role: n.voice ? "chord" : "melody",
      locked: !!n.lock,
      fn: n.fn,
      slide: n.slide,
    };
  }
  function chord(s) {
    const item = buildChordObj(
      s.root,
      s.chord.q || "maj",
      s.roman,
      s.function,
      "closed",
      !!s.lock,
    );
    return {
      ...item,
      s: s.t / unit(),
      d: s.d / unit(),
      ls: s.ls,
      lk: s.lk,
      inv: s.inv,
      secondary: s.secondary,
      borrowed: s.borrowed,
      modulating: s.modulating,
      voicing: M.chordNotes({ H: [s] }).map((n) => n.p),
    };
  }
  function proposal(q, name, why) {
    if (q.o.bars > 32) throw Error("La propuesta supera los 32 compases.");
    return {
      name,
      why,
      project: q,
      notes: sorted(q.lead.concat(q.poly).map(note)),
      map: q.H.map(chord),
      bars: q.o.bars,
      kind: "assisted",
      theory:
        M.progressionText(q) +
        (q.eval?.identity
          ? " · Afinidad heurística " +
            Math.round(q.eval.identity.fit * 100) +
            " %"
          : ""),
    };
  }
  function bank(ideas, title) {
    S.ideas = ideas;
    showBank(title);
    setStatus("Escucha las propuestas. Usa una idea para aplicarla al lienzo.");
  }
  function generate() {
    const bars = S.seedBars;
    if (!S.chords.length) generateChordCycle(bars, true);
    const cycle = map(bars);
    const ideas = ["A", "B", "C"].map((letter, i) => {
      const cfg = config(bars, num("seed") + i * 101);
      if (val("engine") === "cycle") cfg.harmony = cycle;
      else if (cycle.some((c) => c.lock)) {
        const h = M.buildHarmony(
          { ...cfg, barT: ticks(16) },
          M.mkRng(cfg.seed),
          M.emotion(cfg.emotion, cfg.emotion2, cfg.mix / 100),
        );
        const cuts = [
          ...new Set([
            0,
            ...cycle.map((s) => s.t),
            ...h.map((s) => s.t),
            ticks(bars * 16),
          ]),
        ].sort((a, b) => a - b);
        cfg.harmony = cuts.slice(0, -1).map((t, j) => {
          const old = M.harmonyAt(cycle, t);
          return {
            ...(old.lock ? old : M.harmonyAt(h, t)),
            t,
            d: cuts[j + 1] - t,
            bar: Math.floor(t / ticks(16)),
          };
        });
      }
      cfg.acc = Object.keys(instruments)
        .filter((k) => ACC.enabled[k])
        .map(inst);
      cfg.history = ideasHistory.slice(-8);
      if (cfg.identity) cfg.tries = 8;
      const q = M.compose(cfg);
      const shift = { low: -12, mid: 0, high: 12 }[S.register];
      for (const n of q.lead.concat(q.poly))
        n.p = fitPitch(n.p + shift, 24, 108);
      const item = proposal(
        q,
        "Idea " + letter + " · " + q.o.formName,
        val("emo") +
          " + " +
          val("emo2") +
          " · " +
          q.o.camelot +
          " · Semilla " +
          cfg.seed +
          (q.eval.pass ? "" : " · Revisar frase"),
      );
      if (playTexture !== "mono") {
        if (typeof VoicingCraft !== "undefined") {
          const crafted = VoicingCraft.craftIdea(
            i,
            playTexture,
            item.map,
            item.notes,
            num("seed"),
          );
          item.notes = sorted(crafted.notes);
          if (crafted.label) item.name = "Idea " + letter + " · " + crafted.label;
          if (crafted.desc) item.why = crafted.desc;
        } else {
          item.notes = applyTexture(item.notes, item.map, playTexture, i + num("seed"));
        }
      }
      return item;
    });
    bank(ideas, "Ideas melódicas A / B / C");
  }
  function apply(idea) {
    stop();
    history();
    S.repairs = {};
    const q = idea.project;
    if (q.o.identity) el("seed").value = q.o.seed;
    S.notes = clone(idea.notes);
    S.chords = clone(idea.map);
    S.key = q.o.key;
    S.mode = q.o.scaleId;
    S.bars = q.o.bars;
    S.bpm = q.o.bpm;
    S.name = idea.name;
    S.selected = null;
    S.cursor = 0;
    S.editingChord = -1;
    override = {};
    lockedBars = q.lockedBars || [];
    if (idea.section) {
      ACC.enabled[idea.section] = true;
      override[idea.section] = q.acc[inst(idea.section)];
    }
    ideasHistory.push(q.lead);
    if (ideasHistory.length > 12) ideasHistory.shift();
    syncSettings();
    rebuildAccLayers();
    refresh(true);
    el("editor").scrollIntoView({ block: "start" });
  }

  function preview(idea) {
    if (idea.preview) return idea.preview;
    if (!idea.project?.o.identity || !el("previewBass").checked) return [];
    const k = ["bass", "sub", "synth"].find((x) => ACC.enabled[x]) || "bass";
    return [
      {
        key: k,
        volume: ACC.volumes[k],
        notes: layer(idea.project, k, ACC.variants[k], true),
        previewBass: true,
      },
    ];
  }
  function layer(q, k, v, previewing = false) {
    if (
      !previewing &&
      S.repairs?.[k]?.variant === v &&
      S.repairs[k].map === JSON.stringify(S.chords)
    )
      return clone(S.repairs[k].notes);
    const name = inst(k),
      variant = "ABC"[v];
    const notes =
      (!previewing && override[k]?.[variant]) ||
      M.accompany(q, name, variant, localSeeds[k]);
    const out = notes.map((n, i) => ({
      ...note(n),
      slideFrom: notes[i - 1]?.slide ? notes[i - 1].p : null,
    }));
    if (k === "bass" && ACC.enabled.drums && ACC.kickLock) {
      for (const kick of currentLayer("drums").filter((n) => n.p === 36)) {
        const prev = out.find((n) => n.s < kick.s && n.s + n.d > kick.s + 1);
        if (prev && kick.s - prev.s > 0.5) {
          const d = prev.s + prev.d - kick.s;
          prev.d = kick.s - prev.s;
          out.push({ ...prev, s: kick.s, d, slideFrom: null });
        }
      }
    }
    return sorted(out);
  }
  function layers() {
    const q = project();
    ACC.layers.drums = [0, 1, 2].map(
      (v) =>
        (typeof AccEngine !== "undefined" && AccEngine.generate("drums", v)) ||
        accSafe(accDrums(v, S.bars), S.bars * 16),
    );
    for (const k in instruments)
      ACC.layers[k] = [0, 1, 2].map(
        (v) =>
          (typeof AccEngine !== "undefined" && AccEngine.generate(k, v)) ||
          layer(q, k, v),
      );
  }
  function regenButton(card, k) {
    if (typeof AccEngine !== "undefined") {
      AccEngine.enhanceCard(card, k);
      return;
    }
    if (k === "drums" || val("engine") === "genre") return;
    const b = document.createElement("button");
    b.textContent = "↻ Regenerar pista";
    b.onclick = () => {
      stop();
      delete override[k];
      if (S.repairs) delete S.repairs[k];
      localSeeds[k] = (localSeeds[k] ?? num("seed")) + 17;
      const q = project();
      ACC.layers[k] = [0, 1, 2].map((v) => layer(q, k, v));
      renderAcc();
      drawRoll();
    };
    card.querySelector(".acc-buttons").append(b);
  }
  function range() {
    const a = Math.floor(num("beginBar")),
      b = Math.floor(num("endBar"));
    if (a < 1 || a > b || b > S.bars)
      throw Error("Selecciona compases dentro del lienzo.");
    return [ticks((a - 1) * 16), ticks(b * 16)];
  }
  function explain(q) {
    const a = T.analyze(q);
    const info =
      a.key.candidates
        .map((k) => k.name + " " + Math.round(k.confianza * 100) + "%")
        .join(" · ") + (a.key.ambiguo ? " · Ambigua" : "");
    const paths = a.paths.map((p, i) =>
      proposal(
        T.lab(q, "path", 0, "minor", p.H),
        "Ciclo " + (i + 1),
        "Confianza relativa " + Math.round(p.confidence * 100) + "%",
      ),
    );
    bank(paths, "Alternativas armónicas");
    const low = ["bass", "sub", "synth"].find((k) => ACC.enabled[k]);
    const matches = G.recognize(
      q,
      low ? currentLayer(low).map((n) => ({ ...n, t: ticks(n.s) })) : [],
    );
    el("proMsg").textContent = [
      "Perfiles afines por rasgos · " +
        matches
          .slice(0, 3)
          .map((x) => x.name)
          .join(", "),
      info,
      "Escalas cercanas · " + a.scales.map((s) => s.name).join(", "),
      a.outside.length +
        " fuera de escala · " +
        a.tensions.length +
        " tensiones · " +
        a.conflicts.length +
        " posibles conflictos " +
        a.conflicts
          .slice(0, 5)
          .map((n) => midiName(n.p) + " @" + n.t)
          .join(", "),
      "Posibles cambios · " +
        (a.changes.map((x) => x.join(" ")).join(", ") || "sin indicios"),
      ...a.windows.map(
        (w) =>
          "Tick " +
          w.t +
          " · " +
          (w.explicit.length
            ? "Explícito " + w.explicit.join("/")
            : "Implícito " + (w.alts[0]?.name || "—")),
      ),
    ].join(" · ");
  }
  function click(id, fn) {
    el(id).onclick = async () => {
      try {
        el("proMsg").textContent = "";
        await fn();
      } catch (e) {
        el("proMsg").textContent = e.message;
        setStatus(e.message);
      }
    };
  }
  function midiTracks(tracks) {
    return tracks.map((tr, i) => ({
      soundFont: tr.soundFont,
      name: tr.name,
      ch: tr.drums ? 9 : (tr.ch ?? (i % 15) + (i % 15 >= 9 ? 1 : 0)),
      prog: tr.prog,
      notes: sorted(tr.notes).map((n) => {
        const z = timed(n);
        return { t: ticks(z.s), d: ticks(z.d), p: n.p, v: n.v, slide: n.slide };
      }),
    }));
  }
  function midi(tracks, bpm) {
    return M.toMidi(midiTracks(tracks), { bpm, ts: meter() });
  }
  async function exportFile() {
    const q = project(),
      f = val("fileType");
    const tracks = [
      {
        name: "Principal",
        notes: q.lead.map(note),
        prog: 80,
        soundFont: SFPlayer.patch("lead"),
      },
      {
        name: "Voces",
        notes: q.poly.map(note),
        prog: 80,
        soundFont: SFPlayer.patch("chord"),
      },
    ];
    if (f === "lead") tracks.pop();
    if (f === "chord")
      tracks.splice(0, 2, {
        name: "Acordes",
        notes: S.chords.flatMap((c) =>
          c.voicing.map((p) => ({ s: c.s, d: c.d, p, v: 78 })),
        ),
      });
    if (f === "all" || f === "wav")
      for (const tr of selectedAccTracks())
        if (tr.key !== "drums" || f !== "wav")
          tracks.push({
            name: tr.label,
            soundFont: SFPlayer.patch(tr.key),
            notes: tr.notes,
            drums: tr.key === "drums",
            prog: M.INST[inst(tr.key)]?.prog,
          });
    if (!tracks.some((t) => t.notes.length) && !["json", "txt"].includes(f))
      throw Error("El lienzo está vacío.");
    const data =
      f === "json"
        ? M.harmonicMapJSON(q)
        : f === "txt"
          ? M.progressionText(q)
          : f === "wav"
            ? (await AudioEngine.wav(midiTracks(tracks), S.bpm)).buffer
            : midi(tracks, S.bpm);
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([data]));
    a.download =
      "MUSA10-" + f + "." + (["json", "txt", "wav"].includes(f) ? f : "mid");
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  }
  function color(n) {
    const c = chordAtStep(n.s);
    return {
      fundamental: "#f0bc75",
      estructural: "#7bc9ac",
      tensión: "#ba9de7",
      paso: "#87b8e8",
      cromática: "#f49085",
    }[T.classify(n, context(c))];
  }
  function label(n, w) {
    const c = chordAtStep(n.s),
      degree = M.SC[c.ls || mode()].indexOf(pc(n.p - (c.lk ?? S.key))) + 1;
    return (
      (n.locked ? "◆" : "") +
      midiName(n.p) +
      (w > 52 ? " " + (degree || "♯") + " V" + (n.voice || 0) : "")
    );
  }
  function start() {
    genreEvents();
    // Semilla fresca al iniciar para el usuario (mantiene determinismo en pruebas automatizadas)
    if (typeof navigator !== "undefined" && !navigator.webdriver) {
      if (el("engine").value === "genre") {
        el("engine").value = "auto";
        chooseGenres();
      }
      el("seed").value = Math.floor(Math.random() * 900000) + 1000;
      if (typeof AccEngine !== "undefined") {
        for (const k of ["bass", "piano", "keys", "guitar", "pad", "counter", "drums"]) {
          AccEngine.nextTake(k);
        }
      }
      newSeeds();
      if (S.ideas[0]?.notes?.length) {
        S.notes = clone(S.ideas[0].notes).map((n) => ({ ...n, id: id() }));
        if (S.ideas[0].map?.length) S.chords = clone(S.ideas[0].map);
        S.name = S.ideas[0].name;
        rebuildAccLayers();
        refresh(true);
      }
    }
    el("bpm").addEventListener("change", () => (userSetBpm = true));
    el("scale").addEventListener("change", () => (userSetScale = true));
    el("freedom").onchange = () => {
      stop();
      S.repairs = {};
      newSeeds();
      refresh(false);
    };
    for (const x of controls)
      if (x.type === "range")
        x.oninput = () => (x.nextElementSibling.value = x.value);
    for (const id of [
      "engine",
      "meter",
      "division",
      "useInv",
      "lowOct",
      "ctl_bass",
      "seed",
      "swing",
      "ctl_hum",
    ])
      el(id).onchange = () => {
        stop();
        override = {};
        rebuildAccLayers();
        renderAcc();
        drawRoll();
        persist();
      };
    el("melTech").onchange = (e) => {
      S.melTech = e.target.value;
      el("engine").value = "genre";
      newSeeds();
      refresh(false);
    };
    click("newSeed", () => {
      el("seed").value =
        crypto.getRandomValues(new Uint32Array(1))[0] % 1000000;
      newSeeds();
    });
    click("lockRegion", () => {
      const [a, b] = range(),
        notes = S.notes.filter((n) => ticks(n.s) < b && ticks(n.s + n.d) > a);
      if (!notes.length) throw Error("Selecciona una frase con notas.");
      history();
      const lock = notes.some((n) => !n.locked);
      for (const n of notes) n.locked = lock;
      const bars = new Set(lockedBars);
      for (let t = a; t < b; t += ticks(16))
        lock ? bars.add(t / ticks(16)) : bars.delete(t / ticks(16));
      lockedBars = [...bars];
      refresh();
    });
    for (const k of ["lockSingle", "applyVelocity"])
      click(k, () => {
        const n = selectedNote();
        if (!n) throw Error("Selecciona una nota en el lienzo.");
        history();
        if (k === "lockSingle") n.locked = !n.locked;
        else if (!n.locked) n.v = num("dynamic");
        refresh();
      });
    click("regenRegion", () => {
      const q = project(),
        [a, b] = range();
      const ideas = [1, 2, 3].map((i) =>
        proposal(
          M.regenerateRegion(T.copy(q), a, b, num("seed") + i * 47),
          "Región " + i,
          "Conserva notas fijadas y el resto de la frase.",
        ),
      );
      bank(ideas, "Variaciones locales");
    });
    click("analyze", () => {
      if (!S.notes.length) throw Error("Usa o escribe una idea primero.");
      explain(project());
    });
    click("tryStyle", () => {
      const style = val("style"),
        q = T.lab(project(), style, num("dest"), val("destMode"));
      el("auditionWithChords").checked = true;
      bank(
        [proposal(q, T.styles[style], "Conserva las notas del lienzo.")],
        "Laboratorio armónico",
      );
    });
    click("tryAction", () => {
      const act = val("action"),
        k = val("sectionTrack"),
        src = project();
      if (act === "section" && ACC.enabled[k])
        src.acc[inst(k)] = Object.fromEntries(
          ["A", "B", "C"].map((v, i) => [
            v,
            ACC.layers[k][i].map((n) => ({
              ...n,
              t: ticks(n.s),
              d: ticks(n.d),
            })),
          ]),
        );
      const q = T.assist(src, act, ...range(), inst(k), num("seed") + 29);
      const item = proposal(q, T.actions[act], "Compara antes de aplicar.");
      if (act === "section") {
        item.section = k;
        item.preview = [
          {
            key: k,
            volume: ACC.volumes[k],
            notes: q.acc[inst(k)]["ABC"[ACC.variants[k]]].map(note),
          },
        ];
      }
      bank([item], "Compositor asistido");
    });
    click("saveFile", exportFile);
  }
  return {
    note,
    preview,
    describe,
    meter,
    unit,
    layers,
    extra: (k, v) => layer(project(), k, v),
    generate,
    apply,
    start,
    settings,
    restore,
    project,
    timed,
    glide,
    rawTime,
    color,
    label,
    midi,
    variants,
    sound,
    regenButton,
    onGenreChange,
    baseGenre,
    applyTexture,
    setTexture,
    getTexture,
  };
})();
