// High-resolution (320x216) painterly Bayer-dithered pixel-art weather scenes

import { fbm1D, hash2 } from './palettes.js';
import { drawMascot } from './mascots.js';

export const SCENE_W = 320;
export const SCENE_H = 216;

export const SCENE_OPTIONS = [
  { id: 'glen', name: 'Glen Orrin', desc: 'Lake & Cabin', emoji: '🏔️' },
  { id: 'cove', name: 'Deep Cove', desc: 'Dock & Aurora', emoji: '🌌' },
  { id: 'shrine', name: 'Sakura Shrine', desc: 'Kyoto Bridge', emoji: '🌸' },
  { id: 'lighthouse', name: 'Lighthouse', desc: 'Cliff & Sea', emoji: '🗼' },
  { id: 'rooftop', name: 'Rooftop City', desc: 'Lo-Fi Skyline', emoji: '🌃' },
  { id: 'desert', name: 'Desert Mesa', desc: 'Canyon & Camp', emoji: '🏜️' },
];

// Silky ordered-dithered sky gradient
function drawSky(s, horizonY, isNight, condition, lightningFlash) {
  const w = s.w;
  for (let y = 0; y < horizonY; y++) {
    const t = y / Math.max(1, horizonY - 1);
    let shade;
    if (isNight) {
      shade = 0.08 + Math.pow(t, 1.45) * 1.65;
      if (condition === 'overcast') shade += 0.12;
    } else if (condition === 'thunder' || condition === 'heavy_rain') {
      shade = 0.85 + t * 1.45;
    } else if (condition === 'rain' || condition === 'fog' || condition === 'overcast') {
      shade = 1.55 + t * 1.45;
    } else {
      shade = 1.85 + Math.pow(t, 0.88) * 1.7;
    }
    if (lightningFlash > 0) shade += lightningFlash * 1.5;
    for (let x = 0; x < w; x++) {
      s.ditherShade(x, y, shade);
    }
  }
}

// Delicate twinkling stars + occasional shooting star
function drawStars(s, horizonY, time, visibility, palette) {
  if (visibility <= 0.06) return;
  const w = s.w;
  for (let i = 0; i < 110; i++) {
    const sx = Math.floor(hash2(i, 1, 17) * w);
    const sy = Math.floor(hash2(i, 2, 17) * (horizonY - 18));
    const bright = hash2(i, 3, 17);
    const twinkle = Math.sin(time * (1.1 + bright * 2.2) + i * 3.7) * 0.5 + 0.5;
    if (twinkle * visibility > 0.34) {
      if (bright > 0.88 && twinkle > 0.68) {
        s.px(sx, sy, 4);
        s.pxDither(sx - 1, sy, 3, 0.72);
        s.pxDither(sx + 1, sy, 3, 0.72);
        s.pxDither(sx, sy - 1, 3, 0.72);
        s.pxDither(sx, sy + 1, 3, 0.72);
      } else {
        s.px(sx, sy, bright > 0.52 ? 4 : 3);
      }
    }
  }

  // Shooting star
  const cycle = time % 10.5;
  if (cycle < 1.1 && visibility > 0.35) {
    const p = cycle / 1.1;
    const x0 = 64 + p * 120;
    const y0 = 14 + p * 38;
    for (let k = 0; k < 22; k++) {
      s.pxDither(x0 - k * 1.4, y0 - k * 0.45, 4, (1 - k / 22) * visibility);
    }
    s.px(x0, y0, palette.colors[4]);
  }
}

// Painterly Aurora Borealis vertical shimmer curtains (Deep Cove look!)
function drawAurora(s, horizonY, time, intensity, palette) {
  if (intensity <= 0.02) return;
  const w = s.w;
  const cA = palette.accent || '#98ebd2';
  const cB = palette.accent2 || '#5cb4e8';

  for (let x = 0; x < w; x++) {
    const wave1 = Math.sin(x * 0.032 + time * 0.38) * 12 + Math.sin(x * 0.072 - time * 0.25) * 6;
    const wave2 = Math.cos(x * 0.025 + time * 0.24 + 1.2) * 10;
    const base1 = horizonY - 30 + wave1;
    const h1 = 42 + Math.sin(x * 0.055 + time * 0.5) * 14;
    const ray1 = Math.pow(Math.sin(x * 0.21 + time * 0.7) * 0.5 + 0.5, 1.4);

    for (let dy = 0; dy < h1; dy++) {
      const y = Math.floor(base1 - dy);
      if (y < 0 || y >= horizonY) continue;
      const vFade = Math.sin((dy / h1) * Math.PI);
      const bottomBoost = dy < 6 ? 1.35 : 1;
      const prob = vFade * (0.18 + 0.58 * ray1) * intensity * bottomBoost;
      if (dy < 4) s.pxDither(x, y, 4, prob * 0.65);
      else s.pxDither(x, y, dy < h1 * 0.46 ? cA : cB, prob);
    }

    // Secondary soft upper veil
    const base2 = horizonY - 58 + wave2;
    const h2 = 34 + Math.cos(x * 0.048 - time * 0.42) * 9;
    const ray2 = Math.sin(x * 0.16 - time * 0.45) * 0.5 + 0.5;
    for (let dy = 0; dy < h2; dy++) {
      const y = Math.floor(base2 - dy);
      if (y < 0 || y >= horizonY) continue;
      const vFade = Math.sin((dy / h2) * Math.PI);
      s.pxDither(x, y, dy < h2 * 0.5 ? cB : 3, vFade * (0.12 + 0.36 * ray2) * intensity);
    }
  }
}

