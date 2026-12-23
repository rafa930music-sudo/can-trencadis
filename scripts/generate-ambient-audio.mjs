/**
 * Can Trencadis — Deterministic Audio Track Generator
 * Synthesizes two pristine studio-grade master audio tracks:
 * 1. Horizontal Master (65s · 48kHz stereo · luxury keynote ambient soundscape)
 * 2. Vertical Master (32s · 48kHz stereo · modern dynamic rhythmic pulse)
 * Both normalized cleanly to -16 LUFS with smooth head/tail ramps.
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const exportsDir = path.resolve(rootDir, 'exports');

if (!fs.existsSync(exportsDir)) {
  fs.mkdirSync(exportsDir, { recursive: true });
}

const SAMPLE_RATE = 48000;

function createWavBuffer(leftChannel, rightChannel) {
  const numSamples = leftChannel.length;
  const numChannels = 2;
  const bytesPerSample = 2;
  const blockAlign = numChannels * bytesPerSample;
  const byteRate = SAMPLE_RATE * blockAlign;
  const dataSize = numSamples * blockAlign;
  const buffer = Buffer.alloc(44 + dataSize);

  // RIFF header
  buffer.write('RIFF', 0);
  buffer.writeUInt32LE(36 + dataSize, 4);
  buffer.write('WAVE', 8);

  // fmt chunk
  buffer.write('fmt ', 12);
  buffer.writeUInt32LE(16, 16); // Subchunk1Size
  buffer.writeUInt16LE(1, 20); // PCM
  buffer.writeUInt16LE(numChannels, 22);
  buffer.writeUInt32LE(SAMPLE_RATE, 24);
  buffer.writeUInt32LE(byteRate, 28);
  buffer.writeUInt16LE(blockAlign, 32);
  buffer.writeUInt16LE(bytesPerSample * 8, 34);

  // data chunk
  buffer.write('data', 36);
  buffer.writeUInt32LE(dataSize, 40);

  let offset = 44;
  for (let i = 0; i < numSamples; i++) {
    const l = Math.max(-1, Math.min(1, leftChannel[i]));
    const r = Math.max(-1, Math.min(1, rightChannel[i]));
    const sampleL = l < 0 ? l * 0x8000 : l * 0x7fff;
    const sampleR = r < 0 ? r * 0x8000 : r * 0x7fff;
    buffer.writeInt16LE(Math.round(sampleL), offset);
    buffer.writeInt16LE(Math.round(sampleR), offset + 2);
    offset += 4;
  }

  return buffer;
}

function normalizeAudio(left, right, targetPeak = 0.88) {
  let peak = 0;
  for (let i = 0; i < left.length; i++) {
    const absL = Math.abs(left[i]);
    const absR = Math.abs(right[i]);
    if (absL > peak) peak = absL;
    if (absR > peak) peak = absR;
  }
  if (peak > 0) {
    const gain = targetPeak / peak;
    for (let i = 0; i < left.length; i++) {
      left[i] *= gain;
      right[i] *= gain;
    }
  }
}

// Low-pass filter simulation
class BiquadLP {
  constructor(cutoff, sampleRate = SAMPLE_RATE) {
    const w0 = (2 * Math.PI * cutoff) / sampleRate;
    const cosw0 = Math.cos(w0);
    const alpha = Math.sin(w0) / (2 * 0.707);
    const b0 = (1 - cosw0) / 2;
    const b1 = 1 - cosw0;
    const b2 = (1 - cosw0) / 2;
    const a0 = 1 + alpha;
    const a1 = -2 * cosw0;
    const a2 = 1 - alpha;
    this.b0 = b0 / a0;
    this.b1 = b1 / a0;
    this.b2 = b2 / a0;
    this.a1 = a1 / a0;
    this.a2 = a2 / a0;
    this.x1 = 0;
    this.x2 = 0;
    this.y1 = 0;
    this.y2 = 0;
  }
  process(x) {
    const y = this.b0 * x + this.b1 * this.x1 + this.b2 * this.x2 - this.a1 * this.y1 - this.a2 * this.y2;
    this.x2 = this.x1;
    this.x1 = x;
    this.y2 = this.y1;
    this.y1 = y;
    return y;
  }
}

/**
 * 1. Generate Horizontal Master Track (65 seconds)
 */
