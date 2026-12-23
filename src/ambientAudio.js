/**
 * Can Trencadis — Atmospheric MP3 Ambient Audio Player (HTML5 Audio API)
 * - Plays ./assets/audio/ambiente.mp3 (preload="none", loop=true).
 * - Low, non-intrusive target volume: 0.16 (0.08 when prefers-reduced-motion: reduce).
 * - Smooth 2.2 s fade-in and 1.0 s fade-out transitions.
 * - Explicit user interaction required (zero auto-play on load or scroll).
 * - Clean load-error handling without breaking console or button accessibility.
 */

const AUDIO_SRC = './assets/audio/ambiente.mp3';
const TARGET_VOLUME = 0.16;
const REDUCED_MOTION_VOLUME = 0.08;
const FADE_IN_MS = 2200;
const FADE_OUT_MS = 1000;

const LABELS = {
  ca: {
    on: 'Música ambient: activada — prem per silenciar',
    off: 'Música ambient: apagada — prem per activar',
    titleOn: 'Música ambient: On',
    titleOff: 'Música ambient: Off',
    unavailable: 'Àudio ambient no disponible temporalment',
  },
  es: {
    on: 'Música ambiente: activada — pulsa para silenciar',
    off: 'Música ambiente: apagada — pulsa para activar',
    titleOn: 'Música ambiente: On',
    titleOff: 'Música ambiente: Off',
    unavailable: 'Audio ambiente no disponible temporalmente',
  },
  en: {
    on: 'Ambient music: on — click to mute',
    off: 'Ambient music: off — click to play',
    titleOn: 'Ambient music: On',
    titleOff: 'Ambient music: Off',
    unavailable: 'Ambient audio temporarily unavailable',
  },
};

function getLocale() {
  const raw = String(document.documentElement.lang || 'ca').toLowerCase().slice(0, 2);
  return LABELS[raw] ? raw : 'ca';
}

function getButtonSvg(active) {
  if (active) {
    return (
      '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" ' +
      'stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      '<path d="M9 18V6l11-2v12"></path>' +
      '<circle cx="6.5" cy="18" r="2.5"></circle>' +
      '<circle cx="17.5" cy="16" r="2.5"></circle>' +
      '</svg>'
    );
  }
  return (
    '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" ' +
    'stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    '<polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon>' +
    '<line x1="22" y1="9" x2="16" y2="15"></line>' +
    '<line x1="16" y1="9" x2="22" y2="15"></line>' +
    '</svg>'
  );
}

