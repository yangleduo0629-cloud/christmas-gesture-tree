/**
 * Generative Web Audio Christmas Music-Box & Tactile Stereo Gesture Soundscape.
 * 100% procedural (zero external MP3s), routed through a warm vintage music-box delay reverb.
 */

// MIDI note -> frequency helper
function midiToFreq(midi) {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

// Dreamy holiday music-box score: [beatOffset, midiNote, durationBeats, velocity, isBass]
// Phrase A: Silent Night (C Major lullaby)  |  Phrase B: We Wish You a Merry Christmas (warm celesta)
const MUSIC_BOX_SCORE = [
  // ---- Silent Night (gentle 3/4 waltz feel, 24 beats) ----
  [0, 67, 1.5, 0.72, false], [0, 48, 3.0, 0.34, true], [1, 55, 2.0, 0.26, true],
  [1.5, 69, 0.5, 0.62, false],
  [2, 67, 1.0, 0.65, false],
  [3, 64, 3.0, 0.72, false], [3, 48, 3.0, 0.34, true], [4, 52, 2.0, 0.24, true], [5, 55, 1.5, 0.24, true],

  [6, 67, 1.5, 0.72, false], [6, 48, 3.0, 0.34, true], [7, 55, 2.0, 0.26, true],
  [7.5, 69, 0.5, 0.62, false],
  [8, 67, 1.0, 0.65, false],
  [9, 64, 3.0, 0.72, false], [9, 48, 3.0, 0.34, true], [10, 52, 2.0, 0.24, true], [11, 55, 1.5, 0.24, true],

  [12, 74, 2.0, 0.78, false], [12, 55, 3.0, 0.34, true], [13, 59, 2.0, 0.25, true],
  [14, 74, 1.0, 0.68, false],
  [15, 71, 3.0, 0.76, false], [15, 55, 3.0, 0.32, true], [16, 62, 2.0, 0.24, true],

  [18, 72, 2.0, 0.78, false], [18, 48, 3.0, 0.35, true], [19, 55, 2.0, 0.26, true],
  [20, 72, 1.0, 0.68, false],
  [21, 67, 3.0, 0.72, false], [21, 52, 3.0, 0.30, true], [22, 60, 2.0, 0.24, true],

  // ---- Gentle sparkling bridge + We Wish You a Merry Christmas (18 beats) ----
  [24, 67, 1.0, 0.68, false], [24, 53, 3.0, 0.32, true],
  [25, 72, 1.0, 0.74, false], [25, 57, 2.0, 0.24, true],
  [26, 72, 0.5, 0.65, false], [26.5, 74, 0.5, 0.65, false],
  [27, 72, 0.5, 0.65, false], [27.5, 71, 0.5, 0.62, false], [27, 55, 3.0, 0.32, true],
  [28, 69, 1.0, 0.72, false], [29, 69, 1.0, 0.68, false],

  [30, 69, 1.0, 0.70, false], [30, 50, 3.0, 0.32, true],
  [31, 74, 1.0, 0.76, false], [31, 57, 2.0, 0.24, true],
  [32, 74, 0.5, 0.66, false], [32.5, 76, 0.5, 0.68, false],
  [33, 74, 0.5, 0.66, false], [33.5, 72, 0.5, 0.64, false], [33, 55, 3.0, 0.32, true],
  [34, 71, 1.0, 0.72, false], [35, 67, 1.0, 0.68, false],

  [36, 76, 1.0, 0.78, false], [36, 48, 3.0, 0.34, true],
  [37, 74, 1.0, 0.72, false], [37, 55, 2.0, 0.26, true],
  [38, 72, 1.0, 0.74, false], [39, 71, 1.5, 0.70, false], [39, 55, 3.0, 0.32, true],
  [40.5, 74, 1.5, 0.72, false],
  [42, 72, 4.0, 0.76, false], [42, 48, 4.0, 0.35, true], [42.5, 55, 3.5, 0.25, true], [43, 64, 3.0, 0.24, true],
];

const SCORE_TOTAL_BEATS = 48;
const BEAT_SEC = 0.64; // ~94 BPM cozy music-box waltz pace

export class HolidayAudio {
  constructor() {
    this.enabled = false;
    this.ctx = null;
    this.masterGain = null;
    this.musicBus = null;
    this.reverbSend = null;

    this.loopTimer = null;
    this.nextBeatTime = 0;
    this.currentBeat = 0;
  }

  ensureContext() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.0001;
      this.masterGain.connect(this.ctx.destination);

      this.musicBus = this.ctx.createGain();
      this.musicBus.gain.value = 0.56;
      this.musicBus.connect(this.masterGain);

      // Warm cozy stereo music-box room echo (two low-passed feedback delays)
      const delayL = this.ctx.createDelay(1.0);
      const delayR = this.ctx.createDelay(1.0);
      delayL.delayTime.value = 0.24;
      delayR.delayTime.value = 0.36;

      const fbL = this.ctx.createGain();
      const fbR = this.ctx.createGain();
      fbL.gain.value = 0.32;
      fbR.gain.value = 0.28;

      const toneFilter = this.ctx.createBiquadFilter();
      toneFilter.type = 'lowpass';
      toneFilter.frequency.value = 2600;

      const wetGain = this.ctx.createGain();
      wetGain.gain.value = 0.42;

      this.reverbSend = this.ctx.createGain();
      this.reverbSend.gain.value = 0.45;

      this.reverbSend.connect(delayL);
      this.reverbSend.connect(delayR);
      delayL.connect(fbL);
      fbL.connect(toneFilter);
      delayR.connect(fbR);
      fbR.connect(toneFilter);
      toneFilter.connect(delayR);
      toneFilter.connect(wetGain);
      delayL.connect(wetGain);
      wetGain.connect(this.masterGain);
    }

    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  toggle() {
    this.enabled = !this.enabled;
    this.ensureContext();
    if (!this.ctx || !this.masterGain) return this.enabled;

    const now = this.ctx.currentTime;
    if (this.enabled) {
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setValueAtTime(Math.max(0.0001, this.masterGain.gain.value), now);
      this.masterGain.gain.exponentialRampToValueAtTime(0.88, now + 0.45);
      this.startMusicBox();
      this.playChime([523.25, 659.25, 783.99, 1046.5], 0.05, 0.065);
    } else {
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setValueAtTime(Math.max(0.0001, this.masterGain.gain.value), now);
      this.masterGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.28);
      this.stopMusicBox();
    }
    return this.enabled;
  }

  startMusicBox() {
    if (!this.ctx || this.loopTimer) return;
    this.currentBeat = 0;
    this.nextBeatTime = this.ctx.currentTime + 0.18;

    const scheduleAheadSec = 0.35;
    const step = () => {
      if (!this.enabled || !this.ctx) return;
      const now = this.ctx.currentTime;
      while (this.nextBeatTime < now + scheduleAheadSec) {
        const beatWindowStart = this.currentBeat;
        const beatWindowEnd = this.currentBeat + 0.5;
        for (const [bOff, midi, dur, vel, isBass] of MUSIC_BOX_SCORE) {
          if (bOff >= beatWindowStart && bOff < beatWindowEnd) {
            const noteTime = this.nextBeatTime + (bOff - beatWindowStart) * BEAT_SEC;
            this.playMusicBoxTine(midiToFreq(midi), noteTime, dur * BEAT_SEC, vel, isBass);
          }
        }
        this.currentBeat = (this.currentBeat + 0.5) % SCORE_TOTAL_BEATS;
        this.nextBeatTime += 0.5 * BEAT_SEC;
      }
    };

    step();
    this.loopTimer = setInterval(step, 120);
  }

  stopMusicBox() {
    if (this.loopTimer) {
      clearInterval(this.loopTimer);
      this.loopTimer = null;
    }
  }

  playMusicBoxTine(freq, startTime, durSec, velocity = 0.65, isBass = false) {
    if (!this.ctx || !this.musicBus) return;
    const osc1 = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    const bellGain = this.ctx.createGain();

    // Pure Swiss music-box tine: warm sine fundamental + delicate metallic 3rd/2nd harmonic pluck
    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(freq, startTime);

    osc2.type = 'triangle';
    osc2.frequency.setValueAtTime(freq * (isBass ? 2.0 : 3.0), startTime);

    const peak = (isBass ? 0.085 : 0.105) * velocity;
    const release = Math.min(2.6, Math.max(0.85, durSec * 1.45));

    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.exponentialRampToValueAtTime(peak, startTime + 0.012);
    gain.gain.exponentialRampToValueAtTime(peak * 0.32, startTime + 0.25);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + release);

    bellGain.gain.setValueAtTime(0.0001, startTime);
    bellGain.gain.exponentialRampToValueAtTime(peak * (isBass ? 0.14 : 0.22), startTime + 0.008);
    bellGain.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.34);

    // Subtle stereo spread by pitch (lower notes slightly left, sparkling highs slightly right)
    const pan = this.ctx.createStereoPanner ? this.ctx.createStereoPanner() : null;
    if (pan) {
      pan.pan.value = Math.max(-0.45, Math.min(0.45, (freq - 520) / 900));
      gain.connect(pan);
      bellGain.connect(pan);
      pan.connect(this.musicBus);
      pan.connect(this.reverbSend);
    } else {
      gain.connect(this.musicBus);
      bellGain.connect(this.musicBus);
      gain.connect(this.reverbSend);
    }

    osc1.connect(gain);
    osc2.connect(bellGain);
    osc1.start(startTime);
    osc2.start(startTime);
    osc1.stop(startTime + release + 0.08);
    osc2.stop(startTime + 0.42);
  }

  playStateSound(state) {
    if (!this.enabled) return;
    this.ensureContext();
    if (!this.ctx) return;

    if (state === 'tree') {
      // Warm harmonic gathering swell + rising golden major-9th chime
      this.playWarmSwell(196.0, 293.66, 0.55);
      this.playChime([392.0, 493.88, 587.33, 783.99, 987.77, 1174.66], 0.055, 0.072);
    } else if (state === 'explode') {
      this.playChime([587.33, 880.0, 1174.66, 1318.51, 1567.98, 1760.0], 0.036, 0.062);
    } else if (state === 'photos') {
      this.playChime([440.0, 554.37, 659.25, 880.0, 1108.73], 0.068, 0.068);
    } else if (state === 'snowfall') {
      this.playChime([1046.5, 1174.66, 1318.51, 1567.98, 2093.0, 1760.0], 0.062, 0.048);
    } else if (state === 'fireworks') {
      this.playFireworkSparkle();
    } else if (state === 'heart') {
      this.playWarmSwell(174.61, 261.63, 0.65);
      this.playChime([349.23, 440.0, 523.25, 659.25, 880.0], 0.078, 0.074);
    } else if (state === 'galaxy') {
      this.playWarmSwell(146.83, 220.0, 0.7);
      this.playChime([293.66, 440.0, 587.33, 880.0, 1318.51], 0.066, 0.07);
    }
  }

  playPhotoSwitch(dir = 1) {
    if (!this.enabled) return;
    this.ensureContext();
    if (!this.ctx) return;
    const freqs = dir > 0 ? [783.99, 1046.5] : [1046.5, 783.99];
    this.playChime(freqs, 0.038, 0.052, dir > 0 ? 0.52 : -0.52);
  }

  playGestureConfirm() {
    if (!this.enabled) return;
    this.ensureContext();
    if (!this.ctx) return;
    this.playChime([880.0, 1318.51], 0.03, 0.045, 0);
  }

  playWarmSwell(freqA, freqB, duration = 0.6) {
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    [freqA, freqB].forEach((f) => {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, now);
      g.gain.setValueAtTime(0.0001, now);
      g.gain.exponentialRampToValueAtTime(0.045, now + duration * 0.4);
      g.gain.exponentialRampToValueAtTime(0.0001, now + duration);
      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + duration + 0.05);
    });
  }

  playFireworkSparkle() {
    if (!this.enabled) return;
    this.ensureContext();
    if (!this.ctx || !this.masterGain) return;

    const now = this.ctx.currentTime;
    const popOsc = this.ctx.createOscillator();
    const popGain = this.ctx.createGain();
    popOsc.type = 'sine';
    popOsc.frequency.setValueAtTime(155, now);
    popOsc.frequency.exponentialRampToValueAtTime(46, now + 0.24);
    popGain.gain.setValueAtTime(0.075, now);
    popGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.3);
    popOsc.connect(popGain);
    popGain.connect(this.masterGain);
    popOsc.start(now);
    popOsc.stop(now + 0.32);

    const sparkleFreqs = [1318.5, 1760.0, 2093.0, 2637.0, 1567.98, 2349.3];
    this.playChime(sparkleFreqs, 0.032, 0.036, (Math.random() - 0.5) * 0.8);
  }

  playChime(freqs, stepSec = 0.06, peakGain = 0.07, panVal = 0) {
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;

    freqs.forEach((freq, idx) => {
      const start = now + idx * stepSec;
      const osc = this.ctx.createOscillator();
      const overtone = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      const overtoneGain = this.ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, start);

      overtone.type = 'triangle';
      overtone.frequency.setValueAtTime(freq * 2, start);

      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(peakGain, start + 0.018);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 1.3);

      overtoneGain.gain.setValueAtTime(0.0001, start);
      overtoneGain.gain.exponentialRampToValueAtTime(peakGain * 0.2, start + 0.012);
      overtoneGain.gain.exponentialRampToValueAtTime(0.0001, start + 0.6);

      const pan = this.ctx.createStereoPanner ? this.ctx.createStereoPanner() : null;
      if (pan) {
        pan.pan.value = Math.max(-0.85, Math.min(0.85, panVal));
        gain.connect(pan);
        overtoneGain.connect(pan);
        pan.connect(this.masterGain);
        if (this.reverbSend) pan.connect(this.reverbSend);
      } else {
        gain.connect(this.masterGain);
        overtoneGain.connect(this.masterGain);
        if (this.reverbSend) gain.connect(this.reverbSend);
      }

      osc.connect(gain);
      overtone.connect(overtoneGain);

      osc.start(start);
      overtone.start(start);
      osc.stop(start + 1.4);
      overtone.stop(start + 0.68);
    });
  }
}
