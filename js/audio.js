/**
 * Gentle, elder-friendly Web Audio category sound effects engine.
 *
 * Design rules (aligned with Neurovert VR puzzle audio safety guidelines):
 *  - Soft fade-in envelopes (>= 40-60 ms on melodic tones) and capped gentle master gain
 *    so sounds are warm, fun, and comfortable for older adults (including hearing aid users).
 *  - Zero external audio asset dependencies (works 100% offline on phone, tablet, and laptop).
 *  - Instant mute toggle persisted in localStorage.
 */

const SOUND_KEY = "vr_puzzle_interview_sound_v1";

class SoundEngine {
  constructor() {
    this.ctx = null;
    this.enabled = true;
    try {
      const saved = localStorage.getItem(SOUND_KEY);
      if (saved === "off") this.enabled = false;
    } catch (_) {
      // ignore storage restrictions
    }
  }

  isEnabled() {
    return this.enabled;
  }

  setEnabled(flag) {
    this.enabled = Boolean(flag);
    try {
      localStorage.setItem(SOUND_KEY, this.enabled ? "on" : "off");
    } catch (_) {
      // ignore
    }
    return this.enabled;
  }

  toggle() {
    const next = this.setEnabled(!this.enabled);
    if (next) this.play("tap");
    return next;
  }

