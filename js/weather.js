// Free-forever Open-Meteo weather integration, city search, IP fallback, caching & demo presets

export const PRESET_CITIES = [
  { name: 'Glen Orrin', region: 'Scotland', lat: 57.53, lon: -4.85, demo: 'glen' },
  { name: 'Deep Cove', region: 'Vancouver', lat: 49.33, lon: -122.95, demo: 'cove' },
  { name: 'Kyoto', region: 'Japan', lat: 35.0116, lon: 135.7681 },
  { name: 'Reykjavik', region: 'Iceland', lat: 64.1466, lon: -21.9426 },
  { name: 'Mumbai', region: 'India', lat: 19.076, lon: 72.8777 },
  { name: 'New York', region: 'USA', lat: 40.7128, lon: -74.006 },
  { name: 'Zermatt', region: 'Switzerland', lat: 46.0207, lon: 7.7491 },
];

export function fromWeatherCode(code) {
  if (code === 0) return { condition: 'clear', label: 'Clear sky', precip: false };
  if (code === 1) return { condition: 'clear', label: 'Mostly clear', precip: false };
  if (code === 2) return { condition: 'partly_cloudy', label: 'Partly cloudy', precip: false };
  if (code === 3) return { condition: 'overcast', label: 'Overcast', precip: false };
  if (code === 45 || code === 48) return { condition: 'fog', label: 'Morning mist', precip: false };
  if (code >= 51 && code <= 57) return { condition: 'drizzle', label: 'Light drizzle', precip: true };
  if (code >= 61 && code <= 63) return { condition: 'rain', label: 'Rain showers', precip: true };
  if (code === 65 || code === 67 || code === 82) return { condition: 'heavy_rain', label: 'Heavy rain', precip: true };
  if (code === 66 || code === 80 || code === 81) return { condition: 'rain', label: 'Passing rain', precip: true };
  if (code >= 71 && code <= 77) return { condition: 'snow', label: 'Light snow', precip: true };
  if (code >= 85 && code <= 86) return { condition: 'snow', label: 'Snow showers', precip: true };
  if (code >= 95) return { condition: 'thunder', label: 'Thunderstorm', precip: true };
  return { condition: 'partly_cloudy', label: 'Mild', precip: false };
}

export function getContextualLabel(baseLabel, condition, hour, sunrise, sunset, showAurora, isNight) {
  if (showAurora && isNight && (condition === 'clear' || condition === 'partly_cloudy')) {
    return 'Northern lights';
  }
  if (condition === 'fog') {
    if (hour >= sunrise - 1 && hour <= sunrise + 3) return 'Morning mist';
    if (hour >= sunset - 1 && hour <= sunset + 2) return 'Evening mist';
    return isNight ? 'Night fog' : 'Misty skies';
  }
  if (condition === 'clear') {
    if (isNight) return 'Starlit night';
    if (hour >= sunrise - 0.5 && hour <= sunrise + 1.5) return 'Golden dawn';
    if (hour >= sunset - 1.5 && hour <= sunset + 0.5) return 'Golden hour';
    return 'Clear sky';
  }
  return baseLabel;
}

export function formatHour(h) {
  const hh = ((Math.floor(h) % 24) + 24) % 24;
  if (hh === 0) return '12 am';
  if (hh === 12) return 'Noon';
  if (hh < 12) return `${hh} am`;
  return `${hh - 12} pm`;
}

export function formatClock(isoTime) {
  if (!isoTime) return '--:--';
  const part = isoTime.includes('T') ? isoTime.split('T')[1] : isoTime;
  const [hStr, mStr] = part.split(':');
  const h = parseInt(hStr, 10);
  const m = mStr ? mStr.slice(0, 2) : '00';
  const suf = h >= 12 ? 'pm' : 'am';
  const hr = h % 12 === 0 ? 12 : h % 12;
  return `${hr}:${m} ${suf}`;
}

export function isoToHourFloat(isoTime, fallback = 6.2) {
  if (!isoTime) return fallback;
  const part = isoTime.includes('T') ? isoTime.split('T')[1] : isoTime;
  const [h, m] = part.split(':').map(Number);
  if (Number.isNaN(h)) return fallback;
  return h + (Number.isNaN(m) ? 0 : m / 60);
}

