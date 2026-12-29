// Curated pixel palettes, Bayer 8x8 & 4x4 ordered dithering engine, and crisp outlined bitmap font

export const BAYER_2 = [
  [0, 2],
  [3, 1],
];

export const BAYER_4 = [
  [0, 8, 2, 10],
  [12, 4, 14, 6],
  [3, 11, 1, 9],
  [15, 7, 13, 5],
];

// Classic 8x8 Bayer matrix for silky painterly pixel-art gradients (Glen Orrin / Deep Cove look!)
export const BAYER_8 = [
  [0, 32, 8, 40, 2, 34, 10, 42],
  [48, 16, 56, 24, 50, 18, 58, 26],
  [12, 44, 4, 36, 14, 46, 6, 38],
  [60, 28, 52, 20, 62, 30, 54, 22],
  [3, 35, 11, 43, 1, 33, 9, 41],
  [51, 19, 59, 27, 49, 17, 57, 25],
  [15, 47, 7, 39, 13, 45, 5, 37],
  [63, 31, 55, 23, 61, 29, 53, 21],
];

// Each palette has 5 ordered tones from darkest (0) to brightest (4), plus accent colors.
export const BASE_PALETTES = {
  midnight: {
    name: 'Midnight',
    colors: ['#0c1224', '#162749', '#2d4b7a', '#6f98c4', '#f4edd0'],
    accent: '#98ebd2',
    accent2: '#5cb4e8',
    warm: '#ffe39c',
    frame: '#0b1224',
  },
  dawn: {
    name: 'Morning Mist',
    colors: ['#262e49', '#5a3a4a', '#a8575b', '#e2987d', '#fceccc'],
    accent: '#f2b88f',
    accent2: '#d67872',
    warm: '#fff2cc',
    frame: '#f5d2b3',
  },
  morning: {
    name: 'Crisp Morning',
    colors: ['#22334d', '#3e668a', '#6d9fbd', '#bcdce3', '#fff7e0'],
    accent: '#f6d297',
    accent2: '#8dc1d6',
    warm: '#ffebb0',
    frame: '#dbeaf0',
  },
  noon: {
    name: 'Clear Noon',
    colors: ['#1e3552', '#31628f', '#5796c4', '#a8d3ec', '#fffbe8'],
    accent: '#ffd97a',
    accent2: '#7cbbe0',
    warm: '#fff3ba',
    frame: '#cfe6f4',
  },
  golden: {
    name: 'Golden Hour',
    colors: ['#2a233d', '#683847', '#c46a49', '#f0ab6a', '#fff0be'],
    accent: '#ffcf7d',
    accent2: '#e2885c',
    warm: '#fff2bd',
    frame: '#f7cfa0',
  },
  sunset: {
    name: 'Sunset',
    colors: ['#1c1d38', '#4e2f52', '#9d4860', '#e38075', '#fde0ad'],
    accent: '#ff9b82',
    accent2: '#c95c78',
    warm: '#ffe5aa',
    frame: '#e8b6a2',
  },
  dusk: {
    name: 'Dusk',
    colors: ['#12182d', '#283254', '#504b78', '#967ea0', '#f5dcc0'],
    accent: '#b69ac9',
    accent2: '#6a7db0',
    warm: '#ffdfa8',
    frame: '#2a304d',
  },
  storm: {
    name: 'Stormy',
    colors: ['#0f1726', '#1e2f44', '#38516b', '#6d8aa3', '#dde8ee'],
    accent: '#90c2e7',
    accent2: '#f2e088',
    warm: '#e8dba0',
    frame: '#1d2b3b',
  },
  rainDay: {
    name: 'Rainy Day',
    colors: ['#182636', '#2e475e', '#4f6e87', '#90aec2', '#e4eff2'],
    accent: '#78b4d8',
    accent2: '#b8d3e0',
    warm: '#ffe4a8',
    frame: '#b7cad4',
  },
  fogDay: {
    name: 'Heavy Fog',
    colors: ['#24303e', '#455766', '#768996', '#b6c4cb', '#eff3f0'],
    accent: '#c5d4d6',
    accent2: '#8fa3ad',
    warm: '#f7eac8',
    frame: '#d7dfe0',
  },
  snowDay: {
    name: 'Snow Day',
    colors: ['#1d2e45', '#426080', '#7ca0bd', '#c4dced', '#f7fbff'],
    accent: '#99d6f2',
    accent2: '#e2f2fc',
    warm: '#ffe6ad',
    frame: '#d9ebf5',
  },
  glen: {
    name: 'Glen Mist',
    colors: ['#262e49', '#5a3a4a', '#a8575b', '#e2987d', '#fceccc'],
    accent: '#f0b695',
    accent2: '#c96f6b',
    warm: '#fff0c4',
    frame: '#f5d2b3',
  },
  cove: {
    name: 'Deep Cove',
    colors: ['#0c1224', '#162749', '#2d4b7a', '#6f98c4', '#f4edd0'],
    accent: '#98ebd2',
    accent2: '#5cb4e8',
    warm: '#ffe39c',
    frame: '#0a1020',
  },
  gameboy: {
    name: 'Game Boy',
    colors: ['#0f2818', '#224f2c', '#4b8247', '#8db86c', '#d8ebb0'],
    accent: '#b8dc86',
    accent2: '#6b9e56',
    warm: '#eef8c6',
    frame: '#c9dfa0',
  },
  sakura: {
    name: 'Sakura',
    colors: ['#23192d', '#542d4c', '#9c5273', '#e09bb3', '#fff0f2'],
    accent: '#ffb8cc',
    accent2: '#d96e94',
    warm: '#ffe9b8',
    frame: '#f2d5de',
  },
  amber: {
    name: 'Amber CRT',
    colors: ['#17100c', '#3b2416', '#7a4923', '#c98638', '#ffe49e'],
    accent: '#ffb84d',
    accent2: '#a86428',
    warm: '#fff0bd',
    frame: '#3d2817',
  },
  nord: {
    name: 'Nord Frost',
    colors: ['#1d2430', '#313d50', '#506680', '#8faec7', '#ebf2f7'],
    accent: '#88d0d8',
    accent2: '#81a1c1',
    warm: '#f2cf8d',
    frame: '#cfdbe6',
  },
};

