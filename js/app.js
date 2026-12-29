// Minimal Zen controller + QOL features for Pixel Weather

import { PixelSurface, PALETTE_OPTIONS, resolvePalette, renderPixelTemp } from './palettes.js';
import { SCENE_OPTIONS, SCENE_W, SCENE_H, renderScene } from './scenes.js';
import { MASCOT_OPTIONS, renderMiniMascot } from './mascots.js';
import {
  PRESET_CITIES,
  buildDemoForecast,
  detectCityByIP,
  fetchForecast,
  formatClock,
  formatHour,
  getContextualLabel,
  searchCities,
  toDisplayTemp,
} from './weather.js';
import { weatherAudio } from './audio.js';

const STORAGE_KEY = 'pxweather_prefs_v3';

function getSmartDefaults() {
  const lang = (navigator.language || 'en-IN').toLowerCase();
  const usesF = /-(us|bs|bz|ky|pw|lr)$/i.test(lang);
  const dpr = window.devicePixelRatio || 1;
  const w = window.innerWidth || 1024;
  const prefersLight = window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches;

  // Fine 8x8 dithering looks silky on sharp/modern displays; 4x4 stays crisp on tiny low-DPI screens
  const ditherMode = dpr >= 1.25 || w >= 420 ? 'bayer8' : 'bayer4';
  // Light-mode users get the iconic pastel framed card (Glen Orrin vibe); dark-mode gets full ambient glow
  const backdropMode = prefersLight ? 'framed' : 'ambient';

  return {
    sceneId: 'glen',
    mascotId: 'none',
    paletteId: 'auto',
    auroraMode: 'auto',
    backdropMode,
    ditherMode,
    unit: usesF ? 'F' : 'C',
    detailsOpen: false,
    manualScene: false,
    hasChosenCity: false,
    activeCity: PRESET_CITIES[0],
    savedCities: [],
  };
}

function loadPrefs() {
  const smart = getSmartDefaults();
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? { ...smart, ...JSON.parse(raw) } : smart;
  } catch {
    return smart;
  }
}

function savePrefs() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state.prefs));
  } catch { /* ignore */ }
}

const state = {
  prefs: loadPrefs(),
  forecast: buildDemoForecast(PRESET_CITIES[0]),
  dayIndex: 0,
  selectedHour: 7,
  isCustomHour: false,
  moodOverride: 'live',
  soundOn: false,
  deferredInstallPrompt: null,
  lastPalette: null,
  lastIsNight: false,
  lastLabel: '',
};

const el = {
  sceneWrap: document.getElementById('sceneWrap'),
  sceneCanvas: document.getElementById('sceneCanvas'),
  bgCanvas: document.getElementById('bgCanvas'),
  tempCanvas: document.getElementById('tempCanvas'),
  tempSr: document.getElementById('tempSr'),
  hudCity: document.getElementById('hudCity'),
  hudCond: document.getElementById('hudCond'),
  previewDot: document.getElementById('previewDot'),
  hudTempBtn: document.getElementById('hudTempBtn'),
  barsRow: document.getElementById('barsRow'),
  scrubberStage: document.getElementById('scrubberStage'),
  scrubberHead: document.getElementById('scrubberHead'),
  scrubberTime: document.getElementById('scrubberTime'),
  orbIcon: document.getElementById('orbIcon'),
  miniMascotCanvas: document.getElementById('miniMascotCanvas'),
  soundBtn: document.getElementById('soundBtn'),
  soundIconOff: document.getElementById('soundIconOff'),
  soundIconOn: document.getElementById('soundIconOn'),
  statFeels: document.getElementById('statFeels'),
  statRain: document.getElementById('statRain'),
  statWind: document.getElementById('statWind'),
  statHum: document.getElementById('statHum'),
  sunRiseText: document.getElementById('sunRiseText'),
  sunSetText: document.getElementById('sunSetText'),
  weekStrip: document.getElementById('weekStrip'),
  statusText: document.getElementById('statusText'),
  statusDot: document.getElementById('statusDot'),
  liveChip: document.getElementById('liveChip'),
  resetNowBtn: document.getElementById('resetNowBtn'),
  detailsToggleBtn: document.getElementById('detailsToggleBtn'),
  detailsDrawer: document.getElementById('detailsDrawer'),
  themeColorMeta: document.getElementById('themeColorMeta'),
  sceneChoices: document.getElementById('sceneChoices'),
  mascotChoices: document.getElementById('mascotChoices'),
  paletteChoices: document.getElementById('paletteChoices'),
  auroraCtrl: document.getElementById('auroraCtrl'),
  backdropCtrl: document.getElementById('backdropCtrl'),
  ditherCtrl: document.getElementById('ditherCtrl'),
  moodOverrideCtrl: document.getElementById('moodOverrideCtrl'),
  citySearchInput: document.getElementById('citySearchInput'),
  searchResults: document.getElementById('searchResults'),
  savedCitiesList: document.getElementById('savedCitiesList'),
  presetCitiesList: document.getElementById('presetCitiesList'),
  nativeInstallBtn: document.getElementById('nativeInstallBtn'),
  saveSnapBtn: document.getElementById('saveSnapBtn'),
  toast: document.getElementById('toast'),
};

