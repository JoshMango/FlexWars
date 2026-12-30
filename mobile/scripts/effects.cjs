const { Buffer } = require("node:buffer");
// Original nonmusical transients, generated once for bundling.
const fs = require("node:fs");
fs.mkdirSync("assets", { recursive: true });
for (const [name, duration, frequency] of [
  ["splash", 1.05, 280],
  ["swoop", 0.48, 135],
  ["pop", 0.095, 490],
  ["put", 0.19, 360],
  ["reward", 0.42, 670],
  ["miss", 0.21, 340],
  ["basic", 0.28, 148],
  ["skill", 0.43, 710],
  ["ultimate", 0.87, 80],
  ["counter", 0.35, 440],
]) {
  const rate = 22050,
    n = Math.floor(rate * duration),
    buf = Buffer.alloc(44 + n * 2);
  buf.write("RIFF");
  buf.writeUInt32LE(36 + 2 * n, 4);
  buf.write("WAVEfmt ", 8);
  buf.writeUInt32LE(16, 16);
  buf.writeUInt16LE(1, 20);
  buf.writeUInt16LE(1, 22);
  buf.writeUInt32LE(rate, 24);
  buf.writeUInt32LE(rate * 2, 28);
  buf.writeUInt16LE(2, 32);
  buf.writeUInt16LE(16, 34);
  buf.write("data", 36);
  buf.writeUInt32LE(n * 2, 40);
  let seed = 91,
    noise = 0;
  for (let i = 0; i < n; i++) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    const t = i / rate,
      p = i / n;
    noise = noise * 0.76 + 0.24 * (seed / 2147483648 - 1);
    if (name === "splash" || name === "swoop") {
      // Air rush, then staggered drops with a quick upward pitch bend.
      const drops =
        name === "splash"
          ? [0.035, 0.15, 0.23, 0.445, 0.49, 0.68, 0.77]
          : [0.21, 0.29];
      let sample =
        noise *
        (name === "splash" ? 0.19 : 0.68) *
        Math.sin(Math.PI * Math.sqrt(p)) ** 3;
      drops.forEach((start, j) => {
        const x = (t - start) / (j % 2 ? 0.14 : 0.225);
        if (x < 0 || x > 1) return;
        const phase =
          (frequency + ((j * 193) % 401)) * (t - start) * (0.78 + 0.54 * x);
        sample +=
          Math.sin(2 * Math.PI * phase) *
          0.39 *
          Math.min(1, x * 27) *
          (1 - x) ** 3;
      });
      buf.writeInt16LE(Math.round(sample * 27000), 44 + i * 2);
      continue;
    }
    const hit = Math.sin(
      6.283 * frequency * (t + 0.021 * (1 - Math.exp(-80 * t))),
    );

    const bubble = ["pop", "put", "reward", "miss"].includes(name);
    const q = name === "reward" ? (p * 3) % 1 : p;
    const chirp = Math.sin(
      6.283 * frequency * (t + (name === "miss" ? -0.26 : 0.53) * t * p),
    );
    buf.writeInt16LE(
      Math.floor(
        bubble
          ? 11500 * chirp * Math.min(1, q * 35) * (1 - q) ** 2
          : 23000 *
              (hit * 0.43 + noise * 0.9) *
              Math.min(1, 1000 * t) *
              (1 - p) ** 3,
      ),
      44 + i * 2,
    );
  }
  fs.writeFileSync("assets/" + name + ".wav", buf);
}