function getSunMoon(hour, sunrise, sunset, w, horizonY) {
  const sr = sunrise ?? 6.2;
  const ss = sunset ?? 18.5;
  const isDay = hour >= sr && hour <= ss;
  if (isDay) {
    const p = (hour - sr) / Math.max(1, ss - sr);
    return {
      isDay: true,
      x: 78 + p * (w - 156),
      y: horizonY - 22 - Math.sin(p * Math.PI) * Math.max(24, horizonY - 72),
      r: 17 - Math.sin(p * Math.PI) * 3,
    };
  }
  const nightSpan = 24 - (ss - sr);
  const elapsed = hour > ss ? hour - ss : (24 - ss) + hour;
  const p = Math.max(0, Math.min(1, elapsed / Math.max(1, nightSpan)));
  // Keep moon cleanly between top-left city label & top-right temp numeral!
  return {
    isDay: false,
    x: w * 0.36 + p * (w * 0.32),
    y: horizonY - 38 - Math.sin(p * Math.PI) * Math.max(20, horizonY - 82),
    r: 11.5,
  };
}

function drawCelestial(s, orb, cloudCover, fogAmount) {
  const fade = Math.max(0.18, 1 - cloudCover * 0.65 - fogAmount * 0.45);
  s.circleDither(orb.x, orb.y, orb.r * (orb.isDay ? 2.6 : 2.2), 4, 0.22 * fade);
  s.circleDither(orb.x, orb.y, orb.r * 1.55, 4, 0.42 * fade);
  s.circle(orb.x, orb.y, orb.r, 4);

  // Subtle craters on moon (Deep Cove style!)
  if (!orb.isDay) {
    s.circleDither(orb.x - 3.6, orb.y - 2.4, 3.2, 3, 0.62);
    s.circleDither(orb.x + 4.2, orb.y + 3.0, 2.4, 3, 0.58);
    s.circleDither(orb.x + 0.8, orb.y - 5.2, 1.8, 2, 0.48);
    s.circleDither(orb.x - 5.5, orb.y + 3.5, 1.6, 2, 0.4);
  }
}

// Soft layered sky wisps (never chunky gray blobs; night clouds stay subtly dark!)
function drawClouds(s, horizonY, time, cloudCover, wind, condition, isNight) {
  if (cloudCover < 0.1) return;
  const count = Math.ceil(2 + cloudCover * 5);
  const speed = 2.0 + Math.min(18, wind * 0.28);
  const isStorm = condition === 'thunder' || condition === 'heavy_rain';

  // At night, keep clouds moody & subtle so moon/stars/temperature numeral shine crisply!
  const hiCol = isNight ? (isStorm ? 1 : 2) : (isStorm ? 2 : 4);
  const loCol = isNight ? 1 : (isStorm ? 1 : 3);
  const maxOpacity = isNight ? 0.46 : (isStorm ? 0.72 : 0.62);

  for (let i = 0; i < count; i++) {
    const seed = 200 + i * 37;
    const width = 56 + hash2(i, 1, seed) * 74;
    const height = 8 + hash2(i, 2, seed) * 10;
    const span = s.w + width * 2;
    const cx = ((hash2(i, 3, seed) * span + time * speed * (0.5 + hash2(i, 4, seed) * 0.5)) % span) - width;
    // Keep clouds mostly in mid-sky band, gentle around top-right numeral
    const cy = 42 + hash2(i, 5, seed) * Math.max(16, horizonY - 68);

    for (let dy = -height; dy <= 5; dy++) {
      const y = Math.round(cy + dy);
      if (y < 0 || y >= horizonY) continue;
      for (let dx = -width; dx <= width; dx++) {
        const x = Math.round(cx + dx);
        if (x < 0 || x >= s.w) continue;
        const wisp = fbm1D((dx + width) * 0.045 + i * 7.3, seed, 2);
        const rx = width * (0.65 + wisp * 0.35);
        const nd = (dx * dx) / (rx * rx) + (dy * dy) / ((dy < 0 ? height : 6) ** 2);
        if (nd < 1) {
          const edge = Math.pow(1 - nd, 1.35);
          const col = dy < -1 ? hiCol : loCol;
          s.pxDither(x, y, col, edge * maxOpacity * (0.45 + cloudCover * 0.55));
        }
      }
    }
  }
}

// Graceful layered mountain ridge with smooth organic slope shading (zero vertical banding!)
function drawMountainRidge(s, horizonY, seed, minH, maxH, freq, shadeBody, shadeLit, sunX) {
  for (let x = 0; x < s.w; x++) {
    const n = fbm1D(x * freq, seed, 4);
    const ridgeH = minH + Math.pow(n, 1.15) * (maxH - minH);
    const topY = Math.floor(horizonY - ridgeH);
    const nextN = fbm1D((x + 2) * freq, seed, 4);
    const slope = nextN - n;
    // Continuous smooth rim intensity instead of abrupt binary cutoff
    const dirSign = sunX < x ? 1 : -1;
    const rimAmt = Math.max(0, Math.min(1, slope * dirSign * 45));

    for (let y = topY; y < horizonY; y++) {
      const distFromTop = y - topY;
      const depth = distFromTop / Math.max(1, ridgeH);
      const topFade = Math.max(0, 1 - distFromTop / 18);
      const shade = shadeBody + (shadeLit - shadeBody) * rimAmt * topFade * 0.45 - depth * 0.42;
      s.ditherShade(x, y, shade);
    }
  }
}

// Detailed layered pine tree silhouette
function drawPineTree(s, cx, baseY, h, col = 0, snow = false) {
  const layers = Math.max(4, Math.floor(h / 5));
  s.rect(cx - 1, baseY - 4, 2, 4, col);
  for (let i = 0; i < layers; i++) {
    const ly = baseY - h + i * 4.2;
    const lw = Math.floor(2.2 + i * 1.75);
    for (let dy = 0; dy < 7; dy++) {
      const rowW = Math.floor(lw * ((dy + 1) / 7));
      for (let dx = -rowW; dx <= rowW; dx++) {
        const tx = Math.round(cx + dx);
        const ty = Math.round(ly + dy);
        if (snow && dy <= 1 && Math.abs(dx) >= rowW - 1) s.px(tx, ty, 4);
        else s.px(tx, ty, col);
      }
    }
  }
}