const W = SCENE_W;
const H = SCENE_H;
const surface = new PixelSurface(W, H);
const sceneCtx = el.sceneCanvas.getContext('2d', { alpha: false });
sceneCtx.imageSmoothingEnabled = false;
const bgCtx = el.bgCanvas.getContext('2d', { alpha: false });
bgCtx.imageSmoothingEnabled = false;
el.bgCanvas.width = W;
el.bgCanvas.height = H;

const barNodes = [];
for (let h = 0; h < 24; h++) {
  const slot = document.createElement('div');
  slot.className = 'bar-slot';
  const fill = document.createElement('div');
  fill.className = 'bar-fill';
  slot.appendChild(fill);
  el.barsRow.appendChild(slot);
  barNodes.push({ slot, fill });
}

let toastTimer = null;
function showToast(msg) {
  clearTimeout(toastTimer);
  el.toast.textContent = msg;
  el.toast.hidden = false;
  toastTimer = setTimeout(() => { el.toast.hidden = true; }, 2200);
}

function getLocalCityHour() {
  if (!state.forecast || typeof state.forecast.utcOffsetSeconds !== 'number') {
    return new Date().getHours();
  }
  const cityDate = new Date(Date.now() + state.forecast.utcOffsetSeconds * 1000);
  return cityDate.getUTCHours();
}

function getActiveDay() {
  return state.forecast.days[state.dayIndex] || state.forecast.days[0];
}

function getActiveHourData() {
  const day = getActiveDay();
  const h = Math.max(0, Math.min(23, Math.round(state.selectedHour)));
  const hourlyItem = day.hourly[h] || day.hourly[0];
  // Use live current observation (not floored whole-hour bucket) when showing live weather
  const isLiveNow = state.dayIndex === 0 && !state.isCustomHour && state.forecast.current;
  const base = isLiveNow
    ? {
      ...hourlyItem,
      ...state.forecast.current,
      temp: state.forecast.current.temp ?? hourlyItem.temp,
      feelsLike: state.forecast.current.feelsLike ?? hourlyItem.feelsLike,
      humidity: state.forecast.current.humidity ?? hourlyItem.humidity,
      wind: state.forecast.current.wind ?? hourlyItem.wind,
    }
    : hourlyItem;
  if (state.moodOverride === 'live') return base;
  const overrides = {
    clear: { condition: 'clear', label: 'Clear sky', cloudCover: 0.08, precipProb: 0, wind: 6 },
    fog: { condition: 'fog', label: 'Morning mist', cloudCover: 0.45, precipProb: 10, wind: 4 },
    rain: { condition: 'rain', label: 'Rain showers', cloudCover: 0.85, precipProb: 85, wind: 16 },
    thunder: { condition: 'thunder', label: 'Thunderstorm', cloudCover: 0.96, precipProb: 95, wind: 32 },
    snow: { condition: 'snow', label: 'Light snow', cloudCover: 0.78, precipProb: 75, wind: 10 },
  };
  return { ...base, ...overrides[state.moodOverride] };
}

function shouldShowAurora(isNight, hourData) {
  if (state.prefs.auroraMode === 'on') return true;
  if (state.prefs.auroraMode === 'off') return false;
  const clearEnough = hourData.condition === 'clear' || hourData.condition === 'partly_cloudy';
  const coldOrCove = hourData.temp <= 6 || state.prefs.sceneId === 'cove';
  return isNight && clearEnough && coldOrCove;
}

function conditionEmoji(cond) {
  switch (cond) {
    case 'clear': return '☀️';
    case 'partly_cloudy': return '⛅';
    case 'overcast': return '☁️';
    case 'fog': return '🌫️';
    case 'drizzle': return '🌦️';
    case 'rain':
    case 'heavy_rain': return '🌧️';
    case 'snow': return '❄️';
    case 'thunder': return '⛈️';
    default: return '🌤️';
  }
}

