// Pure Node.js PNG icon generator — no external dependencies
const zlib = require('zlib');
const fs = require('fs');
const path = require('path');

// CRC32 lookup table
const crcTable = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let j = 0; j < 8; j++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[i] = c;
  }
  return table;
})();

function crc32(buf) {
  let crc = 0xffffffff;
  for (const byte of buf) crc = crcTable[(crc ^ byte) & 0xff] ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const typeBuf = Buffer.from(type);
  const lenBuf = Buffer.alloc(4);
  lenBuf.writeUInt32BE(data.length);
  const crcVal = crc32(Buffer.concat([typeBuf, data]));
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crcVal);
  return Buffer.concat([lenBuf, typeBuf, data, crcBuf]);
}

// Draw a rounded square icon: teal bg + wave shape in white
function createIconPNG(size) {
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);

  const ihdrData = Buffer.alloc(13);
  ihdrData.writeUInt32BE(size, 0);
  ihdrData.writeUInt32BE(size, 4);
  ihdrData[8] = 8;  // 8-bit
  ihdrData[9] = 2;  // RGB color type
  ihdrData[10] = 0;
  ihdrData[11] = 0;
  ihdrData[12] = 0;

  // Teal brand color #208d9b -> r=32, g=141, b=155
  const bgR = 32, bgG = 141, bgB = 155;
  const wR = 255, wG = 255, wB = 255;

  const radius = Math.round(size * 0.22);
  const cx = size / 2;
  const cy = size / 2;

  function inRoundRect(x, y) {
    const margin = size * 0.04;
    const x0 = margin, y0 = margin, x1 = size - margin, y1 = size - margin;
    const r = radius;
    if (x < x0 || x > x1 || y < y0 || y > y1) return false;
    if (x < x0 + r && y < y0 + r) return Math.hypot(x - (x0 + r), y - (y0 + r)) <= r;
    if (x > x1 - r && y < y0 + r) return Math.hypot(x - (x1 - r), y - (y0 + r)) <= r;
    if (x < x0 + r && y > y1 - r) return Math.hypot(x - (x0 + r), y - (y1 - r)) <= r;
    if (x > x1 - r && y > y1 - r) return Math.hypot(x - (x1 - r), y - (y1 - r)) <= r;
    return true;
  }

  // Wave shape: two sine arcs
  function inWave(x, y) {
    const waveY = cy + Math.sin((x / size) * Math.PI * 2.5) * size * 0.09;
    return y >= waveY - size * 0.065 && y <= waveY + size * 0.065;
  }

  function inWave2(x, y) {
    const waveY = cy + size * 0.14 + Math.sin((x / size) * Math.PI * 2.5 + 1.2) * size * 0.07;
    return y >= waveY - size * 0.05 && y <= waveY + size * 0.05;
  }

  const rowSize = 1 + size * 3;
  const imageData = Buffer.alloc(size * rowSize);

  for (let y = 0; y < size; y++) {
    const rowOffset = y * rowSize;
    imageData[rowOffset] = 0; // filter type None
    for (let x = 0; x < size; x++) {
      const offset = rowOffset + 1 + x * 3;
      if (!inRoundRect(x, y)) {
        // transparent becomes white for PNG RGB (no alpha)
        imageData[offset] = 255;
        imageData[offset + 1] = 255;
        imageData[offset + 2] = 255;
      } else if (inWave(x, y) || inWave2(x, y)) {
        imageData[offset] = wR;
        imageData[offset + 1] = wG;
        imageData[offset + 2] = wB;
      } else {
        imageData[offset] = bgR;
        imageData[offset + 1] = bgG;
        imageData[offset + 2] = bgB;
      }
    }
  }

  const compressed = zlib.deflateSync(imageData, { level: 6 });
  return Buffer.concat([
    signature,
    chunk('IHDR', ihdrData),
    chunk('IDAT', compressed),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

const outDir = path.join(__dirname, '..', 'public', 'icons');
fs.mkdirSync(outDir, { recursive: true });

const sizes = [72, 96, 128, 144, 152, 180, 192, 384, 512];
for (const size of sizes) {
  const buf = createIconPNG(size);
  fs.writeFileSync(path.join(outDir, `icon-${size}x${size}.png`), buf);
  console.log(`  icon-${size}x${size}.png`);
}

// Apple touch icon at root
fs.writeFileSync(path.join(__dirname, '..', 'public', 'apple-touch-icon.png'), createIconPNG(180));
console.log('  apple-touch-icon.png');

// favicon at root
fs.writeFileSync(path.join(__dirname, '..', 'public', 'favicon.png'), createIconPNG(32));
console.log('  favicon.png');

console.log('\nAll icons generated.');
