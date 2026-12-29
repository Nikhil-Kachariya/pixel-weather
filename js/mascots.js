// Plush high-resolution (320x216 scale) weather- and time-reactive pixel companions

export const MASCOT_OPTIONS = [
  { id: 'none', name: 'None', emoji: '🏞️' },
  { id: 'shiba', name: 'Shiba', emoji: '🐶' },
  { id: 'cat', name: 'Cat', emoji: '🐱' },
  { id: 'fox', name: 'Fox', emoji: '🦊' },
  { id: 'frog', name: 'Frog', emoji: '🐸' },
];

// Soft diagonal floating Zzz
function drawZzz(s, x, y, time, color) {
  const step = Math.floor(time * 1.5) % 4;
  const drawZ = (zx, zy, size) => {
    for (let i = 0; i < size; i++) {
      s.px(zx + i, zy, color);
      s.px(zx + i, zy + size - 1, color);
      s.px(zx + size - 1 - i, zy + i, color);
    }
  };
  const bob = Math.round(Math.sin(time * 2.2) * 1);
  if (step >= 0) drawZ(x, y + bob, 3);
  if (step >= 1) drawZ(x + 6, y - 6 - bob, 4);
  if (step >= 2) drawZ(x + 13, y - 13 + bob, 5);
}

// Cozy rounded woven basket boat (Deep Cove vibe)
function drawBasket(s, cx, bottomY) {
  const w = 58;
  const h = 15;
  const y0 = bottomY - h;

  for (let r = 0; r < h; r++) {
    const curve = r > 8 ? Math.pow((r - 8) / 7, 1.8) * 9 : 0;
    const hw = Math.round(w / 2 - curve);
    for (let dx = -hw; dx <= hw; dx++) {
      const x = cx + dx;
      const y = y0 + r;
      if (r === 0 || r === h - 1 || dx === -hw || dx === hw) {
        s.px(x, y, 0);
      } else if (r === 1 || r === 2) {
        s.px(x, y, dx % 6 === 0 ? 1 : 2);
      } else if (r % 3 === 0) {
        s.px(x, y, 0);
      } else {
        const weave = (dx + r * 3 + 100) % 7 === 0;
        s.px(x, y, weave ? 1 : 2);
      }
    }
  }
}

// Striped floppy sleeping cap behind the head
function drawNightCap(s, cx, headTopY, breath) {
  const baseX = cx - 4;
  const baseY = headTopY + 2 + breath;
  // Curved arching cone leaning right
  for (let t = 0; t <= 1; t += 0.025) {
    const ax = baseX - 10 + t * 44;
    const ay = baseY - Math.sin(t * Math.PI * 0.88) * 19 + t * 8;
    const rad = 14 * (1 - t * 0.72) + 2;
    const stripe = Math.floor(t * 7) % 2 === 0;
    s.circle(ax, ay, rad + 1.2, 0);
  }
  for (let t = 0; t <= 1; t += 0.025) {
    const ax = baseX - 10 + t * 44;
    const ay = baseY - Math.sin(t * Math.PI * 0.88) * 19 + t * 8;
    const rad = 14 * (1 - t * 0.72) + 1.2;
    const stripe = Math.floor(t * 6.5) % 2 === 0;
    s.circle(ax, ay, rad, stripe ? 2 : 1);
  }
  // Fluffy pom-pom
  const px = baseX + 34;
  const py = baseY + 8;
  s.circle(px, py, 4.4, 0);
  s.circle(px, py, 3.2, 4);
}

// Cute umbrella for rainy days
function drawUmbrella(s, cx, topY, accent) {
  const rx = 26;
  const ry = 13;
  for (let dy = -ry; dy <= 0; dy++) {
    const hw = Math.floor(Math.sqrt(Math.max(0, 1 - (dy * dy) / (ry * ry))) * rx);
    for (let dx = -hw; dx <= hw; dx++) {
      const x = cx + dx;
      const y = topY + ry + dy;
      if (dy === 0 || dx === -hw || dx === hw || dy === -ry) {
        s.px(x, y, 0);
      } else {
        const panel = Math.floor((dx + rx) / 10) % 2 === 0;
        s.px(x, y, panel ? accent : 4);
      }
    }
  }
  // Scallop bottom edge
  for (let x = cx - rx; x <= cx + rx; x += 6) {
    s.px(x, topY + ry + 1, 0);
  }
  // Stick
  s.rect(cx - 1, topY + ry, 2, 26, 0);
  s.px(cx + 1, topY + ry + 26, 0);
  s.px(cx + 2, topY + ry + 25, 0);
}