function formatUpdatedAgo() {
  if (!state.forecast.updatedAt) return 'Open-Meteo';
  if (state.forecast.offline) return 'Offline • cached';
  const mins = Math.floor((Date.now() - state.forecast.updatedAt) / 60000);
  if (mins < 1) return 'Updated just now';
  if (mins < 60) return `Updated ${mins}m ago`;
  return `Updated ${Math.floor(mins / 60)}h ago`;
}

function applyBackdropClass() {
  document.body.classList.toggle('backdrop-ambient', state.prefs.backdropMode === 'ambient');
  document.body.classList.toggle('backdrop-framed', state.prefs.backdropMode === 'framed');
}

function applyDetailsState() {
  const open = !!state.prefs.detailsOpen;
  el.detailsDrawer.hidden = !open;
  el.detailsToggleBtn.setAttribute('aria-expanded', String(open));
}

function syncCssPalette(pal) {
  const r = document.documentElement.style;
  r.setProperty('--c0', pal.colors[0]);
  r.setProperty('--c1', pal.colors[1]);
  r.setProperty('--c2', pal.colors[2]);
  r.setProperty('--c3', pal.colors[3]);
  r.setProperty('--c4', pal.colors[4]);
  r.setProperty('--accent', pal.accent);
  r.setProperty('--frame', pal.frame || pal.colors[3]);
  if (el.themeColorMeta) el.themeColorMeta.content = pal.colors[0];
}

function updateUI(pal, isNight, showAurora) {
  const day = getActiveDay();
  const hData = getActiveHourData();
  const unit = state.prefs.unit;
  const displayTemp = toDisplayTemp(hData.temp, unit);
  const label = getContextualLabel(
    hData.label,
    hData.condition,
    state.selectedHour,
    day.sunriseHour,
    day.sunsetHour,
    showAurora,
    isNight
  );

  state.lastPalette = pal;
  state.lastIsNight = isNight;
  state.lastLabel = label;

  el.hudCity.textContent = state.forecast.city.name;
  el.hudCond.textContent = label;
  el.previewDot.hidden = state.moodOverride === 'live';

  renderPixelTemp(el.tempCanvas, `${displayTemp}°`, pal.colors[4], pal.colors[0]);
  el.tempSr.textContent = `${displayTemp}°${unit}`;

  el.statFeels.textContent = `${toDisplayTemp(hData.feelsLike, unit)}°`;
  el.statRain.textContent = `${Math.round(hData.precipProb)}%`;
  el.statWind.textContent = `${Math.round(hData.wind)} km/h`;
  el.statHum.textContent = `${Math.round(hData.humidity)}%`;
  el.sunRiseText.textContent = formatClock(day.sunriseIso);
  el.sunSetText.textContent = formatClock(day.sunsetIso);

  const pct = ((state.selectedHour + 0.5) / 24) * 100;
  el.scrubberHead.style.left = `clamp(24px, ${pct}%, calc(100% - 24px))`;
  el.scrubberTime.textContent = formatHour(state.selectedHour);
  el.scrubberStage.setAttribute('aria-valuenow', String(state.selectedHour));

  if (state.prefs.mascotId && state.prefs.mascotId !== 'none') {
    el.orbIcon.hidden = true;
    el.miniMascotCanvas.hidden = false;
    renderMiniMascot(el.miniMascotCanvas, state.prefs.mascotId, pal, isNight);
  } else {
    el.orbIcon.hidden = false;
    el.miniMascotCanvas.hidden = true;
    el.orbIcon.classList.toggle('is-night', isNight);
  }

  const temps = day.hourly.map((x) => x.temp);
  const tMin = Math.min(...temps);
  const tMax = Math.max(...temps);
  const span = Math.max(1, tMax - tMin);

  for (let h = 0; h < 24; h++) {
    const hd = day.hourly[h];
    const ratio = (hd.temp - tMin) / span;
    const heightPx = Math.round(6 + ratio * 28);
    const fill = barNodes[h].fill;
    fill.style.height = `${heightPx}px`;
    fill.classList.toggle('is-before', h < state.selectedHour);
    fill.classList.toggle('is-selected', h === state.selectedHour);
    fill.classList.toggle('is-after-selected', h > state.selectedHour);
    fill.classList.toggle('is-precip', hd.precip || hd.precipProb >= 45);
  }

  const isModified = state.isCustomHour || state.dayIndex !== 0 || state.moodOverride !== 'live';
  el.liveChip.hidden = !isModified;
  el.statusDot.classList.toggle('is-offline', !!state.forecast.offline);
  el.statusText.textContent = formatUpdatedAgo();

  weatherAudio.update(hData.condition, isNight, hData.wind);
}

