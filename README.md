# Pixel Weather

A minimal, free-forever, cozy pixel-art weather app built with pure HTML, CSS, JavaScript, and Canvas. Zero build tools, zero API keys, zero accounts, and works offline on phones via PWA.

## Features
- **6 animated pixel scenes** with Bayer 8×8 / 4×4 ordered dithering (*Glen Orrin*, *Deep Cove*, *Sakura Shrine*, *Lighthouse*, *Rooftop City*, *Desert Mesa*)
- **Weather-reactive pets** (*Shiba*, *Cat*, *Fox*, *Frog*, or none) — sleep with nightcap & `Zzz` at night, umbrella in rain, scarf in snow, sunglasses in sun
- **Interactive 24-hour scrubber** with dithered precipitation bars, sunrise/sunset curves, and procedural Web Audio weather ambience
- **Free-forever live weather** via [Open-Meteo](https://open-meteo.com/) (no API key required)
- **Privacy-friendly**: zero tracking, zero cookies, zero GPS permission popups — all preferences stay in your browser
- **PNG postcard export** & offline-ready PWA

## Free Hosting (GitHub Pages)
1. Push this folder to a public GitHub repo.
2. Go to **Settings → Pages → Build and deployment → Source: Deploy from a branch → `main` / `(root)`**.
3. Open your live `https://<username>.github.io/<repo>/` link on your phone and tap **Add to Home Screen** (iOS Safari) or **Install app** (Android Chrome).

## Local Preview
```bash
python -m http.server 8080
```
Open `http://localhost:8080`.
