"use strict";
const SFPlayer = (() => {
  const assigned = new Map(),
    index = new Map(),
    input = (id) => el(id).value;
  const status = (msg) => (el("sfStatus").textContent = msg);
  const normal = (s) =>
    s
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase();
  const names = new Map();
  for (const [original, name] of sfNames) {
    names.set(normal(original), name);
    names.set(normal(name.split("/").pop()), name);
  }
  let selected = null,
    rev = 0;
  const storageKey = "musa10_sf2_slots";
  let saved = {};
  try {
    saved = JSON.parse(localStorage.getItem(storageKey)) || {};
  } catch {}
  function remember(target, patch) {
    if (!patch) saved[target] = undefined;
    else saved[target] = { key: patch.key, i: patch.i, size: patch.file.size };
    try {
      localStorage.setItem(storageKey, JSON.stringify(saved));
    } catch {}
  }
  const option = (e, text, value) => e.add(new Option(text, value));
  const enable = (ok) => {
    el("sfListen").disabled = el("sfAssign").disabled = !ok;
  };
  function report() {
    const id = input("sfTarget");
    el("sfClear").disabled = !assigned.has(id);
    el("sfActive").textContent = assigned.size
      ? Array.from(
          assigned,
          ([k, x]) =>
            Array.from(el("sfTarget").options).find((o) => o.value === k).text +
            " · " +
            x.label,
        ).join(" | ")
      : "Se usan los sonidos internos de MUSA.";
  }
  function presets() {
    const selector = el("sfPatch"),
      text = normal(input("sfSearch").trim()),
      entry = index.get(input("sfBank"));
    selector.replaceChildren();
    if (entry)
      entry.programs.forEach((p, i) => {
        if (normal(entry.name + " " + p.name).includes(text))
          option(selector, p.name + " · " + p.bank + "/" + p.number, i);
      });
    enable(!!selector.options.length);
  }
  function filter() {
    const selector = el("sfBank"),
      family = input("sfCategory"),
      text = normal(input("sfSearch").trim());
    selector.replaceChildren();
    for (const [name, entry] of [...index].sort(([a], [b]) =>
      a.localeCompare(b),
    )) {
      if (family && family !== entry.category) continue;
      if (!entry.search.includes(text)) continue;
      option(selector, entry.name + " (" + entry.programs.length + ")", name);
    }
    presets();
  }
  async function load(files) {
    const token = ++rev;
    const list = Array.from(files).filter((f) => /\.sf2$/i.test(f.name));
    if (!list.length) {
      status("Selecciona una carpeta que contenga archivos .sf2.");
      return;
    }
    let invalid = 0;
    for (const [i, file] of list.entries()) {
      if (token !== rev) return;
      const key = names.get(normal(file.name)) || "Otros/" + file.name;
      if (
        index.has(key) &&
        index.get(key).file.size === file.size &&
        index.get(key).file.lastModified === file.lastModified
      )
        continue;
      status("Leyendo " + (i + 1) + " de " + list.length + " · " + file.name);
      try {
        const { programs } = SoundFont.parse(await file.arrayBuffer());
        if (token !== rev) return;
        const [category, title] = key.split("/"),
          name = title.replace(/\.sf2$/i, "");
        index.set(key, {
          file,
          category,
          name,
          programs: programs.map(({ name, bank, number }) => ({
            name,
            bank,
            number,
          })),
          search: normal([name, ...programs.map((p) => p.name)].join(" ")),
        });
        selected = null;
      } catch {
        invalid++;
      }
    }
    const category = el("sfCategory");
    category.replaceChildren();
    option(category, "Todas las familias", "");
    for (const key of [
      ...new Set([...index.values()].map((x) => x.category)),
    ].sort())
      option(category, key, key);
    el("sfSearch").value = "";
    filter();
    let restored = 0;
    for (const [target, slot] of Object.entries(saved)) {
      if (
        !slot ||
        assigned.has(target) ||
        slot.size !== index.get(slot.key)?.file.size ||
        !index.get(slot.key)?.programs[slot.i]
      )
        continue;
      const patch = await getPatch(slot.key, slot.i);
      if (token !== rev) return;
      if (!assigned.has(target) && saved[target] === slot) {
        assigned.set(target, patch);
        restored++;
      }
    }
    report();
    status(
      index.size +
        " bancos · " +
        [...index.values()].reduce((s, x) => s + x.programs.length, 0) +
        " sonidos" +
        (invalid ? " · " + invalid + " archivos incompatibles" : "") +
        (restored ? " · " + restored + " asignaciones restauradas" : ""),
    );
  }
  async function getPatch(key = input("sfBank"), i = +input("sfPatch")) {
    const entry = index.get(key);
    if (!entry || !entry.programs[i]) throw Error("Selecciona un sonido.");
    let bank =
      selected?.file === entry.file
        ? selected.bank
        : Array.from(assigned.values()).find((p) => p.file === entry.file)
            ?.bank;
    if (!bank) bank = SoundFont.parse(await entry.file.arrayBuffer());
    selected = { file: entry.file, bank };
    const program = bank.programs[i];
    return {
      file: entry.file,
      bank,
      program,
      key,
      i,
      label: entry.name + " / " + program.name,
    };
  }
  function play(id, p, time, d, v, level = 0.7, slide = null) {
    const patch = assigned.get(id);
    if (!patch) return false;
    return SoundFont.play(
      audioInit(),
      ["bass", "synth", "sub"].includes(id) ? bassBus : masterBus,
      previewMap?.has(patch)
        ? { ...patch, adjust: previewMap.get(patch) }
        : patch,
      p,
      v,
      time,
      d,
      level,
      track,
      slide,
    );
  }
  function init() {
    const dest = el("sfTarget");
    option(dest, "Melodía principal", "lead");
    option(dest, "Voces y ciclo armónico", "chord");
    for (const [key, item] of Object.entries(ACC_TYPES))
      option(dest, item.label, key);
    for (const [btn, id] of [
      ["sfOpen", "sfFolder"],
      ["sfOne", "sfFiles"],
    ]) {
      el(btn).onclick = () => el(id).click();
      el(id).onchange = (e) => {
        const files = Array.from(e.target.files);
        e.target.value = "";
        if (files.length)
          load(files).catch(() =>
            status("No se pudo leer el banco. Vuelve a seleccionarlo."),
          );
      };
    }
    el("sfCategory").onchange = filter;
    el("sfSearch").oninput = filter;
    el("sfBank").onchange = presets;
    el("sfTarget").onchange = report;
    el("sfClear").onclick = () => {
      stop();
      assigned.delete(input("sfTarget"));
      remember(input("sfTarget"), null);
      report();
      status("Sonido interno restaurado.");
    };
    for (const btn of ["sfListen", "sfAssign"])
      el(btn).onclick = async () => {
        const target = input("sfTarget");
        try {
          stop();
          const ctx = audioInit();
          if (ctx.state === "suspended") await ctx.resume();
          const patch = await getPatch();
          if (btn === "sfListen") {
            const { p, v } = SoundFont.preview(patch.program);
            SoundFont.play(
              ctx,
              masterBus,
              patch,
              p,
              v,
              ctx.currentTime + 0.03,
              1,
              0.72,
              track,
            );
            status(patch.label + " · " + midiName(p));
          } else {
            assigned.set(target, patch);
            remember(target, patch);
            report();
            status(
              "Asignado. Las notas fuera del rango disponible usan el timbre interno.",
            );
          }
        } catch (e) {
          status(
            "No se pudo cargar el sonido. Vuelve a seleccionar el archivo.",
          );
        }
      };
    enable(false);
    report();
    el("voice").addEventListener("change", () => {
      assigned.delete("lead");
      remember("lead", null);
      report();
    });
    if (Object.keys(saved).length)
      status(
        "Carga de nuevo Biblioteca MUSA para recuperar los sonidos asignados.",
      );
  }
  let previewMap = null;
  const tuning = () =>
    new Map([...assigned.values()].map((p) => [p, p.adjust]));
  function setTuning(map, temporary = false) {
    previewMap = temporary ? map : null;
    if (!temporary && map)
      for (const [patch, value] of map) patch.adjust = value;
  }
  return { init, play, patch: (id) => assigned.get(id), tuning, setTuning };
})();
