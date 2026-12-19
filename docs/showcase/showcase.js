/* Can Trencadis — Agency-Grade Dual-Format Showreel & Video Production Studio */

import { AmbientSoundscape } from './audioSynth.js';

const OVERLAP_MS = 850;
const HALF_OVERLAP_MS = OVERLAP_MS / 2;

const HORIZONTAL_FRAME_MAP = {
  1: ['desktop'],
  2: ['carta'],
  3: ['booking'],
  4: ['i18n'],
  5: ['mobile'],
  6: ['admin'],
};

const VERTICAL_FRAME_MAP = {
  0: ['vHome'],
  1: ['vCarta'],
  2: ['vReservas'],
  3: ['vI18n'],
};

export const SCENES_HORIZONTAL = [
  {
    id: 1,
    start: 0,
    end: 6000,
    indexLabel: '01 / 08',
    editorialTitle: '01 / 08 · APERTURA EDITORIAL',
    title: 'Apertura de Marca',
    glowX: 50,
    glowY: 42,
  },
  {
    id: 2,
    start: 6000,
    end: 15000,
    indexLabel: '02 / 08',
    editorialTitle: '02 / 08 · EXPERIENCIA VISUAL',
    title: 'Escaparate Visual Desktop',
    glowX: 44,
    glowY: 45,
  },
  {
    id: 3,
    start: 15000,
    end: 24000,
    indexLabel: '03 / 08',
    editorialTitle: '03 / 08 · CARTA INTERACTIVA',
    title: 'Carta Interactiva & Pedido',
    glowX: 38,
    glowY: 48,
  },
  {
    id: 4,
    start: 24000,
    end: 36000,
    indexLabel: '04 / 08',
    editorialTitle: '04 / 08 · MOTOR DE RESERVAS',
    title: 'Motor de Reservas 0% Comisiones',
    glowX: 62,
    glowY: 44,
  },
  {
    id: 5,
    start: 36000,
    end: 44000,
    indexLabel: '05 / 08',
    editorialTitle: '05 / 08 · MULTILINGÜE I18N',
    title: 'Expansión Internacional i18n',
    glowX: 50,
    glowY: 38,
  },
  {
    id: 6,
    start: 44000,
    end: 53000,
    indexLabel: '06 / 08',
    editorialTitle: '06 / 08 · 3D Y MÓVIL',
    title: 'Experiencia 3D + iPhone 16 Pro',
    glowX: 64,
    glowY: 50,
  },
  {
    id: 7,
    start: 53000,
    end: 60000,
    indexLabel: '07 / 08',
    editorialTitle: '07 / 08 · CONTROL Y SEGURIDAD',
    title: 'Control Total & Seguridad Bento',
    glowX: 48,
    glowY: 46,
  },
  {
    id: 8,
    start: 60000,
    end: 65000,
    indexLabel: '08 / 08',
    editorialTitle: '08 / 08 · CIERRE COMERCIAL',
    title: 'Cierre Comercial & Traspaso',
    glowX: 50,
    glowY: 44,
  },
];

export const SCENES_VERTICAL = [
  {
    id: 1,
    start: 0,
    end: 4000,
    indexLabel: '01 / 05',
    editorialTitle: '01 / 05 · IMPACTO DE MARCA',
    title: 'Tu Restaurante Lleno',
    glowX: 50,
    glowY: 35,
  },
  {
    id: 2,
    start: 4000,
    end: 11000,
    indexLabel: '02 / 05',
    editorialTitle: '02 / 05 · CARTA Y PLATOS ESTRELLA',
    title: 'Carta Interactiva & Platos Estrella',
    glowX: 50,
    glowY: 45,
  },
  {
    id: 3,
    start: 11000,
    end: 19000,
    indexLabel: '03 / 05',
    editorialTitle: '03 / 05 · RESERVAS 0% COMISIONES',
    title: 'Reservas Directas WhatsApp',
    glowX: 50,
    glowY: 48,
  },
  {
    id: 4,
    start: 19000,
    end: 26000,
    indexLabel: '04 / 05',
    editorialTitle: '04 / 05 · MULTI-IDIOMA Y 3D',
    title: 'Multi-Idioma & Mosaico 3D',
    glowX: 50,
    glowY: 40,
  },
  {
    id: 5,
    start: 26000,
    end: 32000,
    indexLabel: '05 / 05',
    editorialTitle: '05 / 05 · CIERRE Y CONTACTO',
    title: 'Entrega Llave en Mano',
    glowX: 50,
    glowY: 50,
  },
];