export function toDisplayTemp(tempC, unit = 'C') {
  if (unit === 'F') return Math.round(tempC * 9 / 5 + 32);
  return Math.round(tempC);
}

const CACHE_PREFIX = 'pxweather_cache_v2_';

function saveCache(key, data) {
  try {
    localStorage.setItem(CACHE_PREFIX + key, JSON.stringify({ ts: Date.now(), data }));
  } catch { /* ignore quota */ }
}

function loadCache(key, maxAgeMs = 1000 * 60 * 15) {
  try {
    const raw = localStorage.getItem(CACHE_PREFIX + key);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return { data: parsed.data, fresh: Date.now() - parsed.ts < maxAgeMs };
  } catch {
    return null;
  }
}

// Fetch 7-day + hourly forecast from Open-Meteo (free, no key!)
export async function fetchForecast(city) {
  const key = `${city.lat.toFixed(2)}_${city.lon.toFixed(2)}`;
  const cached = loadCache(key);
  if (cached && cached.fresh) {
    return cached.data;
  }

  const params = new URLSearchParams({
    latitude: city.lat.toFixed(4),
    longitude: city.lon.toFixed(4),
    current: 'temperature_2m,apparent_temperature,relative_humidity_2m,weather_code,wind_speed_10m,cloud_cover',
    hourly: 'temperature_2m,apparent_temperature,relative_humidity_2m,precipitation_probability,weather_code,wind_speed_10m,cloud_cover',
    daily: 'weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset,precipitation_probability_max,uv_index_max',
    timezone: 'auto',
    forecast_days: '7',
  });

  try {
    const res = await fetch(`https://api.open-meteo.com/v1/forecast?${params.toString()}`);
    if (!res.ok) throw new Error(`Weather API ${res.status}`);
    const json = await res.json();
    if (!json?.daily?.time?.length || !json?.hourly?.temperature_2m?.length) {
      throw new Error('Incomplete forecast payload');
    }

    const days = [];
    for (let d = 0; d < json.daily.time.length; d++) {
      const startIdx = d * 24;
      const hourly = [];
      for (let h = 0; h < 24; h++) {
        const i = startIdx + h;
        const w = fromWeatherCode(json.hourly.weather_code[i] ?? 0);
        hourly.push({
          hour: h,
          temp: json.hourly.temperature_2m[i] ?? 10,
          feelsLike: json.hourly.apparent_temperature[i] ?? 10,
          humidity: json.hourly.relative_humidity_2m[i] ?? 60,
          precipProb: json.hourly.precipitation_probability[i] ?? 0,
          wind: json.hourly.wind_speed_10m[i] ?? 6,
          cloudCover: (json.hourly.cloud_cover[i] ?? 20) / 100,
          code: json.hourly.weather_code[i] ?? 0,
          ...w,
        });
      }
      const dw = fromWeatherCode(json.daily.weather_code[d] ?? 0);
      days.push({
        date: json.daily.time[d],
        min: json.daily.temperature_2m_min[d] ?? 0,
        max: json.daily.temperature_2m_max[d] ?? 10,
        sunriseIso: json.daily.sunrise[d],
        sunsetIso: json.daily.sunset[d],
        sunriseHour: isoToHourFloat(json.daily.sunrise[d], 6.4),
        sunsetHour: isoToHourFloat(json.daily.sunset[d], 18.2),
        precipMax: json.daily.precipitation_probability_max[d] ?? 0,
        uvMax: json.daily.uv_index_max[d] ?? 3,
        ...dw,
        hourly,
      });
    }

    const cur = json.current
      ? {
        temp: json.current.temperature_2m,
        feelsLike: json.current.apparent_temperature,
        humidity: json.current.relative_humidity_2m,
        wind: json.current.wind_speed_10m,
        cloudCover: (json.current.cloud_cover ?? 20) / 100,
        code: json.current.weather_code ?? 0,
        ...fromWeatherCode(json.current.weather_code ?? 0),
      }
      : null;

    const result = {
      city,
      timezone: json.timezone,
      utcOffsetSeconds: json.utc_offset_seconds ?? 0,
      current: cur,
      days,
      updatedAt: Date.now(),
      offline: false,
    };
    saveCache(key, result);
    return result;
  } catch (err) {
    if (cached && cached.data) {
      return { ...cached.data, offline: true };
    }
    return buildDemoForecast(city, true);
  }
}