// Gentle curling chimney smoke
function drawSmoke(s, x, y, time, wind, col = 3) {
  const drift = 0.6 + Math.min(2.4, wind * 0.08);
  for (let i = 0; i < 8; i++) {
    const phase = (time * 0.75 + i * 0.48) % 3.8;
    const px = x + phase * 6 * drift + Math.sin(time * 1.8 + i) * 2.2;
    const py = y - phase * 9;
    const r = 1.6 + phase * 1.1;
    s.circleDither(px, py, r, col, Math.max(0.08, 0.58 - phase * 0.16));
  }
}

// Detailed cozy lakeside cabin (matches Glen Orrin & Deep Cove!)
function drawCabin(s, cx, groundY, isNight, time, wind, isSnow, palette) {
  const cw = 32;
  const ch = 15;
  const x0 = Math.round(cx - cw / 2);
  const y0 = groundY - ch;

  // Chimney + smoke
  s.rect(x0 + 21, y0 - 11, 4, 10, 0);
  drawSmoke(s, x0 + 23, y0 - 12, time, wind, 3);

  // Wall body
  s.rect(x0, y0, cw, ch, isNight ? 1 : 4);
  for (let y = y0; y < groundY; y++) {
    s.px(x0, y, 0);
    s.px(x0 + cw - 1, y, 0);
    if (y % 3 === 0) {
      for (let x = x0 + 1; x < x0 + cw - 1; x++) s.pxDither(x, y, isNight ? 0 : 3, 0.28);
    }
  }

  // Pitched roof with eaves overhang
  for (let dy = 0; dy < 11; dy++) {
    const span = cw + 8 - dy * 3.1;
    const rx0 = Math.round(cx - span / 2);
    const rx1 = Math.round(cx + span / 2);
    for (let x = rx0; x <= rx1; x++) {
      if (isSnow && dy > 5) s.px(x, y0 - dy, 4);
      else if (dy === 0 || x === rx0 || x === rx1) s.px(x, y0 - dy, 0);
      else s.px(x, y0 - dy, dy % 2 === 0 ? 1 : 0);
    }
  }

  // Glowing mullion windows
  const glow = isNight ? (palette.warm || '#ffe39c') : 0;
  const win = (wx, wy, ww, wh) => {
    s.rect(wx - 1, wy - 1, ww + 2, wh + 2, 0);
    s.rect(wx, wy, ww, wh, glow);
    s.line(wx + Math.floor(ww / 2), wy, wx + Math.floor(ww / 2), wy + wh - 1, 1);
    s.line(wx, wy + Math.floor(wh / 2), wx + ww - 1, wy + Math.floor(wh / 2), 1);
    if (isNight) s.circleDither(wx + ww / 2, wy + wh / 2, 9, glow, 0.14);
  };
  win(x0 + 4, y0 + 4, 6, 6);
  win(x0 + 21, y0 + 4, 6, 6);
  // Door
  s.rect(x0 + 13, y0 + 6, 6, 9, 0);
  // Attic gable window
  s.rect(cx - 2, y0 - 6, 4, 4, isNight ? glow : 0);
}

// Mirror water reflection with silky horizontal shimmer & sun/moon pillar
function drawLake(s, horizonY, bottomY, orb, time, isNight, palette, showAurora) {
  const w = s.w;
  for (let y = horizonY; y < bottomY; y++) {
    const depth = (y - horizonY) / Math.max(1, bottomY - horizonY);
    const srcY = Math.max(0, Math.floor(horizonY - 1 - (y - horizonY) * 0.94));
    const ripple = Math.sin(y * 0.45 + time * 1.9) * (1.2 + depth * 3.0) +
                   Math.cos(y * 0.28 - time * 1.2) * 1.0;

    for (let x = 0; x < w; x++) {
      const sx = Math.max(0, Math.min(w - 1, Math.round(x + ripple)));
      const p = s.getPixelIdx(sx, srcY);
      if (p) {
        const darkFactor = 0.74 - depth * 0.28;
        const o = (y * w + x) * 4;
        s.data[o] = Math.min(255, (p[0] * darkFactor) | 0);
        s.data[o + 1] = Math.min(255, (p[1] * darkFactor) | 0);
        s.data[o + 2] = Math.min(255, (p[2] * darkFactor + (isNight ? 10 : 4)) | 0);
        s.data[o + 3] = 255;
      }

      // Authentic horizontal water shimmer glints (no diagonal zebra stripes!)
      const rowPhase = hash2(y, 13, 303) * 6.283;
      const shimmer = Math.sin(x * 0.055 + rowPhase + time * 1.2) * Math.sin(x * 0.13 - rowPhase * 0.5);
      if (shimmer > 0.78 && depth < 0.85 && (y % 2 === 0)) {
        s.pxDither(x, y, 3, 0.38 * (1 - depth * 0.5));
      }

      // Sun/Moon vertical shimmer reflection column
      const distX = Math.abs(x - orb.x);
      const pillarW = orb.r * (0.9 + depth * 2.2) + Math.sin(y * 0.65 + time * 2.8) * 5;
      if (distX < pillarW) {
        const prob = (1 - distX / pillarW) * (0.72 - depth * 0.36);
        if (Math.sin(y * 0.95 + time * 4.0 + x * 0.12) > -0.1) {
          s.pxDither(x, y, 4, prob);
        }
      }

      if (showAurora && depth < 0.6 && Math.sin(x * 0.05 + time * 0.5) > 0.15) {
        s.pxDither(x, y, palette.accent, 0.14 * (1 - depth));
      }
    }
  }
}