export const PALETTE_OPTIONS = [
  { id: 'auto', name: 'Auto', sub: 'Matches time', swatch: ['#262e49', '#a8575b', '#e2987d', '#fceccc'] },
  { id: 'glen', name: 'Warm Dawn', sub: 'Peach & navy', swatch: ['#262e49', '#a8575b', '#e2987d', '#fceccc'] },
  { id: 'cove', name: 'Deep Cove', sub: 'Night blue', swatch: ['#0c1224', '#2d4b7a', '#6f98c4', '#f4edd0'] },
  { id: 'sakura', name: 'Sakura', sub: 'Soft pink', swatch: ['#23192d', '#9c5273', '#e09bb3', '#fff0f2'] },
  { id: 'sunset', name: 'Sunset', sub: 'Rose & gold', swatch: ['#1c1d38', '#9d4860', '#e38075', '#fde0ad'] },
  { id: 'nord', name: 'Arctic', sub: 'Cool ice', swatch: ['#1d2430', '#506680', '#8faec7', '#ebf2f7'] },
  { id: 'gameboy', name: 'Game Boy', sub: 'Classic green', swatch: ['#0f2818', '#4b8247', '#8db86c', '#d8ebb0'] },
  { id: 'amber', name: 'Warm Retro', sub: 'Cozy sepia', swatch: ['#17100c', '#7a4923', '#c98638', '#ffe49e'] },
];

