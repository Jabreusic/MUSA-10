"use strict";
// ============================================================================
// MUSA 10 · EXPORTADOR DE PROYECTO ORGANIZADO (ZIP con carpetas o Carpeta PC)
// ============================================================================
const ProjectPack = (() => {
  // CRC-32 estándar para archivos ZIP válidos en Windows / macOS / Linux
  const CRC_TABLE = (() => {
    const t = new Uint32Array(256);
    for (let i = 0; i < 256; i++) {
      let c = i;
      for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
      t[i] = c >>> 0;
    }
    return t;
  })();

  function crc32(bytes) {
    let c = 0xffffffff;
    for (let i = 0; i < bytes.length; i++)
      c = CRC_TABLE[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
    return (c ^ 0xffffffff) >>> 0;
  }

  function encodeUtf8(str) {
    return new TextEncoder().encode(str);
  }

  // Crea un archivo ZIP válido (método STORE = 0, sin dependencias externas)
  function buildZip(entries) {
    const locals = [];
    const centrals = [];
    let offset = 0;

    for (const entry of entries) {
      const nameBytes = encodeUtf8(entry.path);
      const data =
        entry.data instanceof Uint8Array ? entry.data : encodeUtf8(String(entry.data));
      const crc = crc32(data);
      const len = data.length;

      // Local file header (30 bytes + filename)
      const lh = new Uint8Array(30 + nameBytes.length);
      const lv = new DataView(lh.buffer);
      lv.setUint32(0, 0x04034b50, true); // local header signature
      lv.setUint16(4, 20, true); // version needed
      lv.setUint16(6, 0x0800, true); // UTF-8 flag
      lv.setUint16(8, 0, true); // compression: store
      lv.setUint16(10, 0, true); // mod time
      lv.setUint16(12, 0, true); // mod date
      lv.setUint32(14, crc, true);
      lv.setUint32(18, len, true);
      lv.setUint32(22, len, true);
      lv.setUint16(26, nameBytes.length, true);
      lv.setUint16(28, 0, true);
      lh.set(nameBytes, 30);

      locals.push(lh, data);

      // Central directory header (46 bytes + filename)
      const ch = new Uint8Array(46 + nameBytes.length);
      const cv = new DataView(ch.buffer);
      cv.setUint32(0, 0x02014b50, true); // central header signature
      cv.setUint16(4, 20, true); // version made by
      cv.setUint16(6, 20, true); // version needed
      cv.setUint16(8, 0x0800, true); // UTF-8 flag
      cv.setUint16(10, 0, true); // store
      cv.setUint16(12, 0, true);
      cv.setUint16(14, 0, true);
      cv.setUint32(16, crc, true);
      cv.setUint32(20, len, true);
      cv.setUint32(24, len, true);
      cv.setUint16(28, nameBytes.length, true);
      cv.setUint16(30, 0, true);
      cv.setUint16(32, 0, true);
      cv.setUint16(34, 0, true);
      cv.setUint16(36, 0, true);
      cv.setUint32(38, 0, true);
      cv.setUint32(42, offset, true);
      ch.set(nameBytes, 46);

      centrals.push(ch);
      offset += lh.length + data.length;
    }

    const centralSize = centrals.reduce((s, a) => s + a.length, 0);
    const eocd = new Uint8Array(22);
    const ev = new DataView(eocd.buffer);
    ev.setUint32(0, 0x06054b50, true); // EOCD signature
    ev.setUint16(4, 0, true);
    ev.setUint16(6, 0, true);
    ev.setUint16(8, entries.length, true);
    ev.setUint16(10, entries.length, true);
    ev.setUint32(12, centralSize, true);
    ev.setUint32(16, offset, true);
    ev.setUint16(20, 0, true);

    const total = offset + centralSize + 22;
    const out = new Uint8Array(total);
    let pos = 0;
    for (const part of [...locals, ...centrals, eocd]) {
      out.set(part, pos);
      pos += part.length;
    }
    return out;
  }

  function cleanName(str) {
    return (str || "Proyecto")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-zA-Z0-9_-]+/g, "_")
      .replace(/^_+|_+$/g, "")
      .slice(0, 36) || "Proyecto";
  }

  function folderSlug() {
    const keyName = (typeof NAMES !== "undefined" ? NAMES[S.key] : "C").replace("#", "s");
    const isMinor = S.mode && S.mode !== "major" ? "m" : "";
    const base = cleanName(S.name || S.genre || "MUSA");
    return `MUSA_${base}_${keyName}${isMinor}_${S.bpm}BPM`;
  }

  function collectFiles() {
    const slug = folderSlug();
    const bars = Math.max(1, S.bars || 4);
    const files = [];

    // 1. Melodía principal (lienzo completo)
    if (S.notes && S.notes.length) {
      files.push({
        rel: "01_Melodia_Principal.mid",
        path: `${slug}/01_Melodia_Principal.mid`,
        data: midiBytes(S.notes, S.bpm, bars, 0),
      });
    }

    // 2. Ciclo de acordes
    if (S.chords && S.chords.length) {
      const chordNotes = S.chords
        .filter((c) => c.s < bars * 16)
        .flatMap((c) =>
          (c.voicing || []).map((p) => ({
            p,
            s: c.s,
            d: Math.max(1, c.d - 0.3),
            v: 82,
          })),
        );
      if (chordNotes.length) {
        files.push({
          rel: "02_Acordes_Ciclo.mid",
          path: `${slug}/02_Acordes_Ciclo.mid`,
          data: midiBytes(chordNotes, S.bpm, bars, 1),
        });
      }
    }

    // 3. Pistas de acompañamiento activas (separadas en subcarpeta)
    const accTracks = typeof selectedAccTracks === "function" ? selectedAccTracks() : [];
    const multiTracks = [];
    if (S.notes && S.notes.length) {
      multiTracks.push({ name: "Melodia_Principal", notes: S.notes, ch: 0 });
    }

    accTracks.forEach((tr, idx) => {
      if (!tr.notes || !tr.notes.length) return;
      const num = String(idx + 1).padStart(2, "0");
      const safeLabel = cleanName(tr.label || tr.key);
      const fname = `${num}_${safeLabel}.mid`;
      files.push({
        rel: `Pistas_Separadas/${fname}`,
        path: `${slug}/Pistas_Separadas/${fname}`,
        data: midiBytes(tr.notes, S.bpm, bars, tr.key === "drums" ? 9 : (idx + 2) % 9),
      });
      multiTracks.push({
        name: safeLabel,
        notes: tr.notes,
        drums: tr.key === "drums",
      });
    });

    // 4. Archivo multipista completo (todo junto para abrir directo en FL Studio)
    if (multiTracks.length) {
      files.push({
        rel: "03_Todo_Multipista_FL.mid",
        path: `${slug}/03_Todo_Multipista_FL.mid`,
        data: multiMidiBytes(multiTracks, S.bpm, bars),
      });
    }

    // 5. Ficha técnica del proyecto (INFO_Proyecto.txt)
    const keyLabel = typeof NAMES !== "undefined" ? NAMES[S.key] : String(S.key);
    const scaleLabel = (typeof MODES !== "undefined" && MODES[S.mode]?.name) || S.mode;
    const prog = (S.chords || [])
      .map((c) => c.label || c.name || c.roman || "")
      .filter(Boolean)
      .join(" | ");
    const info = [
      `MUSA 10 · Proyecto Organizado`,
      `==============================`,
      `Nombre:      ${S.name || "Sin título"}`,
      `Tonalidad:   ${keyLabel} ${scaleLabel}`,
      `Tempo:       ${S.bpm} BPM`,
      `Compases:    ${bars}`,
      `Género:      ${S.genre || "Libre"}`,
      `Instrumento: ${S.voice || "piano"}`,
      `Acordes:     ${prog || "—"}`,
      ``,
      `Archivos incluidos:`,
      ...files.map((f) => `  - ${f.rel}`),
      ``,
      `Cómo usar en FL Studio:`,
      `  1. Ajusta el BPM de FL Studio a ${S.bpm} BPM.`,
      `  2. Arrastra cada archivo de Pistas_Separadas/ o 01_Melodia_Principal.mid al instrumento que quieras.`,
      `  3. O importa 03_Todo_Multipista_FL.mid para cargar todas las pistas a la vez.`,
    ].join("\r\n");

    files.push({
      rel: "INFO_Proyecto.txt",
      path: `${slug}/INFO_Proyecto.txt`,
      data: encodeUtf8(info),
    });

    return { slug, files };
  }

  function downloadZip() {
    const { slug, files } = collectFiles();
    if (files.length <= 1) {
      setStatus("El lienzo y las capas están vacíos. Genera o dibuja algo antes de exportar.");
      return;
    }
    const zipBytes = buildZip(files);
    const blob = new Blob([zipBytes], { type: "application/zip" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `${slug}.zip`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 6000);
    setStatus(`Proyecto descargado: ${slug}.zip (${files.length} archivos organizados).`);
  }

  async function saveToFolder() {
    if (typeof window === "undefined" || !window.showDirectoryPicker) {
      downloadZip();
      return;
    }
    const { slug, files } = collectFiles();
    if (files.length <= 1) {
      setStatus("El lienzo y las capas están vacíos. Genera o dibuja algo antes de guardar.");
      return;
    }
    try {
      const root = await window.showDirectoryPicker({ mode: "readwrite" });
      const projDir = await root.getDirectoryHandle(slug, { create: true });
      let pistasDir = null;
      for (const f of files) {
        let dir = projDir;
        let name = f.rel;
        if (f.rel.startsWith("Pistas_Separadas/")) {
          if (!pistasDir)
            pistasDir = await projDir.getDirectoryHandle("Pistas_Separadas", { create: true });
          dir = pistasDir;
          name = f.rel.slice("Pistas_Separadas/".length);
        }
        const fh = await dir.getFileHandle(name, { create: true });
        const w = await fh.createWritable();
        await w.write(f.data);
        await w.close();
      }
      setStatus(`Carpeta «${slug}» guardada con ${files.length} archivos organizados.`);
    } catch (e) {
      if (e && e.name !== "AbortError") downloadZip();
    }
  }

  function init() {
    const transport = document.querySelector(".transport");
    if (transport && !el("exportZipTop")) {
      const btnZip = document.createElement("button");
      btnZip.id = "exportZipTop";
      btnZip.className = "primary2";
      btnZip.title = "Descarga todo el proyecto organizado en un solo .zip (melodía, acordes, pistas separadas e info)";
      btnZip.textContent = "📦 Proyecto (.zip)";
      btnZip.onclick = downloadZip;

      const btnDir = document.createElement("button");
      btnDir.id = "exportFolderTop";
      btnDir.className = "ghost";
      btnDir.title = "Guarda la carpeta del proyecto directamente donde elijas en tu PC (Chrome/Edge)";
      btnDir.textContent = "📁 Guardar carpeta";
      btnDir.onclick = saveToFolder;

      const ref = el("exportMidi");
      if (ref && ref.parentElement === transport) {
        transport.insertBefore(btnZip, ref);
        transport.insertBefore(btnDir, ref);
      } else {
        transport.append(btnZip, btnDir);
      }
    }
  }

  return { buildZip, collectFiles, downloadZip, saveToFolder, init };
})();