// Mist / fog horizontal bands
function drawMist(s, horizonY, bottomY, amount, time) {
  if (amount <= 0.05) return;
  for (let y = horizonY - 34; y < bottomY; y++) {
    const dist = Math.abs(y - (horizonY - 6));
    const band = Math.max(0, 1 - dist / 36) * amount;
    if (band <= 0.04) continue;
    for (let x = 0; x < s.w; x++) {
      const drift = Math.sin(x * 0.028 + time * 0.3 + y * 0.09) * 0.5 + 0.5;
      s.pxDither(x, y, 4, band * drift * 0.56);
    }
  }
}

function drawBirds(s, time, count, yBase) {
  for (let i = 0; i < count; i++) {
    const bx = ((i * 82 + time * (9 + i * 1.6)) % (s.w + 30)) - 15;
    const by = yBase + Math.sin(time * 1.8 + i * 2.1) * 4 + (i % 3) * 8;
    const w = Math.sin(time * 6.5 + i * 1.7) > 0 ? -1 : 1;
    s.px(bx, by, 0);
    s.px(bx - 1, by + w, 0);
    s.px(bx - 2, by + w, 0);
    s.px(bx - 3, by + w * 2, 0);
    s.px(bx + 1, by + w, 0);
    s.px(bx + 2, by + w, 0);
    s.px(bx + 3, by + w * 2, 0);
  }
}

// Graceful foreground cattails & reeds (Glen Orrin signature!)
function drawCattails(s, bottomY, time, wind, side = 'both') {
  const sway = Math.sin(time * 1.6) * (1.2 + Math.min(3.5, wind * 0.1));
  const cluster = (startX, endX) => {
    for (let x = startX; x < endX; x += 4) {
      const edge = Math.abs(x - (startX + endX) / 2) / ((endX - startX) / 2);
      const h = (1 - edge * 0.52) * (16 + hash2(x, 3, 77) * 32);
      const tipX = x + sway * (h / 28);
      s.line(x, bottomY, tipX, bottomY - h, 0);
      if (hash2(x, 5, 77) > 0.5) s.line(x + 1, bottomY, tipX + 2, bottomY - h * 0.72, 0);
      if (hash2(x, 9, 77) > 0.66 && h > 26) {
        const cx = Math.round(tipX);
        const cy = Math.round(bottomY - h + 6);
        s.rect(cx - 1, cy, 3, 8, 0);
      }
    }
  };
  if (side === 'both' || side === 'left') cluster(0, 82);
  if (side === 'both' || side === 'right') cluster(s.w - 74, s.w);
}

// Weathered foreground wooden pier with pilings, rope & glowing hanging lantern
function drawDock(s, yTop, bottomY, xStart, xEnd, isNight, time, palette) {
  for (let x = xStart + 12; x < xEnd - 10; x += 36) {
    s.rect(x, yTop + 7, 6, bottomY - yTop, 0);
    s.rect(x + 1, yTop + 7, 2, bottomY - yTop, 1);
  }
  // Deck planks
  s.rect(xStart, yTop, xEnd - xStart, 8, 0);
  for (let x = xStart + 1; x < xEnd - 1; x++) {
    s.px(x, yTop + 1, x % 8 === 0 ? 1 : 2);
    s.px(x, yTop + 2, x % 8 === 0 ? 0 : 2);
    s.px(x, yTop + 3, x % 8 === 0 ? 0 : 1);
    s.pxDither(x, yTop + 5, 2, 0.42);
  }
  const posts = [xStart + 14, xStart + 62, xEnd - 16];
  for (const px of posts) {
    if (px < xStart || px > xEnd) continue;
    s.rect(px, yTop - 15, 5, 16, 0);
    s.rect(px + 1, yTop - 15, 1, 14, 2);
  }
  for (let i = 0; i < posts.length - 1; i++) {
    const a = posts[i] + 4;
    const b = posts[i + 1];
    for (let x = a; x < b; x++) {
      const p = (x - a) / Math.max(1, b - a);
      s.px(x, yTop - 10 + Math.sin(p * Math.PI) * 5, 2);
      s.px(x, yTop - 9 + Math.sin(p * Math.PI) * 5, 1);
    }
  }
  // Hanging glowing lantern on right post
  const lx = xEnd - 14;
  const ly = yTop - 21;
  s.line(lx, yTop - 15, lx, ly - 3, 0);
  s.rect(lx - 4, ly - 3, 9, 2, 0);
  s.rect(lx - 4, ly, 9, 8, 0);
  const glow = palette.warm || '#ffe39c';
  s.rect(lx - 2, ly + 1, 5, 6, isNight ? glow : 4);
  if (isNight) {
    const flick = 0.88 + Math.sin(time * 8) * 0.12;
    s.circleDither(lx, ly + 4, 18 * flick, glow, 0.16);
    s.circleDither(lx, ly + 4, 9 * flick, glow, 0.34);
  }
}

