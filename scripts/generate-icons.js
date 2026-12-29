const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

const outDir = path.join(__dirname, '..', 'icons');
fs.mkdirSync(outDir, { recursive: true });

const CRC_TAB = new Uint32Array(256);
for (let i = 0; i < 256; i++) {
  let c = i;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  CRC_TAB[i] = c >>> 0;
}
function crc32(buf) {
  let c = -1;
  for (let i = 0; i < buf.length; i++) c = (c >>> 8) ^ CRC_TAB[(c ^ buf[i]) & 0xff];
  return (c ^ -1) >>> 0;
}
function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const t = Buffer.from(type, 'ascii');
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(Buffer.concat([t, data])), 0);
  return Buffer.concat([len, t, data, crc]);
}
function writePng(file, size, pixelFn) {
  const raw = Buffer.alloc(size * (size * 4 + 1));
  for (let y = 0; y < size; y++) {
    raw[y * (size * 4 + 1)] = 0;
    for (let x = 0; x < size; x++) {
      const [r, g, b, a] = pixelFn(x, y, size);
      const o = y * (size * 4 + 1) + 1 + x * 4;
      raw[o] = r; raw[o + 1] = g; raw[o + 2] = b; raw[o + 3] = a;
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0); ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; ihdr[9] = 6; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
  const png = Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', ihdr),
    chunk('IDAT', zlib.deflateSync(raw)),
    chunk('IEND', Buffer.alloc(0)),
  ]);
  fs.writeFileSync(file, png);
}

const C = [
  [38, 46, 73, 255],
  [90, 58, 74, 255],
  [168, 87, 91, 255],
  [226, 152, 125, 255],
  [252, 236, 204, 255],
];
const B4 = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]];

function iconPixel(x, y, size) {
  const G = 24;
  const px = Math.floor((x / size) * G);
  const py = Math.floor((y / size) * G);
  const bayer = (B4[py & 3][px & 3] + 0.5) / 16;

  if (py >= 16) {
    if (px >= 5 && px <= 9 && py % 2 === 0 && py < 22) return C[4];
    if (py >= 20) return C[0];
    return bayer < 0.45 ? C[2] : C[1];
  }
  const mDist = Math.abs(px - 14);
  const mH = 16 - (8 - mDist * 0.9);
  if (py >= mH && py < 16) {
    if (px < 14 && py < mH + 3) return C[3];
    return bayer < 0.35 ? C[1] : C[0];
  }
  const dx = px - 7;
  const dy = py - 8;
  if (dx * dx + dy * dy <= 9.5) return C[4];
  const s = 1.8 + (py / 15) * 1.5;
  const lo = Math.min(3, Math.floor(s));
  return (s - lo) > bayer ? C[lo + 1] : C[lo];
}

writePng(path.join(outDir, 'icon-192.png'), 192, iconPixel);
writePng(path.join(outDir, 'icon-512.png'), 512, iconPixel);
writePng(path.join(outDir, 'apple-touch-icon.png'), 180, iconPixel);
console.log('Pixel Weather PNG icons generated.');