function renderWeekStrip() {
  const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  el.weekStrip.innerHTML = '';
  state.forecast.days.forEach((d, idx) => {
    const dt = new Date(d.date + 'T12:00:00');
    const name = idx === 0 ? 'Today' : (d.dayLabel || dayNames[dt.getDay()]);
    const btn = document.createElement('button');
    btn.className = 'day-chip' + (idx === state.dayIndex ? ' is-active' : '');
    btn.innerHTML = `
      <span>${name}</span>
      <span class="dc-icon">${conditionEmoji(d.condition)}</span>
      <span class="dc-hi">${toDisplayTemp(d.max, state.prefs.unit)}°</span>
      <span class="dc-lo">${toDisplayTemp(d.min, state.prefs.unit)}°</span>
    `;
    btn.addEventListener('click', () => {
      state.dayIndex = idx;
      state.selectedHour = idx > 0 ? 12 : getLocalCityHour();
      state.isCustomHour = idx > 0;
      renderWeekStrip();
      forceFrame();
    });
    el.weekStrip.appendChild(btn);
  });
}

let lastDrawTime = 0;
const startMs = performance.now();

function drawCurrentFrame(nowMs = performance.now()) {
  const time = (nowMs - startMs) / 1000;
  const day = getActiveDay();
  const hData = getActiveHourData();
  const pal = resolvePalette(
    state.prefs.paletteId,
    state.selectedHour,
    day.sunriseHour,
    day.sunsetHour,
    hData.condition
  );
  const showAurora = shouldShowAurora(pal.isNight, hData);

  syncCssPalette(pal);

  renderScene(surface, {
    sceneId: state.prefs.sceneId,
    mascotId: state.prefs.mascotId,
    ditherMode: state.prefs.ditherMode,
    palette: pal,
    isNight: pal.isNight,
    condition: hData.condition,
    hour: state.selectedHour,
    sunrise: day.sunriseHour,
    sunset: day.sunsetHour,
    cloudCover: hData.cloudCover,
    wind: hData.wind,
    showAurora,
    time,
  });

  sceneCtx.drawImage(surface.canvas, 0, 0);
  if (state.prefs.backdropMode === 'ambient') {
    bgCtx.drawImage(surface.canvas, 0, 0);
  }
  updateUI(pal, pal.isNight, showAurora);
}

function forceFrame() {
  lastDrawTime = 0;
  drawCurrentFrame();
}

function tick(nowMs) {
  if (nowMs - lastDrawTime >= 85) {
    lastDrawTime = nowMs;
    drawCurrentFrame(nowMs);
  }
  requestAnimationFrame(tick);
}