// Draw cozy rounded plush ear triangle
function drawEar(s, cx, cy, w, h, outerCol, innerCol, tilt = 0) {
  for (let r = 0; r < h; r++) {
    const p = r / Math.max(1, h - 1);
    const hw = Math.round(w * (0.28 + p * 0.72));
    const ex = Math.round(cx + tilt * (1 - p));
    const ey = cy - h + r;
    for (let dx = -hw; dx <= hw; dx++) {
      if (Math.abs(dx) >= hw - 1 || r <= 1) s.px(ex + dx, ey, 0);
      else if (Math.abs(dx) < hw * 0.48 && r > 3 && r < h - 2) s.px(ex + dx, ey, innerCol);
      else s.px(ex + dx, ey, outerCol);
    }
  }
}

export function drawMascot(s, mascotId, cx, bottomY, ctx) {
  if (!mascotId || mascotId === 'none') return;
  const { palette, isNight, condition, time } = ctx;
  const isRaining = condition === 'rain' || condition === 'heavy_rain' || condition === 'drizzle' || condition === 'thunder';
  const isSnow = condition === 'snow';
  const isSunny = !isNight && (condition === 'clear' || condition === 'partly_cloudy');
  const sleeping = isNight && !isRaining;

  const breath = Math.sin(time * 2.0) > 0.35 ? 1 : 0;
  const blink = !sleeping && Math.sin(time * 0.95) > 0.96;

  // Palette-aware warm plush colors
  const furMain = mascotId === 'frog' ? '#7bc47f' : mascotId === 'fox' ? '#e88a55' : palette.warm;
  const furCream = mascotId === 'frog' ? '#e6f5cc' : palette.colors[4];
  const innerEar = mascotId === 'fox' ? 1 : '#d99082';
  const blush = '#e89587';

  // Cozy blanket / curled body behind head when sleeping
  if (sleeping) {
    drawNightCap(s, cx + 4, bottomY - 36, breath);
    s.ellipse(cx + 18, bottomY - 22 + breath, 15, 11, 2, 0);
    // Soft stripes on blanket
    for (let dy = -6; dy <= 6; dy += 4) {
      s.line(cx + 8, bottomY - 22 + dy + breath, cx + 28, bottomY - 24 + dy + breath, 3);
    }
  }

  // Basket underneath
  const inBasket = sleeping || mascotId === 'shiba' || mascotId === 'cat';
  if (inBasket) {
    drawBasket(s, cx + 2, bottomY);
  }

  // Wagging tail when awake
  if (!sleeping && (mascotId === 'shiba' || mascotId === 'fox' || mascotId === 'cat')) {
    const wag = Math.round(Math.sin(time * 4.5) * 2.5);
    const tx = cx + 24;
    const ty = bottomY - 18 + wag;
    s.circle(tx, ty, mascotId === 'fox' ? 7 : 5, 0);
    s.circle(tx, ty, mascotId === 'fox' ? 5.6 : 3.8, furMain);
    if (mascotId === 'fox') s.circle(tx + 2, ty - 2, 2.6, furCream);
  }

  // Rounded plush head position
  const headY = bottomY - (inBasket ? 24 : 22) + breath;
  const headRx = 20;
  const headRy = 14;

  // Ears
  if (mascotId === 'frog') {
    s.circle(cx - 11, headY - 12, 6.2, 0);
    s.circle(cx - 11, headY - 12, 4.8, furMain);
    s.circle(cx - 11, headY - 12, 2.8, '#ffffff');
    s.circle(cx - 11, headY - 12, 1.4, 0);
    s.circle(cx + 11, headY - 12, 6.2, 0);
    s.circle(cx + 11, headY - 12, 4.8, furMain);
    s.circle(cx + 11, headY - 12, 2.8, '#ffffff');
    s.circle(cx + 11, headY - 12, 1.4, 0);
  } else {
    drawEar(s, cx - 12, headY - 6, 7.5, 13, furMain, innerEar, -2);
    drawEar(s, cx + 12, headY - 6, 7.5, 13, furMain, innerEar, 2);
  }

  // Head silhouette with crisp 1px dark outline
  s.ellipse(cx, headY, headRx, headRy, furMain, 0);
  // Soft cream snout / cheek patch for Shiba & Fox
  if (mascotId === 'shiba' || mascotId === 'fox') {
    s.ellipse(cx, headY + 4, 15, 8.5, furCream);
  }

  // Cozy sleeping headband / mask stripe across forehead
  if (sleeping) {
    for (let dx = -headRx + 2; dx <= headRx - 2; dx++) {
      const yTop = headY - 9;
      s.px(cx + dx, yTop - 1, 0);
      s.px(cx + dx, yTop, 1);
      s.px(cx + dx, yTop + 1, dx % 6 === 0 ? 3 : 2);
      s.px(cx + dx, yTop + 2, 1);
      s.px(cx + dx, yTop + 3, 0);
    }
  }

  // Eyes
  if (sleeping) {
    // Gentle curved closed smiling eyes
    for (const side of [-1, 1]) {
      const ex = cx + side * 8;
      const ey = headY + 1;
      s.px(ex - 3, ey - 1, 0);
      s.px(ex - 2, ey, 0); s.px(ex - 1, ey, 0);
      s.px(ex, ey + 1, 0); s.px(ex + 1, ey, 0);
      s.px(ex + 2, ey, 0); s.px(ex + 3, ey - 1, 0);
    }
  } else if (isSunny) {
    // Cool pixel sunglasses
    s.rect(cx - 14, headY - 3, 11, 6, 0);
    s.rect(cx + 3, headY - 3, 11, 6, 0);
    s.rect(cx - 3, headY - 2, 6, 2, 0);
    s.line(cx - 12, headY - 1, cx - 9, headY + 1, 4);
    s.line(cx + 5, headY - 1, cx + 8, headY + 1, 4);
  } else if (blink) {
    s.line(cx - 11, headY, cx - 5, headY, 0);
    s.line(cx + 5, headY, cx + 11, headY, 0);
  } else {
    for (const side of [-1, 1]) {
      const ex = cx + side * 8;
      s.circle(ex, headY, 2.6, 0);
      s.px(ex - 1, headY - 1, '#ffffff');
    }
  }

  // Rosy blush cheeks
  s.ellipse(cx - 12, headY + 5, 3.2, 1.8, blush);
  s.ellipse(cx + 12, headY + 5, 3.2, 1.8, blush);

  // Cute tiny nose + smile
  s.ellipse(cx, headY + 3, 2.6, 1.8, 0);
  s.px(cx, headY + 5, 0);
  s.px(cx - 2, headY + 6, 0); s.px(cx - 1, headY + 6, 0);
  s.px(cx + 1, headY + 6, 0); s.px(cx + 2, headY + 6, 0);

  // Tucked paws gripping the basket rim
  if (inBasket) {
    s.ellipse(cx - 14, bottomY - 13, 4.5, 4.2, furCream, 0);
    s.ellipse(cx + 12, bottomY - 13, 4.5, 4.2, furCream, 0);
    // Tiny cream envelope propped against basket rim while sleeping
    if (sleeping) {
      const ex = cx + 17;
      const ey = bottomY - 14;
      s.rect(ex, ey, 11, 8, 0);
      s.rect(ex + 1, ey + 1, 9, 6, furCream);
      s.line(ex + 1, ey + 1, ex + 5, ey + 4, 2);
      s.line(ex + 9, ey + 1, ex + 5, ey + 4, 2);
    }
  }

  // Cozy red scarf in snow
  if (isSnow && !sleeping) {
    for (let dx = -16; dx <= 16; dx++) {
      s.px(cx + dx, headY + 12, dx % 4 === 0 ? 4 : '#cf5757');
      s.px(cx + dx, headY + 13, '#963939');
    }
    s.rect(cx + 8, headY + 13, 5, 7, '#cf5757');
    s.line(cx + 8, headY + 19, cx + 12, headY + 19, 4);
  }

  // Floating Zzz at night
  if (sleeping) {
    drawZzz(s, cx + 22, headY - 14, time, palette.colors[4]);
  }

  // Tiny rain umbrella
  if (isRaining) {
    drawUmbrella(s, cx, headY - 30, palette.accent2 || '#d66868');
  }
}

