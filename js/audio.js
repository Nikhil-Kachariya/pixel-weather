// Pure Web Audio API ambient weather soundscape generator (zero audio files, works offline forever)

class WeatherAudio {
  constructor() {
    this.ctx = null;
    this.enabled = false;
    this.master = null;
    this.noiseGain = null;
    this.noiseFilter = null;
    this.cricketTimer = null;
    this.thunderTimer = null;
    this.condition = 'clear';
    this.isNight = false;
    this.wind = 5;
  }

  _ensureCtx() {
    if (this.ctx) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.0001;
    this.master.connect(this.ctx.destination);

    // Looping pink-ish noise buffer for rain/wind
    const bufferSize = this.ctx.sampleRate * 3;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.997 * b0 + white * 0.029;
      b1 = 0.985 * b1 + white * 0.032;
      b2 = 0.950 * b2 + white * 0.048;
      data[i] = (b0 + b1 + b2 + white * 0.14) * 0.5;
    }

    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;
    noise.loop = true;

    this.noiseFilter = this.ctx.createBiquadFilter();
    this.noiseFilter.type = 'lowpass';
    this.noiseFilter.frequency.value = 900;

    this.noiseGain = this.ctx.createGain();
    this.noiseGain.gain.value = 0.08;

    noise.connect(this.noiseFilter);
    this.noiseFilter.connect(this.noiseGain);
    this.noiseGain.connect(this.master);
    noise.start();
  }

  setEnabled(on) {
    this.enabled = on;
    if (on) {
      this._ensureCtx();
      if (!this.ctx) return;
      if (this.ctx.state === 'suspended') this.ctx.resume();
      this.master.gain.cancelScheduledValues(this.ctx.currentTime);
      this.master.gain.linearRampToValueAtTime(0.32, this.ctx.currentTime + 0.35);
      this._startEvents();
      this.update(this.condition, this.isNight, this.wind);
    } else if (this.ctx) {
      this.master.gain.cancelScheduledValues(this.ctx.currentTime);
      this.master.gain.linearRampToValueAtTime(0.0001, this.ctx.currentTime + 0.25);
      this._stopEvents();
    }
  }

  update(condition, isNight, wind = 6) {
    this.condition = condition;
    this.isNight = isNight;
    this.wind = wind;
    if (!this.enabled || !this.ctx) return;

    const now = this.ctx.currentTime;
    const isRain = condition === 'rain' || condition === 'heavy_rain' || condition === 'drizzle' || condition === 'thunder';
    let targetFreq = 650;
    let targetGain = 0.06;

    if (condition === 'heavy_rain' || condition === 'thunder') {
      targetFreq = 1900;
      targetGain = 0.38;
    } else if (condition === 'rain') {
      targetFreq = 1400;
      targetGain = 0.26;
    } else if (condition === 'drizzle') {
      targetFreq = 1050;
      targetGain = 0.14;
    } else if (condition === 'snow') {
      targetFreq = 420;
      targetGain = 0.08;
    } else if (wind > 18) {
      targetFreq = 520 + Math.min(400, wind * 10);
      targetGain = 0.16;
    } else if (isNight) {
      targetFreq = 320;
      targetGain = 0.04;
    }

    this.noiseFilter.type = isRain ? 'bandpass' : 'lowpass';
    this.noiseFilter.Q.setTargetAtTime(isRain ? 0.55 : 0.7, now, 0.4);
    this.noiseFilter.frequency.setTargetAtTime(targetFreq, now, 0.4);
    this.noiseGain.gain.setTargetAtTime(targetGain, now, 0.4);
  }

  _playCricket() {
    if (!this.enabled || !this.ctx || !this.isNight) return;
    if (this.condition === 'rain' || this.condition === 'heavy_rain' || this.condition === 'thunder') return;
    const now = this.ctx.currentTime;
    for (let i = 0; i < 3; i++) {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = 3950 + Math.random() * 250;
      g.gain.setValueAtTime(0.0001, now + i * 0.09);
      g.gain.linearRampToValueAtTime(0.015, now + i * 0.09 + 0.015);
      g.gain.linearRampToValueAtTime(0.0001, now + i * 0.09 + 0.07);
      osc.connect(g);
      g.connect(this.master);
      osc.start(now + i * 0.09);
      osc.stop(now + i * 0.09 + 0.08);
    }
  }

  _playThunder() {
    if (!this.enabled || !this.ctx || this.condition !== 'thunder') return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(72, now);
    osc.frequency.exponentialRampToValueAtTime(28, now + 1.8);
    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 110;
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.28, now + 0.08);
    g.gain.exponentialRampToValueAtTime(0.001, now + 2.2);
    osc.connect(lp);
    lp.connect(g);
    g.connect(this.master);
    osc.start(now);
    osc.stop(now + 2.3);
  }

  _startEvents() {
    this._stopEvents();
    this.cricketTimer = setInterval(() => {
      if (Math.random() > 0.42) this._playCricket();
    }, 2600);
    this.thunderTimer = setInterval(() => {
      if (Math.random() > 0.4) this._playThunder();
    }, 5200);
  }

  _stopEvents() {
    if (this.cricketTimer) clearInterval(this.cricketTimer);
    if (this.thunderTimer) clearInterval(this.thunderTimer);
    this.cricketTimer = null;
    this.thunderTimer = null;
  }
}

export const weatherAudio = new WeatherAudio();