// ---------- Save Crisp PNG Postcard ----------
function saveSnapshotPng() {
  const pal = state.lastPalette;
  if (!pal) return;
  const pad = 44;
  const cardW = 960;
  const sceneH = Math.round(cardW * (H / W));
  const panelH = 210;
  const cardH = sceneH + panelH;
  const out = document.createElement('canvas');
  out.width = cardW + pad * 2;
  out.height = cardH + pad * 2;
  const ctx = out.getContext('2d');

  // Outer frame fill
  ctx.fillStyle = state.prefs.backdropMode === 'framed' ? (pal.frame || pal.colors[3]) : pal.colors[0];
  ctx.fillRect(0, 0, out.width, out.height);

  // Rounded card clip
  const r = 56;
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(pad, pad, cardW, cardH, r);
  ctx.clip();

  // Pixel-crisp scene
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(surface.canvas, pad, pad, cardW, sceneH);

  // Bottom timeline bar panel
  ctx.fillStyle = pal.colors[0];
  ctx.fillRect(pad, pad + sceneH - 2, cardW, panelH + 4);

  // Soft top scrim for city name
  const grad = ctx.createLinearGradient(0, pad, 0, pad + 140);
  grad.addColorStop(0, 'rgba(0,0,0,0.28)');
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(pad, pad, cardW, 140);

  // City & condition text
  ctx.fillStyle = pal.colors[4];
  ctx.font = '600 46px Inter, -apple-system, BlinkMacSystemFont, sans-serif';
  ctx.fillText(state.forecast.city.name, pad + 44, pad + 78);
  ctx.font = '500 30px Inter, -apple-system, BlinkMacSystemFont, sans-serif';
  ctx.fillText(state.lastLabel, pad + 44, pad + 120);

  // Crisp pixel bitmap temperature top-right
  const tw = el.tempCanvas.width * 10;
  const th = el.tempCanvas.height * 10;
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(el.tempCanvas, pad + cardW - tw - 44, pad + 32, tw, th);

  // 24 hourly bars
  const day = getActiveDay();
  const temps = day.hourly.map((x) => x.temp);
  const tMin = Math.min(...temps);
  const tMax = Math.max(...temps);
  const span = Math.max(1, tMax - tMin);
  const barAreaX = pad + 44;
  const barAreaW = cardW - 88;
  const gap = 8;
  const bw = (barAreaW - gap * 23) / 24;
  const baseLine = pad + sceneH + 140;

  for (let h = 0; h < 24; h++) {
    const hd = day.hourly[h];
    const ratio = (hd.temp - tMin) / span;
    const bh = Math.round(14 + ratio * 72);
    const bx = barAreaX + h * (bw + gap);
    if (h === state.selectedHour) {
      ctx.fillStyle = pal.colors[4];
      ctx.beginPath();
      ctx.arc(bx + bw / 2, baseLine - bh - 24, 15, 0, Math.PI * 2);
      ctx.fill();
      ctx.font = '600 24px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(formatHour(h), bx + bw / 2, baseLine - bh - 50);
      ctx.textAlign = 'left';
    } else {
      ctx.fillStyle = h < state.selectedHour ? pal.colors[3] : pal.colors[2];
      ctx.fillRect(bx, baseLine - bh, bw, bh);
    }
  }

  // Axis labels
  ctx.fillStyle = pal.colors[3];
  ctx.font = '500 24px Inter, sans-serif';
  ctx.fillText('12 am', barAreaX, pad + sceneH + 182);
  ctx.fillText('6 am', barAreaX + barAreaW * 0.24, pad + sceneH + 182);
  ctx.fillText('Noon', barAreaX + barAreaW * 0.48, pad + sceneH + 182);
  ctx.fillText('6 pm', barAreaX + barAreaW * 0.74, pad + sceneH + 182);
  ctx.restore();

  const link = document.createElement('a');
  const slug = state.forecast.city.name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  link.download = `pixel-weather-${slug}.png`;
  link.href = out.toDataURL('image/png');
  link.click();
  showToast('Saved PNG postcard!');
}

// ---------- Interactive Scrubbing ----------
let isScrubbing = false;
function scrubFromClientX(clientX) {
  const rect = el.barsRow.getBoundingClientRect();
  const rel = Math.max(0, Math.min(1, (clientX - rect.left) / Math.max(1, rect.width)));
  const h = Math.min(23, Math.floor(rel * 24));
  if (h !== state.selectedHour) {
    state.selectedHour = h;
    state.isCustomHour = true;
    forceFrame();
  }
}

el.scrubberStage.addEventListener('pointerdown', (e) => {
  isScrubbing = true;
  el.scrubberStage.setPointerCapture(e.pointerId);
  scrubFromClientX(e.clientX);
});
el.scrubberStage.addEventListener('pointermove', (e) => {
  if (isScrubbing) scrubFromClientX(e.clientX);
});
el.scrubberStage.addEventListener('pointerup', () => { isScrubbing = false; });
el.scrubberStage.addEventListener('pointercancel', () => { isScrubbing = false; });

function snapToLive() {
  state.dayIndex = 0;
  state.selectedHour = getLocalCityHour();
  state.isCustomHour = false;
  state.moodOverride = 'live';
  renderWeekStrip();
  forceFrame();
  showToast('Back to live hour');
}

// Smart one-time scene pick for first-time visitors (never overrides user choice)
function maybeAutoPickScene(city) {
  if (state.prefs.manualScene) return;
  const lat = Math.abs(city.lat || 0);
  const lon = city.lon || 0;
  if (city.demo === 'cove' || lat >= 58) {
    state.prefs.sceneId = 'cove';
    state.prefs.mascotId = 'shiba';
  } else if ((city.lat >= 30 && city.lat <= 46) && (lon >= 129 && lon <= 146)) {
    state.prefs.sceneId = 'shrine';
    state.prefs.mascotId = 'none';
  } else {
    state.prefs.sceneId = 'glen';
    state.prefs.mascotId = 'none';
  }
  savePrefs();
}