// Search cities via Open-Meteo Geocoding API (free, no key!)
let searchAbort = null;
export async function searchCities(query) {
  const q = query.trim();
  if (q.length < 2) return PRESET_CITIES;
  if (searchAbort) searchAbort.abort();
  searchAbort = new AbortController();
  try {
    const res = await fetch(
      `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(q)}&count=6&language=en&format=json`,
      { signal: searchAbort.signal }
    );
    if (!res.ok) return [];
    const data = await res.json();
    if (!data.results) return [];
    return data.results.map((r) => ({
      name: String(r.name || ''),
      region: [r.admin1, r.country_code].filter(Boolean).join(', '),
      lat: r.latitude,
      lon: r.longitude,
    }));
  } catch (err) {
    if (err?.name === 'AbortError') return null;
    return PRESET_CITIES.filter((c) => c.name.toLowerCase().includes(q.toLowerCase()));
  }
}

// Free zero-popup IP-based approximate city lookup for first-time visitors (no key, no browser prompt!)
export async function detectCityByIP() {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 4500);
    const res = await fetch('https://get.geojs.io/v1/ip/geo.json', { signal: controller.signal });
    clearTimeout(timer);
    if (!res.ok) return null;
    const g = await res.json();
    const lat = parseFloat(g.latitude);
    const lon = parseFloat(g.longitude);
    if (Number.isNaN(lat) || Number.isNaN(lon)) return null;
    return {
      name: g.city || g.region || g.country || 'My City',
      region: [g.region, g.country_code].filter(Boolean).join(', '),
      lat,
      lon,
      autoDetected: true,
    };
  } catch {
    return null;
  }
}

// Rich offline demo forecast so app looks gorgeous even with no internet!
export function buildDemoForecast(city = PRESET_CITIES[0], offline = false) {
  const isCove = city.name.toLowerCase().includes('cove');
  const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const now = new Date();
  const days = [];
  for (let d = 0; d < 7; d++) {
    const dt = new Date(now.getTime() + d * 86400000);
    const hourly = [];
    for (let h = 0; h < 24; h++) {
      const curve = Math.sin(((h - 7) / 24) * Math.PI * 2);
      const base = isCove ? 3 : 9;
      const temp = base + curve * 4.5 + (d % 3 - 1) * 1.5;
      let code = 0;
      if (isCove) {
        code = h >= 19 || h <= 5 ? 0 : h >= 14 && h <= 17 ? 61 : 2;
      } else {
        code = h >= 5 && h <= 8 ? 45 : h >= 15 && h <= 17 ? 61 : h >= 10 && h <= 14 ? 2 : 0;
      }
      if (d === 2) code = 61;
      if (d === 4 && isCove) code = 71;
      const w = fromWeatherCode(code);
      hourly.push({
        hour: h,
        temp,
        feelsLike: temp - 1.5,
        humidity: code === 45 ? 92 : code >= 61 ? 85 : 64,
        precipProb: code >= 61 ? 75 : code === 45 ? 15 : 8,
        wind: code >= 61 ? 18 : 7,
        cloudCover: code === 0 ? 0.08 : code === 2 ? 0.38 : code === 45 ? 0.45 : 0.82,
        code,
        ...w,
      });
    }
    const temps = hourly.map((x) => x.temp);
    days.push({
      date: dt.toISOString().slice(0, 10),
      dayLabel: d === 0 ? 'Today' : dayNames[dt.getDay()],
      min: Math.min(...temps),
      max: Math.max(...temps),
      sunriseIso: `${dt.toISOString().slice(0, 10)}T06:42`,
      sunsetIso: `${dt.toISOString().slice(0, 10)}T17:58`,
      sunriseHour: 6.7,
      sunsetHour: 17.95,
      precipMax: Math.max(...hourly.map((x) => x.precipProb)),
      uvMax: 4,
      ...fromWeatherCode(isCove ? 0 : 45),
      hourly,
    });
  }
  return {
    city,
    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    utcOffsetSeconds: -now.getTimezoneOffset() * 60,
    days,
    updatedAt: Date.now(),
    offline,
  };
}