// Crisp mini mascot head icon for the hourly scrubber timeline
export function renderMiniMascot(canvas, mascotId, palette, isNight) {
  canvas.width = 20;
  canvas.height = 18;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, 20, 18);

  const fur = mascotId === 'frog' ? '#7bc47f' : mascotId === 'fox' ? '#e88b55' : palette.warm;
  const blush = '#e89587';
  const dark = palette.colors[0];

  const px = (x, y, c) => {
    ctx.fillStyle = c;
    ctx.fillRect(x, y, 1, 1);
  };
  const rect = (x, y, w, h, c) => {
    ctx.fillStyle = c;
    ctx.fillRect(x, y, w, h);
  };

  // Ears
  rect(3, 4, 4, 4, dark);
  rect(4, 5, 2, 3, fur);
  rect(13, 4, 4, 4, dark);
  rect(14, 5, 2, 3, fur);

  // Rounded head
  rect(3, 7, 14, 9, dark);
  rect(2, 8, 16, 7, dark);
  rect(3, 8, 14, 7, fur);
  rect(4, 7, 12, 9, fur);
  rect(4, 16, 12, 1, dark);

  // Eyes
  if (isNight) {
    rect(5, 11, 3, 1, dark);
    rect(12, 11, 3, 1, dark);
    // Tiny floating Z
    rect(15, 1, 4, 1, palette.colors[4]);
    px(17, 2, palette.colors[4]);
    px(16, 3, palette.colors[4]);
    rect(15, 4, 4, 1, palette.colors[4]);
  } else {
    rect(6, 10, 2, 2, dark);
    rect(12, 10, 2, 2, dark);
  }
  // Nose + cheeks
  rect(9, 12, 2, 1, dark);
  rect(5, 13, 2, 1, blush);
  rect(13, 13, 2, 1, blush);
}