// ---------- Data Loading & Auto-refresh ----------
async function loadCity(city, saveToFavorites = false, silent = false) {
  state.prefs.activeCity = city;
  maybeAutoPickScene(city);
  if (saveToFavorites) {
    const exists = state.prefs.savedCities.some(
      (c) => Math.abs(c.lat - city.lat) < 0.05 && Math.abs(c.lon - city.lon) < 0.05
    );
    if (!exists) {
      state.prefs.savedCities.unshift(city);
      state.prefs.savedCities = state.prefs.savedCities.slice(0, 8);
    }
  }
  savePrefs();
  if (!silent) el.statusText.textContent = `Syncing ${city.name}...`;

  state.forecast = await fetchForecast(city);
  if (!silent || !state.isCustomHour) {
    state.dayIndex = 0;
    state.selectedHour = getLocalCityHour();
    state.isCustomHour = false;
  }
  renderWeekStrip();
  renderSavedCities();
  forceFrame();
}

// Quietly refresh when returning to app after 20+ minutes
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible') {
    const ageMs = Date.now() - (state.forecast.updatedAt || 0);
    if (ageMs > 20 * 60 * 1000) {
      loadCity(state.prefs.activeCity, false, true);
    }
  }
});

// ---------- Modals & Controls ----------
function openModal(id) { document.getElementById(id).hidden = false; }
function closeModal(id) { document.getElementById(id).hidden = true; }

document.querySelectorAll('[data-close]').forEach((btn) => {
  btn.addEventListener('click', () => closeModal(btn.dataset.close));
});
document.querySelectorAll('.sheet-backdrop').forEach((bg) => {
  bg.addEventListener('click', (e) => {
    if (e.target === bg) bg.hidden = true;
  });
});

document.getElementById('openStylesBtn').addEventListener('click', () => {
  renderStyleChoices();
  openModal('stylesModal');
});
document.getElementById('shuffleStyleBtn').addEventListener('click', () => {
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
  const sc = pick(SCENE_OPTIONS);
  const mc = pick(MASCOT_OPTIONS);
  const pc = pick(PALETTE_OPTIONS);
  state.prefs.sceneId = sc.id;
  state.prefs.mascotId = mc.id;
  state.prefs.paletteId = pc.id;
  state.prefs.manualScene = true;
  savePrefs();
  renderStyleChoices();
  forceFrame();
  showToast(`${sc.name} • ${mc.name === 'None' ? 'No pet' : mc.name} • ${pc.name}`);
});
document.getElementById('cardLocationBtn').addEventListener('click', () => {
  renderSavedCities();
  renderPresetCities();
  openModal('citiesModal');
});
document.getElementById('installBtn').addEventListener('click', () => openModal('installModal'));
el.saveSnapBtn.addEventListener('click', saveSnapshotPng);
el.resetNowBtn.addEventListener('click', snapToLive);

function toggleUnit() {
  state.prefs.unit = state.prefs.unit === 'C' ? 'F' : 'C';
  savePrefs();
  renderWeekStrip();
  forceFrame();
  showToast(`Switched to °${state.prefs.unit}`);
}
el.hudTempBtn.addEventListener('click', toggleUnit);

el.detailsToggleBtn.addEventListener('click', () => {
  state.prefs.detailsOpen = !state.prefs.detailsOpen;
  savePrefs();
  applyDetailsState();
});

document.getElementById('quickMoodBtn').addEventListener('click', () => {
  const order = ['live', 'clear', 'fog', 'rain', 'thunder', 'snow'];
  const next = order[(order.indexOf(state.moodOverride) + 1) % order.length];
  state.moodOverride = next;
  if (next === 'clear' && state.prefs.sceneId === 'cove') state.selectedHour = 23;
  forceFrame();
  showToast(next === 'live' ? 'Live weather' : `Preview: ${next}`);
});

function toggleSound() {
  state.soundOn = !state.soundOn;
  el.soundBtn.setAttribute('aria-pressed', String(state.soundOn));
  el.soundIconOff.hidden = state.soundOn;
  el.soundIconOn.hidden = !state.soundOn;
  weatherAudio.setEnabled(state.soundOn);
  showToast(state.soundOn ? 'Ambient sound on' : 'Muted');
}
el.soundBtn.addEventListener('click', toggleSound);