function clamp(v, min = 0, max = 1) {
  return Math.max(min, Math.min(max, v));
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function easeOutCubic(t) {
  const x = clamp(t);
  return 1 - Math.pow(1 - x, 3);
}

function easeInOutCubic(t) {
  const x = clamp(t);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}

function easeAppleOut(t) {
  const x = clamp(t);
  return 1 - Math.pow(1 - x, 4);
}

function easeDampedBounce(t) {
  const x = clamp(t);
  if (x === 0 || x === 1) return x;
  const decay = Math.exp(-5.8 * x);
  return 1 - decay * Math.cos(x * Math.PI * 2.1);
}

function normRange(val, start, end) {
  if (end <= start) return val >= end ? 1 : 0;
  return clamp((val - start) / (end - start), 0, 1);
}

function seedIframeConsentStorage() {
  try {
    const payload = JSON.stringify({
      version: 1,
      essential: true,
      analiticas: false,
      mapas: false,
      updatedAt: new Date().toISOString(),
    });
    window.localStorage.setItem('ct_cookie_consent_v1', payload);
  } catch {
    // Ignore
  }
}

function createParticles(count = 36) {
  const list = [];
  for (let i = 0; i < count; i++) {
    const s1 = Math.sin(i * 12.9898) * 43758.5453;
    const s2 = Math.sin(i * 78.233 + 1.7) * 43758.5453;
    const s3 = Math.sin(i * 39.425 + 4.2) * 43758.5453;
    const r1 = s1 - Math.floor(s1);
    const r2 = s2 - Math.floor(s2);
    const r3 = s3 - Math.floor(s3);
    list.push({
      baseX: r1,
      baseY: r2,
      radius: 1.1 + r3 * 2.2,
      speedX: (r3 - 0.5) * 0.008,
      speedY: -(0.004 + r1 * 0.008),
      phase: r2 * Math.PI * 2,
      alpha: 0.16 + r3 * 0.4,
    });
  }
  return list;
}

class ShowcaseEngine {
  constructor() {
    seedIframeConsentStorage();

    this.soundscape = new AmbientSoundscape();

    // Parse URL options
    const urlParams = new URLSearchParams(window.location.search);
    const formatQuery = urlParams.get('format');
    this.isRenderMode = urlParams.get('render') === 'true';

    // Format selection: 'horizontal' (default) or 'vertical'
    this.format = formatQuery === 'vertical' ? 'vertical' : 'horizontal';

    // DOM Elements
    this.stage = document.getElementById('showcase-stage');
    this.glowEl = document.querySelector('.showcase-volumetric-glow');
    this.gimbalRig = document.getElementById('showcase-gimbal-rig');
    this.verticalRig = document.getElementById('showcase-vertical-rig');
    this.cursor = document.getElementById('virtual-cursor');
    this.cursorRipple = document.getElementById('cursor-ripple');
    this.hud = document.getElementById('director-hud');

    // Controls
    this.playBtn = document.getElementById('hud-play-btn');
    this.prevBtn = document.getElementById('hud-prev-btn');
    this.nextBtn = document.getElementById('hud-next-btn');
    this.timeDisplay = document.getElementById('hud-time-display');
    this.segmentsTrack = document.getElementById('hud-segments-track');
    this.segments = [];

    // Format Switchers
    this.btnFormatHorizontal = document.getElementById('btn-format-horizontal');
    this.btnFormatVertical = document.getElementById('btn-format-vertical');

    // Top Bar HUD
    this.editorialLabel = document.getElementById('editorial-chapter-label');
    this.editorialFill = document.getElementById('editorial-chapter-fill');
    this.headerSoundBtn = document.getElementById('header-sound-btn');
    this.hudSoundBtn = document.getElementById('hud-sound-btn');
    this.soundBtnText = document.getElementById('sound-btn-text');

    // Transition Overlays
    this.opticalVignette = document.getElementById('optical-focus-vignette');
    this.flashWave = document.getElementById('transition-flash-wave');
    this.curtainLeft = document.getElementById('split-curtain-left');
    this.curtainRight = document.getElementById('split-curtain-right');

    // Particles & 3D Canvas
    this.particleCanvas = document.getElementById('showcase-particles');
    this.particleCtx = this.particleCanvas ? this.particleCanvas.getContext('2d') : null;
    this.particles = createParticles(36);

    this.canvas3d = document.getElementById('showcase-3d-canvas');
    this.ctx3d = this.canvas3d ? this.canvas3d.getContext('2d') : null;

    // Iframes Pool
    this.frames = {
      desktop: document.getElementById('desktop-frame'),
      carta: document.getElementById('carta-frame'),
      booking: document.getElementById('booking-frame'),
      i18n: document.getElementById('i18n-frame'),
      mobile: document.getElementById('mobile-frame'),
      admin: document.getElementById('admin-frame'),
      vHome: document.getElementById('v-frame-home'),
      vCarta: document.getElementById('v-frame-carta'),
      vReservas: document.getElementById('v-frame-reservas'),
      vI18n: document.getElementById('v-frame-i18n'),
    };

    // State
    this.currentTimeMs = 0;
    this.isPlaying = true;
    this.lastRafTs = null;
    this.idleTimer = null;
    this.lastSceneId = -1;
    this.lastCartaStep = -1;
    this.lastBookingStep = -1;
    this.lastI18nLang = '';
    this.hydratedFrames = new Set();
    this.ready = false;

    if (this.isRenderMode) {
      document.body.classList.add('is-render-mode');
    }

    this.initCanvasResize();
    this.initControls();
    this.initTouchSwipe();
    this.initPreloadPool();
    this.initFormat(this.format);
    this.exposeGlobalTimeline();
    this.startLoop();

    // Signal ready after brief layout cycle
    setTimeout(() => {
      this.ready = true;
    }, 400);
  }

  get scenes() {
    return this.format === 'vertical' ? SCENES_VERTICAL : SCENES_HORIZONTAL;
  }

  get totalDurationMs() {
    return this.format === 'vertical' ? 32000 : 65000;
  }

  initFormat(fmt) {
    this.format = fmt;
    document.body.classList.toggle('format-horizontal', fmt === 'horizontal');
    document.body.classList.toggle('format-vertical', fmt === 'vertical');

    if (this.btnFormatHorizontal) {
      this.btnFormatHorizontal.classList.toggle('is-active', fmt === 'horizontal');
    }
    if (this.btnFormatVertical) {
      this.btnFormatVertical.classList.toggle('is-active', fmt === 'vertical');
    }

    if (this.gimbalRig) {
      this.gimbalRig.classList.toggle('hidden', fmt === 'vertical');
    }
    if (this.verticalRig) {
      this.verticalRig.classList.toggle('hidden', fmt !== 'vertical');
    }

    this.buildSegmentsTrack();
    if (this.isRenderMode) {
      const map = fmt === 'vertical' ? VERTICAL_FRAME_MAP : HORIZONTAL_FRAME_MAP;
      Object.values(map).flat().forEach((key) => this.hydrateFrame(key));
    }
    this.seekTo(0);
  }

  buildSegmentsTrack() {
    if (!this.segmentsTrack) return;
    this.segmentsTrack.innerHTML = '';
    this.segments = [];

    const list = this.scenes;
    list.forEach((s, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'hud-segment';
      btn.setAttribute('role', 'tab');
      btn.setAttribute('aria-label', `Capítulo ${idx + 1}: ${s.title}`);
      btn.title = `${s.indexLabel} · ${s.title}`;
      const fill = document.createElement('div');
      fill.className = 'hud-segment-fill';
      btn.appendChild(fill);

      btn.addEventListener('click', () => this.jumpToScene(idx));
      this.segmentsTrack.appendChild(btn);
      this.segments.push(btn);
    });
  }

  exposeGlobalTimeline() {
    window.__TIMELINE__ = {
      seek: (ms) => this.seekTo(ms),
      play: () => {
        if (!this.isPlaying) this.togglePlay();
      },
      pause: () => {
        if (this.isPlaying) this.togglePlay();
      },
      toggle: () => this.togglePlay(),
      next: () => this.nextScene(),
      prev: () => this.prevScene(),
      setFormat: (fmt) => this.initFormat(fmt),
      getFormat: () => this.format,
      get currentTime() {
        return this.currentTimeMs;
      },
      get duration() {
        return this.totalDurationMs;
      },
      get isReady() {
        return this.ready;
      },
      get activeScene() {
        return this.getActiveSceneIndex(this.currentTimeMs);
      },
    };
  }

  initCanvasResize() {
    const handleResize = () => {
      if (this.particleCanvas) {
        this.particleCanvas.width = window.innerWidth;
        this.particleCanvas.height = window.innerHeight;
      }
      if (this.canvas3d) {
        const rect = this.canvas3d.getBoundingClientRect();
        if (rect.width > 0 && rect.height > 0) {
          this.canvas3d.width = Math.round(rect.width * window.devicePixelRatio);
          this.canvas3d.height = Math.round(rect.height * window.devicePixelRatio);
        }
      }
    };
    window.addEventListener('resize', handleResize);
    handleResize();
  }

  cleanIframe(iframe) {
    if (!iframe) return;
    try {
      const doc = iframe.contentDocument;
      if (!doc || !doc.body) return;
      doc.documentElement.classList.remove('is-preloading');
      doc.body.classList.remove('is-splashing');
      doc.body.classList.add('hero-revealed');
      const splash = doc.getElementById('splash');
      if (splash) splash.style.display = 'none';
      const banner = doc.getElementById('ct-cookie-banner');
      if (banner) banner.style.display = 'none';
    } catch {
      // Ignore
    }
  }

  hydrateFrame(key) {
    if (this.hydratedFrames.has(key)) return;
    const iframe = this.frames[key];
    if (!iframe) return;
    this.hydratedFrames.add(key);

    const dataSrc = iframe.dataset ? iframe.dataset.src : '';
    if (dataSrc && !iframe.getAttribute('src')) {
      iframe.addEventListener('load', () => this.cleanIframe(iframe), { once: true });
      iframe.src = dataSrc;
    } else if (iframe.contentDocument && iframe.contentDocument.readyState === 'complete') {
      this.cleanIframe(iframe);
    } else {
      iframe.addEventListener('load', () => this.cleanIframe(iframe), { once: true });
    }
  }

  ensureActiveIframes(primaryIdx) {
    const map = this.format === 'vertical' ? VERTICAL_FRAME_MAP : HORIZONTAL_FRAME_MAP;
    const keys = [
      ...(map[primaryIdx] || []),
      ...(map[primaryIdx + 1] || []),
    ];
    for (const key of keys) {
      this.hydrateFrame(key);
    }
  }

  initPreloadPool() {
    Object.entries(this.frames).forEach(([key, iframe]) => {
      if (!iframe) return;
      if (iframe.getAttribute('src')) {
        this.hydrateFrame(key);
      }
    });
  }

  initControls() {
    if (this.playBtn) {
      this.playBtn.addEventListener('click', () => this.togglePlay());
    }
    if (this.prevBtn) {
      this.prevBtn.addEventListener('click', () => this.prevScene());
    }
    if (this.nextBtn) {
      this.nextBtn.addEventListener('click', () => this.nextScene());
    }

    if (this.btnFormatHorizontal) {
      this.btnFormatHorizontal.addEventListener('click', () => this.initFormat('horizontal'));
    }
    if (this.btnFormatVertical) {
      this.btnFormatVertical.addEventListener('click', () => this.initFormat('vertical'));
    }

    const replayBtn = document.getElementById('btn-replay-showcase');
    if (replayBtn) {
      replayBtn.addEventListener('click', () => {
        this.seekTo(0);
        if (!this.isPlaying) this.togglePlay();
      });
    }

    const toggleSound = () => {
      const active = this.soundscape.toggle();
      this.updateSoundUI(active);
    };

    if (this.headerSoundBtn) this.headerSoundBtn.addEventListener('click', toggleSound);
    if (this.hudSoundBtn) this.hudSoundBtn.addEventListener('click', toggleSound);

    // Language chips in Scene 05
    const setupChip = (id, lang) => {
      const btn = document.getElementById(id);
      if (btn) {
        btn.addEventListener('click', () => {
          this.setLanguage(lang);
        });
      }
    };
    setupChip('chip-ca', 'ca');
    setupChip('chip-es', 'es');
    setupChip('chip-en', 'en');

    // Keyboard Shortcuts
    window.addEventListener('keydown', (e) => {
      if (e.target && /input|textarea|select/i.test(e.target.tagName)) return;
      if (e.code === 'Space') {
        e.preventDefault();
        this.togglePlay();
      } else if (e.code === 'ArrowRight') {
        e.preventDefault();
        this.nextScene();
      } else if (e.code === 'ArrowLeft') {
        e.preventDefault();
        this.prevScene();
      } else if (e.code === 'KeyM') {
        e.preventDefault();
        toggleSound();
      } else if (e.code === 'KeyH') {
        e.preventDefault();
        this.toggleHud();
      }
    });
  }

  toggleHud() {
    if (this.hud) {
      this.hud.classList.toggle('is-hidden');
    }
  }

  initTouchSwipe() {
    if (!this.stage) return;
    let startX = 0;
    let startY = 0;
    this.stage.addEventListener(
      'touchstart',
      (e) => {
        const t = e.touches && e.touches[0];
        if (!t) return;
        startX = t.clientX;
        startY = t.clientY;
      },
      { passive: true }
    );
    this.stage.addEventListener(
      'touchend',
      (e) => {
        const t = e.changedTouches && e.changedTouches[0];
        if (!t) return;
        const dx = t.clientX - startX;
        const dy = t.clientY - startY;
        if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.4) {
          if (dx < 0) this.nextScene();
          else this.prevScene();
        }
      },
      { passive: true }
    );
  }

  updateSoundUI(isActive) {
    [this.headerSoundBtn, this.hudSoundBtn].forEach((btn) => {
      if (!btn) return;
      btn.classList.toggle('is-active', isActive);
      const onIcon = btn.querySelector('.sound-icon-on');
      const offIcon = btn.querySelector('.sound-icon-off');
      if (onIcon) onIcon.classList.toggle('hidden', !isActive);
      if (offIcon) offIcon.classList.toggle('hidden', isActive);
    });
    if (this.soundBtnText) {
      this.soundBtnText.textContent = isActive ? 'Sonido ON' : 'Sonido OFF';
    }
  }

  togglePlay() {
    this.isPlaying = !this.isPlaying;
    this.syncPlayIcon();
    if (this.isPlaying && this.currentTimeMs >= this.totalDurationMs - 50) {
      this.seekTo(0);
    }
  }

  syncPlayIcon() {
    const playIcon = this.playBtn ? this.playBtn.querySelector('.play-icon') : null;
    const pauseIcon = this.playBtn ? this.playBtn.querySelector('.pause-icon') : null;
    if (playIcon && pauseIcon) {
      playIcon.classList.toggle('hidden', this.isPlaying);
      pauseIcon.classList.toggle('hidden', !this.isPlaying);
    }
  }

  getActiveSceneIndex(ms) {
    const list = this.scenes;
    for (let i = 0; i < list.length; i++) {
      if (ms < list[i].end || i === list.length - 1) {
        return i;
      }
    }
    return 0;
  }

  jumpToScene(idx) {
    const list = this.scenes;
    const clampedIdx = clamp(idx, 0, list.length - 1);
    this.seekTo(list[clampedIdx].start + 1);
    this.soundscape.triggerTransition();
  }

  prevScene() {
    const idx = this.getActiveSceneIndex(this.currentTimeMs);
    const list = this.scenes;
    this.jumpToScene(idx > 0 ? idx - 1 : list.length - 1);
  }

  nextScene() {
    const idx = this.getActiveSceneIndex(this.currentTimeMs);
    const list = this.scenes;
    this.jumpToScene((idx + 1) % list.length);
  }

  startLoop() {
    document.addEventListener('visibilitychange', () => {
      this.lastRafTs = null;
    });
    const frame = (now) => {
      if (document.hidden) {
        this.lastRafTs = null;
      } else {
        if (this.lastRafTs === null) this.lastRafTs = now;
        const dt = Math.min(100, now - this.lastRafTs);
        this.lastRafTs = now;

        if (this.isPlaying) {
          this.tick(dt);
        }
      }
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  }

  tick(deltaMs) {
    const nextMs = this.currentTimeMs + deltaMs;
    const maxDur = this.totalDurationMs;
    if (nextMs >= maxDur) {
      this.seekTo(maxDur);
      if (this.isPlaying) {
        this.isPlaying = false;
        this.syncPlayIcon();
      }
      return;
    }
    this.seekTo(nextMs);
  }

  /* ============================================================
     MASTER CONTINUOUS SEEK ENGINE (16:9 & 9:16)
     ============================================================ */
  seekTo(ms) {
    const maxDur = this.totalDurationMs;
    const t = clamp(ms, 0, maxDur);
    this.currentTimeMs = t;

    const list = this.scenes;
    const primaryIdx = this.getActiveSceneIndex(t);
    const primaryScene = list[primaryIdx];
    const localMs = t - primaryScene.start;
    const duration = primaryScene.end - primaryScene.start;
    const progress = clamp(localMs / duration, 0, 1);

    // 1. Organic Gimbal Drift (desktop only)
    if (this.format === 'horizontal' && this.gimbalRig && window.innerWidth > 768) {
      const driftX = Math.sin(t * 0.0008) * 3.5;
      const driftY = Math.cos(t * 0.0007) * 2.5;
      this.gimbalRig.style.transform = `translate3d(${driftX.toFixed(2)}px, ${driftY.toFixed(2)}px, 0)`;
    }

    // 2. Volumetric Glow Tracking
    if (this.glowEl) {
      this.glowEl.style.setProperty('--glow-x', `${(primaryScene.glowX + Math.sin(t * 0.0005) * 3).toFixed(2)}%`);
      this.glowEl.style.setProperty('--glow-y', `${(primaryScene.glowY + Math.cos(t * 0.0004) * 2).toFixed(2)}%`);
    }

    // 3. Lazy Iframe Hydration + Audio Chord Synchronization
    this.ensureActiveIframes(primaryIdx);
    if (this.lastSceneId !== primaryScene.id) {
      this.lastSceneId = primaryScene.id;
      this.soundscape.playChord(primaryIdx);
      if (this.editorialLabel) {
        this.editorialLabel.textContent = primaryScene.editorialTitle;
      }
    }

    // 4. Overlays & Scene Transitions
    this.resetOverlays();

    if (this.format === 'horizontal') {
      this.evaluateHorizontalScenes(t, primaryIdx, localMs, duration);
    } else {
      this.evaluateVerticalScenes(t, primaryIdx, localMs, duration);
    }

    // 5. Top Bar Progress & Segments Fill
    if (this.editorialFill) {
      this.editorialFill.style.transform = `scaleX(${progress.toFixed(4)})`;
    }

    this.segments.forEach((seg, idx) => {
      seg.classList.toggle('is-active', idx === primaryIdx);
      seg.classList.toggle('is-complete', idx < primaryIdx);
      if (idx === primaryIdx) {
        seg.style.setProperty('--segment-progress', progress.toFixed(4));
      } else {
        seg.style.removeProperty('--segment-progress');
      }
    });

    if (this.timeDisplay) {
      const totalSec = Math.floor(t / 1000);
      const min = String(Math.floor(totalSec / 60)).padStart(2, '0');
      const sec = String(totalSec % 60).padStart(2, '0');
      const maxSec = Math.floor(maxDur / 1000);
      const maxMin = String(Math.floor(maxSec / 60)).padStart(2, '0');
      const maxS = String(maxSec % 60).padStart(2, '0');
      this.timeDisplay.textContent = `${min}:${sec} / ${maxMin}:${maxS}`;
    }

    // 6. Particles Canvas
    this.renderParticles(t);
  }

  resetOverlays() {
    if (this.opticalVignette) this.opticalVignette.style.opacity = '0';
    if (this.flashWave) this.flashWave.style.opacity = '0';
    if (this.curtainLeft) this.curtainLeft.style.opacity = '0';
    if (this.curtainRight) this.curtainRight.style.opacity = '0';
  }

  evaluateHorizontalScenes(t, primaryIdx, localMs, duration) {
    const scenes = SCENES_HORIZONTAL;
    const maxDur = 65000;

    scenes.forEach((s, idx) => {
      const el = document.getElementById(`scene-${idx + 1}`);
      if (!el) return;

      const enterStart = idx === 0 ? 0 : s.start - HALF_OVERLAP_MS;
      const enterEnd = idx === 0 ? 0 : s.start + HALF_OVERLAP_MS;
      const exitStart = idx === scenes.length - 1 ? maxDur : s.end - HALF_OVERLAP_MS;
      const exitEnd = idx === scenes.length - 1 ? maxDur : s.end + HALF_OVERLAP_MS;

      const isVisible =
        (idx === 0 && t <= exitEnd) ||
        (idx === scenes.length - 1 && t >= enterStart) ||
        (t >= enterStart && t <= exitEnd);

      if (!isVisible) {
        el.classList.remove('is-active', 'is-outgoing');
        el.style.opacity = '0';
        el.style.transform = '';
        el.style.filter = '';
        el.style.clipPath = '';
        return;
      }

      const enterU = idx === 0 ? 1 : normRange(t, enterStart, enterEnd);
      const exitU = idx === scenes.length - 1 ? 0 : normRange(t, exitStart, exitEnd);
      const isOutgoing = exitU > 0 && idx < scenes.length - 1;

      el.classList.toggle('is-active', !isOutgoing);
      el.classList.toggle('is-outgoing', isOutgoing);

      this.applyHorizontalTransitions(el, idx, enterU, exitU);
      this.runHorizontalChoreography(idx, t - s.start, s.end - s.start, t, idx === primaryIdx);
    });
  }

  evaluateVerticalScenes(t, primaryIdx, localMs, duration) {
    const scenes = SCENES_VERTICAL;
    const maxDur = 32000;

    scenes.forEach((s, idx) => {
      const el = document.getElementById(`scene-v${idx + 1}`);
      if (!el) return;

      const enterStart = idx === 0 ? 0 : s.start - 450;
      const enterEnd = idx === 0 ? 0 : s.start + 450;
      const exitStart = idx === scenes.length - 1 ? maxDur : s.end - 450;
      const exitEnd = idx === scenes.length - 1 ? maxDur : s.end + 450;

      const isVisible =
        (idx === 0 && t <= exitEnd) ||
        (idx === scenes.length - 1 && t >= enterStart) ||
        (t >= enterStart && t <= exitEnd);

      if (!isVisible) {
        el.classList.remove('is-active', 'is-outgoing');
        el.style.opacity = '0';
        el.style.transform = '';
        return;
      }

      const enterU = idx === 0 ? 1 : normRange(t, enterStart, enterEnd);
      const exitU = idx === scenes.length - 1 ? 0 : normRange(t, exitStart, exitEnd);
      const isOutgoing = exitU > 0 && idx < scenes.length - 1;

      el.classList.toggle('is-active', !isOutgoing);
      el.classList.toggle('is-outgoing', isOutgoing);

      let opacity = 1;
      let transform = 'translate3d(0, 0, 0)';

      if (enterU < 1) {
        const e = easeAppleOut(enterU);
        opacity = clamp(enterU * 1.5);
        transform = `translate3d(0, ${lerp(40, 0, e).toFixed(1)}px, 0) scale(${lerp(0.96, 1, e).toFixed(4)})`;
      }
      if (exitU > 0) {
        const e = easeInOutCubic(exitU);
        opacity = 1 - e;
        transform = `translate3d(0, ${lerp(0, -40, e).toFixed(1)}px, 0) scale(${lerp(1, 0.96, e).toFixed(4)})`;
      }

      el.style.opacity = clamp(opacity).toFixed(3);
      el.style.transform = transform;

      this.runVerticalChoreography(idx, t - s.start, s.end - s.start, t, idx === primaryIdx);
    });
  }

  applyHorizontalTransitions(el, idx, enterU, exitU) {
    let opacity = 1;
    let transform = 'translate3d(0, 0, 0) scale(1)';
    let filter = 'none';
    let clipPath = 'none';

    if (enterU < 1) {
      const e = easeAppleOut(enterU);
      if (idx === 1) {
        const y = lerp(160, 0, e);
        const s = lerp(0.92, 1, e);
        opacity = clamp(enterU * 1.4);
        transform = `translate3d(0, ${y.toFixed(1)}px, 0) scale(${s.toFixed(4)})`;
      } else if (idx === 2) {
        const leftPct = (1 - e) * 100;
        const x = lerp(90, 0, e);
        opacity = clamp(enterU * 1.5);
        transform = `translate3d(${x.toFixed(1)}px, 0, 0)`;
        clipPath = `inset(0 0 0 ${leftPct.toFixed(2)}%)`;
      } else if (idx === 3) {
        const s = lerp(0.9, 1, e);
        opacity = clamp(enterU * 1.4);
        transform = `scale(${s.toFixed(4)})`;
        if (this.opticalVignette) {
          this.opticalVignette.style.opacity = (Math.sin(enterU * Math.PI) * 0.85).toFixed(3);
        }
      } else if (idx === 4) {
        opacity = clamp(enterU * 1.4);
        transform = `translate3d(${lerp(30, 0, e).toFixed(1)}px, 0, 0)`;
        if (this.flashWave) {
          const waveX = lerp(-120, 120, enterU);
          this.flashWave.style.opacity = (Math.sin(enterU * Math.PI) * 0.85).toFixed(3);
          this.flashWave.style.transform = `translate3d(${waveX.toFixed(1)}%, 0, 0)`;
        }
      } else if (idx === 5) {
        opacity = clamp(enterU * 1.5);
        const iphone = document.getElementById('iphone-16-frame');
        if (iphone) {
          const b = easeDampedBounce(enterU);
          iphone.style.transform = `translate3d(${lerp(240, 0, b).toFixed(1)}px, 0, 0)`;
        }
      } else if (idx === 6) {
        opacity = clamp(enterU * 1.35);
        transform = `scale(${lerp(1.03, 1, e).toFixed(4)})`;
      } else if (idx === 7) {
        const rPct = lerp(8, 120, easeInOutCubic(enterU));
        opacity = clamp(enterU * 1.4);
        clipPath = `circle(${rPct.toFixed(1)}% at 50% 50%)`;
      }
    }

    if (exitU > 0) {
      const e = easeInOutCubic(exitU);
      if (idx === 0) {
        const z = lerp(0, -180, e);
        const b = lerp(0, 8, e);
        opacity = 1 - e;
        transform = `translate3d(0, 0, ${z.toFixed(1)}px) scale(${lerp(1, 0.93, e).toFixed(4)})`;
        filter = `blur(${b.toFixed(2)}px)`;
      } else if (idx === 1) {
        const rotY = lerp(0, 5.5, e);
        opacity = 1 - e;
        transform = `translate3d(${lerp(0, -140, e).toFixed(1)}px, 0, 0) rotateY(${rotY.toFixed(2)}deg)`;
      } else if (idx === 2) {
        opacity = 1 - e;
        transform = `scale(${lerp(1, 1.08, e).toFixed(4)})`;
        filter = `blur(${lerp(0, 5, e).toFixed(2)}px)`;
      } else if (idx === 3) {
        opacity = 1 - e;
        transform = `translate3d(${lerp(0, -50, e).toFixed(1)}px, 0, 0)`;
      } else if (idx === 4) {
        opacity = 1 - e;
        transform = `scale(${lerp(1, 0.95, e).toFixed(4)})`;
      } else if (idx === 5) {
        opacity = 1 - e;
        transform = `scale(${lerp(1, 0.88, e).toFixed(4)})`;
      } else if (idx === 6) {
        const rPct = lerp(120, 0, e);
        opacity = 1 - e * 0.7;
        clipPath = `circle(${rPct.toFixed(1)}% at 50% 50%)`;
      }
    }

    el.style.opacity = clamp(opacity).toFixed(3);
    el.style.transform = transform;
    el.style.filter = filter;
    el.style.clipPath = clipPath;
  }

  runHorizontalChoreography(sceneIdx, localMs, duration, totalMs, isPrimary) {
    const p = clamp(localMs / duration, 0, 1);

    switch (sceneIdx) {
      case 0: {
        const lines = document.querySelectorAll('.reveal-line-inner');
        lines.forEach((l, i) => {
          const t = easeAppleOut(normRange(localMs, 200 + i * 200, 1100 + i * 200));
          l.style.opacity = t.toFixed(3);
          l.style.transform = `translate3d(0, ${lerp(30, 0, t).toFixed(1)}px, 0)`;
        });
        if (isPrimary && window.innerWidth > 768) {
          this.setCursorState(window.innerWidth / 2, window.innerHeight / 2, 0, 0);
        }
        break;
      }

      case 1: {
        const df = this.frames.desktop;
        if (df && df.contentWindow) {
          const scrollWave = Math.sin(normRange(localMs, 1600, 8000) * Math.PI);
          try {
            df.contentWindow.scrollTo(0, Math.round(scrollWave * 680));
          } catch {
            // Ignore
          }
        }
        if (isPrimary && window.innerWidth > 768) {
          const cx = lerp(window.innerWidth * 0.52, window.innerWidth * 0.72, easeInOutCubic(p));
          const cy = lerp(window.innerHeight * 0.44, window.innerHeight * 0.52, Math.sin(p * Math.PI));
          const clickPulse = normRange(localMs, 2400, 2900);
          if (localMs >= 2400 && localMs <= 2450) {
            this.soundscape.triggerClick();
          }
          this.setCursorState(cx, cy, 1, clickPulse);
        }
        break;
      }

      case 2: {
        const step = localMs > 5200 ? 2 : localMs > 2400 ? 1 : 0;
        if (step !== this.lastCartaStep) {
          this.lastCartaStep = step;
          try {
            const doc = this.frames.carta && this.frames.carta.contentDocument;
            if (doc) {
              const tabs = doc.querySelectorAll('#carta-cat-nav button, .carta-cat-btn');
              if (tabs.length > step && tabs[step]) {
                tabs[step].click();
              }
            }
          } catch {
            // Ignore
          }
        }
        if (isPrimary && window.innerWidth > 768) {
          const cx = lerp(window.innerWidth * 0.62, window.innerWidth * 0.78, easeOutCubic(p));
          const cy = lerp(window.innerHeight * 0.38, window.innerHeight * 0.62, p);
          this.setCursorState(cx, cy, 1, 0);
        }
        break;
      }

      case 3: {
        const step = localMs > 7000 ? 3 : localMs > 4000 ? 2 : localMs > 1800 ? 1 : 0;
        if (step !== this.lastBookingStep) {
          this.lastBookingStep = step;
          try {
            const doc = this.frames.booking && this.frames.booking.contentDocument;
            if (doc) {
              const guestBtns = doc.querySelectorAll('.guest-counter-btn, [data-guest-count]');
              if (guestBtns.length > 0) {
                const target = guestBtns[Math.min(step, guestBtns.length - 1)];
                if (target) target.click();
              }
            }
          } catch {
            // Ignore
          }
        }
        const wa = document.getElementById('whatsapp-preview-card');
        if (wa) {
          const waEnter = easeDampedBounce(normRange(localMs, 4500, 5800));
          wa.style.opacity = normRange(localMs, 4500, 5200).toFixed(3);
          wa.style.transform = `translate3d(0, ${lerp(35, 0, waEnter).toFixed(1)}px, 0)`;
        }
        break;
      }

      case 4: {
        const lang = localMs > 4800 ? 'en' : localMs > 2400 ? 'es' : 'ca';
        if (lang !== this.lastI18nLang) {
          this.lastI18nLang = lang;
          this.setLanguage(lang);
        }
        break;
      }

      case 5: {
        this.renderEmblem3D(totalMs);
        break;
      }

      case 6: {
        const cells = document.querySelectorAll('.bento-cell');
        cells.forEach((cell, idx) => {
          const start = 400 + idx * 220;
          const u = easeAppleOut(normRange(localMs, start, start + 750));
          cell.style.opacity = u.toFixed(3);
          cell.style.transform = `translate3d(0, ${lerp(45, 0, u).toFixed(1)}px, 0)`;
        });
        break;
      }

      case 7: {
        const sheen = document.getElementById('closing-emblem-sheen');
        if (sheen) {
          const u = normRange(localMs, 1000, 3200);
          sheen.style.transform = `translate3d(${lerp(-120, 160, u).toFixed(1)}%, 0, 0)`;
        }
        break;
      }
    }
  }

  runVerticalChoreography(sceneIdx, localMs, duration, totalMs, isPrimary) {
    switch (sceneIdx) {
      case 0: { // Hook (0 - 4s)
        const frame = this.frames.vHome;
        if (frame && frame.contentWindow && localMs > 1500) {
          try {
            frame.contentWindow.scrollTo(0, Math.round(normRange(localMs, 1500, 3800) * 220));
          } catch {
            // Ignore
          }
        }
        break;
      }

      case 1: { // Carta & Platos Estrella (4 - 11s)
        const frame = this.frames.vCarta;
        if (frame && frame.contentWindow) {
          const scrollTarget = Math.round(normRange(localMs, 1200, 5500) * 480);
          try {
            frame.contentWindow.scrollTo(0, scrollTarget);
          } catch {
            // Ignore
          }
        }
        break;
      }

      case 2: { // Reservas 0% Comisiones (11 - 19s)
        const wa = document.getElementById('v-whatsapp-card');
        if (wa) {
          const u = easeDampedBounce(normRange(localMs, 2200, 3600));
          wa.style.opacity = normRange(localMs, 2200, 2800).toFixed(3);
          wa.style.transform = `translateX(-50%) translate3d(0, ${lerp(40, 0, u).toFixed(1)}px, 0)`;
        }
        break;
      }

      case 3: { // Multi-Idioma & 3D (19 - 26s)
        const lang = localMs > 4200 ? 'en' : localMs > 2000 ? 'es' : 'ca';
        if (lang !== this.lastI18nLang) {
          this.lastI18nLang = lang;
          try {
            const frame = this.frames.vI18n;
            if (frame && frame.contentDocument) {
              const langBtn = frame.contentDocument.querySelector(`[data-lang-code="${lang}"], [data-lang="${lang}"]`);
              if (langBtn) langBtn.click();
            }
          } catch {
            // Ignore
          }
        }
        break;
      }

      case 4: { // Cierre Comercial (26 - 32s)
        const pillars = document.querySelectorAll('.v-pillar');
        pillars.forEach((p, idx) => {
          const u = easeAppleOut(normRange(localMs, 400 + idx * 300, 1100 + idx * 300));
          p.style.opacity = u.toFixed(3);
          p.style.transform = `translate3d(0, ${lerp(25, 0, u).toFixed(1)}px, 0)`;
        });
        break;
      }
    }
  }

  setLanguage(lang) {
    ['chip-ca', 'chip-es', 'chip-en'].forEach((id) => {
      const el = document.getElementById(id);
      if (el) el.classList.remove('is-active');
    });
    const activeChip = document.getElementById(`chip-${lang}`);
    if (activeChip) activeChip.classList.add('is-active');

    try {
      const frame = this.frames.i18n;
      if (frame && frame.contentDocument) {
        const btn = frame.contentDocument.querySelector(`[data-lang-code="${lang}"], [data-lang="${lang}"]`);
        if (btn) btn.click();
      }
    } catch {
      // Ignore
    }
  }

  setCursorState(x, y, opacity, clickProgress) {
    if (!this.cursor) return;
    this.cursor.style.opacity = opacity.toFixed(3);
    this.cursor.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;

    if (this.cursorRipple && clickProgress > 0 && clickProgress < 1) {
      this.cursorRipple.style.opacity = (1 - clickProgress).toFixed(3);
      this.cursorRipple.style.transform = `scale(${lerp(1, 2.6, clickProgress).toFixed(3)})`;
    } else if (this.cursorRipple) {
      this.cursorRipple.style.opacity = '0';
    }
  }

  renderParticles(ms) {
    if (!this.particleCtx || !this.particleCanvas) return;
    const ctx = this.particleCtx;
    const w = this.particleCanvas.width;
    const h = this.particleCanvas.height;
    ctx.clearRect(0, 0, w, h);

    const sec = ms / 1000;
    this.particles.forEach((p) => {
      const px = ((p.baseX + p.speedX * sec) % 1 + 1) % 1 * w;
      const py = ((p.baseY + p.speedY * sec) % 1 + 1) % 1 * h;
      const pulse = Math.sin(sec * 1.5 + p.phase) * 0.35 + 0.65;
      const alpha = p.alpha * pulse;

      ctx.beginPath();
      ctx.arc(px, py, p.radius, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(212, 175, 55, ${alpha.toFixed(3)})`;
      ctx.fill();
    });
  }

  renderEmblem3D(totalMs) {
    if (!this.ctx3d || !this.canvas3d) return;
    if (this.canvas3d.width === 0 || this.canvas3d.height === 0) {
      const rect = this.canvas3d.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        this.canvas3d.width = Math.round(rect.width * window.devicePixelRatio);
        this.canvas3d.height = Math.round(rect.height * window.devicePixelRatio);
      } else {
        return;
      }
    }
    const ctx = this.ctx3d;
    const w = this.canvas3d.width;
    const h = this.canvas3d.height;
    ctx.clearRect(0, 0, w, h);

    const cx = w / 2;
    const cy = h / 2;
    const sec = totalMs / 1000;
    const scaleFactor = Math.min(w, h) / 400;

    const rotY = sec * 0.75;
    const rotX = 0.48 + Math.sin(sec * 0.6) * 0.18;
    const R = 110 * scaleFactor;

    const rawVerts = [
      [0, -1.28, 0],
      [1, 0, 0],
      [0, 0, 1],
      [-1, 0, 0],
      [0, 0, -1],
      [0, 1.28, 0],
    ];

    const projVerts = rawVerts.map(([x, y, z]) => {
      const x1 = x * Math.cos(rotY) - z * Math.sin(rotY);
      const z1 = x * Math.sin(rotY) + z * Math.cos(rotY);
      const y2 = y * Math.cos(rotX) - z1 * Math.sin(rotX);
      const z2 = y * Math.sin(rotX) + z1 * Math.cos(rotX);
      const fov = 4.5;
      const s = fov / (fov + z2);
      return {
        x: cx + x1 * R * s,
        y: cy + y2 * R * s,
        z: z2,
      };
    });

    const faces = [
      [0, 1, 2], [0, 2, 3], [0, 3, 4], [0, 4, 1],
      [5, 2, 1], [5, 3, 2], [5, 4, 3], [5, 1, 4]
    ];

    const sorted = faces
      .map((f) => {
        const avgZ = (projVerts[f[0]].z + projVerts[f[1]].z + projVerts[f[2]].z) / 3;
        return { f, avgZ };
      })
      .sort((a, b) => b.avgZ - a.avgZ);

    for (const { f, avgZ } of sorted) {
      const p0 = projVerts[f[0]];
      const p1 = projVerts[f[1]];
      const p2 = projVerts[f[2]];
      const shade = clamp(0.55 - avgZ * 0.35, 0.22, 0.95);

      ctx.beginPath();
      ctx.moveTo(p0.x, p0.y);
      ctx.lineTo(p1.x, p1.y);
      ctx.lineTo(p2.x, p2.y);
      ctx.closePath();

      ctx.fillStyle = `rgba(212, 175, 55, ${(shade * 0.42).toFixed(3)})`;
      ctx.fill();
      ctx.strokeStyle = `rgba(247, 226, 156, ${(0.35 + shade * 0.55).toFixed(3)})`;
      ctx.lineWidth = 1.6;
      ctx.stroke();
    }
  }
}

document.addEventListener('DOMContentLoaded', () => {
  new ShowcaseEngine();
});
