"use strict";
const fs = require("node:fs"),
  path = require("node:path"),
  crypto = require("node:crypto"),
  sf = require("./soundfont");
const source = "INSTRUMENTS/808 Mafia SoundFonts",
  root = "INSTRUMENTS/Biblioteca MUSA";
const mapping = {
  "198_Legato_strings.sf2": "03 Cuerdas/Legato - 198.sf2",
  "702-BuenaStrat_Marshall.SF2":
    "07 Guitarras/Stratocaster - Buena Strat Marshall.sf2",
  "AI-APiano02trans.SF2":
    "01 Pianos y organos/Piano acustico - AI APiano 02.sf2",
  "Arco Strings.SF2": "03 Cuerdas/Arco - Variaciones.sf2",
  "Boss DR550MKii Drum Kit.sf2": "10 Percusion/Bateria - Boss DR-550 MKII.sf2",
  "Choir Ahhs.SF2": "06 Coros/Coro Ahh - Korg.sf2",
  "Choir Florestan Ahh (767KB).sf2": "06 Coros/Coro Ahh - Florestan.sf2",
  "Concerto Cello (2,261KB).sf2":
    "03 Cuerdas/Ensamble de cuerdas - Concerto Cello.sf2",
  "Crunk [moog]2007.with.sustain.sf2":
    "02 Sintetizadores/Moog - Crunk Sustain 2007.sf2",
  "cymbal_01.sf2": "10 Percusion/Platillos - Cymbal 01.sf2",
  "Genycis Orchestrings.SF2": "03 Cuerdas/Cuerdas orquestales - Genycis.sf2",
  "HITSET3.SF2": "09 Impactos orquestales/Impactos - Hit Set 03.sf2",
  "HITSET4.SF2": "09 Impactos orquestales/Impactos - Hit Set 04.sf2",
  "Motif Piano.SF2": "01 Pianos y organos/Piano de cola - Motif.sf2",
  "obxa.sf2": "02 Sintetizadores/OB-Xa - Brass y barridos.sf2",
  "Orchestra Hits.sf2": "09 Impactos orquestales/Impactos - Orchestra Hits.sf2",
  "Orchestral Essentials.SF2": "04 Orquesta/Orchestral Essentials.sf2",
  "Orchestra_Combo.sf2": "04 Orquesta/Orchestra Combo.sf2",
  "Organ Church (1,922KB).sf2":
    "01 Pianos y organos/Organo de iglesia - Cathedral.sf2",
  "Papelmedia_Strings_Tremolo.sf2": "03 Cuerdas/Tremolo - Papelmedia.sf2",
  "philharmonic2.SF2": "04 Orquesta/Philharmonic 2.sf2",
  "Piano Korg Triton.SF2": "01 Pianos y organos/Piano - Korg Triton.sf2",
  "Pizzicato (2).sf2": "03 Cuerdas/Pizzicato - Viola.sf2",
  "Pizzicato (3).sf2": "03 Cuerdas/Pizzicato - Ensamble 01.sf2",
  "Proteus2 bells.Sf2":
    "08 Campanas y laminas/Campanas y percusion afinada - Proteus 2.sf2",
  "PYREX BRASS.sf2": "05 Metales/Trombones y metales - Pyrex.sf2",
  "Pyrex Strings.sf2": "04 Orquesta/Cuerdas y metales - Pyrex.sf2",
  "pYREX.sf2": "11 Multibancos/E-mu - Pyrex.sf2",
  "RolandChurchBells.sf2":
    "08 Campanas y laminas/Campanas de iglesia - Roland.sf2",
  "RolandMarcatoStrings.sf2": "03 Cuerdas/Marcato - Roland.sf2",
  "RolandNicePiano.sf2": "01 Pianos y organos/Piano - Roland Nice.sf2",
  "RolandOrchestralBrass.SF2": "05 Metales/Metales orquestales - Roland.sf2",
  "SJO - Violin Pizzicato.sf2": "03 Cuerdas/Pizzicato - Violin SJO.sf2",
  "SquarishLead.sf2": "02 Sintetizadores/Lead - Squarish.sf2",
  "STRGS~D7.SF2": "04 Orquesta/Cuerdas y flautas.sf2",
  "Strings Kurzweil 32khz (973KB).SF2":
    "03 Cuerdas/Cuerdas - Kurzweil PC88.sf2",
  "Strings Legato Korg Triton.SF2": "03 Cuerdas/Legato - Korg Triton.sf2",
  "SymphonicStrings.SF2": "03 Cuerdas/Cuerdas sinfonicas.sf2",
  "The Runners Soundfont (2).sf2":
    "05 Metales/Ensamble de metales - ZSF y The Runners.sf2",
  "Tremolande.sf2": "03 Cuerdas/Tremolo - Tremolande.sf2",
  "Trumpet Langtons (691KB).SF2": "05 Metales/Trompeta - Langtons.sf2",
  "Waka Packs (1).SF2": "11 Multibancos/General MIDI - Waka 01.sf2",
  "Waka Packs (2).SF2": "03 Cuerdas/Pizzicato ligero - Waka 02.sf2",
  "Zemljak_Overture.sf2": "04 Orquesta/Overture - Zemljak.sf2",
  "ZSF_Brass_Ensemble_SE.sf2":
    "05 Metales/Ensamble de metales - ZSF y The Runners.sf2",
};
const hash = (b) => crypto.createHash("sha256").update(b).digest("hex");
const banks = [],
  duplicates = [],
  seen = new Map();
for (const [file, name] of Object.entries(mapping)) {
  const data = fs.readFileSync(path.join(source, file)),
    sha = hash(data);
  if (seen.has(sha)) {
    duplicates.push({ file, original: seen.get(sha) });
    continue;
  }
  const programs = sf.parse(
    data.buffer.slice(data.byteOffset, data.byteOffset + data.length),
  ).programs;
  const output = path.join(root, name);
  fs.mkdirSync(path.dirname(output), { recursive: true });
  if (!fs.existsSync(output))
    fs.copyFileSync(
      path.join(source, file),
      output,
      fs.constants.COPYFILE_EXCL,
    );
  if (hash(fs.readFileSync(output)) !== sha)
    throw Error("Contenido distinto: " + name);
  seen.set(sha, file);
  banks.push({
    file,
    name,
    sha,
    size: data.length,
    presets: programs.map((p) => ({
      name: p.name,
      bank: p.bank,
      number: p.number,
      min: Math.min(...p.regions.map((z) => z.lo)),
      max: Math.max(...p.regions.map((z) => z.hi)),
    })),
  });
}
banks.sort((a, b) => a.name.localeCompare(b.name));
fs.writeFileSync(
  "sf2-catalog.json",
  JSON.stringify({ banks, duplicates }, null, 1),
);
const clean = (s) =>
  '"' +
  String(s)
    .replace(/^[=+@-]/, "'$&")
    .replaceAll('"', '""') +
  '"';
const rows = banks.flatMap((b) =>
  b.presets.map((p) => [
    ...b.name.split("/"),
    p.name,
    p.bank,
    p.number,
    p.min,
    p.max,
    b.file,
  ]),
);
fs.writeFileSync(
  root + "/Catalogo.csv",
  "\uFEFF" +
    [
      [
        "Familia",
        "Archivo",
        "Sonido",
        "Banco",
        "Programa",
        "MIDI min",
        "MIDI max",
        "Original",
      ],
      ...rows,
    ]
      .map((r) => r.map(clean).join(";"))
      .join("\r\n"),
);
console.log({ files: banks.length, presets: rows.length, duplicates });