function drawWeatherParticles(s, condition, time, wind, sceneId, bottomY) {
  const w = s.w;
  const slant = Math.min(7, wind * 0.18);

  if (condition === 'drizzle' || condition === 'rain' || condition === 'heavy_rain' || condition === 'thunder') {
    const count = condition === 'drizzle' ? 42 : condition === 'heavy_rain' || condition === 'thunder' ? 140 : 84;
    const speed = condition === 'drizzle' ? 115 : condition === 'heavy_rain' || condition === 'thunder' ? 235 : 175;
    const len = condition === 'drizzle' ? 5 : 9;
    for (let i = 0; i < count; i++) {
      const rx = ((hash2(i, 1, 91) * w * 1.4 - time * speed * (slant * 0.12 + 0.1)) % (w + 30) + (w + 30)) % (w + 30) - 15;
      const ry = (hash2(i, 2, 91) * bottomY + time * speed * (0.85 + hash2(i, 3, 91) * 0.3)) % bottomY;
      s.line(rx, ry, rx - slant * 0.7, ry + len, i % 3 === 0 ? 4 : 3);
      if (ry > bottomY - 26 && i % 4 === 0) {
        s.px(rx - 2, ry + len, 4);
        s.px(rx + 2, ry + len, 4);
      }
    }
  } else if (condition === 'snow') {
    for (let i = 0; i < 96; i++) {
      const depth = hash2(i, 4, 55);
      const speed = 16 + depth * 26;
      const sx = ((hash2(i, 1, 55) * w + Math.sin(time * 1.3 + i) * 9 + time * slant * 2) % w + w) % w;
      const sy = (hash2(i, 2, 55) * bottomY + time * speed) % bottomY;
      if (depth > 0.78) s.rect(sx, sy, 2, 2, 4);
      else s.pxDither(sx, sy, 4, 0.7 + depth * 0.3);
    }
  } else if (sceneId === 'shrine') {
    for (let i = 0; i < 34; i++) {
      const px = ((hash2(i, 1, 31) * w + time * (16 + wind * 0.4) + Math.sin(time * 2 + i) * 8) % w + w) % w;
      const py = (hash2(i, 2, 31) * bottomY + time * (18 + hash2(i, 3, 31) * 12)) % bottomY;
      s.rect(px, py, 2, 1, i % 2 === 0 ? '#ffb8cc' : 4);
      if (i % 3 === 0) s.px(px + 1, py + 1, '#f28eb0');
    }
  }
}

function getLightningFlash(time) {
  const cyc = time % 5.6;
  if (cyc < 0.22) return 0.85;
  if (cyc > 0.28 && cyc < 0.36) return 0.45;
  return 0;
}

function drawLightning(s, horizonY, time) {
  if (getLightningFlash(time) <= 0) return;
  const strike = Math.floor(time / 5.6);
  let lx = 80 + Math.floor(hash2(strike, 1, 404) * (s.w - 160));
  let ly = 0;
  for (let seg = 0; seg < 18 && ly < horizonY - 2; seg++) {
    const nx = lx + (hash2(strike, seg + 3, 505) - 0.5) * 20;
    const ny = ly + 8 + hash2(strike, seg + 19, 606) * 8;
    s.line(lx, ly, nx, ny, 4, 2);
    lx = nx;
    ly = ny;
  }
}

// ---------- SCENE RENDERERS ----------

function renderGlen(s, ctx) {
  const { palette, isNight, condition, time, hour, sunrise, sunset, cloudCover, wind, showAurora, mascotId } = ctx;
  const horizonY = 124;
  const bottomY = s.h;
  const orb = getSunMoon(hour, sunrise, sunset, s.w, horizonY);
  const lightning = condition === 'thunder' ? getLightningFlash(time) : 0;

  drawSky(s, horizonY, isNight, condition, lightning);
  if (isNight) drawStars(s, horizonY, time, 1 - cloudCover * 0.78, palette);
  if (showAurora) drawAurora(s, horizonY, time, isNight ? 0.92 : 0.12, palette);
  drawCelestial(s, orb, cloudCover, condition === 'fog' ? 0.65 : 0);
  drawClouds(s, horizonY, time, cloudCover, wind, condition, isNight);

  // Far ridge + iconic Glen Orrin central peak with smooth sculpted moonlight/sunlight fade
  drawMountainRidge(s, horizonY, 12, 18, 62, 0.015, 1.4, 2.5, orb.x);
  for (let x = 58; x < 218; x++) {
    const dist = Math.abs(x - 128);
    const h = Math.max(0, 72 - dist * 0.95 + (fbm1D(x * 0.05, 33, 3) - 0.5) * 14);
    const topY = Math.floor(horizonY - h);
    const sideAmt = x < 128 ? Math.max(0, Math.min(1, (128 - x) / 36)) : 0;
    for (let y = topY; y < horizonY; y++) {
      const fromTop = y - topY;
      const topFade = Math.max(0, 1 - fromTop / 36);
      const depth = fromTop / Math.max(1, h);
      const shade = 1.25 + sideAmt * topFade * 1.15 - depth * 0.4;
      s.ditherShade(x, y, shade);
    }
  }

  drawMist(s, horizonY, horizonY + 18, condition === 'fog' ? 0.9 : isNight ? 0.1 : 0.44, time);

  // Pine forests along shore
  for (let x = 4; x < s.w; x += 8) {
    if (x > 110 && x < 214) continue;
    drawPineTree(s, x, horizonY + 2, 14 + hash2(x, 4, 88) * 24, 0, condition === 'snow');
  }

  drawCabin(s, 224, horizonY + 2, isNight, time, wind, condition === 'snow', palette);
  s.rect(182, horizonY, 30, 3, 0);

  drawLake(s, horizonY, bottomY, orb, time, isNight, palette, showAurora);

  // Tiny serene rowboat
  const bx = 142 + Math.sin(time * 0.4) * 5;
  const by = 152 + Math.sin(time * 1.3) * 0.6;
  s.line(bx - 13, by, bx + 13, by, 4);
  s.line(bx - 11, by + 1, bx + 11, by + 1, 0);
  s.line(bx - 9, by + 2, bx + 9, by + 2, 0);

  if (!isNight && condition !== 'heavy_rain' && condition !== 'thunder') {
    drawBirds(s, time, 4, 42);
  }

  s.rect(0, bottomY - 6, s.w, 6, 0);
  drawCattails(s, bottomY - 2, time, wind, 'both');

  if (mascotId && mascotId !== 'none') {
    drawDock(s, bottomY - 20, bottomY, 12, 120, isNight, time, palette);
    drawMascot(s, mascotId, 58, bottomY - 17, ctx);
  }
  if (condition === 'thunder') drawLightning(s, horizonY, time);
  drawWeatherParticles(s, condition, time, wind, 'glen', bottomY);
}

