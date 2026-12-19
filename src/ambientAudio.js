/**
 * Can Trencadis - Ambient Audio Engine (Web Audio API Synthesizer)
 * Works across mobile and desktop. Unlocks on first user gesture.
 * Zero external files, zero CDN.
 */
export function initAmbientAudio() {
  if (window.__ctAmbientAudioInit) return;
  window.__ctAmbientAudioInit = true;

  let audioCtx = null;
  let gainNode = null;
  let filterNode = null;
  let noiseNode = null;
  let isPlaying = false;
  let isMuted = localStorage.getItem('ct_audio_muted') === '1';

  function updateButtonUI(btn) {
    if (!btn) return;
    const lang = document.documentElement.lang || 'ca';
    const activeLabel = lang === 'es' ? 'Silenciar ambiente sonoro' : lang === 'en' ? 'Mute ambient sound' : 'Silenciar ambient sonor';
    const mutedLabel = lang === 'es' ? 'Activar ambiente sonoro' : lang === 'en' ? 'Unmute ambient sound' : 'Activar ambient sonor';
    btn.setAttribute('aria-pressed', String(!isMuted));
    btn.setAttribute('aria-label', isMuted ? mutedLabel : activeLabel);
    btn.innerHTML = `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      ${isMuted ? '<polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon><line x1="23" y1="9" x2="17" y2="15"></line><line x1="17" y1="9" x2="23" y2="15"></line>' : '<polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon><path d="M19.07 4.93a10 10 0 0 1 0 14.14M15.54 8.46a5 5 0 0 1 0 7.07"></path>'}
    </svg>`;
  }

  function setupButtons() {
    const btns = document.querySelectorAll('[data-ambient-audio-toggle]');
    btns.forEach(btn => {
      updateButtonUI(btn);
      if (btn.__hasAudioListener) return;
      btn.__hasAudioListener = true;
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        isMuted = !isMuted;
        localStorage.setItem('ct_audio_muted', isMuted ? '1' : '0');
        document.querySelectorAll('[data-ambient-audio-toggle]').forEach(b => updateButtonUI(b));

        if (isMuted) {
          stopAudio();
        } else {
          startAudio();
        }
      });
    });
  }

  function startAudio() {
    if (isMuted || isPlaying) return;
    if (navigator.connection && navigator.connection.saveData) return;

    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return;
      if (!audioCtx) {
        audioCtx = new AudioContext();
      }
      if (audioCtx.state === 'suspended') {
        audioCtx.resume();
      }

      const bufferSize = audioCtx.sampleRate * 2;
      const buffer = audioCtx.createBuffer(1, bufferSize, audioCtx.sampleRate);
      const data = buffer.getChannelData(0);
      let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.99886 * b0 + white * 0.0555179;
        b1 = 0.99332 * b1 + white * 0.0750759;
        b2 = 0.96900 * b2 + white * 0.1538520;
        b3 = 0.86650 * b3 + white * 0.3104856;
        b4 = 0.55000 * b4 + white * 0.5329522;
        b5 = -0.7616 * b5 - white * 0.0168980;
        data[i] = b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362;
        data[i] *= 0.03;
        b6 = white * 0.115926;
      }

      noiseNode = audioCtx.createBufferSource();
      noiseNode.buffer = buffer;
      noiseNode.loop = true;

      filterNode = audioCtx.createBiquadFilter();
      filterNode.type = 'lowpass';
      filterNode.frequency.setValueAtTime(320, audioCtx.currentTime);

      gainNode = audioCtx.createGain();
      gainNode.gain.setValueAtTime(0, audioCtx.currentTime);
      gainNode.gain.linearRampToValueAtTime(0.08, audioCtx.currentTime + 2.0);

      noiseNode.connect(filterNode);
      filterNode.connect(gainNode);
      gainNode.connect(audioCtx.destination);

      noiseNode.start(0);
      isPlaying = true;
    } catch (err) {
      console.warn('[Can Trencadis] Ambient audio failed to start:', err);
    }
  }

  function stopAudio() {
    if (!isPlaying || !audioCtx || !gainNode) return;
    try {
      gainNode.gain.linearRampToValueAtTime(0, audioCtx.currentTime + 0.4);
      setTimeout(() => {
        if (noiseNode) {
          noiseNode.stop();
          noiseNode.disconnect();
          noiseNode = null;
        }
        isPlaying = false;
      }, 400);
    } catch (_) {
      isPlaying = false;
    }
  }

  const unlockEvents = ['touchstart', 'pointerdown', 'click', 'keydown', 'scroll', 'wheel'];
  const handleGesture = () => {
    if (!isMuted && !isPlaying) {
      startAudio();
    }
    unlockEvents.forEach(ev => window.removeEventListener(ev, handleGesture, { passive: true }));
  };

  unlockEvents.forEach(ev => window.addEventListener(ev, handleGesture, { passive: true, once: true }));

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      if (isPlaying && audioCtx) {
        audioCtx.suspend();
      }
    } else {
      if (!isMuted && isPlaying && audioCtx) {
        audioCtx.resume();
      }
    }
  });

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', setupButtons);
  } else {
    setupButtons();
  }
}
