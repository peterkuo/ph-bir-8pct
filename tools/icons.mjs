// Custom minimalist icon for PH BIR 8% vs Graduated Tax:
// Deep forest-teal (#2c5a4a) badge with warm cream (#f6f4ee) clean comparison bars and stylized "8" rings.
import { deflateSync, crc32 } from 'node:zlib';
import { mkdirSync, writeFileSync } from 'node:fs';

function number(n) {
  const b = Buffer.alloc(4);
  b.writeUInt32BE(n);
  return b;
}

function chunk(type, data) {
  const input = Buffer.concat([Buffer.from(type), data]);
  return Buffer.concat([number(data.length), input, number(crc32(input))]);
}

function drawPixel(x, y, n) {
  const u = (x + 0.5) / n;
  const v = (y + 0.5) / n;
  // Two comparison bars on the left + clean "8" double-ring motif on the right
  // Left bar (8% flat, shorter)
  const bar1 = u >= 0.18 && u <= 0.30 && v >= 0.44 && v <= 0.76;
  // Middle bar (Graduated + 3%, taller)
  const bar2 = u >= 0.36 && u <= 0.48 && v >= 0.24 && v <= 0.76;
  // Stylized "8" upper and lower rings
  const dTop = Math.hypot(u - 0.69, v - 0.37);
  const dBot = Math.hypot(u - 0.69, v - 0.61);
  const ringTop = dTop >= 0.08 && dTop <= 0.145;
  const ringBot = dBot >= 0.095 && dBot <= 0.165;
  // Baseline underline
  const baseLine = u >= 0.16 && u <= 0.84 && v >= 0.79 && v <= 0.835;
  return bar1 || bar2 || ringTop || ringBot || baseLine;
}

mkdirSync('icons', { recursive: true });
for (const n of [180, 192, 512]) {
  const data = Buffer.alloc((n * 3 + 1) * n);
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      const ink = drawPixel(x, y, n);
      data.writeUIntBE(ink ? 0xf6f4ee : 0x2c5a4a, y * (n * 3 + 1) + 1 + x * 3, 3);
    }
  }
  const png = Buffer.concat([
    Buffer.from('89504e470d0a1a0a', 'hex'),
    chunk('IHDR', Buffer.concat([number(n), number(n), Buffer.from([8, 2, 0, 0, 0])])),
    chunk('IDAT', deflateSync(data)),
    chunk('IEND', Buffer.alloc(0))
  ]);
  writeFileSync(`icons/app-${n}.png`, png);
}