function renderCove(s, ctx) {
  const { palette, isNight, condition, time, hour, sunrise, sunset, cloudCover, wind, showAurora, mascotId } = ctx;
  const horizonY = 114;
  const bottomY = s.h;
  const orb = getSunMoon(hour, sunrise, sunset, s.w, horizonY);
  const lightning = condition === 'thunder' ? getLightningFlash(time) : 0;

  drawSky(s, horizonY, isNight, condition, lightning);
  if (isNight) drawStars(s, horizonY, time, 1 - cloudCover * 0.72, palette);
  if (showAurora) drawAurora(s, horizonY, time, isNight ? 1.0 : 0.16, palette);
  drawCelestial(s, orb, cloudCover, condition === 'fog' ? 0.6 : 0);
  drawClouds(s, horizonY, time, cloudCover, wind, condition, isNight);

  drawMountainRidge(s, horizonY, 51, 14, 48, 0.018, 0.95, 2.1, orb.x);

  for (let x = 2; x < s.w; x += 7) {
    if (x > 144 && x < 214) continue;
    drawPineTree(s, x, horizonY + 2, 16 + hash2(x, 2, 123) * 24, 0, condition === 'snow');
  }

  drawCabin(s, 180, horizonY + 2, isNight, time, wind, condition === 'snow', palette);
  for (let i = 0; i < 12; i++) {
    const lx = 198 + i * 7;
    const ly = horizonY - 6 + Math.sin((i / 11) * Math.PI) * 5;
    s.px(lx, ly, isNight ? palette.warm : 4);
  }

  drawLake(s, horizonY, bottomY, orb, time, isNight, palette, showAurora);

  // Foreground wooden pier (Deep Cove hero deck!)
  drawDock(s, bottomY - 26, bottomY, 16, 178, isNight, time, palette);

  if (mascotId && mascotId !== 'none') {
    drawMascot(s, mascotId, 90, bottomY - 23, ctx);
  }

  drawCattails(s, bottomY - 1, time, wind, 'right');
  s.rect(0, bottomY - 5, s.w, 5, 0);
  if (condition === 'thunder') drawLightning(s, horizonY, time);
  drawWeatherParticles(s, condition, time, wind, 'cove', bottomY);
}

function renderShrine(s, ctx) {
  const { palette, isNight, condition, time, hour, sunrise, sunset, cloudCover, wind, showAurora, mascotId } = ctx;
  const horizonY = 128;
  const bottomY = s.h;
  const orb = getSunMoon(hour, sunrise, sunset, s.w, horizonY);

  drawSky(s, horizonY, isNight, condition, 0);
  if (isNight) drawStars(s, horizonY, time, 1 - cloudCover * 0.72, palette);
  if (showAurora) drawAurora(s, horizonY, time, isNight ? 0.7 : 0, palette);
  drawCelestial(s, orb, cloudCover, condition === 'fog' ? 0.6 : 0);
  drawClouds(s, horizonY, time, cloudCover, wind, condition, isNight);

  drawMountainRidge(s, horizonY, 204, 16, 46, 0.013, 1.25, 2.5, orb.x);

  // Graceful 3-tier Kyoto pagoda on right hill
  const px = 228;
  const py = horizonY - 2;
  const tier = (w, h, yBase) => {
    s.rect(px - w / 2, yBase - h, w, h, 0);
    // Upturned curved roof eaves
    for (let dx = -w * 0.85; dx <= w * 0.85; dx++) {
      const curve = Math.pow(Math.abs(dx) / (w * 0.85), 2.2) * 3;
      s.rect(Math.round(px + dx), Math.round(yBase - h - 2 - curve), 1, 3, 0);
    }
  };
  tier(28, 16, py);
  tier(22, 14, py - 18);
  tier(16, 12, py - 34);
  s.line(px, py - 62, px, py - 46, 0);
  if (isNight) {
    s.rect(px - 6, py - 11, 12, 5, palette.warm);
    s.rect(px - 4, py - 27, 8, 4, palette.warm);
    s.rect(px - 3, py - 41, 6, 4, palette.warm);
  }

  // Lush layered sakura trees on left bank
  const sakuraTree = (cx, by, r) => {
    s.rect(cx - 3, by - 22, 6, 22, 0);
    s.circleDither(cx - r * 0.55, by - 28, r, '#e68fab', 0.84);
    s.circleDither(cx + r * 0.5, by - 26, r * 0.9, '#f2aec3', 0.88);
    s.circleDither(cx, by - 34, r * 0.85, 4, 0.44);
  };
  sakuraTree(44, horizonY, 20);
  sakuraTree(92, horizonY + 1, 15);

  drawLake(s, horizonY, bottomY, orb, time, isNight, palette, showAurora);

  // Iconic arched vermilion wooden bridge
  const bStart = 104;
  const bEnd = 218;
  const bCol = '#b84248';
  for (let x = bStart; x < bEnd; x++) {
    const p = (x - bStart) / (bEnd - bStart);
    const arch = Math.sin(p * Math.PI) * 24;
    const y = Math.round(horizonY + 20 - arch);
    s.rect(x, y, 1, 5, bCol);
    s.rect(x, y - 7, 1, 2, bCol);
    if (x % 12 === 0) s.line(x, y - 7, x, y + 2, bCol);
  }

  // Soft atmospheric glow + foreground stone lantern
  const sx = 276;
  const sy = bottomY - 38;
  if (isNight) {
    s.circleDither(sx, sy + 10, 20, palette.warm, 0.16);
    s.circleDither(sx, sy + 10, 12, palette.warm, 0.28);
  }
  s.rect(sx - 3, sy + 14, 7, 24, 0);
  s.rect(sx - 7, sy + 6, 15, 8, 0);
  s.rect(sx - 4, sy + 7, 9, 6, isNight ? palette.warm : 4);
  s.rect(sx - 10, sy + 2, 21, 4, 0);
  s.rect(sx - 5, sy - 2, 11, 4, 0);

  s.rect(0, bottomY - 6, s.w, 6, 0);
  if (mascotId && mascotId !== 'none') {
    drawMascot(s, mascotId, 60, bottomY - 8, ctx);
  }
  drawWeatherParticles(s, condition, time, wind, 'shrine', bottomY);
}