// Desktop keyboard shortcuts (zero visual clutter!)
window.addEventListener('keydown', (e) => {
  if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
  if (e.key === 'ArrowRight') {
    state.selectedHour = Math.min(23, state.selectedHour + 1);
    state.isCustomHour = true;
    forceFrame();
  } else if (e.key === 'ArrowLeft') {
    state.selectedHour = Math.max(0, state.selectedHour - 1);
    state.isCustomHour = true;
    forceFrame();
  } else if (e.key === ' ') {
    e.preventDefault();
    snapToLive();
  } else if (e.key.toLowerCase() === 'm') {
    toggleSound();
  } else if (e.key.toLowerCase() === 's') {
    renderStyleChoices();
    openModal('stylesModal');
  } else if (e.key.toLowerCase() === 'c') {
    renderSavedCities();
    renderPresetCities();
    openModal('citiesModal');
  } else if (e.key.toLowerCase() === 'd') {
    state.prefs.detailsOpen = !state.prefs.detailsOpen;
    savePrefs();
    applyDetailsState();
  } else if (e.key.toLowerCase() === 'u') {
    toggleUnit();
  } else if (e.key === 'Escape') {
    document.querySelectorAll('.sheet-backdrop').forEach((m) => { m.hidden = true; });
  }
});

// ---------- Style Studio ----------
function setSegActive(container, val) {
  container.querySelectorAll('button').forEach((b) => {
    b.classList.toggle('is-selected', b.dataset.val === val);
  });
}

function renderStyleChoices() {
  el.sceneChoices.innerHTML = '';
  SCENE_OPTIONS.forEach((sc) => {
    const btn = document.createElement('button');
    btn.className = 'choice-card' + (state.prefs.sceneId === sc.id ? ' is-selected' : '');
    btn.innerHTML = `<span class="cc-title">${sc.emoji} ${sc.name}</span><span class="cc-desc">${sc.desc}</span>`;
    btn.addEventListener('click', () => {
      state.prefs.sceneId = sc.id;
      state.prefs.manualScene = true;
      savePrefs();
      renderStyleChoices();
      forceFrame();
    });
    el.sceneChoices.appendChild(btn);
  });

  el.mascotChoices.innerHTML = '';
  MASCOT_OPTIONS.forEach((m) => {
    const btn = document.createElement('button');
    btn.className = 'choice-card mascot-card' + (state.prefs.mascotId === m.id ? ' is-selected' : '');
    btn.innerHTML = `<span class="mc-emoji">${m.emoji}</span><span class="mc-name">${m.name}</span>`;
    btn.addEventListener('click', () => {
      state.prefs.mascotId = m.id;
      savePrefs();
      renderStyleChoices();
      forceFrame();
    });
    el.mascotChoices.appendChild(btn);
  });

  el.paletteChoices.innerHTML = '';
  PALETTE_OPTIONS.forEach((p) => {
    const btn = document.createElement('button');
    btn.className = 'choice-card' + (state.prefs.paletteId === p.id ? ' is-selected' : '');
    btn.innerHTML = `
      <span class="cc-title">${p.name}</span>
      <span class="cc-sub">${p.sub || ''}</span>
      <span class="swatch-row">${p.swatch.map((c) => `<i style="background:${c}"></i>`).join('')}</span>
    `;
    btn.addEventListener('click', () => {
      state.prefs.paletteId = p.id;
      savePrefs();
      renderStyleChoices();
      forceFrame();
    });
    el.paletteChoices.appendChild(btn);
  });

  setSegActive(el.auroraCtrl, state.prefs.auroraMode);
  setSegActive(el.backdropCtrl, state.prefs.backdropMode);
  setSegActive(el.ditherCtrl, state.prefs.ditherMode);
  setSegActive(el.moodOverrideCtrl, state.moodOverride);
}

function bindSegControl(container, prefKey, afterChange) {
  container.addEventListener('click', (e) => {
    const val = e.target.dataset?.val;
    if (!val) return;
    state.prefs[prefKey] = val;
    savePrefs();
    if (afterChange) afterChange();
    setSegActive(container, val);
    forceFrame();
  });
}

bindSegControl(el.auroraCtrl, 'auroraMode');
bindSegControl(el.backdropCtrl, 'backdropMode', applyBackdropClass);
bindSegControl(el.ditherCtrl, 'ditherMode');
el.moodOverrideCtrl.addEventListener('click', (e) => {
  const val = e.target.dataset?.val;
  if (!val) return;
  state.moodOverride = val;
  setSegActive(el.moodOverrideCtrl, val);
  forceFrame();
});