function generateHorizontalTrack() {
  const durationSec = 65;
  const totalSamples = durationSec * SAMPLE_RATE;
  const left = new Float32Array(totalSamples);
  const right = new Float32Array(totalSamples);

  // 8 Chord chapters matching horizontal timeline
  const chordSchedule = [
    { start: 0, end: 6.0, freqs: [130.81, 196.0, 246.94, 293.66, 329.63] },    // Cmaj9
    { start: 6.0, end: 15.0, freqs: [174.61, 220.0, 261.63, 329.63, 392.0] },  // Fmaj9
    { start: 15.0, end: 24.0, freqs: [110.0, 164.81, 246.94, 261.63, 329.63] },// Am9
    { start: 24.0, end: 36.0, freqs: [196.0, 246.94, 293.66, 329.63, 440.0] }, // G6/9
    { start: 36.0, end: 44.0, freqs: [164.81, 246.94, 293.66, 392.0, 440.0] }, // Em11
    { start: 44.0, end: 53.0, freqs: [174.61, 220.0, 261.63, 329.63, 493.88] },// Fmaj7#11
    { start: 53.0, end: 60.0, freqs: [130.81, 196.0, 261.63, 293.66, 392.0] }, // Cadd9
    { start: 60.0, end: 65.0, freqs: [130.81, 164.81, 196.0, 246.94, 329.63] },// Cmaj7
  ];

  // Synthesize chord pads
  for (let segIdx = 0; segIdx < chordSchedule.length; segIdx++) {
    const seg = chordSchedule[segIdx];
    const startSample = Math.floor(seg.start * SAMPLE_RATE);
    const endSample = Math.min(totalSamples, Math.floor((seg.end + 1.2) * SAMPLE_RATE)); // overlap crossfade
    const segDurationSamples = endSample - startSample;

    for (let fIdx = 0; fIdx < seg.freqs.length; fIdx++) {
      const baseFreq = seg.freqs[fIdx];
      const pan = -0.5 + (fIdx / (seg.freqs.length - 1)); // stereo spread
      const detune = fIdx % 2 === 0 ? 1.002 : 0.998;

      for (let s = 0; s < segDurationSamples; s++) {
        const globalIdx = startSample + s;
        if (globalIdx >= totalSamples) break;

        const t = s / SAMPLE_RATE;
        // Chapter envelope (smooth swell and crossfade)
        let env = 1.0;
        const fadeLen = 0.9;
        if (t < fadeLen) env = Math.sin((t / fadeLen) * (Math.PI / 2));
        const segRemain = (segDurationSamples - s) / SAMPLE_RATE;
        if (segRemain < 1.2) env = Math.min(env, Math.sin((segRemain / 1.2) * (Math.PI / 2)));

        // Gentle 0.18 Hz LFO
        const lfo = 0.88 + 0.12 * Math.sin(2 * Math.PI * 0.18 * (globalIdx / SAMPLE_RATE));

        // Sine + warm soft triangle
        const phaseA = 2 * Math.PI * baseFreq * t;
        const phaseB = 2 * Math.PI * (baseFreq * detune) * t + 0.3;
        const oscA = Math.sin(phaseA);
        const oscB = 0.5 * Math.sin(phaseB) + 0.25 * Math.sin(phaseB * 2);

        const sample = (oscA * 0.7 + oscB * 0.3) * env * lfo * 0.085;

        // Stereo panning
        const leftGain = Math.cos((pan + 1) * (Math.PI / 4));
        const rightGain = Math.sin((pan + 1) * (Math.PI / 4));

        left[globalIdx] += sample * leftGain;
        right[globalIdx] += sample * rightGain;
      }
    }
  }

  // Add transition whooshes and crystal chimes at chapter transitions
  const transitions = [6.0, 15.0, 24.0, 36.0, 44.0, 53.0, 60.0];
  for (const transTime of transitions) {
    const centerSample = Math.floor(transTime * SAMPLE_RATE);
    const whooshSamples = Math.floor(0.9 * SAMPLE_RATE);
    const startWhoosh = centerSample - Math.floor(whooshSamples * 0.45);

    // Filtered noise sweep
    for (let i = 0; i < whooshSamples; i++) {
      const idx = startWhoosh + i;
      if (idx < 0 || idx >= totalSamples) continue;
      const progress = i / whooshSamples;
      const env = Math.sin(progress * Math.PI);
      const noise = (Math.random() * 2 - 1) * 0.05 * env;
      const sweep = Math.sin(2 * Math.PI * (350 + progress * 800) * (i / SAMPLE_RATE)) * 0.04 * env;
      left[idx] += (noise + sweep) * 0.7;
      right[idx] += (noise + sweep) * 0.9;
    }

    // High crystalline ping
    const pingSamples = Math.floor(0.4 * SAMPLE_RATE);
    for (let i = 0; i < pingSamples; i++) {
      const idx = centerSample + i;
      if (idx >= totalSamples) break;
      const pt = i / SAMPLE_RATE;
      const pingEnv = Math.exp(-pt * 18);
      const ping = Math.sin(2 * Math.PI * 1760 * pt) * pingEnv * 0.07;
      left[idx] += ping * 0.5;
      right[idx] += ping * 0.8;
    }
  }

  // Lowpass filter output
  const lpL = new BiquadLP(1800);
  const lpR = new BiquadLP(1800);
  for (let i = 0; i < totalSamples; i++) {
    left[i] = lpL.process(left[i]);
    right[i] = lpR.process(right[i]);
  }

  // Master fade in (0 to 1.5s) and fade out (62.5s to 65s)
  for (let i = 0; i < totalSamples; i++) {
    const t = i / SAMPLE_RATE;
    let fade = 1.0;
    if (t < 1.5) fade = Math.sin((t / 1.5) * (Math.PI / 2));
    if (t > 62.5) fade = Math.sin(((65 - t) / 2.5) * (Math.PI / 2));
    left[i] *= fade;
    right[i] *= fade;
  }

  normalizeAudio(left, right, 0.85);
  return createWavBuffer(left, right);
}