function renderLighthouse(s, ctx) {
  const { palette, isNight, condition, time, hour, sunrise, sunset, cloudCover, wind, showAurora, mascotId } = ctx;
  const horizonY = 124;
  const bottomY = s.h;
  const orb = getSunMoon(hour, sunrise, sunset, s.w, horizonY);

  drawSky(s, horizonY, isNight, condition, 0);
  if (isNight) drawStars(s, horizonY, time, 1 - cloudCover * 0.72, palette);
  if (showAurora) drawAurora(s, horizonY, time, isNight ? 0.85 : 0, palette);
  drawCelestial(s, orb, cloudCover, condition === 'fog' ? 0.65 : 0);
  drawClouds(s, horizonY, time, cloudCover, wind, condition, isNight);

  // Rotating volumetric light beam
  const lhX = 232;
  const lhTopY = 62;
  const sweep = Math.sin(time * 1.15);
  const beamAlpha = isNight ? 0.36 : 0.12;
  if (Math.abs(sweep) > 0.12) {
    const dir = sweep > 0 ? 1 : -1;
    const len = 148 * Math.abs(sweep);
    for (let dx = 6; dx < len; dx++) {
      const spread = dx * 0.26;
      for (let dy = -spread; dy <= spread; dy++) {
        const edge = 1 - Math.abs(dy) / Math.max(0.5, spread);
        s.pxDither(lhX + dir * dx, lhTopY + dy, palette.warm || 4, beamAlpha * edge * (1 - dx / 160));
      }
    }
  }

  drawLake(s, horizonY, bottomY, orb, time, isNight, palette, showAurora);
  for (let i = 0; i < 8; i++) {
    const wy = horizonY + 12 + i * 11;
    for (let x = 0; x < s.w; x++) {
      if (Math.sin(x * 0.095 + time * (5 + i * 2) + i * 1.3) > 0.86) s.pxDither(x, wy, 4, 0.55);
    }
  }

  // Sailboat
  const sailX = 82 + Math.sin(time * 0.3) * 14;
  const sailY = horizonY + 24 + Math.sin(time * 1.5) * 1.2;
  s.line(sailX - 9, sailY, sailX + 9, sailY, 0);
  for (let dy = 0; dy < 15; dy++) {
    s.line(sailX, sailY - 1 - dy, sailX + Math.max(0, 9 - dy * 0.65), sailY - 1 - dy, 4);
  }

  // Cliff silhouette
  for (let x = 180; x < s.w; x++) {
    const p = (x - 180) / (s.w - 180);
    const topY = Math.round(horizonY - 38 * Math.min(1, p * 2.1) + fbm1D(x * 0.06, 77, 3) * 8);
    for (let y = topY; y < bottomY; y++) {
      s.ditherShade(x, y, y < topY + 5 ? 2.1 : 0.38);
    }
  }

  // Striped Lighthouse
  for (let y = lhTopY; y < horizonY - 22; y++) {
    const t = (y - lhTopY) / Math.max(1, (horizonY - 22) - lhTopY);
    const hw = Math.round(6 + t * 5.5);
    const stripe = Math.floor((y - lhTopY) / 8) % 2 === 0;
    for (let dx = -hw; dx <= hw; dx++) s.px(lhX + dx, y, stripe ? 4 : '#c94c4c');
  }
  s.rect(lhX - 7, lhTopY - 7, 15, 7, 0);
  s.rect(lhX - 4, lhTopY - 5, 9, 5, palette.warm || 4);
  s.rect(lhX - 8, lhTopY - 10, 17, 3, 0);
  s.rect(lhX - 4, lhTopY - 14, 9, 4, 0);

  if (!isNight) drawBirds(s, time, 3, 46);
  s.rect(0, bottomY - 6, s.w, 6, 0);
  if (mascotId && mascotId !== 'none') drawMascot(s, mascotId, 260, bottomY - 46, ctx);
  if (condition === 'thunder') drawLightning(s, horizonY, time);
  drawWeatherParticles(s, condition, time, wind, 'lighthouse', bottomY);
}