export function hexToRgb(hex) {
  const n = parseInt(hex.replace('#', ''), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export function rgbToHex(r, g, b) {
  const clamp = (v) => Math.max(0, Math.min(255, Math.round(v)));
  return '#' + [clamp(r), clamp(g), clamp(b)].map((v) => v.toString(16).padStart(2, '0')).join('');
}

export function lerpColor(hexA, hexB, t) {
  const [r1, g1, b1] = hexToRgb(hexA);
  const [r2, g2, b2] = hexToRgb(hexB);
  const k = Math.max(0, Math.min(1, t));
  return rgbToHex(r1 + (r2 - r1) * k, g1 + (g2 - g1) * k, b1 + (b2 - b1) * k);
}

export function blendPalettes(a, b, t) {
  return {
    name: t < 0.5 ? a.name : b.name,
    colors: a.colors.map((c, i) => lerpColor(c, b.colors[i], t)),
    accent: lerpColor(a.accent, b.accent, t),
    accent2: lerpColor(a.accent2, b.accent2, t),
    warm: lerpColor(a.warm, b.warm, t),
    frame: lerpColor(a.frame, b.frame, t),
  };
}

export function resolvePalette(paletteId, hour, sunriseHour, sunsetHour, condition) {
  const sr = sunriseHour ?? 6.2;
  const ss = sunsetHour ?? 18.5;
  const isNight = hour < sr - 0.35 || hour > ss + 0.65;

  if (paletteId && paletteId !== 'auto' && BASE_PALETTES[paletteId]) {
    return { ...BASE_PALETTES[paletteId], isNight };
  }

  const stops = [
    [0, BASE_PALETTES.midnight],
    [Math.max(0.5, sr - 1.5), BASE_PALETTES.midnight],
    [sr - 0.2, BASE_PALETTES.dawn],
    [sr + 1.5, BASE_PALETTES.morning],
    [Math.min(13.5, (sr + ss) / 2), BASE_PALETTES.noon],
    [ss - 1.6, BASE_PALETTES.golden],
    [ss - 0.1, BASE_PALETTES.sunset],
    [ss + 1.1, BASE_PALETTES.dusk],
    [Math.min(23.5, ss + 2.4), BASE_PALETTES.midnight],
    [24, BASE_PALETTES.midnight],
  ];

  let pal = BASE_PALETTES.midnight;
  for (let i = 0; i < stops.length - 1; i++) {
    const [h0, p0] = stops[i];
    const [h1, p1] = stops[i + 1];
    if (hour >= h0 && hour <= h1) {
      const t = (hour - h0) / Math.max(0.01, h1 - h0);
      pal = blendPalettes(p0, p1, t);
      break;
    }
  }

  if (condition === 'thunder') {
    pal = blendPalettes(pal, BASE_PALETTES.storm, isNight ? 0.45 : 0.72);
  } else if (condition === 'rain' || condition === 'drizzle' || condition === 'heavy_rain') {
    pal = blendPalettes(pal, isNight ? BASE_PALETTES.midnight : BASE_PALETTES.rainDay, isNight ? 0.25 : 0.56);
  } else if (condition === 'fog') {
    pal = blendPalettes(pal, isNight ? BASE_PALETTES.dusk : BASE_PALETTES.fogDay, isNight ? 0.28 : 0.48);
  } else if (condition === 'snow') {
    pal = blendPalettes(pal, isNight ? BASE_PALETTES.nord : BASE_PALETTES.snowDay, isNight ? 0.4 : 0.6);
  } else if (condition === 'overcast') {
    pal = blendPalettes(pal, isNight ? BASE_PALETTES.midnight : BASE_PALETTES.fogDay, isNight ? 0.25 : 0.34);
  }

  return { ...pal, isNight };
}

export function getDitherThreshold(x, y, mode = 'bayer8') {
  if (mode === 'flat') return 0.5;
  if (mode === 'bayer2') return (BAYER_2[y & 1][x & 1] + 0.5) / 4;
  if (mode === 'bayer4') return (BAYER_4[y & 3][x & 3] + 0.5) / 16;
  return (BAYER_8[y & 7][x & 7] + 0.5) / 64;
}

export class PixelSurface {
  constructor(width, height) {
    this.w = width;
    this.h = height;
    this.canvas = document.createElement('canvas');
    this.canvas.width = width;
    this.canvas.height = height;
    this.ctx = this.canvas.getContext('2d', { alpha: false });
    this.ctx.imageSmoothingEnabled = false;
    this.img = this.ctx.createImageData(width, height);
    this.data = this.img.data;
    this.ditherMode = 'bayer8';
    this.rgbCache = new Map();
  }

  _rgb(hex) {
    let v = this.rgbCache.get(hex);
    if (!v) {
      v = hexToRgb(hex);
      this.rgbCache.set(hex, v);
    }
    return v;
  }

  setPalette(palette, ditherMode = 'bayer8') {
    this.palette = palette;
    this.ditherMode = ditherMode;
    this.ramp = palette.colors.map((c) => this._rgb(c));
    this.rgbCache.clear();
  }

  px(x, y, colorOrIdx) {
    const ix = x | 0;
    const iy = y | 0;
    if (ix < 0 || iy < 0 || ix >= this.w || iy >= this.h) return;
    const rgb = typeof colorOrIdx === 'number'
      ? this.ramp[Math.max(0, Math.min(4, colorOrIdx | 0))]
      : this._rgb(colorOrIdx);
    const o = (iy * this.w + ix) * 4;
    this.data[o] = rgb[0];
    this.data[o + 1] = rgb[1];
    this.data[o + 2] = rgb[2];
    this.data[o + 3] = 255;
  }

  pxDither(x, y, colorOrIdx, probability) {
    if (probability <= 0) return;
    const ix = x | 0;
    const iy = y | 0;
    if (probability >= 1 || getDitherThreshold(ix, iy, this.ditherMode) < probability) {
      this.px(ix, iy, colorOrIdx);
    }
  }

  ditherShade(x, y, shadeFloat) {
    const s = Math.max(0, Math.min(3.999, shadeFloat));
    const low = s | 0;
    const frac = s - low;
    const thresh = getDitherThreshold(x | 0, y | 0, this.ditherMode);
    this.px(x, y, frac > thresh ? low + 1 : low);
  }

  rect(x, y, w, h, colorOrIdx) {
    const x0 = Math.max(0, x | 0);
    const y0 = Math.max(0, y | 0);
    const x1 = Math.min(this.w, (x + w) | 0);
    const y1 = Math.min(this.h, (y + h) | 0);
    for (let yy = y0; yy < y1; yy++) {
      for (let xx = x0; xx < x1; xx++) this.px(xx, yy, colorOrIdx);
    }
  }

  rectDither(x, y, w, h, colorOrIdx, prob) {
    const x0 = Math.max(0, x | 0);
    const y0 = Math.max(0, y | 0);
    const x1 = Math.min(this.w, (x + w) | 0);
    const y1 = Math.min(this.h, (y + h) | 0);
    for (let yy = y0; yy < y1; yy++) {
      for (let xx = x0; xx < x1; xx++) this.pxDither(xx, yy, colorOrIdx, prob);
    }
  }

  ellipse(cx, cy, rx, ry, colorOrIdx, outlineIdx = null) {
    const x0 = Math.floor(cx - rx - 1);
    const x1 = Math.ceil(cx + rx + 1);
    const y0 = Math.floor(cy - ry - 1);
    const y1 = Math.ceil(cy + ry + 1);
    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) {
        const nd = ((x - cx) * (x - cx)) / (rx * rx) + ((y - cy) * (y - cy)) / (ry * ry);
        if (nd <= 1) {
          this.px(x, y, colorOrIdx);
        } else if (outlineIdx !== null && nd <= 1 + 2.2 / Math.max(rx, ry)) {
          this.px(x, y, outlineIdx);
        }
      }
    }
  }

  circle(cx, cy, r, colorOrIdx) {
    const r2 = r * r;
    const x0 = Math.floor(cx - r);
    const x1 = Math.ceil(cx + r);
    const y0 = Math.floor(cy - r);
    const y1 = Math.ceil(cy + r);
    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) {
        const dx = x - cx;
        const dy = y - cy;
        if (dx * dx + dy * dy <= r2) this.px(x, y, colorOrIdx);
      }
    }
  }

  circleDither(cx, cy, r, colorOrIdx, prob) {
    const r2 = r * r;
    const x0 = Math.floor(cx - r);
    const x1 = Math.ceil(cx + r);
    const y0 = Math.floor(cy - r);
    const y1 = Math.ceil(cy + r);
    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) {
        const dx = x - cx;
        const dy = y - cy;
        const d2 = dx * dx + dy * dy;
        if (d2 <= r2) {
          const edge = 1 - Math.sqrt(d2) / Math.max(0.1, r);
          this.pxDither(x, y, colorOrIdx, prob * Math.min(1, edge * 1.9));
        }
      }
    }
  }

  line(x0, y0, x1, y1, colorOrIdx, thickness = 1) {
    x0 |= 0; y0 |= 0; x1 |= 0; y1 |= 0;
    const dx = Math.abs(x1 - x0);
    const dy = Math.abs(y1 - y0);
    const sx = x0 < x1 ? 1 : -1;
    const sy = y0 < y1 ? 1 : -1;
    let err = dx - dy;
    while (true) {
      if (thickness <= 1) this.px(x0, y0, colorOrIdx);
      else this.rect(x0, y0, thickness, thickness, colorOrIdx);
      if (x0 === x1 && y0 === y1) break;
      const e2 = err * 2;
      if (e2 > -dy) { err -= dy; x0 += sx; }
      if (e2 < dx) { err += dx; y0 += sy; }
    }
  }

  getPixelIdx(x, y) {
    const ix = x | 0;
    const iy = y | 0;
    if (ix < 0 || iy < 0 || ix >= this.w || iy >= this.h) return null;
    const o = (iy * this.w + ix) * 4;
    return [this.data[o], this.data[o + 1], this.data[o + 2]];
  }

  commit() {
    this.ctx.putImageData(this.img, 0, 0);
  }
}

