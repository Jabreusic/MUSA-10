"use strict";
const Intonation = (() => {
  const hz = (p) => 440 * 2 ** ((p - 69) / 12);
  // Estimación local de la fundamental. Dos ventanas independientes, sin imponer
  // el tono a material inarmónico, percusivo, transpuesto o con escalas especiales.
  function inspect(z, data, unpitched = false) {
    const expected = hz(z.root) * 2 ** (-z.cents / 1200);
    const unknown = (reason) => ({ status: reason, adjust: 0 });
    if (unpitched || z.unpitched || z.scale !== 100)
      return unknown("no-tonal-o-escala-especial");
    if (Math.abs(z.cents) >= 100) return unknown("transposición-de-zona");
    const period = z.rate / expected;
    if (period < 7 || period > 1800 || data.length < period * 13)
      return unknown("duración-o-rango");
    const count = Math.floor(
      Math.min(20 * period, (data.length - 2 * period) / 2),
    );
    const begin = Math.min(
      Math.floor(0.065 * z.rate),
      Math.floor(data.length - 2 * count - 2 * period),
    );
    function window(offset) {
      const score = (lag) => {
        let xy = 0,
          xx = 0,
          yy = 0;
        for (
          let j = offset;
          j < offset + count;
          j += Math.max(1, Math.floor(period / 50))
        ) {
          const a = data[j],
            b = data[j + lag];
          xy += a * b;
          xx += a * a;
          yy += b * b;
        }
        return xy / (Math.sqrt(xx * yy) || 1);
      };
      let best = 0,
        lag = 0;
      for (
        let k = Math.floor(period * 0.93);
        k <= Math.ceil(period * 1.07);
        k++
      ) {
        const v = score(k);
        if (v > best) {
          best = v;
          lag = k;
        }
      }
      if (best < 0.8 || !lag) return null;
      const l = score(lag - 1),
        r = score(lag + 1);
      if (l > best || r > best) return null;
      const refined = lag + (0.5 * (l - r)) / (l - 2 * best + r || 1);
      let re = 0,
        im = 0,
        energy = 0;
      for (let j = 0; j < count; j++) {
        const x = data[offset + j],
          phase = (2 * Math.PI * j) / refined;
        re += x * Math.cos(phase);
        im += x * Math.sin(phase);
        energy += x * x;
      }
      if (
        energy / count < 1e-8 ||
        (2 * (re * re + im * im)) / (count * energy) < 0.12
      )
        return null;
      return 1200 * Math.log2(period / refined);
    }
    const a = window(begin),
      b = window(begin + count);
    if (a == null || b == null || Math.abs(a - b) > 5)
      return unknown("sin-fundamental-estable");
    const cents = (a + b) / 2,
      stable = Math.abs(cents) <= 35;
    return {
      status: stable
        ? Math.abs(cents) > 3
          ? "corregible"
          : "centrada"
        : "revisar-raíz",
      cents: +cents.toFixed(2),
      adjust: stable && Math.abs(cents) > 3 ? -cents : 0,
    };
  }
  function check(ctx, patch) {
    const results = patch.program.regions.map((z) =>
      inspect(
        z,
        patch.bank.sample(ctx, z).getChannelData(0),
        patch.program.bank === 128,
      ),
    );
    return {
      results,
      adjust: new Map(
        patch.program.regions.map((z, i) => [z, results[i].adjust]),
      ),
    };
  }
  return { hz, inspect, check };
})();
if (typeof module !== "undefined") module.exports = Intonation;