function renderRooftop(s, ctx) {
  const { palette, isNight, condition, time, hour, sunrise, sunset, cloudCover, wind, showAurora, mascotId } = ctx;
  const horizonY = 152;
  const bottomY = s.h;
  const orb = getSunMoon(hour, sunrise, sunset, s.w, horizonY);

  drawSky(s, horizonY, isNight, condition, 0);
  if (isNight) drawStars(s, horizonY, time, 1 - cloudCover * 0.72, palette);
  if (showAurora) drawAurora(s, horizonY, time, isNight ? 0.52 : 0, palette);
  drawCelestial(s, orb, cloudCover, condition === 'fog' ? 0.55 : 0);
  drawClouds(s, horizonY, time, cloudCover, wind, condition, isNight);

  for (let x = 0; x < s.w;) {
    const bw = 18 + Math.floor(hash2(x, 1, 301) * 24);
    const bh = 28 + Math.floor(hash2(x, 2, 301) * 58);
    s.rect(x, horizonY - bh, bw - 2, bh, 1);
    x += bw;
  }

  for (let x = 2; x < s.w;) {
    const bw = 20 + Math.floor(hash2(x, 3, 405) * 28);
    const bh = 22 + Math.floor(hash2(x, 4, 405) * 76);
    const by = horizonY - bh;
    s.rect(x, by, bw - 2, bh + 28, 0);
    if (hash2(x, 5, 405) > 0.66) {
      s.line(x + 6, by - 12, x + 6, by, 0);
      if (Math.sin(time * 3 + x) > 0) s.rect(x + 5, by - 14, 2, 2, '#ff5e6c');
    }
    for (let wy = by + 6; wy < horizonY + 14; wy += 6) {
      for (let wx = x + 4; wx < x + bw - 6; wx += 6) {
        if (hash2(wx, wy, 909) > (isNight ? 0.48 : 0.86)) {
          s.rect(wx, wy, 3, 3, isNight ? palette.warm : 3);
        }
      }
    }
    x += bw;
  }

  const trY = horizonY + 18;
  s.rect(0, trY, s.w, 4, 0);
  const trainX = ((time * 58) % (s.w + 90)) - 45;
  for (let c = 0; c < 4; c++) s.rect(trainX + c * 15, trY - 5, 12, 5, palette.warm);

  s.rect(0, bottomY - 28, s.w, 28, 0);
  s.rect(0, bottomY - 28, s.w, 3, 2);
  for (let i = 0; i < 16; i++) {
    const lx = 12 + i * 20;
    const ly = bottomY - 40 + Math.sin((i / 15) * Math.PI) * 8;
    s.rect(lx, ly, 2, 2, isNight ? palette.warm : 4);
    if (isNight) s.circleDither(lx, ly, 7, palette.warm, 0.14);
  }
  s.rect(264, bottomY - 38, 14, 10, 1);
  s.circle(271, bottomY - 44, 7, '#4e8a5c');
  s.circle(265, bottomY - 42, 4.5, '#6cb076');

  if (mascotId && mascotId !== 'none') drawMascot(s, mascotId, 92, bottomY - 25, ctx);
  if (condition === 'thunder') drawLightning(s, horizonY, time);
  drawWeatherParticles(s, condition, time, wind, 'rooftop', bottomY);
}

function renderDesert(s, ctx) {
  const { palette, isNight, condition, time, hour, sunrise, sunset, cloudCover, wind, showAurora, mascotId } = ctx;
  const horizonY = 132;
  const bottomY = s.h;
  const orb = getSunMoon(hour, sunrise, sunset, s.w, horizonY);

  drawSky(s, horizonY, isNight, condition, 0);
  if (isNight) drawStars(s, horizonY, time, 1 - cloudCover * 0.72, palette);
  if (showAurora) drawAurora(s, horizonY, time, isNight ? 0.65 : 0, palette);
  drawCelestial(s, orb, cloudCover, condition === 'fog' ? 0.45 : 0);
  drawClouds(s, horizonY, time, cloudCover, wind, condition, isNight);

  const mesa = (x0, x1, topY, shade) => {
    for (let x = x0; x <= x1; x++) {
      const e = Math.min(x - x0, x1 - x);
      const slope = e < 22 ? (22 - e) * 1.4 : 0;
      for (let y = Math.floor(topY + slope); y < horizonY; y++) {
        s.ditherShade(x, y, shade + ((y % 11) < 3 ? -0.3 : 0));
      }
    }
  };
  mesa(22, 128, 76, 1.5);
  mesa(202, 294, 68, 1.85);
  mesa(132, 198, 94, 1.1);

  for (let y = horizonY; y < bottomY; y++) {
    const t = (y - horizonY) / Math.max(1, bottomY - horizonY);
    for (let x = 0; x < s.w; x++) {
      const dune = Math.sin(x * 0.026 + t * 2.2) * 0.28;
      s.ditherShade(x, y, Math.max(0.08, 2.0 - t * 1.75 + dune));
    }
  }

  const cactus = (cx, by, h) => {
    s.rect(cx - 2, by - h, 5, h, 0);
    s.rect(cx - 9, by - Math.floor(h * 0.65), 7, 3, 0);
    s.rect(cx - 9, by - Math.floor(h * 0.85), 3, Math.floor(h * 0.22), 0);
    s.rect(cx + 3, by - Math.floor(h * 0.5), 7, 3, 0);
    s.rect(cx + 7, by - Math.floor(h * 0.72), 3, Math.floor(h * 0.24), 0);
  };
  cactus(44, bottomY - 22, 40);
  cactus(272, bottomY - 28, 46);

  const fx = 186;
  const fy = bottomY - 18;
  const flick = Math.sin(time * 12);
  s.circleDither(fx, fy - 6, 26 + flick * 3, palette.warm || '#ffba52', isNight ? 0.22 : 0.08);
  s.line(fx - 9, fy + 4, fx + 9, fy + 4, 0, 2);
  s.circle(fx, fy - 4, 6 + flick, '#e86a35');
  s.circle(fx, fy - 2, 3.2, palette.warm || '#ffe885');
  for (let i = 0; i < 6; i++) {
    const p = (time * 1.1 + i * 0.65) % 2.4;
    s.rect(fx + Math.sin(time * 4 + i) * 5, fy - 8 - p * 15, 2, 2, palette.warm);
  }

  s.rect(0, bottomY - 6, s.w, 6, 0);
  if (mascotId && mascotId !== 'none') drawMascot(s, mascotId, 114, bottomY - 12, ctx);
  drawWeatherParticles(s, condition, time, wind, 'desert', bottomY);
}

export function renderScene(surface, ctx) {
  surface.setPalette(ctx.palette, ctx.ditherMode || 'bayer8');
  switch (ctx.sceneId) {
    case 'cove': renderCove(surface, ctx); break;
    case 'shrine': renderShrine(surface, ctx); break;
    case 'lighthouse': renderLighthouse(surface, ctx); break;
    case 'rooftop': renderRooftop(surface, ctx); break;
    case 'desert': renderDesert(surface, ctx); break;
    case 'glen':
    default: renderGlen(surface, ctx); break;
  }
  surface.commit();
}
