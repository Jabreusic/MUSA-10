"use strict";
const fs = require("fs"),
  S = require("./soundfont"),
  I = require("./intonation"),
  catalog = require("./sf2-catalog.json");
const result = { banks: 0, programs: 0, zones: 0, status: {}, details: [] };
const ctx = {
  createBuffer: (_, n, rate) => {
    const data = new Float32Array(n);
    return { sampleRate: rate, getChannelData: () => data };
  },
};
for (const info of catalog.banks) {
  const b = fs.readFileSync("INSTRUMENTS/Biblioteca MUSA/" + info.name);
  const bank = S.parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.length));
  result.banks++;
  const cache = new Map();
  for (const program of bank.programs) {
    const zones = [];
    for (const z of program.regions) {
      const key = [
        z.start,
        z.end,
        z.rate,
        z.root,
        z.cents,
        z.scale,
        program.bank === 128,
      ].join();
      if (!cache.has(key))
        cache.set(
          key,
          I.inspect(
            z,
            bank.sample(ctx, z).getChannelData(0),
            program.bank === 128,
          ),
        );
      const x = cache.get(key);
      result.zones++;
      result.status[x.status] = (result.status[x.status] || 0) + 1;
      zones.push([
        z.root,
        z.lo,
        z.hi,
        z.cents,
        z.scale,
        x.status,
        x.cents ?? null,
      ]);
    }
    result.programs++;
    result.details.push({
      file: info.name,
      bank: program.bank,
      program: program.number,
      name: program.name,
      zones,
    });
  }
}
console.log({ ...result, details: undefined });
fs.writeFileSync("audit-samples.json", JSON.stringify(result));