// ---------- Cities Search / Saved ----------
function renderCityRow(city, removable = false) {
  const isCurrent = state.prefs.activeCity &&
    Math.abs(state.prefs.activeCity.lat - city.lat) < 0.05 &&
    Math.abs(state.prefs.activeCity.lon - city.lon) < 0.05;
  const row = document.createElement('div');
  row.className = 'city-item' + (isCurrent ? ' is-active' : '');
  const main = document.createElement('div');
  main.className = 'ci-main';
  const nameEl = document.createElement('span');
  nameEl.className = 'ci-name';
  nameEl.textContent = (isCurrent ? '● ' : '') + String(city.name || '');
  const subEl = document.createElement('span');
  subEl.className = 'ci-sub';
  subEl.textContent = String(city.region || '');
  main.append(nameEl, subEl);
  row.appendChild(main);

  row.addEventListener('click', (e) => {
    if (e.target.classList.contains('ci-remove')) return;
    state.prefs.hasChosenCity = true;
    if (city.demo === 'cove') {
      state.prefs.sceneId = 'cove';
      state.prefs.mascotId = 'shiba';
      state.prefs.auroraMode = 'auto';
      state.prefs.manualScene = true;
    } else if (city.demo === 'glen') {
      state.prefs.sceneId = 'glen';
      state.prefs.manualScene = true;
    } else if (city.name === 'Kyoto') {
      state.prefs.sceneId = 'shrine';
      state.prefs.manualScene = true;
    }
    savePrefs();
    closeModal('citiesModal');
    loadCity(city, true);
  });

  if (removable && state.prefs.savedCities.length > 1) {
    const rm = document.createElement('button');
    rm.className = 'ci-remove';
    rm.textContent = 'Remove';
    rm.addEventListener('click', (e) => {
      e.stopPropagation();
      state.prefs.savedCities = state.prefs.savedCities.filter(
        (c) => !(Math.abs(c.lat - city.lat) < 0.05 && Math.abs(c.lon - city.lon) < 0.05)
      );
      savePrefs();
      renderSavedCities();
    });
    row.appendChild(rm);
  }
  return row;
}

function renderSavedCities() {
  el.savedCitiesList.innerHTML = '';
  if (!state.prefs.savedCities.length) {
    el.savedCitiesList.innerHTML = '<div class="ci-sub" style="padding:4px 2px">Search above to add your cities.</div>';
    return;
  }
  state.prefs.savedCities.forEach((c) => el.savedCitiesList.appendChild(renderCityRow(c, true)));
}

function renderPresetCities() {
  el.presetCitiesList.innerHTML = '';
  PRESET_CITIES.forEach((c) => el.presetCitiesList.appendChild(renderCityRow(c, false)));
}

let searchTimer = null;
el.citySearchInput.addEventListener('input', () => {
  clearTimeout(searchTimer);
  const q = el.citySearchInput.value.trim();
  if (q.length < 2) {
    el.searchResults.innerHTML = '';
    return;
  }
  searchTimer = setTimeout(async () => {
    const results = await searchCities(q);
    if (results === null) return; // superseded by newer keystroke
    el.searchResults.innerHTML = '';
    if (!results.length) {
      const empty = document.createElement('div');
      empty.className = 'ci-sub';
      empty.style.padding = '6px';
      empty.textContent = 'No cities found';
      el.searchResults.appendChild(empty);
      return;
    }
    results.forEach((c) => el.searchResults.appendChild(renderCityRow(c, false)));
  }, 280);
});

// ---------- PWA Install Prompt & Offline Service Worker ----------
window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  state.deferredInstallPrompt = e;
  el.nativeInstallBtn.hidden = false;
});

el.nativeInstallBtn.addEventListener('click', async () => {
  if (!state.deferredInstallPrompt) return;
  state.deferredInstallPrompt.prompt();
  await state.deferredInstallPrompt.userChoice;
  state.deferredInstallPrompt = null;
  el.nativeInstallBtn.hidden = true;
  closeModal('installModal');
});

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  });
}

// ---------- Boot (auto-detect user's city on first visit!) ----------
applyBackdropClass();
applyDetailsState();
renderWeekStrip();
renderStyleChoices();
forceFrame();
requestAnimationFrame(tick);

(async () => {
  if (!state.prefs.hasChosenCity) {
    const detected = await detectCityByIP();
    if (detected) {
      state.prefs.hasChosenCity = true;
      await loadCity(detected, true, true);
      return;
    }
  }
  await loadCity(state.prefs.activeCity, false);
})();
