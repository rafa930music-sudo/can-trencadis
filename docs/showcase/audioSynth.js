/* Can Trencadis — Real-Time Web Audio API Ambient Soundscape Synth */

// Warm luxury keynote chord palette (Hz)
const CHORD_PALETTE = [
  [130.81, 196.0, 246.94, 293.66, 329.63], // Cmaj9
  [174.61, 220.0, 261.63, 329.63, 392.0],  // Fmaj9
  [110.0, 164.81, 246.94, 261.63, 329.63], // Am9
  [196.0, 246.94, 293.66, 329.63, 440.0],  // G6/9
  [164.81, 246.94, 293.66, 392.0, 440.0],  // Em11
  [174.61, 220.0, 261.63, 329.63, 493.88], // Fmaj7#11
  [130.81, 196.0, 261.63, 293.66, 392.0],  // Cadd9
  [130.81, 164.81, 196.0, 246.94, 329.63], // Cmaj7
];

export class AmbientSoundscape {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.padGain = null;
    this.filterNode = null;
    this.activeVoices = [];
    this.isMuted = true;
    this.currentChordIndex = -1;
  }

  init() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') {
        this.ctx.resume();
      }
      return;
    }

    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return;

    this.ctx = new AudioContextClass();

    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.setValueAtTime(0.0001, this.ctx.currentTime);

    this.filterNode = this.ctx.createBiquadFilter();
    this.filterNode.type = 'lowpass';
    this.filterNode.frequency.setValueAtTime(1400, this.ctx.currentTime);
    this.filterNode.Q.setValueAtTime(1.2, this.ctx.currentTime);

    this.padGain = this.ctx.createGain();
    this.padGain.gain.setValueAtTime(0.24, this.ctx.currentTime);

    this.padGain.connect(this.filterNode);
    this.filterNode.connect(this.masterGain);
    this.masterGain.connect(this.ctx.destination);
  }

  toggle() {
    if (this.isMuted) {
      this.unmute();
    } else {
      this.mute();
    }
    return !this.isMuted;
  }

  unmute() {
    this.init();
    if (!this.ctx) return;
    this.isMuted = false;
    const now = this.ctx.currentTime;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setValueAtTime(this.masterGain.gain.value, now);
    this.masterGain.gain.linearRampToValueAtTime(0.38, now + 1.2);
    this.playChord(0);
  }

  mute() {
    if (!this.ctx) return;
    this.isMuted = true;
    const now = this.ctx.currentTime;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setValueAtTime(this.masterGain.gain.value, now);
    this.masterGain.gain.linearRampToValueAtTime(0.0001, now + 0.6);
  }

  playChord(chordIndex) {
    if (this.isMuted || !this.ctx) return;
    const idx = chordIndex % CHORD_PALETTE.length;
    if (idx === this.currentChordIndex) return;
    this.currentChordIndex = idx;

    const chord = CHORD_PALETTE[idx];
    const now = this.ctx.currentTime;

    // Fade out previous voices
    this.activeVoices.forEach(({ gain, oscs }) => {
      gain.gain.cancelScheduledValues(now);
      gain.gain.setValueAtTime(gain.gain.value, now);
      gain.gain.linearRampToValueAtTime(0.0001, now + 1.2);
      setTimeout(() => {
        oscs.forEach((o) => {
          try {
            o.stop();
            o.disconnect();
          } catch {
            // Ignore
          }
        });
      }, 1400);
    });
    this.activeVoices = [];

    // Create new chord voices
    const chordGain = this.ctx.createGain();
    chordGain.gain.setValueAtTime(0.0001, now);
    chordGain.gain.linearRampToValueAtTime(0.18, now + 1.4);
    chordGain.connect(this.padGain);

    const oscs = [];
    chord.forEach((freq, fIdx) => {
      const oscA = this.ctx.createOscillator();
      const oscB = this.ctx.createOscillator();
      const detune = fIdx % 2 === 0 ? 3.5 : -3.5;

      oscA.type = 'sine';
      oscA.frequency.setValueAtTime(freq, now);
      oscA.detune.setValueAtTime(-detune, now);

      oscB.type = 'triangle';
      oscB.frequency.setValueAtTime(freq, now);
      oscB.detune.setValueAtTime(detune, now);

      const vGain = this.ctx.createGain();
      vGain.gain.setValueAtTime(0.4 / chord.length, now);

      oscA.connect(vGain);
      oscB.connect(vGain);
      vGain.connect(chordGain);

      oscA.start(now);
      oscB.start(now);
      oscs.push(oscA, oscB);
    });

    this.activeVoices.push({ gain: chordGain, oscs });
  }

  /* Soft filtered airy transition whoosh */
  triggerTransition() {
    if (this.isMuted || !this.ctx) return;
    const now = this.ctx.currentTime;

    // Buffer noise
    const bufferSize = this.ctx.sampleRate * 0.45;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * 0.4;
    }

    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(420, now);
    filter.frequency.exponentialRampToValueAtTime(1480, now + 0.22);
    filter.frequency.exponentialRampToValueAtTime(260, now + 0.45);
    filter.Q.setValueAtTime(2.2, now);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.14, now + 0.12);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.45);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);

    noise.start(now);
    noise.stop(now + 0.46);
  }

  /* Crystalline subtle UI tap on virtual pointer click */
  triggerClick() {
    if (this.isMuted || !this.ctx) return;
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(1760, now);
    osc.frequency.exponentialRampToValueAtTime(880, now + 0.05);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.055);

    osc.connect(gain);
    gain.connect(this.masterGain);

    osc.start(now);
    osc.stop(now + 0.06);
  }
}
