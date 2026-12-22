import { RADIO_TRACKS, RadioTrack } from '../data/catalog';

class SoundEngine {
  private ctx: AudioContext | null = null;
  private enabled = true;
  private motorOsc: OscillatorNode | null = null;
  private motorGain: GainNode | null = null;
  private radioTimer: number | null = null;
  private radioPlaying = false;
  private radioStep = 0;
  private currentTrack: RadioTrack = RADIO_TRACKS[0];

  setEnabled(on: boolean) {
    this.enabled = on;
    if (!on) {
      if (this.motorGain && this.ctx) {
        this.motorGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.05);
      }
    }
  }

  private ensureCtx(): AudioContext | null {
    if (!this.enabled) return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  unlock() {
    this.ensureCtx();
  }

  updateMotor(speedRatio: number, boosting: boolean, active: boolean) {
    if (!this.enabled || !active) {
      if (this.motorGain && this.ctx) {
        this.motorGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.08);
      }
      return;
    }
    const ctx = this.ctx;
    if (!ctx || ctx.state !== 'running') return;

    if (!this.motorOsc) {
      this.motorOsc = ctx.createOscillator();
      this.motorOsc.type = 'sawtooth';
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 420;
      this.motorGain = ctx.createGain();
      this.motorGain.gain.value = 0;
      this.motorOsc.connect(filter);
      filter.connect(this.motorGain);
      this.motorGain.connect(ctx.destination);
      this.motorOsc.start();
    }

    const freq = 75 + Math.abs(speedRatio) * 190 + (boosting ? 75 : 0);
    const vol = Math.min(0.06, 0.012 + Math.abs(speedRatio) * 0.032 + (boosting ? 0.016 : 0));
    this.motorOsc.frequency.setTargetAtTime(freq, ctx.currentTime, 0.06);
    this.motorGain!.gain.setTargetAtTime(vol, ctx.currentTime, 0.06);
  }

  playHorn() {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    // Iconic dual-tone Dhaka auto beep-beep!
    [0, 0.16].forEach((offset) => {
      [587, 740].forEach((freq) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(freq, now + offset);
        gain.gain.setValueAtTime(0.001, now + offset);
        gain.gain.linearRampToValueAtTime(0.09, now + offset + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.13);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + offset);
        osc.stop(now + offset + 0.14);
      });
    });
  }

  playSoundBomb() {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    // Multi-chord hilarious Dhaka hydraulic airhorn blast!
    const freqs = [246.9, 311.1, 370.0, 493.9];
    freqs.forEach((f) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(f * 0.94, now);
      osc.frequency.linearRampToValueAtTime(f * 1.04, now + 0.12);
      osc.frequency.setValueAtTime(f, now + 0.45);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.095, now + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.65);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.68);
    });
  }

  playCrash(heavy = false) {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    // Noise burst
    const len = Math.floor(ctx.sampleRate * (heavy ? 0.35 : 0.18));
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (len * 0.35));
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buf;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = heavy ? 280 : 620;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(heavy ? 0.28 : 0.18, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + (heavy ? 0.34 : 0.18));
    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    noise.start(now);

    // Metallic thump
    const osc = ctx.createOscillator();
    const og = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(heavy ? 120 : 185, now);
    osc.frequency.exponentialRampToValueAtTime(38, now + (heavy ? 0.32 : 0.16));
    og.gain.setValueAtTime(heavy ? 0.24 : 0.16, now);
    og.gain.exponentialRampToValueAtTime(0.001, now + (heavy ? 0.33 : 0.17));
    osc.connect(og);
    og.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + (heavy ? 0.35 : 0.18));
  }

  playCash() {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    [880, 1174.66, 1567.98].forEach((f, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, now + i * 0.06);
      g.gain.setValueAtTime(0.11, now + i * 0.06);
      g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.06 + 0.24);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(now + i * 0.06);
      osc.stop(now + i * 0.06 + 0.25);
    });
  }

  playZap() {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(110, now);
    osc.frequency.linearRampToValueAtTime(320, now + 0.08);
    g.gain.setValueAtTime(0.05, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.11);
  }

  playJump() {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(220, now);
    osc.frequency.exponentialRampToValueAtTime(590, now + 0.18);
    g.gain.setValueAtTime(0.11, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.21);
  }

  playClick() {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(640, now);
    osc.frequency.exponentialRampToValueAtTime(320, now + 0.045);
    g.gain.setValueAtTime(0.06, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.055);
  }

  playGameOver() {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = [392, 349.23, 311.13, 261.63];
    notes.forEach((f, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(f, now + i * 0.13);
      g.gain.setValueAtTime(0.09, now + i * 0.13);
      g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.13 + 0.26);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(now + i * 0.13);
      osc.stop(now + i * 0.13 + 0.28);
    });
  }

  // Procedural Retro Cassette / Folk / Band Radio
  setRadioTrack(trackId: string) {
    const found = RADIO_TRACKS.find((t) => t.id === trackId);
    if (found) {
      this.currentTrack = found;
      this.radioStep = 0;
      if (this.radioPlaying) {
        this.stopRadio();
        this.startRadio();
      }
    }
  }

  startRadio() {
    if (this.radioPlaying) return;
    this.ensureCtx();
    this.radioPlaying = true;
    const stepMs = Math.round((60000 / this.currentTrack.bpm) / 2);
    this.radioTimer = window.setInterval(() => {
      if (!this.enabled || !this.radioPlaying) return;
      const ctx = this.ctx;
      if (!ctx || ctx.state !== 'running') return;
      const now = ctx.currentTime;
      const track = this.currentTrack;

      const noteIdx = track.pattern[this.radioStep % track.pattern.length];
      if (noteIdx >= 0) {
        const freq = track.scale[noteIdx % track.scale.length];
        const osc = ctx.createOscillator();
        const filter = ctx.createBiquadFilter();
        const g = ctx.createGain();
        osc.type = track.wave;
        osc.frequency.setValueAtTime(freq, now);
        filter.type = 'lowpass';
        filter.frequency.value = 1400;
        g.gain.setValueAtTime(0.042, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + stepMs / 1000 * 0.92);
        osc.connect(filter);
        filter.connect(g);
        g.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + stepMs / 1000);
      }

      // Bass + subtle tabla-like pulse every 2 steps
      if (this.radioStep % 2 === 0) {
        const bIdx = track.bassPattern[Math.floor(this.radioStep / 2) % track.bassPattern.length];
        const bFreq = track.scale[bIdx % track.scale.length] * 0.5;
        const bOsc = ctx.createOscillator();
        const bg = ctx.createGain();
        bOsc.type = 'triangle';
        bOsc.frequency.setValueAtTime(bFreq, now);
        bg.gain.setValueAtTime(0.055, now);
        bg.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
        bOsc.connect(bg);
        bg.connect(ctx.destination);
        bOsc.start(now);
        bOsc.stop(now + 0.2);
      }

      this.radioStep++;
    }, stepMs);
  }

  stopRadio() {
    this.radioPlaying = false;
    if (this.radioTimer !== null) {
      clearInterval(this.radioTimer);
      this.radioTimer = null;
    }
  }

  toggleRadio(): boolean {
    if (this.radioPlaying) {
      this.stopRadio();
    } else {
      this.startRadio();
    }
    return this.radioPlaying;
  }

  isRadioPlaying(): boolean {
    return this.radioPlaying;
  }
}

export const sound = new SoundEngine();