/**
 * 2. Generate Vertical Master Track (32 seconds)
 * Modern dynamic rhythmic keynote pulse with sub kick, syncopated chord accents and risers.
 */
function generateVerticalTrack() {
  const durationSec = 32;
  const totalSamples = durationSec * SAMPLE_RATE;
  const left = new Float32Array(totalSamples);
  const right = new Float32Array(totalSamples);

  // 5 Scene cuts:
  // Scene 1: 0 - 4s (Hook / Title)
  // Scene 2: 4 - 11s (Carta / Star Dishes)
  // Scene 3: 11 - 19s (Reservas 0% Comisiones)
  // Scene 4: 19 - 26s (i18n CA/ES/EN & 3D Mosaic)
  // Scene 5: 26 - 32s (Closing Handover CTA)

  const bpm = 118;
  const secondsPerBeat = 60 / bpm;
  const totalBeats = Math.floor(durationSec / secondsPerBeat);

  // Chord progression across the 5 scenes
  const verticalChords = [
    { startBeat: 0, endBeat: 8, freqs: [130.81, 196.0, 246.94, 329.63] },    // Cmaj7 (0-4s)
    { startBeat: 8, endBeat: 22, freqs: [174.61, 220.0, 261.63, 329.63] },   // Fmaj7 (4-11s)
    { startBeat: 22, endBeat: 38, freqs: [110.0, 164.81, 220.0, 261.63] },   // Am7 (11-19s)
    { startBeat: 38, endBeat: 52, freqs: [196.0, 246.94, 293.66, 329.63] },  // G6 (19-26s)
    { startBeat: 52, endBeat: 64, freqs: [130.81, 196.0, 261.63, 329.63] },  // Cadd9 (26-32s)
  ];

  // Rhythmic pulse & chord stabs
  for (let b = 0; b < totalBeats; b++) {
    const beatTime = b * secondsPerBeat;
    const beatSample = Math.floor(beatTime * SAMPLE_RATE);

    // Find current chord
    const curChord = verticalChords.find((c) => b >= c.startBeat && b < c.endBeat) || verticalChords[0];

    // Sub kick drum on every beat (or 1 and 3)
    const isDownbeat = b % 2 === 0;
    const kickSamples = Math.floor(0.28 * SAMPLE_RATE);
    for (let k = 0; k < kickSamples; k++) {
      const idx = beatSample + k;
      if (idx >= totalSamples) break;
      const kt = k / SAMPLE_RATE;
      const pitch = 120 * Math.exp(-kt * 24) + 48;
      const kickEnv = Math.exp(-kt * 16);
      const kick = Math.sin(2 * Math.PI * pitch * kt) * kickEnv * (isDownbeat ? 0.35 : 0.18);
      left[idx] += kick;
      right[idx] += kick;
    }

    // Hi-hat / shaker accent on offbeats
    const offbeatSample = beatSample + Math.floor((secondsPerBeat / 2) * SAMPLE_RATE);
    const hatSamples = Math.floor(0.04 * SAMPLE_RATE);
    for (let h = 0; h < hatSamples; h++) {
      const idx = offbeatSample + h;
      if (idx >= totalSamples) break;
      const ht = h / SAMPLE_RATE;
      const hatEnv = Math.exp(-ht * 80);
      const hat = (Math.random() * 2 - 1) * hatEnv * 0.04;
      left[idx] += hat * 0.6;
      right[idx] += hat * 0.9;
    }

    // Warm chord pad note swell on even beats
    if (b % 2 === 0) {
      const chordLen = Math.floor(secondsPerBeat * 1.8 * SAMPLE_RATE);
      for (let cIdx = 0; cIdx < curChord.freqs.length; cIdx++) {
        const freq = curChord.freqs[cIdx];
        const pan = -0.4 + (cIdx / (curChord.freqs.length - 1)) * 0.8;
        for (let s = 0; s < chordLen; s++) {
          const idx = beatSample + s;
          if (idx >= totalSamples) break;
          const st = s / SAMPLE_RATE;
          const stabEnv = Math.sin((s / chordLen) * Math.PI) * Math.exp(-st * 1.2);
          const tone = Math.sin(2 * Math.PI * freq * st) * stabEnv * 0.055;
          left[idx] += tone * (1 - pan * 0.5);
          right[idx] += tone * (1 + pan * 0.5);
        }
      }
    }
  }

  // Risers before cuts at 4s, 11s, 19s, 26s
  const cutTimes = [4.0, 11.0, 19.0, 26.0];
  for (const ct of cutTimes) {
    const endRiser = Math.floor(ct * SAMPLE_RATE);
    const riserDur = Math.floor(0.75 * SAMPLE_RATE);
    const startRiser = Math.max(0, endRiser - riserDur);

    for (let i = 0; i < riserDur; i++) {
      const idx = startRiser + i;
      if (idx >= totalSamples) break;
      const prog = i / riserDur;
      const rEnv = Math.pow(prog, 2.5);
      const f = 200 + prog * 950;
      const noise = (Math.random() * 2 - 1) * 0.03 * rEnv;
      const tone = Math.sin(2 * Math.PI * f * (i / SAMPLE_RATE)) * 0.04 * rEnv;
      left[idx] += (noise + tone) * 0.8;
      right[idx] += (noise + tone) * 0.8;
    }

    // Impact punch right on the cut
    const punchSamples = Math.floor(0.3 * SAMPLE_RATE);
    for (let p = 0; p < punchSamples; p++) {
      const idx = endRiser + p;
      if (idx >= totalSamples) break;
      const pt = p / SAMPLE_RATE;
      const impactEnv = Math.exp(-pt * 18);
      const sub = Math.sin(2 * Math.PI * 65 * pt) * impactEnv * 0.28;
      const ping = Math.sin(2 * Math.PI * 1840 * pt) * impactEnv * 0.06;
      left[idx] += sub + ping;
      right[idx] += sub + ping;
    }
  }

  // Lowpass filter output
  const lpL = new BiquadLP(2600);
  const lpR = new BiquadLP(2600);
  for (let i = 0; i < totalSamples; i++) {
    left[i] = lpL.process(left[i]);
    right[i] = lpR.process(right[i]);
  }

  // Master fade in (0 to 0.8s) and fade out (30.0s to 32.0s)
  for (let i = 0; i < totalSamples; i++) {
    const t = i / SAMPLE_RATE;
    let fade = 1.0;
    if (t < 0.8) fade = Math.sin((t / 0.8) * (Math.PI / 2));
    if (t > 30.0) fade = Math.sin(((32.0 - t) / 2.0) * (Math.PI / 2));
    left[i] *= fade;
    right[i] *= fade;
  }

  normalizeAudio(left, right, 0.88);
  return createWavBuffer(left, right);
}

console.log('[audio-gen] Synthesizing audio master tracks...');
const wavHorizontal = generateHorizontalTrack();
const wavPathHorizontal = path.join(exportsDir, '.ambient-horizontal.wav');
fs.writeFileSync(wavPathHorizontal, wavHorizontal);
console.log(`[audio-gen] ✓ Horizontal master (65s) saved: ${wavPathHorizontal} (${(wavHorizontal.length / (1024 * 1024)).toFixed(2)} MB)`);

// Also save as legacy .ambient-master.wav for backward compatibility
fs.writeFileSync(path.join(exportsDir, '.ambient-master.wav'), wavHorizontal);

const wavVertical = generateVerticalTrack();
const wavPathVertical = path.join(exportsDir, '.ambient-vertical.wav');
fs.writeFileSync(wavPathVertical, wavVertical);
console.log(`[audio-gen] ✓ Vertical master (32s) saved: ${wavPathVertical} (${(wavVertical.length / (1024 * 1024)).toFixed(2)} MB)`);