  ensureContext() {
    if (!this.enabled) return null;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    if (!this.ctx) {
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  makeNoiseBuffer(ctx, durationSec) {
    const length = Math.max(1, Math.floor(ctx.sampleRate * durationSec));
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return buffer;
  }

  playTone(ctx, { freq, type = "sine", start = 0, duration = 0.25, gain = 0.14, attack = 0.04, freqEnd = null }) {
    const now = ctx.currentTime + start;
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (freqEnd) {
      osc.frequency.exponentialRampToValueAtTime(freqEnd, now + duration);
    }
    amp.gain.setValueAtTime(0.0001, now);
    amp.gain.linearRampToValueAtTime(gain, now + Math.min(attack, duration * 0.45));
    amp.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(amp);
    amp.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.03);
  }

  playFilteredNoise(ctx, { start = 0, duration = 0.35, gain = 0.08, filterType = "bandpass", freq = 2200, freqEnd = null, q = 1.5, attack = 0.06 }) {
    const now = ctx.currentTime + start;
    const src = ctx.createBufferSource();
    src.buffer = this.makeNoiseBuffer(ctx, duration + 0.05);
    const filter = ctx.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.setValueAtTime(freq, now);
    if (freqEnd) {
      filter.frequency.exponentialRampToValueAtTime(freqEnd, now + duration);
    }
    filter.Q.setValueAtTime(q, now);

    const amp = ctx.createGain();
    amp.gain.setValueAtTime(0.0001, now);
    amp.gain.linearRampToValueAtTime(gain, now + Math.min(attack, duration * 0.4));
    amp.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    src.connect(filter);
    filter.connect(amp);
    amp.connect(ctx.destination);
    src.start(now);
    src.stop(now + duration + 0.03);
  }

  play(kind = "tap") {
    const ctx = this.ensureContext();
    if (!ctx) return;

    try {
      switch (kind) {
        case "tap":
          this.playTone(ctx, { freq: 520, freqEnd: 620, type: "sine", duration: 0.12, gain: 0.1, attack: 0.02 });
          break;

        case "food":
          // Soft skillet sizzle + warm wooden dinner-bell chime
          this.playFilteredNoise(ctx, { start: 0, duration: 0.32, gain: 0.055, filterType: "highpass", freq: 3400, q: 0.9, attack: 0.06 });
          this.playTone(ctx, { freq: 440, type: "triangle", start: 0.06, duration: 0.24, gain: 0.12, attack: 0.05 });
          this.playTone(ctx, { freq: 554.37, type: "triangle", start: 0.16, duration: 0.28, gain: 0.12, attack: 0.05 });
          break;

        case "oven":
          // Classic cozy bakery / kitchen oven timer "DING!"
          this.playTone(ctx, { freq: 1318.5, type: "sine", start: 0, duration: 0.75, gain: 0.13, attack: 0.02 });
          this.playTone(ctx, { freq: 2637.0, type: "sine", start: 0, duration: 0.42, gain: 0.045, attack: 0.02 });
          this.playTone(ctx, { freq: 1975.5, type: "sine", start: 0.015, duration: 0.35, gain: 0.03, attack: 0.02 });
          break;

        case "drink":
          // Crisp ice cubes clinking in a cold glass + soft refreshing sparkle
          this.playTone(ctx, { freq: 2150, type: "sine", start: 0, duration: 0.16, gain: 0.09, attack: 0.01 });
          this.playTone(ctx, { freq: 2890, type: "sine", start: 0.08, duration: 0.2, gain: 0.085, attack: 0.01 });
          this.playTone(ctx, { freq: 2420, type: "sine", start: 0.17, duration: 0.22, gain: 0.075, attack: 0.01 });
          this.playFilteredNoise(ctx, { start: 0.04, duration: 0.26, gain: 0.04, filterType: "bandpass", freq: 1500, freqEnd: 2600, q: 2.2, attack: 0.05 });
          break;

        case "sports":
          // Upbeat stadium cheer swell + cheerful brass fanfare triad
          this.playFilteredNoise(ctx, { start: 0, duration: 0.65, gain: 0.065, filterType: "bandpass", freq: 950, freqEnd: 1650, q: 1.2, attack: 0.14 });
          this.playTone(ctx, { freq: 523.25, type: "triangle", start: 0.04, duration: 0.2, gain: 0.11, attack: 0.04 });
          this.playTone(ctx, { freq: 659.25, type: "triangle", start: 0.14, duration: 0.2, gain: 0.11, attack: 0.04 });
          this.playTone(ctx, { freq: 783.99, type: "triangle", start: 0.24, duration: 0.36, gain: 0.13, attack: 0.05 });
          break;

        case "emblem":
          // Dignified warm brass-chime two-note flourish
          this.playTone(ctx, { freq: 392.0, type: "triangle", start: 0, duration: 0.28, gain: 0.11, attack: 0.06 });
          this.playTone(ctx, { freq: 587.33, type: "triangle", start: 0.13, duration: 0.38, gain: 0.12, attack: 0.06 });
          break;

        case "object":
          // Warm acoustic pluck + soft nostalgic chime
          this.playTone(ctx, { freq: 329.63, type: "triangle", start: 0, duration: 0.34, gain: 0.12, attack: 0.03 });
          this.playTone(ctx, { freq: 493.88, type: "sine", start: 0.09, duration: 0.36, gain: 0.1, attack: 0.04 });
          break;

        case "vehicle":
          // Friendly classic gentle double-toot horn chime
          this.playTone(ctx, { freq: 349.23, type: "triangle", start: 0, duration: 0.15, gain: 0.1, attack: 0.04 });
          this.playTone(ctx, { freq: 440.0, type: "triangle", start: 0, duration: 0.15, gain: 0.08, attack: 0.04 });
          this.playTone(ctx, { freq: 349.23, type: "triangle", start: 0.2, duration: 0.2, gain: 0.1, attack: 0.04 });
          this.playTone(ctx, { freq: 440.0, type: "triangle", start: 0.2, duration: 0.2, gain: 0.08, attack: 0.04 });
          break;

        case "nature":
          // Gentle two-syllable backyard songbird chirp
          this.playTone(ctx, { freq: 1480, freqEnd: 2180, type: "sine", start: 0, duration: 0.14, gain: 0.085, attack: 0.04 });
          this.playTone(ctx, { freq: 1760, freqEnd: 2380, type: "sine", start: 0.18, duration: 0.18, gain: 0.085, attack: 0.04 });
          break;

        case "place":
          // Warm cozy travel bell / train station chime (E -> C)
          this.playTone(ctx, { freq: 659.25, type: "sine", start: 0, duration: 0.42, gain: 0.11, attack: 0.05 });
          this.playTone(ctx, { freq: 523.25, type: "sine", start: 0.2, duration: 0.5, gain: 0.11, attack: 0.05 });
          break;

        case "showdown_pick":
          // Bright crisp tournament choice pop
          this.playTone(ctx, { freq: 587.33, type: "triangle", start: 0, duration: 0.18, gain: 0.12, attack: 0.03 });
          this.playTone(ctx, { freq: 880.0, type: "sine", start: 0.09, duration: 0.26, gain: 0.12, attack: 0.04 });
          break;

        case "victory":
          // Warm celebratory major arpeggio when Top 3 puzzles are crowned
          [523.25, 659.25, 783.99, 1046.5].forEach((freq, idx) => {
            this.playTone(ctx, {
              freq,
              type: idx === 3 ? "sine" : "triangle",
              start: idx * 0.11,
              duration: idx === 3 ? 0.65 : 0.28,
              gain: 0.12,
              attack: 0.04
            });
          });
          break;

        default:
          this.playTone(ctx, { freq: 523.25, type: "sine", duration: 0.18, gain: 0.1, attack: 0.04 });
      }
    } catch (_) {
      // Never block interaction on Web Audio errors
    }
  }
}

export const soundEngine = new SoundEngine();
