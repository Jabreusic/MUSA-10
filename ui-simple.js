const SimpleUI = (() => {
  let currentMode = "new";
  let dragDepth = 0;

  function showFeedback(msg, isWarn = false) {
    const box = el("wfFeedback");
    if (!box) return;
    box.textContent = msg;
    box.classList.toggle("warn", isWarn);
    box.classList.toggle("show", !!msg);
  }

  function noteStatusText() {
    const n = S.notes ? S.notes.length : 0;
    const ch = S.chords ? S.chords.length : 0;
    if (!n) return { text: "Lienzo vacío · dibuja o arrastra .mid", empty: true };
    return {
      text: `${n} nota${n === 1 ? "" : "s"} · ${ch} acorde${ch === 1 ? "" : "s"}`,
      empty: false,
    };
  }

  function updateBadge() {
    const badge = el("wfNoteBadge");
    if (!badge) return;
    const st = noteStatusText();
    badge.textContent = st.text;
    badge.classList.toggle("empty", st.empty);
  }

  function ensureNotes() {
    if (S.notes && S.notes.length > 0) return true;
    showFeedback(
      "Primero pon algunas notas: dibuja en el piano roll, arrastra un archivo .mid desde tu PC/FL Studio, o usa el teclado.",
      true,
    );
    return false;
  }

  async function importMidiFile(file) {
    if (!file) return;
    const name = file.name || "";
    if (/\.fsc$/i.test(name)) {
      const msg =
        "Este archivo es .fsc (formato privado de FL Studio). En FL Studio presiona Shift+Ctrl+M (Export as MIDI file) y arrastra el .mid aquí.";
      setStatus(msg);
      showFeedback(msg, true);
      return;
    }
    if (!/\.midi?$/i.test(name)) {
      const msg = "Solo puedes arrastrar archivos MIDI (.mid o .midi) aquí.";
      setStatus(msg);
      showFeedback(msg, true);
      return;
    }
    const handler = el("midiInput")?.onchange;
    if (handler) {
      await handler({ target: { files: [file] } });
      updateBadge();
      showFeedback(
        `MIDI «${name}» cargado (${S.notes.length} notas). Ya puedes armonizarlo, continuarlo o crearle acompañamiento.`,
      );
    }
  }

  async function runStudioAction(actionKey, fallbackBtnId, successMsg) {
    if (!ensureNotes()) return;
    el("beginBar").value = 1;
    el("endBar").value = Math.max(1, S.bars || 4);
    if (el("engine").value === "genre" && fallbackBtnId && el(fallbackBtnId)) {
      el(fallbackBtnId).click();
      showFeedback(successMsg);
      scrollBankIntoView();
      return;
    }
    if (el("engine").value === "genre") el("engine").value = "cycle";
    el("action").value = actionKey;
    await el("tryAction").onclick();
    if (el("proMsg").textContent) {
      showFeedback(el("proMsg").textContent, true);
    } else {
      showFeedback(successMsg);
      scrollBankIntoView();
    }
  }

  function scrollBankIntoView() {
    const bank = el("ideaBank");
    if (bank) bank.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }

  function applyAccPreset(keys, label) {
    stop();
    for (const k in ACC.enabled) ACC.enabled[k] = keys.includes(k);
    rebuildAccLayers();
    renderAcc();
    drawRoll();
    showFeedback(
      `Combo «${label}» activado. Pulsa «▶ Escuchar todo junto» para oírlo.`,
    );
  }

  function wireDropzone(id) {
    const dz = el(id);
    if (!dz) return;
    dz.onclick = () => el("importMidi").click();
    dz.ondragover = (e) => {
      e.preventDefault();
      dz.classList.add("over");
    };
    dz.ondragleave = () => dz.classList.remove("over");
    dz.ondrop = (e) => {
      e.preventDefault();
      e.stopPropagation();
      dz.classList.remove("over");
      const file = e.dataTransfer?.files?.[0];
      if (file) importMidiFile(file);
    };
  }

  function renderGuide(mode) {
    const g = el("wfGuide");
    if (!g) return;
    const st = noteStatusText();
    const badgeHtml = `<span id="wfNoteBadge" class="wf-badge${st.empty ? " empty" : ""}">${st.text}</span>`;

    if (mode === "new") {
      const textureOpts =
        typeof VoicingCraft !== "undefined"
          ? VoicingCraft.STYLES.map(
              ([id, label]) => `<option value="${id}">${label}</option>`,
            ).join("")
          : `<option value="varied">🎛 Variado</option>`;
      const catPills =
        typeof Recipes !== "undefined" && Recipes.CATEGORIES
          ? Recipes.CATEGORIES.map(
              ([id, label], idx) =>
                `<button class="wf-cat-pill${idx === 0 ? " active" : ""}" data-cat="${id}">${label}</button>`,
            ).join("")
          : "";
      const renderRecipeButtons = (cat = "all") =>
        typeof Recipes !== "undefined"
          ? Recipes.catalog
              .filter((r) => cat === "all" || r.cat === cat)
              .map(
                (r) =>
                  `<button class="wf-recipe-btn" data-recipe="${r.id}"><strong>${r.icon} ${r.label}</strong><span>${r.short}</span></button>`,
              )
              .join("")
          : "";
      g.innerHTML = `
        <div class="wf-guide-head">
          <h3>✦ ¿Qué quieres crear?</h3>
          ${badgeHtml}
        </div>
        <div>
          <div class="wf-step-label">Cómo toca el instrumento (12 técnicas reales)</div>
          <div class="wf-inline-row">
            <select id="wfTexture" aria-label="Textura musical">${textureOpts}</select>
          </div>
        </div>
        <div>
          <div class="wf-step-label">O elige una pieza lista (29 estilos · 1 clic)</div>
          <div class="wf-cat-row" id="wfCatRow">${catPills}</div>
          <div class="wf-recipe-grid" id="wfRecipeGrid">${renderRecipeButtons("all")}</div>
        </div>
        <div id="wfDropNew" class="wf-dropzone">📂 O arrastra un archivo <strong>.mid</strong> aquí (clic para buscar)</div>
        <div class="wf-quick-row">
          <button id="wfGoBlank" class="ghost">Empezar lienzo vacío</button>
        </div>
        <div id="wfFeedback" class="wf-feedback"></div>
      `;
      const texSel = el("wfTexture");
      if (texSel && typeof Composer !== "undefined") {
        texSel.value = Composer.getTexture();
        texSel.onchange = () => {
          Composer.setTexture(texSel.value);
          newSeeds();
          if (S.ideas[0]?.notes?.length) {
            history();
            S.notes = clone(S.ideas[0].notes).map((n) => ({ ...n, id: id() }));
            if (S.ideas[0].map?.length) S.chords = clone(S.ideas[0].map);
            S.name = S.ideas[0].name;
            rebuildAccLayers();
            refresh(true);
          }
          showFeedback(
            `Textura «${texSel.options[texSel.selectedIndex].text}» aplicada al lienzo. También tienes B y C en el banco.`,
          );
        };
      }
      const bindRecipes = () => {
        el("wfRecipeGrid")
          ?.querySelectorAll("[data-recipe]")
          .forEach((btn) => {
            btn.onclick = () => {
              el("wfRecipeGrid")
                .querySelectorAll("[data-recipe]")
                .forEach((x) => x.classList.remove("active"));
              btn.classList.add("active");
              const rec = Recipes.run(btn.dataset.recipe);
              if (rec) {
                showFeedback(
                  `${rec.icon} ${rec.label} aplicado al lienzo en ${NAMES[S.key]} (${rec.bpm} BPM). Pulsa otra vez para nueva variación o prueba B/C abajo.`,
                );
              }
            };
          });
      };
      bindRecipes();
      el("wfCatRow")
        ?.querySelectorAll("[data-cat]")
        .forEach((pill) => {
          pill.onclick = () => {
            el("wfCatRow")
              .querySelectorAll("[data-cat]")
              .forEach((x) => x.classList.remove("active"));
            pill.classList.add("active");
            el("wfRecipeGrid").innerHTML = renderRecipeButtons(pill.dataset.cat);
            bindRecipes();
          };
        });
      el("wfGoBlank").onclick = () => el("blank").click();
      wireDropzone("wfDropNew");
      return;
    }

    if (mode === "harmonize") {
      const styleOpts = Array.from(el("style").options)
        .map((o) => `<option value="${o.value}">${o.textContent}</option>`)
        .join("");
      g.innerHTML = `
        <div class="wf-guide-head">
          <h3>🎹 Armonizar mi melodía</h3>
          ${badgeHtml}
        </div>
        <div>
          <div class="wf-step-label">1. Pon tu melodía</div>
          <div id="wfDropHarm" class="wf-dropzone" style="margin-bottom:6px">📂 Arrastra un <strong>.mid</strong> aquí o haz clic para importar</div>
          <div class="wf-quick-row">
            <button id="wfHBlank" class="ghost">Lienzo vacío</button>
            <button id="wfHMic" class="ghost">● Tararear</button>
          </div>
        </div>
        <div>
          <div class="wf-step-label">2. Elige cómo armonizarla</div>
          <div class="wf-action-grid">
            <button id="wfHAnalyze" class="primary wf-span2">🎯 Proponer 3 progresiones de acordes</button>
            <button id="wfHTriads" class="primary2">🎹 + Tríadas al lienzo</button>
            <button id="wfHFifths" class="primary2">⚡ + Quintas (1–5–8)</button>
            <button id="wfHHarm">🎶 Armonizar notas</button>
            <button id="wfHSecond">✨ Añadir 2ª voz</button>
            <button id="wfHBlocks">🧱 Frase a acordes</button>
            <button id="wfHFit">🧲 Ajustar a acordes</button>
          </div>
        </div>
        <div>
          <div class="wf-step-label">O prueba otro color armónico</div>
          <div class="wf-inline-row">
            <select id="wfStyleSelect" aria-label="Estilo armónico">${styleOpts}</select>
            <button id="wfHTryStyle">Probar</button>
          </div>
        </div>
        <div id="wfFeedback" class="wf-feedback"></div>
      `;
      wireDropzone("wfDropHarm");
      el("wfStyleSelect").value = el("style").value;
      el("wfStyleSelect").onchange = (e) => (el("style").value = e.target.value);
      el("wfHBlank").onclick = () => {
        el("blank").click();
        showFeedback(
          "Lienzo limpio. Dibuja tu melodía en el piano roll o activa «🎹 Teclado» arriba del lienzo.",
        );
      };
      el("wfHMic").onclick = () => el("recordMic").click();
      el("wfHAnalyze").onclick = async () => {
        if (!ensureNotes()) return;
        el("auditionChords").checked = true;
        el("auditionWithChords").checked = true;
        await el("analyze").onclick();
        showFeedback(
          "Listo: escucha las 3 progresiones propuestas abajo y pulsa «Usar idea» en la que más te guste.",
        );
        scrollBankIntoView();
      };
      const applyCanvasTexture = (tex, label) => {
        if (!ensureNotes()) return;
        if (!S.chords.length) generateChordCycle(Math.max(S.bars, 4), false);
        stop();
        history();
        S.notes = Composer.applyTexture(S.notes, S.chords, tex, S.notes.length);
        refresh(false);
        updateBadge();
        showFeedback(`Listo: se añadieron ${label} en el mismo instrumento. Pulsa ▶ Escuchar (o ↶ para deshacer).`);
      };
      el("wfHTriads").onclick = () => applyCanvasTexture("triads", "tríadas completas con variaciones");
      el("wfHFifths").onclick = () => applyCanvasTexture("fifths", "quintas y octavas (1–5–8)");
      el("wfHHarm").onclick = () => {
        el("auditionChords").checked = true;
        el("auditionWithChords").checked = true;
        runStudioAction(
          "harm",
          "injectChords",
          "Propuesta de armonización lista en el banco de abajo. Escúchala y pulsa «Usar idea».",
        );
      };
      el("wfHSecond").onclick = () =>
        runStudioAction(
          "second",
          "harmonizeMelody",
          "Segunda voz creada en el banco de abajo. Escúchala antes de aplicar.",
        );
      el("wfHBlocks").onclick = () =>
        runStudioAction(
          "blocks",
          "injectChords",
          "Frase convertida en acordes en el banco de abajo.",
        );
      el("wfHFit").onclick = () => {
        if (!ensureNotes()) return;
        el("fitToChords").click();
        showFeedback("Notas ajustadas al ciclo armónico activo.");
      };
      el("wfHTryStyle").onclick = async () => {
        if (!ensureNotes()) return;
        el("style").value = el("wfStyleSelect").value;
        el("auditionChords").checked = true;
        el("auditionWithChords").checked = true;
        await el("tryStyle").onclick();
        showFeedback(
          "Nueva armonía propuesta en el banco de abajo. Escúchala y aplica si te convence.",
        );
        scrollBankIntoView();
      };
      return;
    }

    if (mode === "continue") {
      g.innerHTML = `
        <div class="wf-guide-head">
          <h3>↗ Seguir o variar melodía</h3>
          ${badgeHtml}
        </div>
        <div>
          <div class="wf-step-label">1. Tu melodía inicial</div>
          <div id="wfDropCont" class="wf-dropzone" style="margin-bottom:6px">📂 Arrastra un <strong>.mid</strong> aquí o haz clic para importar</div>
          <div class="wf-quick-row">
            <button id="wfCBlank" class="ghost">Lienzo vacío</button>
            <button id="wfCMic" class="ghost">● Tararear</button>
          </div>
        </div>
        <div>
          <div class="wf-step-label">2. ¿Qué quieres que haga MUSA?</div>
          <div class="wf-action-grid">
            <button id="wfCExtend" class="primary wf-span2">↗ Continuar mi melodía</button>
            <button id="wfCAnswer" class="primary2">💬 Crear respuesta</button>
            <button id="wfCDevelop" class="primary2">🔁 Desarrollar motivo</button>
            <button id="wfCEnding">🏁 Cerrar / final</button>
            <button id="wfCPitch">🎵 Otras notas</button>
            <button id="wfCRhythm" class="wf-span2">🥁 Mismas notas, otro ritmo</button>
          </div>
        </div>
        <div>
          <div class="wf-step-label">Ajustes rápidos de carácter</div>
          <div class="wf-pill-row">
            <button data-act="dark">🌑 Más oscura</button>
            <button data-act="hook">✨ Más gancho</button>
            <button data-act="tense">⚡ Más tensión</button>
            <button data-act="resolve">✅ Resolver</button>
            <button data-act="simple">🫧 Simplificar</button>
          </div>
        </div>
        <div id="wfFeedback" class="wf-feedback"></div>
      `;
      wireDropzone("wfDropCont");
      el("wfCBlank").onclick = () => {
        el("blank").click();
        showFeedback(
          "Lienzo limpio. Escribe un motivo corto y luego pulsa «Continuar mi melodía».",
        );
      };
      el("wfCMic").onclick = () => el("recordMic").click();
      el("wfCExtend").onclick = () =>
        runStudioAction(
          "extend",
          "continueIdea",
          "Continuación lista en el banco de abajo. Escucha y aplica si te gusta.",
        );
      el("wfCAnswer").onclick = () =>
        runStudioAction(
          "answer",
          "continueIdea",
          "Respuesta melódica lista en el banco de abajo.",
        );
      el("wfCDevelop").onclick = () =>
        runStudioAction(
          "develop",
          "repeatMotif",
          "Desarrollo del motivo listo en el banco de abajo.",
        );
      el("wfCEnding").onclick = () =>
        runStudioAction(
          "ending",
          "closePhrase",
          "Propuesta de cierre lista en el banco de abajo.",
        );
      el("wfCPitch").onclick = () =>
        runStudioAction(
          "pitch",
          "varyPitch",
          "Variación melódica (mismo ritmo) lista abajo.",
        );
      el("wfCRhythm").onclick = () =>
        runStudioAction(
          "rhythm",
          "varyRhythm",
          "Variación rítmica (mismas notas) lista abajo.",
        );
      g.querySelectorAll("[data-act]").forEach((btn) => {
        btn.onclick = () =>
          runStudioAction(
            btn.dataset.act,
            null,
            `Propuesta «${btn.textContent.trim()}» lista en el banco de abajo.`,
          );
      });
      return;
    }

    if (mode === "accompany") {
      const trackOpts = Array.from(el("sectionTrack").options)
        .map((o) => `<option value="${o.value}">${o.textContent}</option>`)
        .join("");
      g.innerHTML = `
        <div class="wf-guide-head">
          <h3>🎸 Crear acompañamiento</h3>
          ${badgeHtml}
        </div>
        <p>Las capas de acompañamiento aparecen arriba a la derecha, sincronizadas a tus notas y acordes.</p>
        <div>
          <div class="wf-step-label">1. Combos rápidos (1 clic)</div>
          <div class="wf-action-grid">
            <button id="wfPresetDembow" class="primary2">🇩🇴 Dembow RD (Bajo + Batería)</button>
            <button id="wfPresetUrban" class="primary2">🔥 Trap / Urbano (808 + Keys)</button>
            <button id="wfPresetPiano">🎹 Piano y Bajo</button>
            <button id="wfPresetAtmos">🌌 Pad + Strings + Sub</button>
          </div>
        </div>
        <div>
          <div class="wf-step-label">2. Escuchar o exportar a FL Studio</div>
          <div class="wf-action-grid">
            <button id="wfAPlay" class="primary wf-span2">▶ Escuchar todo junto</button>
            <button id="wfARegen">↻ Regenerar capas</button>
            <button id="wfAZip" class="primary2">📦 Proyecto (.zip)</button>
            <button id="wfAExport" class="wf-span2">MIDI multipista ↓</button>
          </div>
        </div>
        <div>
          <div class="wf-step-label">Acompañar solo esta sección</div>
          <div class="wf-inline-row">
            <select id="wfTrackSelect" aria-label="Instrumento">${trackOpts}</select>
            <button id="wfASection">Proponer</button>
          </div>
        </div>
        <div id="wfFeedback" class="wf-feedback"></div>
      `;
      el("wfTrackSelect").value = el("sectionTrack").value;
      el("wfTrackSelect").onchange = (e) =>
        (el("sectionTrack").value = e.target.value);
      el("wfPresetDembow").onclick = () => {
        if (el("genre").value !== "dembow") {
          el("genre").value = "dembow";
          el("genre").dispatchEvent(new Event("change"));
        }
        if (typeof AccEngine !== "undefined") {
          AccEngine.setStyle("bass", "dembow_kick");
          AccEngine.setStyle("drums", "dembow_rd");
        }
        applyAccPreset(["bass", "drums"], "Dembow RD (Bajo pisando Kick)");
      };
      el("wfPresetUrban").onclick = () => {
        if (typeof AccEngine !== "undefined") {
          AccEngine.setStyle("bass", "trap_808");
          AccEngine.setStyle("keys", "neosoul");
          AccEngine.setStyle("drums", "trap_sparse");
        }
        applyAccPreset(["bass", "keys", "drums"], "Trap / Urbano");
      };
      el("wfPresetPiano").onclick = () => {
        if (typeof AccEngine !== "undefined") {
          AccEngine.setStyle("bass", "rap_walk");
          AccEngine.setStyle("piano", "rap_sad");
        }
        applyAccPreset(["bass", "piano"], "Piano y Bajo");
      };
      el("wfPresetAtmos").onclick = () => {
        if (typeof AccEngine !== "undefined") {
          AccEngine.setStyle("sub", "trap_808");
          AccEngine.setStyle("pad", "cinematic");
          AccEngine.setStyle("strings", "octave_high");
        }
        applyAccPreset(["sub", "pad", "strings"], "Atmosférico");
      };
      el("wfAPlay").onclick = () => el("accPlayAll").click();
      el("wfARegen").onclick = () => {
        if (typeof AccEngine !== "undefined") {
          for (const k in ACC.enabled) {
            if (ACC.enabled[k]) AccEngine.nextTake(k);
          }
        }
        el("accGenerate").click();
        showFeedback("Nueva variación generada en todas las capas activas.");
      };
      el("wfAExport").onclick = () => el("accExportAll").click();
      el("wfAZip").onclick = () =>
        typeof ProjectPack !== "undefined" && ProjectPack.downloadZip();
      el("wfASection").onclick = async () => {
        el("sectionTrack").value = el("wfTrackSelect").value;
        document.body.classList.add("show-acc-bank");
        await runStudioAction(
          "section",
          null,
          "Acompañamiento para esta sección listo en el banco de abajo. Escúchalo y pulsa «Usar idea».",
        );
      };
    }
  }

  function setMode(mode) {
    currentMode = mode;
    const isStudio = mode === "studio";
    document.body.classList.toggle("simple-ui", !isStudio);
    document.body.dataset.wf = mode;

    document.querySelectorAll(".wf-tab").forEach((b) => {
      const active = b.dataset.wf === mode;
      b.classList.toggle("active", active);
      b.setAttribute("aria-selected", active ? "true" : "false");
    });

    const toggleBtn = el("wfStudioToggle");
    if (toggleBtn) {
      toggleBtn.textContent = isStudio
        ? "✦ Volver a modo sencillo"
        : "⚙ Modo estudio completo";
    }

    if (!isStudio) renderGuide(mode);

    if (mode === "accompany") {
      const acc = el("accompaniment");
      if (acc) acc.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }
  }

  function tagExistingDOM() {
    // 1. Mark advanced settings inside .assistant .settings
    const markClass = (id, cls) => {
      const node = el(id);
      if (!node) return;
      const wrap =
        node.closest(".field-grid > div") || node.closest("label.toggle-line");
      if (wrap) wrap.classList.add(cls);
    };
    [
      "melTech",
      "cycle",
      "color",
      "turnaround",
      "modalBorrow",
      "register",
      "density",
    ].forEach((id) => markClass(id, "wf-adv"));

    // Hide BPM and Voice in harmonize/continue modes so only Key & Scale remain
    ["bpm", "voice"].forEach((id) => markClass(id, "wf-hide-mel-modes"));

    // Hide empty field-grids where all children are wf-adv
    document
      .querySelectorAll(".assistant .settings .field-grid")
      .forEach((grid) => {
        const children = Array.from(grid.children);
        if (
          children.length &&
          children.every((c) => c.classList.contains("wf-adv"))
        ) {
          grid.classList.add("wf-adv");
        }
      });

    // Mark "new idea only" blocks in sidebar
    const newSeedsBtn = el("newSeeds")?.closest(".buttons");
    if (newSeedsBtn) newSeedsBtn.classList.add("wf-only-new");
    const blankBtn = el("blank")?.closest(".buttons");
    if (blankBtn) blankBtn.classList.add("wf-adv");
    const seedBarsWrap = el("seedBars")?.closest(".field-grid > div");
    if (seedBarsWrap) seedBarsWrap.classList.add("wf-only-new");

    // Mark Bank title + bank container as .wf-bank-block
    const bankTitle = el("bankTitle")?.closest(".title-row");
    if (bankTitle) bankTitle.classList.add("wf-bank-block");
    if (el("ideaBank")) el("ideaBank").classList.add("wf-bank-block");

    // Mark Mic block
    const micBtn = el("recordMic")?.closest(".title-row");
    if (micBtn) micBtn.classList.add("wf-mic-block");
    if (el("micStatus")) el("micStatus").classList.add("wf-mic-block");
    const snapMic = el("snapMic")?.closest("label");
    if (snapMic) snapMic.classList.add("wf-mic-block");

    // Mark Saved Ideas block
    const saveBtn = el("saveIdea")?.closest(".title-row");
    if (saveBtn) saveBtn.classList.add("wf-saved-block");
    if (el("savedIdeas")) el("savedIdeas").classList.add("wf-saved-block");

    // Mark Name box in stage header
    const nameBox = el("name")?.parentElement;
    if (nameBox) nameBox.classList.add("wf-name-box");

    // Mark on-screen keyboard + cursor buttons in roll-footer
    const keysEl = el("keys");
    if (keysEl) {
      keysEl.classList.add("wf-kbd-block");
      if (el("cursorLabel")) el("cursorLabel").classList.add("wf-kbd-block");
      const octRow = el("octDown")?.closest(".title-row");
      if (octRow) octRow.classList.add("wf-kbd-block");
      const restRow = el("rest")?.closest(".buttons");
      if (restRow) restRow.classList.add("wf-kbd-block");
    }

    // 2. Clean up #proPanel in simple mode
    const pro = el("proPanel");
    if (pro) {
      Array.from(pro.children).forEach((child) => {
        if (
          child.id === "fusion" ||
          child.id === "personal" ||
          child.id === "engine" ||
          child.id === "proMsg"
        )
          return;
        if (
          child.tagName === "LABEL" &&
          child.textContent.trim() === "Composición"
        ) {
          child.classList.add("wf-engine-lbl");
          return;
        }
        if (child.id === "freedom" || child.getAttribute("for") === "freedom")
          return;
        child.classList.add("wf-adv-pro");
      });
    }

    // 3. Mark redundant melody operations toolbar on the stage
    const contBtn = el("continueIdea");
    if (contBtn && contBtn.parentElement?.classList.contains("tool-row")) {
      contBtn.parentElement.classList.add("wf-stage-mel-ops");
    }

    // 4. Insert #wfGuide at the top of sidebar .panel-body + "Más opciones" button at bottom
    const body = document.querySelector(".assistant .panel-body");
    if (body && !el("wfGuide")) {
      const guide = document.createElement("div");
      guide.id = "wfGuide";
      guide.className = "wf-guide";
      body.prepend(guide);

      const moreBtn = document.createElement("button");
      moreBtn.id = "wfMoreSide";
      moreBtn.className = "ghost wf-more-side-btn";
      moreBtn.textContent = "⚙ Más opciones (SoundFonts, guardar, fusión)";
      moreBtn.onclick = () => {
        const on = document.body.classList.toggle("show-more-side");
        moreBtn.textContent = on
          ? "▲ Ocultar opciones extra"
          : "⚙ Más opciones (SoundFonts, guardar, fusión)";
      };
      const sf = el("sfPanel");
      if (sf && sf.parentElement === body) body.insertBefore(moreBtn, sf);
      else body.append(moreBtn);
    }

    // 5. Insert compact stage-extras-bar above #rollView
    const rollView = el("rollView");
    if (rollView && !el("stageExtrasBar")) {
      const bar = document.createElement("div");
      bar.id = "stageExtrasBar";
      bar.className = "stage-extras-bar";
      bar.innerHTML = `
        <span style="font-size:11px;color:var(--muted)">Herramientas opcionales:</span>
        <div style="display:flex;gap:6px;flex-wrap:wrap">
          <button id="toggleKbdBar" class="ghost">🎹 Teclado</button>
          <button id="toggleRhythmBar" class="ghost">Cuadrícula y clic</button>
          <button id="toggleAuditBar" class="ghost">Auditoría armónica</button>
          <button id="toggleNoteTools" class="ghost">Botones de nota</button>
        </div>
      `;
      rollView.parentElement.insertBefore(bar, rollView);
      const wireToggle = (id, cls) => {
        el(id).onclick = () => {
          const on = document.body.classList.toggle(cls);
          el(id).classList.toggle("active", on);
        };
      };
      wireToggle("toggleKbdBar", "show-kbd");
      wireToggle("toggleRhythmBar", "show-rhythm");
      wireToggle("toggleAuditBar", "show-audit");
      wireToggle("toggleNoteTools", "show-note-tools");
    }
  }

  function initDragAndDrop() {
    const overlay = el("midiDropOverlay");
    const hasFiles = (e) =>
      e.dataTransfer &&
      Array.from(e.dataTransfer.types || []).includes("Files");

    window.addEventListener("dragenter", (e) => {
      if (!hasFiles(e)) return;
      e.preventDefault();
      dragDepth++;
      if (overlay) overlay.classList.add("open");
    });
    window.addEventListener("dragover", (e) => {
      if (!hasFiles(e)) return;
      e.preventDefault();
    });
    window.addEventListener("dragleave", (e) => {
      if (!hasFiles(e)) return;
      dragDepth = Math.max(0, dragDepth - 1);
      if (dragDepth === 0 && overlay) overlay.classList.remove("open");
    });
    window.addEventListener("drop", (e) => {
      if (!hasFiles(e)) return;
      e.preventDefault();
      dragDepth = 0;
      if (overlay) overlay.classList.remove("open");
      const file = e.dataTransfer?.files?.[0];
      if (file) importMidiFile(file);
    });
  }

  function init() {
    tagExistingDOM();
    initDragAndDrop();

    document.querySelectorAll(".wf-tab").forEach((btn) => {
      btn.onclick = () => setMode(btn.dataset.wf);
    });

    const toggleBtn = el("wfStudioToggle");
    if (toggleBtn) {
      toggleBtn.onclick = () =>
        setMode(currentMode === "studio" ? "new" : "studio");
    }

    const summary = el("workSummary");
    if (summary && typeof MutationObserver !== "undefined") {
      new MutationObserver(() => updateBadge()).observe(summary, {
        childList: true,
        characterData: true,
        subtree: true,
      });
    }

    setMode("new");
  }

  return { init, setMode, updateBadge, importMidiFile };
})();
