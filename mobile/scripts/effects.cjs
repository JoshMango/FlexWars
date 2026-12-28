const { Buffer } = require("node:buffer");
// Original nonmusical transients, generated once for bundling.
const fs = require("node:fs");
fs.mkdirSync("assets", { recursive: true });
for (const [name, duration, frequency] of [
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
    const hit = Math.sin(
      6.283 * frequency * (t + 0.021 * (1 - Math.exp(-80 * t))),
    );
    buf.writeInt16LE(
      Math.floor(
        23000 *
          (hit * 0.43 + noise * 0.9) *
          Math.min(1, 1000 * t) *
          (1 - p) ** 3,
      ),
      44 + i * 2,
    );
  }
  fs.writeFileSync("assets/" + name + ".wav", buf);
}