export function initAmbientAudio() {
  if (window.__ctAmbientAudioInit) return;
  window.__ctAmbientAudioInit = true;

  let audio = null;
  let fadeRaf = 0;
  let playAttemptId = 0;
  let isPlaying = false;
  let pausedByVisibility = false;
  let loadFailed = false;

  function prefersReducedMotion() {
    return Boolean(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }

  function getTargetVolume() {
    return prefersReducedMotion() ? REDUCED_MOTION_VOLUME : TARGET_VOLUME;
  }

  function syncGlobalState() {
    window.__ctAmbientAudioState = {
      playing: isPlaying,
      mode: 'mp3',
      src: AUDIO_SRC,
      preload: audio ? audio.preload : 'none',
      volume: audio ? Number(audio.volume.toFixed(3)) : 0,
      targetVolume: getTargetVolume(),
      reducedMotion: prefersReducedMotion(),
    };
  }

  function updateButtonUI(btn) {
    if (!btn) return;
    const copy = LABELS[getLocale()];
    btn.setAttribute('aria-pressed', isPlaying ? 'true' : 'false');
    btn.setAttribute('aria-label', isPlaying ? copy.on : copy.off);
    btn.setAttribute('title', loadFailed ? copy.unavailable : isPlaying ? copy.titleOn : copy.titleOff);
    btn.classList.toggle('is-playing', isPlaying);
    btn.innerHTML = getButtonSvg(isPlaying);
  }

  function updateAllButtons() {
    document.querySelectorAll('[data-ambient-audio-toggle]').forEach(updateButtonUI);
    syncGlobalState();
  }

  function cancelFade() {
    if (fadeRaf) {
      window.cancelAnimationFrame(fadeRaf);
      fadeRaf = 0;
    }
  }

  function ensureAudioElement() {
    if (audio) return audio;
    const el = new Audio();
    el.preload = 'none';
    el.loop = true;
    el.volume = 0;
    el.src = AUDIO_SRC;

    el.addEventListener('error', () => {
      if (!isPlaying) return;
      handleAudioFailure('Archivo MP3 no disponible o error de decodificación.');
    });

    audio = el;
    syncGlobalState();
    return el;
  }

  function handleAudioFailure(reason) {
    cancelFade();
    playAttemptId += 1;
    isPlaying = false;
    pausedByVisibility = false;
    loadFailed = true;
    if (audio) {
      try {
        audio.pause();
        audio.volume = 0;
      } catch (_) {}
    }
    updateAllButtons();
    console.warn(`[Can Trencadis] Audio ambiental no disponible (${AUDIO_SRC}):`, reason);
  }

  function rampVolume(fromVol, toVol, durationMs, onDone) {
    cancelFade();
    if (!audio) {
      if (onDone) onDone();
      return;
    }

    const start = performance.now();
    const clampedFrom = Math.max(0, Math.min(1, fromVol));
    const clampedTo = Math.max(0, Math.min(1, toVol));

    const step = (now) => {
      if (!audio) {
        cancelFade();
        return;
      }
      const elapsed = now - start;
      const t = durationMs <= 0 ? 1 : Math.min(1, elapsed / durationMs);
      // Smooth sine ease-in-out curve for gentle acoustic perception
      const eased = 0.5 - 0.5 * Math.cos(Math.PI * t);
      const nextVol = clampedFrom + (clampedTo - clampedFrom) * eased;
      try {
        audio.volume = Math.max(0, Math.min(1, nextVol));
      } catch (_) {}
      syncGlobalState();

      if (t < 1) {
        fadeRaf = window.requestAnimationFrame(step);
      } else {
        fadeRaf = 0;
        if (onDone) onDone();
      }
    };

    fadeRaf = window.requestAnimationFrame(step);
  }

  async function startAudio() {
    if (isPlaying) return;
    if (navigator.connection && navigator.connection.saveData) return;

    const el = ensureAudioElement();
    loadFailed = false;
    pausedByVisibility = false;
    cancelFade();

    const attempt = ++playAttemptId;
    const targetVol = getTargetVolume();

    try {
      if (el.paused) {
        el.volume = 0;
      }
      isPlaying = true;
      updateAllButtons();

      await el.play();
      if (attempt !== playAttemptId || !isPlaying) return;

      rampVolume(el.volume, targetVol, FADE_IN_MS);
    } catch (err) {
      if (attempt !== playAttemptId) return;
      handleAudioFailure(err?.message || 'Reproducción interrumpida o archivo ausente');
    }
  }

  function stopAudio() {
    if (!isPlaying && (!audio || audio.paused)) return;
    playAttemptId += 1;
    pausedByVisibility = false;
    isPlaying = false;
    updateAllButtons();

    if (!audio) return;
    const startVol = Number(audio.volume) || 0;
    if (startVol <= 0.002) {
      cancelFade();
      try {
        audio.pause();
        audio.volume = 0;
      } catch (_) {}
      syncGlobalState();
      return;
    }

    rampVolume(startVol, 0, FADE_OUT_MS, () => {
      if (!isPlaying && audio) {
        try {
          audio.pause();
          audio.volume = 0;
        } catch (_) {}
        syncGlobalState();
      }
    });
  }

  function setupButtons() {
    ensureAudioElement();
    const btns = document.querySelectorAll('[data-ambient-audio-toggle]');
    btns.forEach((btn) => {
      updateButtonUI(btn);
      if (btn.__hasAudioListener) return;
      btn.__hasAudioListener = true;
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        if (isPlaying) {
          stopAudio();
        } else {
          startAudio();
        }
      });
    });
    syncGlobalState();
  }

  if (typeof MutationObserver === 'function' && document.documentElement) {
    const langObserver = new MutationObserver(() => {
      document.querySelectorAll('[data-ambient-audio-toggle]').forEach(updateButtonUI);
    });
    langObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
  }

  document.addEventListener('visibilitychange', () => {
    if (!audio) return;
    if (document.hidden) {
      if (isPlaying && !audio.paused) {
        pausedByVisibility = true;
        cancelFade();
        try {
          audio.pause();
        } catch (_) {}
      }
    } else if (pausedByVisibility && isPlaying) {
      pausedByVisibility = false;
      audio.play().then(() => {
        if (isPlaying) rampVolume(audio.volume, getTargetVolume(), 900);
      }).catch(() => {});
    }
  });

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', setupButtons);
  } else {
    setupButtons();
  }
}