export function hash2(x, y, seed = 1) {
  let n = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(seed | 0, 1442695041);
  n = (n ^ (n >>> 13)) | 0;
  n = Math.imul(n, 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
}

export function valueNoise1D(x, seed = 1) {
  const i = Math.floor(x);
  const f = x - i;
  const u = f * f * (3 - 2 * f);
  const a = hash2(i, 7, seed);
  const b = hash2(i + 1, 7, seed);
  return a + (b - a) * u;
}

export function fbm1D(x, seed = 1, octaves = 3) {
  let sum = 0;
  let amp = 0.5;
  let freq = 1;
  let norm = 0;
  for (let i = 0; i < octaves; i++) {
    sum += valueNoise1D(x * freq, seed + i * 31) * amp;
    norm += amp;
    amp *= 0.5;
    freq *= 2;
  }
  return sum / norm;
}

// Sleeker tall bitmap pixel font (matches Glen Orrin `7°` & Deep Cove `1°`!)
const BIG_FONT = {
  '0': [
    '01110',
    '11011',
    '11011',
    '11011',
    '11011',
    '11011',
    '11011',
    '11011',
    '01110',
  ],
  '1': [
    '00110',
    '01110',
    '11110',
    '00110',
    '00110',
    '00110',
    '00110',
    '00110',
    '01111',
  ],
  '2': [
    '01110',
    '11011',
    '00011',
    '00011',
    '00110',
    '01100',
    '11000',
    '11000',
    '11111',
  ],
  '3': [
    '11110',
    '00011',
    '00011',
    '00110',
    '01110',
    '00011',
    '00011',
    '00011',
    '11110',
  ],
  '4': [
    '00110',
    '01110',
    '11010',
    '11010',
    '11111',
    '00010',
    '00010',
    '00010',
    '00010',
  ],
  '5': [
    '11111',
    '11000',
    '11000',
    '11110',
    '00011',
    '00011',
    '00011',
    '11011',
    '01110',
  ],
  '6': [
    '01110',
    '11000',
    '11000',
    '11110',
    '11011',
    '11011',
    '11011',
    '11011',
    '01110',
  ],
  '7': [
    '11111',
    '11011',
    '00011',
    '00110',
    '00110',
    '01100',
    '01100',
    '01100',
    '01100',
  ],
  '8': [
    '01110',
    '11011',
    '11011',
    '01110',
    '11011',
    '11011',
    '11011',
    '11011',
    '01110',
  ],
  '9': [
    '01110',
    '11011',
    '11011',
    '11011',
    '01111',
    '00011',
    '00011',
    '00110',
    '01100',
  ],
  '-': [
    '0000',
    '0000',
    '0000',
    '0000',
    '1111',
    '0000',
    '0000',
    '0000',
    '0000',
  ],
  '°': [
    '0110',
    '1001',
    '1001',
    '0110',
    '0000',
    '0000',
    '0000',
    '0000',
    '0000',
  ],
};

// Render crisp outlined pixel temperature string with solid 1px outline + drop shadow
export function renderPixelTemp(canvas, text, color, shadowColor) {
  const charGap = 1;
  const chars = text.split('');
  let width = 0;
  for (const ch of chars) {
    const glyph = BIG_FONT[ch] || BIG_FONT['0'];
    width += glyph[0].length + charGap;
  }
  width = Math.max(1, width - charGap) + 3;
  const height = 12;

  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, width, height);

  const drawPass = (ox, oy, fill) => {
    ctx.fillStyle = fill;
    let cx = 1;
    for (const ch of chars) {
      const glyph = BIG_FONT[ch] || BIG_FONT['0'];
      for (let r = 0; r < glyph.length; r++) {
        for (let c = 0; c < glyph[r].length; c++) {
          if (glyph[r][c] === '1') {
            ctx.fillRect(cx + c + ox, 1 + r + oy, 1, 1);
          }
        }
      }
      cx += glyph[0].length + charGap;
    }
  };

  // Crisp full 1px outline + bottom-right shadow so digits pop cleanly against any sky or cloud!
  drawPass(-1, 0, shadowColor);
  drawPass(1, 0, shadowColor);
  drawPass(0, -1, shadowColor);
  drawPass(0, 1, shadowColor);
  drawPass(1, 1, shadowColor);
  drawPass(1, 2, shadowColor);
  drawPass(0, 0, color);
}
