/* Can Trencadís — Instagram Interactive Canva-Style Layer Studio (/admin/instagram/) */
import { initAdminShell, showAdminToast } from '../../src/adminShell.js';
import { mountAdminAuthBar } from '../../src/adminAuth.js';
import { getAdminLang, tAdmin } from '../../src/adminI18n.js';

const PROJECTS_STORAGE_KEY = 'ct_ig_canva_projects';
const LEGACY_TEMPLATES_KEY = 'ct_ig_saved_templates';
const LEGACY_PRESET_KEY = 'ct_ig_custom_preset';
const ISOTIPO_SRC = '/isotipo.webp';
const LOGOTIPO_SRC = '/logotipo.webp';
const MAX_HISTORY = 45;
const SNAP_THRESHOLD = 14;
const HANDLE_HIT_RADIUS = 36;

const FORMATS = {
  story: {
    width: 1080,
    height: 1920,
    filename: 'Can-Trencadis-Story-9x16.png',
    badgeKey: 'ig.previewBadgeStory',
  },
  post: {
    width: 1080,
    height: 1350,
    filename: 'Can-Trencadis-Post-4x5.png',
    badgeKey: 'ig.previewBadgePost',
  },
  square: {
    width: 1080,
    height: 1080,
    filename: 'Can-Trencadis-Square-1x1.png',
    badgeKey: 'ig.previewBadgeSquare',
  },
};

const PHOTO_GALLERY = [
  '/assets/aistudio/vertical-Splash-screen_8274c543.webp',
  '/assets/img/hero.webp',
  '/assets/img/cocina.webp',
  '/assets/img/espai/sala.webp',
  '/assets/img/espai/sobretaula.webp',
  '/assets/img/plato-estrella.webp',
];

const SOLID_PRESETS = {
  emerald: '#0d1912',
  carbon: '#050706',
  stone: '#f7f2e9',
  terracotta: '#963d22',
};

const FONT_CHOICES = {
  fraunces: '"Fraunces", "Playfair Display", Georgia, serif',
  playfair: '"Playfair Display", Georgia, serif',
  jakarta: '"Plus Jakarta Sans", system-ui, sans-serif',
};

const TEMPLATES = {
  official: {
    defaultPhoto: '/assets/aistudio/vertical-Splash-screen_8274c543.webp',
    defaultBgKind: 'photo',
    defaultSolid: 'emerald',
    defaultSticker: 'none',
    defaultShelfCols: 3,
    ca: {
      kicker: 'COMUNICAT OFICIAL',
      headline: 'Can Trencadís · Poblenou',
      subtitle: 'Informació important per als nostres convidats',
      body: 'A **Can Trencadís** cuidem cada detall de l’experiència gastronòmica des de l’origen del producte fins a la taula.\n\nPresentem la **nova carta de temporada** amb peix de llotja, arrossos a la brasa d’alzina i vins de proximitat.',
      col1Label: 'DIES',
      col1Val: 'Dimarts – Diumenge',
      col2Label: 'MIGDIA',
      col2Val: '13:00 – 16:00',
      col3Label: 'NIT',
      col3Val: '20:00 – 23:30',
      footer: 'Tel. **934 50 89 78** · @cantrencadis\nRambla del Poblenou, 88 · Barcelona',
    },
    es: {
      kicker: 'COMUNICADO OFICIAL',
      headline: 'Can Trencadís · Poblenou',
      subtitle: 'Información importante para nuestros comensales',
      body: 'En **Can Trencadís** cuidamos cada detalle de la mesa, desde el producto fresco de lonja hasta el servicio en sala.\n\nPresentamos la **nueva carta de temporada** con arroces a la brasa de encina, carnes selectas y vinos mediterráneos.',
      col1Label: 'DÍAS',
      col1Val: 'Martes – Domingo',
      col2Label: 'MEDIODÍA',
      col2Val: '13:00 – 16:00',
      col3Label: 'NOCHE',
      col3Val: '20:00 – 23:30',
      footer: 'Tel. **934 50 89 78** · @cantrencadis\nRambla del Poblenou, 88 · Barcelona',
    },
    en: {
      kicker: 'OFFICIAL NOTICE',
      headline: 'Can Trencadís · Poblenou',
      subtitle: 'Important update for our guests in Barcelona',
      body: 'At **Can Trencadís** every detail matters, from daily coastal market sourcing to warm table hospitality.\n\nDiscover our **new seasonal menu** featuring oak-charcoal rice dishes, coastal fish and Catalan wines.',
      col1Label: 'DAYS',
      col1Val: 'Tuesday – Sunday',
      col2Label: 'LUNCH',
      col2Val: '13:00 – 16:00',
      col3Label: 'DINNER',
      col3Val: '20:00 – 23:30',
      footer: 'Tel. **+34 934 50 89 78** · @cantrencadis\nRambla del Poblenou, 88 · Barcelona',
    },
  },
  schedule: {
    defaultPhoto: '/assets/img/hero.webp',
    defaultBgKind: 'photo',
    defaultSolid: 'emerald',
    defaultSticker: 'clock',
    defaultShelfCols: 3,
    ca: {
      kicker: 'HORARI HABITUAL',
      headline: 'Horari de temporada',
      subtitle: 'La nostra sala i les brases al cor del Poblenou',
      body: 'Obrim de **dimarts a diumenge** per compartir cuina catalana de mercat i brases d’alzina sense presses.\n\nDilluns tancat per descans setmanal de l’equip de sala i cuina.',
      col1Label: 'OBRIM',
      col1Val: 'Dimarts – Diumenge',
      col2Label: 'MIGDIA',
      col2Val: '13:00 – 16:00',
      col3Label: 'NIT',
      col3Val: '20:00 – 23:30',
      footer: 'Reserves: **934 50 89 78** · @cantrencadis\nRambla del Poblenou, 88 · Barcelona',
    },
    es: {
      kicker: 'HORARIO HABITUAL',
      headline: 'Horario de temporada',
      subtitle: 'Nuestra sala y las brasas en el corazón de Poblenou',
      body: 'Abrimos de **martes a domingo** para compartir cocina catalana de mercado y brasas de encina sin prisas.\n\nLunes cerrado por descanso semanal del equipo de sala y cocina.',
      col1Label: 'DÍAS',
      col1Val: 'Martes – Domingo',
      col2Label: 'MEDIODÍA',
      col2Val: '13:00 – 16:00',
      col3Label: 'NOCHE',
      col3Val: '20:00 – 23:30',
      footer: 'Reservas: **934 50 89 78** · @cantrencadis\nRambla del Poblenou, 88 · Barcelona',
    },
    en: {
      kicker: 'OPENING HOURS',
      headline: 'Seasonal opening hours',
      subtitle: 'Dining room and live-fire kitchen in Poblenou',
      body: 'Open **Tuesday to Sunday** serving seasonal Catalan market cuisine and live oak-fire dishes.\n\nClosed Mondays for weekly kitchen and dining-room rest.',
      col1Label: 'DAYS',
      col1Val: 'Tuesday – Sunday',
      col2Label: 'LUNCH',
      col2Val: '13:00 – 16:00',
      col3Label: 'DINNER',
      col3Val: '20:00 – 23:30',
      footer: 'Bookings: **+34 934 50 89 78** · @cantrencadis\nRambla del Poblenou, 88 · Barcelona',
    },
  },
  holiday: {
    defaultPhoto: '/assets/img/espai/sala.webp',
    defaultBgKind: 'photo',
    defaultSolid: 'emerald',
    defaultSticker: 'calendar',
    defaultShelfCols: 2,
    ca: {
      kicker: 'SERVEI EN FESTIU',
      headline: 'Obrim aquest festiu',
      subtitle: 'Migdia i nit a la Rambla del Poblenou',
      body: 'Aquest **festiu** encenem les brases en el nostre horari habitual per celebrar-ho al voltant de la taula.\n\nRecomanem reservar amb antelació trucant al **934 50 89 78**.',
      col1Label: 'SERVEI DE MIGDIA',
      col1Val: '13:00 – 16:00',
      col2Label: 'SERVEI DE NIT',
      col2Val: '20:00 – 23:30',
      col3Label: 'RESERVES',
      col3Val: '934 50 89 78',
      footer: 'Tel. **934 50 89 78** · cantrencadis.com\nRambla del Poblenou, 88 · Barcelona',
    },
    es: {
      kicker: 'SERVICIO EN FESTIVO',
      headline: 'Abrimos este festivo',
      subtitle: 'Mediodía y noche en la Rambla del Poblenou',
      body: 'Este **día festivo** encendemos nuestras brasas en horario habitual para celebrar alrededor de la mesa.\n\nRecomendamos reservar con antelación llamando al **934 50 89 78**.',
      col1Label: 'SERVICIO MEDIODÍA',
      col1Val: '13:00 – 16:00',
      col2Label: 'SERVICIO NOCHE',
      col2Val: '20:00 – 23:30',
      col3Label: 'RESERVAS',
      col3Val: '934 50 89 78',
      footer: 'Tel. **934 50 89 78** · cantrencadis.com\nRambla del Poblenou, 88 · Barcelona',
    },
    en: {
      kicker: 'BANK HOLIDAY SERVICE',
      headline: 'Open this bank holiday',
      subtitle: 'Lunch and dinner on Rambla del Poblenou',
      body: 'This **bank holiday** our live-fire kitchen and dining room are open for both services.\n\nReserve your table in advance by calling **+34 934 50 89 78**.',
      col1Label: 'LUNCH SERVICE',
      col1Val: '13:00 – 16:00',
      col2Label: 'DINNER SERVICE',
      col2Val: '20:00 – 23:30',
      col3Label: 'RESERVATIONS',
      col3Val: '+34 934 50 89 78',
      footer: 'Tel. **+34 934 50 89 78** · cantrencadis.com\nRambla del Poblenou, 88 · Barcelona',
    },
  },
  closure: {
    defaultPhoto: '/assets/img/espai/sobretaula.webp',
    defaultBgKind: 'solid',
    defaultSolid: 'stone',
    defaultSticker: 'calendar',
    defaultShelfCols: 2,
    ca: {
      kicker: 'AVÍS DE TANCAMENT',
      headline: 'Tancat per descans',
      subtitle: 'Pausa programada del nostre equip',
      body: 'Informem els nostres convidats que romandrem **tancats per descans** durant aquesta jornada.\n\nTornarem a obrir les portes **demà a les 13:00 h** amb producte fresc de mercat.',
      col1Label: 'ESTAT AVUI',
      col1Val: 'Tancat per descans',
      col2Label: 'REOBERTURA',
      col2Val: 'Demà · 13:00 – 16:00',
      col3Label: 'RESERVES',
      col3Val: '934 50 89 78',
      footer: 'Reserves: **934 50 89 78** · @cantrencadis\nRambla del Poblenou, 88 · Barcelona',
    },
    es: {
      kicker: 'AVISO DE CIERRE',
      headline: 'Cerrado por descanso',
      subtitle: 'Pausa programada de nuestro equipo',
      body: 'Informamos a nuestros comensales de que permaneceremos **cerrados por descanso** durante esta jornada.\n\nVolveremos a abrir nuestras puertas **mañana a las 13:00 h** con producto fresco de mercado.',
      col1Label: 'ESTADO HOY',
      col1Val: 'Cerrado por descanso',
      col2Label: 'REAPERTURA',
      col2Val: 'Mañana · 13:00 – 16:00',
      col3Label: 'RESERVAS',
      col3Val: '934 50 89 78',
      footer: 'Reservas: **934 50 89 78** · @cantrencadis\nRambla del Poblenou, 88 · Barcelona',
    },
    en: {
      kicker: 'CLOSING NOTICE',
      headline: 'Closed for staff rest',
      subtitle: 'Scheduled pause for our hospitality team',
      body: 'Please note that Can Trencadís will remain **closed for rest** today.\n\nWe look forward to welcoming you back **tomorrow from 13:00** with fresh daily produce.',
      col1Label: 'TODAY',
      col1Val: 'Closed for rest',
      col2Label: 'REOPENING',
      col2Val: 'Tomorrow · 13:00 – 16:00',
      col3Label: 'RESERVATIONS',
      col3Val: '+34 934 50 89 78',
      footer: 'Bookings: **+34 934 50 89 78** · @cantrencadis\nRambla del Poblenou, 88 · Barcelona',
    },
  },
  availability: {
    defaultPhoto: '/assets/img/cocina.webp',
    defaultBgKind: 'photo',
    defaultSolid: 'emerald',
    defaultSticker: 'phone',
    defaultShelfCols: 1,
    ca: {
      kicker: 'AVÍS DE SALA',
      headline: 'Últimes taules disponibles',
      subtitle: 'Aquest cap de setmana a la nostra sala',
      body: 'Encara disposem de **taules per a aquest vespre** i per als serveis de migdia de dissabte i diumenge.\n\nReserva ara mateix trucant al **934 50 89 78** per confirmar taula a l’instant.',
      col1Label: 'RESERVA DIRECTA',
      col1Val: 'Tel. 934 50 89 78 · cantrencadis.com',
      col2Label: 'MIGDIA',
      col2Val: '13:00 – 16:00',
      col3Label: 'NIT',
      col3Val: '20:00 – 23:30',
      footer: 'Rambla del Poblenou, 88 · Barcelona\n@cantrencadis · cantrencadis.com',
    },
    es: {
      kicker: 'AVISO DE SALA',
      headline: 'Últimas mesas disponibles',
      subtitle: 'Este fin de semana en nuestra sala',
      body: 'Aún contamos con **mesas disponibles para esta noche** y para el servicio de mediodía del fin de semana.\n\nReserva ahora llamando al **934 50 89 78** para confirmar tu mesa al instante.',
      col1Label: 'RESERVA DIRECTA',
      col1Val: 'Tel. 934 50 89 78 · cantrencadis.com',
      col2Label: 'MEDIODÍA',
      col2Val: '13:00 – 16:00',
      col3Label: 'NOCHE',
      col3Val: '20:00 – 23:30',
      footer: 'Rambla del Poblenou, 88 · Barcelona\n@cantrencadis · cantrencadis.com',
    },
    en: {
      kicker: 'DINING ROOM UPDATE',
      headline: 'Last tables available',
      subtitle: 'This weekend at Can Trencadís',
      body: 'A few **tables remain available tonight** as well as for weekend lunch service.\n\nCall **+34 934 50 89 78** directly for immediate table confirmation.',
      col1Label: 'DIRECT BOOKING',
      col1Val: 'Tel. +34 934 50 89 78 · cantrencadis.com',
      col2Label: 'LUNCH',
      col2Val: '13:00 – 16:00',
      col3Label: 'DINNER',
      col3Val: '20:00 – 23:30',
      footer: 'Rambla del Poblenou, 88 · Barcelona\n@cantrencadis · cantrencadis.com',
    },
  },
  blank: {
    defaultPhoto: '/assets/img/espai/sala.webp',
    defaultBgKind: 'solid',
    defaultSolid: 'emerald',
    defaultSticker: 'none',
    defaultShelfCols: 3,
    ca: {
      kicker: '',
      headline: 'Nou comunicat',
      subtitle: '',
      body: '',
      col1Label: '',
      col1Val: '',
      col2Label: '',
      col2Val: '',
      col3Label: '',
      col3Val: '',
      footer: '',
    },
    es: {
      kicker: '',
      headline: 'Nuevo comunicado',
      subtitle: '',
      body: '',
      col1Label: '',
      col1Val: '',
      col2Label: '',
      col2Val: '',
      col3Label: '',
      col3Val: '',
      footer: '',
    },
    en: {
      kicker: '',
      headline: 'New announcement',
      subtitle: '',
      body: '',
      col1Label: '',
      col1Val: '',
      col2Label: '',
      col2Val: '',
      col3Label: '',
      col3Val: '',
      footer: '',
    },
  },
};

function makeId(prefix = 'layer') {
  return `${prefix}-${Math.random().toString(36).slice(2, 8)}-${Date.now().toString(36).slice(-4)}`;
}

function clamp(n, min, max) {
  return Math.max(min, Math.min(max, n));
}

function deepClone(obj) {
  return JSON.parse(JSON.stringify(obj));
}

function normalizeHex(hex, fallback = '#0d1912') {
  const s = String(hex || '').trim();
  if (/^#[0-9a-f]{6}$/i.test(s)) return s.toLowerCase();
  if (/^#[0-9a-f]{3}$/i.test(s)) {
    return `#${s[1]}${s[1]}${s[2]}${s[2]}${s[3]}${s[3]}`.toLowerCase();
  }
  return fallback.toLowerCase();
}

function hexToRgb(hex) {
  const h = normalizeHex(hex, '#0d1912');
  return {
    r: parseInt(h.slice(1, 3), 16),
    g: parseInt(h.slice(3, 5), 16),
    b: parseInt(h.slice(5, 7), 16),
  };
}

function shiftHex(hex, delta) {
  const { r, g, b } = hexToRgb(hex);
  const c = (n) => clamp(Math.round(n), 0, 255).toString(16).padStart(2, '0');
  return `#${c(r + delta)}${c(g + delta)}${c(b + delta)}`;
}

function getRelativeLuminance(hex) {
  const { r, g, b } = hexToRgb(hex);
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255;
}

function rgbaFromHex(hex, alpha) {
  const { r, g, b } = hexToRgb(hex);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function buildPresetProject(templateId = 'official', copyLang = 'ca', format = 'story') {
  const tpl = TEMPLATES[templateId] || TEMPLATES.official;
  const copy = tpl[copyLang] || tpl.ca;
  const fmt = FORMATS[format] || FORMATS.story;
  const W = fmt.width;
  const H = fmt.height;
  const yScale = H / 1920;

  const isLightSolid = tpl.defaultBgKind === 'solid' && tpl.defaultSolid === 'stone';
  const headColor = isLightSolid ? '#0d1912' : '#e8c766';
  const kickerColor = isLightSolid ? '#963d22' : '#e8c766';
  const subColor = isLightSolid ? '#b38f24' : '#e8c766';
  const bodyColor = isLightSolid ? '#050706' : '#f7f2e9';
  const boldColor = isLightSolid ? '#963d22' : '#e8c766';
  const sigColor = isLightSolid ? '#0d1912' : '#e8c766';

  const scaleSize = (base, min) => Math.max(min, Math.round(base * (format === 'square' ? 0.8 : format === 'post' ? 0.88 : 1)));

  const layers = [];

  if (templateId === 'blank') {
    layers.push(
      {
        id: 'layer-logo',
        type: 'logo',
        name: 'Emblema Can Trencadís',
        visible: true,
        opacity: 100,
        x: W / 2,
        y: Math.round(280 * yScale),
        logoMode: 'isotipo',
        size: scaleSize(140, 88),
        sigText: 'Can Trencadís',
        halo: true,
        color: '#e8c766',
      },
      {
        id: 'layer-headline',
        type: 'text',
        name: 'Titular libre',
        visible: true,
        opacity: 100,
        x: W / 2,
        y: Math.round(H * 0.52),
        width: 860,
        text: copy.headline,
        fontId: 'fraunces',
        fontSize: scaleSize(70, 44),
        fontWeight: 700,
        lineHeight: 1.15,
        letterSpacing: 0,
        align: 'center',
        uppercase: false,
        ruleTop: false,
        color: '#e8c766',
        boldColor: '#ffffff',
      }
    );
  } else {
    layers.push({
      id: 'layer-logo',
      type: 'logo',
      name: 'Emblema Can Trencadís',
      visible: true,
      opacity: 100,
      x: W / 2,
      y: Math.round((tpl.defaultSticker !== 'none' ? 285 : 310) * yScale),
      logoMode: 'isotipo',
      size: scaleSize(148, 86),
      sigText: 'Can Trencadís',
      halo: true,
      color: sigColor,
    });

    if (tpl.defaultSticker && tpl.defaultSticker !== 'none') {
      layers.push({
        id: 'layer-sticker-main',
        type: 'sticker',
        name: 'Sticker dorado',
        visible: true,
        opacity: 100,
        x: W / 2,
        y: Math.round(430 * yScale),
        stickerId: tpl.defaultSticker,
        size: scaleSize(78, 54),
        color: isLightSolid ? '#b38f24' : '#e8c766',
        accentColor: '#963d22',
      });
    }

    if (copy.kicker) {
      layers.push({
        id: 'layer-kicker',
        type: 'text',
        name: 'Antetítulo',
        visible: true,
        opacity: 100,
        x: W / 2,
        y: Math.round((tpl.defaultSticker !== 'none' ? 520 : 455) * yScale),
        width: 820,
        text: copy.kicker,
        fontId: 'jakarta',
        fontSize: scaleSize(22, 17),
        fontWeight: 700,
        lineHeight: 1.25,
        letterSpacing: 6,
        align: 'center',
        uppercase: true,
        ruleTop: true,
        color: kickerColor,
        boldColor,
      });
    }

    layers.push({
      id: 'layer-headline',
      type: 'text',
      name: 'Titular principal',
      visible: true,
      opacity: 100,
      x: W / 2,
      y: Math.round((tpl.defaultSticker !== 'none' ? 610 : 550) * yScale),
      width: 860,
      text: copy.headline,
      fontId: 'fraunces',
      fontSize: scaleSize(68, 44),
      fontWeight: 700,
      lineHeight: 1.14,
      letterSpacing: 0,
      align: 'center',
      uppercase: false,
      ruleTop: false,
      color: headColor,
      boldColor: isLightSolid ? '#963d22' : '#ffffff',
    });

    if (copy.subtitle) {
      layers.push({
        id: 'layer-subtitle',
        type: 'text',
        name: 'Subtítulo',
        visible: true,
        opacity: 100,
        x: W / 2,
        y: Math.round((tpl.defaultSticker !== 'none' ? 720 : 665) * yScale),
        width: 840,
        text: copy.subtitle,
        fontId: 'jakarta',
        fontSize: scaleSize(30, 22),
        fontWeight: 600,
        lineHeight: 1.3,
        letterSpacing: 0,
        align: 'center',
        uppercase: false,
        ruleTop: false,
        color: subColor,
        boldColor,
      });
    }

    if (copy.body) {
      layers.push({
        id: 'layer-body',
        type: 'text',
        name: 'Cuerpo de texto',
        visible: true,
        opacity: 100,
        x: W / 2,
        y: Math.round((tpl.defaultSticker !== 'none' ? 965 : 920) * yScale),
        width: 840,
        text: copy.body,
        fontId: 'jakarta',
        fontSize: scaleSize(28, 21),
        fontWeight: 400,
        lineHeight: 1.48,
        letterSpacing: 0,
        align: 'center',
        uppercase: false,
        ruleTop: false,
        color: bodyColor,
        boldColor,
      });
    }

    layers.push({
      id: 'layer-shelf',
      type: 'shelf',
      name: 'Estantería horarios',
      visible: true,
      opacity: 100,
      x: W / 2,
      y: Math.round(1320 * yScale),
      width: 880,
      fontSize: scaleSize(25, 19),
      cols: tpl.defaultShelfCols || 3,
      style: 'hairline',
      col1Label: copy.col1Label,
      col1Val: copy.col1Val,
      col2Label: copy.col2Label,
      col2Val: copy.col2Val,
      col3Label: copy.col3Label,
      col3Val: copy.col3Val,
      color: bodyColor,
      accentColor: boldColor,
    });

    if (copy.footer) {
      layers.push({
        id: 'layer-footer',
        type: 'text',
        name: 'Firma y contacto',
        visible: true,
        opacity: 100,
        x: W / 2,
        y: Math.round(1615 * yScale),
        width: 820,
        text: copy.footer,
        fontId: 'jakarta',
        fontSize: scaleSize(24, 18),
        fontWeight: 500,
        lineHeight: 1.45,
        letterSpacing: 0,
        align: 'center',
        uppercase: false,
        ruleTop: true,
        color: bodyColor,
        boldColor,
      });
    }
  }

  return {
    version: 2,
    format,
    template: templateId,
    copyLang,
    previewZoom: 'fit',
    showSafeZones: false,
    bgKind: tpl.defaultBgKind,
    solidId: tpl.defaultSolid,
    bgColor: SOLID_PRESETS[tpl.defaultSolid] || SOLID_PRESETS.emerald,
    photoSrc: tpl.defaultPhoto,
    customPhotoSrc: '',
    overlayPct: 68,
    photoZoom: 100,
    photoOffsetX: 0,
    photoOffsetY: 0,
    vignette: true,
    frameMode: 'none',
    frameMargin: 44,
    selectedLayerId: layers.find((l) => l.id === 'layer-headline')?.id || layers[0]?.id || '',
    layers,
  };
}

let project = buildPresetProject('official', 'ca', 'story');
let selectedProjectId = '';
let renderToken = 0;

let history = [];
let historyIndex = -1;
let inputCommitTimer = null;

const imageCache = new Map();
const svgCache = new Map();
const lastLayerBoxes = new Map();
let dragState = null;
let activeSnapGuides = { x: null, y: null };

/* ----------------------------- Asset Helpers ------------------------------ */
function loadBitmap(src) {
  if (!src) return Promise.resolve(null);
  if (imageCache.has(src)) {
    const cached = imageCache.get(src);
    if (cached && cached.complete && cached.naturalWidth > 0) return Promise.resolve(cached);
  }
  return new Promise((resolve) => {
    const img = new Image();
    if (!src.startsWith('data:') && !src.startsWith('blob:')) {
      img.crossOrigin = 'anonymous';
    }
    img.onload = () => {
      if (img.naturalWidth > 0) imageCache.set(src, img);
      resolve(img.naturalWidth > 0 ? img : null);
    };
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function loadSvgBitmap(key, svgMarkup) {
  if (svgCache.has(key)) return Promise.resolve(svgCache.get(key));
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      svgCache.set(key, img);
      resolve(img);
    };
    img.onerror = () => resolve(null);
    img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svgMarkup.trim())}`;
  });
}

function preloadAssets() {
  [ISOTIPO_SRC, LOGOTIPO_SRC, ...PHOTO_GALLERY].forEach((src) => {
    loadBitmap(src);
  });
}

async function ensureFontsLoaded() {
  if (typeof document === 'undefined' || !document.fonts || typeof document.fonts.load !== 'function') return;
  try {
    await Promise.race([
      Promise.all([
        document.fonts.load('700 72px "Fraunces"'),
        document.fonts.load('400 32px "Plus Jakarta Sans"'),
        document.fonts.load('600 32px "Plus Jakarta Sans"'),
        document.fonts.load('700 32px "Plus Jakarta Sans"'),
        document.fonts.load('700 72px "Playfair Display"'),
        document.fonts.ready,
      ]),
      new Promise((resolve) => setTimeout(resolve, 1600)),
    ]);
  } catch (_) {}
}

function buildStickerSpec(stickerId, strokeColor, accentColor) {
  switch (stickerId) {
    case 'clock':
      return {
        ratio: 1,
        svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96" fill="none" stroke="${strokeColor}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="48" cy="48" r="36"/><circle cx="48" cy="48" r="29" stroke-opacity="0.36" stroke-width="1.2"/><line x1="48" y1="15" x2="48" y2="21"/><line x1="48" y1="75" x2="48" y2="81"/><line x1="15" y1="48" x2="21" y2="48"/><line x1="75" y1="48" x2="81" y2="48"/><polyline points="48 28 48 48 62 56"/><polygon points="48,44 52,48 48,52 44,48" fill="${accentColor}" stroke="${strokeColor}" stroke-width="1.4"/></svg>`,
      };
    case 'calendar':
      return {
        ratio: 1,
        svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96" fill="none" stroke="${strokeColor}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="16" y="22" width="64" height="58" rx="6"/><line x1="34" y1="14" x2="34" y2="28"/><line x1="62" y1="14" x2="62" y2="28"/><line x1="16" y1="39" x2="80" y2="39"/><line x1="28" y1="51" x2="34" y2="51" stroke-opacity="0.65"/><line x1="45" y1="51" x2="51" y2="51" stroke-opacity="0.65"/><line x1="62" y1="51" x2="68" y2="51" stroke-opacity="0.65"/><polygon points="48,58 55,65 48,72 41,65" fill="${accentColor}" stroke="${strokeColor}" stroke-width="1.5"/></svg>`,
      };
    case 'phone':
      return {
        ratio: 1,
        svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96" fill="none" stroke="${strokeColor}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="48" cy="48" r="37" stroke-opacity="0.35" stroke-dasharray="4 5"/><path d="M64 59.5v6.2a4.2 4.2 0 0 1-4.6 4.2 41.2 41.2 0 0 1-18-6.4 40.6 40.6 0 0 1-12.5-12.5 41.2 41.2 0 0 1-6.4-18.1A4.2 4.2 0 0 1 26.7 28h6.2a4.2 4.2 0 0 1 4.2 3.6c.3 2.1.8 4.1 1.5 6a4.2 4.2 0 0 1-.9 4.4l-2.7 2.7a33.4 33.4 0 0 0 12.5 12.5l2.7-2.7a4.2 4.2 0 0 1 4.4-.9c1.9.7 3.9 1.2 6 1.5a4.2 4.2 0 0 1 3.4 4.4z"/><polygon points="62,24 66,28 62,32 58,28" fill="${accentColor}" stroke="${strokeColor}" stroke-width="1.3"/></svg>`,
      };
    case 'pin':
      return {
        ratio: 1,
        svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96" fill="none" stroke="${strokeColor}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M48 80s-22-19.5-22-37a22 22 0 1 1 44 0c0 17.5-22 37-22 37z"/><circle cx="48" cy="42" r="9"/><polygon points="48,37 53,42 48,47 43,42" fill="${accentColor}" stroke="${strokeColor}" stroke-width="1.2"/><ellipse cx="48" cy="83" rx="16" ry="3.2" stroke-opacity="0.45"/></svg>`,
      };
    case 'embers':
      return {
        ratio: 1,
        svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96" fill="none" stroke="${strokeColor}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M49 14c7.5 11.5 18 19.5 18 33a19 19 0 1 1-38 0c0-8.8 4.4-16 9.2-21.5 1.1 6.2 4.8 9.8 8.3 10.6-.7-7.4.5-15 2.5-22.1z"/><path d="M48 45c3.5 5 7 9 7 14a7 7 0 1 1-14 0c0-4 2.5-7.6 7-14z" fill="${accentColor}" fill-opacity="0.42"/><line x1="24" y1="76" x2="72" y2="76"/><line x1="32" y1="83" x2="64" y2="83" stroke-opacity="0.55"/></svg>`,
      };
    case 'glasses':
      return {
        ratio: 1,
        svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96" fill="none" stroke="${strokeColor}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M23 24h18l-2 19a9 9 0 0 1-18 0l2-19z"/><path d="M55 24h18l2 19a9 9 0 0 1-18 0l-2-19z"/><line x1="30" y1="52" x2="30" y2="78"/><line x1="66" y1="52" x2="66" y2="78"/><line x1="21" y1="78" x2="39" y2="78"/><line x1="57" y1="78" x2="75" y2="78"/><polygon points="48,14 52,18 48,22 44,18" fill="${accentColor}" stroke="${strokeColor}" stroke-width="1.3"/></svg>`,
      };
    case 'stars': {
      const centers = [24, 64, 108, 152, 192];
      const scales = [0.78, 0.9, 1.08, 0.9, 0.78];
      const ys = [31, 28, 25, 28, 31];
      const starPath = '0,-15 4.2,-5.2 14.8,-4.5 6.6,2.5 9.2,12.8 0,7.2 -9.2,12.8 -6.6,2.5 -14.8,-4.5 -4.2,-5.2';
      const nodes = centers
        .map(
          (cx, i) =>
            `<polygon points="${starPath}" transform="translate(${cx} ${ys[i]}) scale(${scales[i]})" fill="${i === 2 ? accentColor : 'none'}" fill-opacity="${i === 2 ? '0.45' : '0'}"/>`
        )
        .join('');
      return {
        ratio: 216 / 52,
        svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 216 52" fill="none" stroke="${strokeColor}" stroke-width="1.9" stroke-linejoin="round">${nodes}</svg>`,
      };
    }
    case 'diamond':
    default:
      return {
        ratio: 1,
        svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96" fill="none" stroke="${strokeColor}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="48,10 86,48 48,86 10,48"/><polygon points="48,24 72,48 48,72 24,48" stroke-opacity="0.55"/><polygon points="48,37 59,48 48,59 37,48" fill="${accentColor}" stroke="${strokeColor}" stroke-width="1.4"/></svg>`,
      };
  }
}

/* ----------------------------- History Stack ------------------------------ */
function resetHistory() {
  history = [deepClone(project)];
  historyIndex = 0;
  updateHistoryButtons();
}

function commitHistory() {
  const snap = deepClone(project);
  const current = history[historyIndex];
  if (current && JSON.stringify(current) === JSON.stringify(snap)) return;
  history = history.slice(0, historyIndex + 1);
  history.push(snap);
  if (history.length > MAX_HISTORY) {
    history.shift();
  }
  historyIndex = history.length - 1;
  updateHistoryButtons();
}

function scheduleInputCommit() {
  clearTimeout(inputCommitTimer);
  inputCommitTimer = setTimeout(() => {
    commitHistory();
  }, 380);
}

function undoHistory() {
  if (historyIndex <= 0) return;
  historyIndex -= 1;
  project = deepClone(history[historyIndex]);
  updateHistoryButtons();
  syncAllUI();
  renderCanvas();
}

function redoHistory() {
  if (historyIndex >= history.length - 1) return;
  historyIndex += 1;
  project = deepClone(history[historyIndex]);
  updateHistoryButtons();
  syncAllUI();
  renderCanvas();
}

function updateHistoryButtons() {
  const undoBtn = document.getElementById('ig-undo-btn');
  const redoBtn = document.getElementById('ig-redo-btn');
  if (undoBtn) undoBtn.disabled = historyIndex <= 0;
  if (redoBtn) redoBtn.disabled = historyIndex >= history.length - 1;
}

/* ------------------------- Typographic Wrapping --------------------------- */
function protectTypographicUnits(text) {
  return String(text || '')
    .replace(/(\+34)\s+(\d{3})\s+(\d{2})\s+(\d{2})\s+(\d{2})/g, '$1\u00A0$2\u00A0$3\u00A0$4\u00A0$5')
    .replace(/\b(\d{3})\s+(\d{2})\s+(\d{2})\s+(\d{2})\b/g, '$1\u00A0$2\u00A0$3\u00A0$4')
    .replace(/(\d{1,2}:\d{2})\s*(?:a|to|[-–])\s*(\d{1,2}:\d{2})/gi, (m) => m.replace(/ /g, '\u00A0'));
}

function parseRichTokens(rawText) {
  const safe = protectTypographicUnits(rawText);
  if (!safe) return [];
  const segments = [];
  const regex = /\*\*([^*]+)\*\*/g;
  let lastIdx = 0;
  let match;
  while ((match = regex.exec(safe)) !== null) {
    if (match.index > lastIdx) {
      segments.push({ text: safe.slice(lastIdx, match.index), bold: false });
    }
    segments.push({ text: match[1], bold: true });
    lastIdx = regex.lastIndex;
  }
  if (lastIdx < safe.length) {
    segments.push({ text: safe.slice(lastIdx), bold: false });
  }
  const tokens = [];
  for (const seg of segments) {
    const clean = seg.text.replace(/\*\*/g, '');
    const parts = clean.split(/([ ]+)/).filter((p) => p.length > 0);
    for (const part of parts) {
      tokens.push({
        text: part,
        isSpace: /^[ ]+$/.test(part),
        bold: seg.bold,
      });
    }
  }
  return tokens;
}

function measureStringWithTracking(ctx, str, font, trackingPx) {
  ctx.font = font;
  const clean = str.replace(/\u00A0/g, ' ');
  const baseW = ctx.measureText(clean).width;
  if (!trackingPx || clean.length <= 1) return baseW;
  return baseW + (clean.length - 1) * trackingPx;
}

function drawStringWithTracking(ctx, str, x, y, font, color, trackingPx) {
  const clean = str.replace(/\u00A0/g, ' ');
  ctx.font = font;
  ctx.fillStyle = color;
  if (!trackingPx || Math.abs(trackingPx) < 0.1 || clean.length <= 1) {
    ctx.fillText(clean, x, y);
    return ctx.measureText(clean).width;
  }
  let curX = x;
  for (let i = 0; i < clean.length; i++) {
    const ch = clean[i];
    ctx.fillText(ch, curX, y);
    curX += ctx.measureText(ch).width + trackingPx;
  }
  return curX - x - trackingPx;
}

function wrapRichParagraphs(ctx, rawText, maxWidth, fontSize, baseWeight, fontFamily, uppercase, trackingPx) {
  const normalised = String(rawText || '').replace(/\r\n/g, '\n');
  const rawParagraphs = normalised.split('\n');
  const outLines = [];

  const regularWeight = clamp(baseWeight || 400, 400, 700);
  const boldWeight = 700;
  const regularFont = `${regularWeight} ${fontSize}px ${fontFamily}`;
  const boldFont = `${boldWeight} ${fontSize}px ${fontFamily}`;

  rawParagraphs.forEach((rawPara, pIdx) => {
    const trimmed = uppercase ? rawPara.trim().toUpperCase() : rawPara.trim();
    if (!trimmed) {
      if (pIdx > 0 && pIdx < rawParagraphs.length - 1) {
        outLines.push({ lineAtoms: [], lineW: 0, isGap: true });
      }
      return;
    }
    const tokens = parseRichTokens(trimmed);
    const atoms = [];
    let curGroup = null;

    const measureTok = (tok) =>
      measureStringWithTracking(ctx, tok.text, tok.bold ? boldFont : regularFont, trackingPx);

    for (const tok of tokens) {
      if (tok.isSpace) {
        if (curGroup) {
          atoms.push(curGroup);
          curGroup = null;
        }
        atoms.push({ isSpace: true, width: measureTok(tok), runs: [tok] });
      } else {
        const w = measureTok(tok);
        if (!curGroup) {
          curGroup = { isSpace: false, width: w, runs: [tok] };
        } else {
          curGroup.width += w;
          curGroup.runs.push(tok);
        }
      }
    }
    if (curGroup) atoms.push(curGroup);

    let currentAtoms = [];
    let currentW = 0;

    for (const atom of atoms) {
      if (atom.isSpace && currentAtoms.length === 0) continue;
      if (!atom.isSpace && currentAtoms.length > 0 && currentW + atom.width > maxWidth) {
        while (currentAtoms.length && currentAtoms[currentAtoms.length - 1].isSpace) {
          currentAtoms.pop();
        }
        const lineW = currentAtoms.reduce((acc, a) => acc + a.width, 0);
        outLines.push({ lineAtoms: currentAtoms, lineW, isGap: false });
        currentAtoms = [atom];
        currentW = atom.width;
      } else {
        currentAtoms.push(atom);
        currentW += atom.width;
      }
    }
    while (currentAtoms.length && currentAtoms[currentAtoms.length - 1].isSpace) {
      currentAtoms.pop();
    }
    if (currentAtoms.length) {
      const lineW = currentAtoms.reduce((acc, a) => acc + a.width, 0);
      outLines.push({ lineAtoms: currentAtoms, lineW, isGap: false });
    }
  });

  return outLines;
}

function wrapPlainLines(ctx, text, maxWidth) {
  const clean = protectTypographicUnits(text).replace(/\s*\n+\s*/g, ' ').trim();
  if (!clean) return [];
  const words = clean.split(/[ \t]+/).filter(Boolean);
  const lines = [];
  let cur = words[0];
  for (let i = 1; i < words.length; i++) {
    const cand = `${cur} ${words[i]}`;
    if (ctx.measureText(cand).width <= maxWidth) {
      cur = cand;
    } else {
      lines.push(cur.replace(/\u00A0/g, ' '));
      cur = words[i];
    }
  }
  lines.push(cur.replace(/\u00A0/g, ' '));
  return lines;
}

/* ----------------------------- Background Draw ---------------------------- */
function drawCoverZoomOffset(ctx, img, W, H, zoomPct, offsetXPct, offsetYPct) {
  if (!img || !img.naturalWidth || !img.naturalHeight) return;
  const baseScale = Math.max(W / img.naturalWidth, H / img.naturalHeight);
  const zoom = Math.max(1, (zoomPct || 100) / 100);
  const dw = img.naturalWidth * baseScale * zoom;
  const dh = img.naturalHeight * baseScale * zoom;
  const maxPanX = Math.max(0, (dw - W) / 2);
  const maxPanY = Math.max(0, (dh - H) / 2);
  const panX = ((offsetXPct || 0) / 50) * maxPanX;
  const panY = ((offsetYPct || 0) / 50) * maxPanY;
  const dx = (W - dw) / 2 - panX;
  const dy = (H - dh) / 2 - panY;

  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, dx, dy, dw, dh);
  ctx.restore();
}

function drawBackground(ctx, W, H, bgPhoto) {
  const activeHex = normalizeHex(project.bgColor, '#0d1912');
  const isLightSolid = project.bgKind === 'solid' && getRelativeLuminance(activeHex) > 0.56;

  ctx.save();
  if (project.bgKind === 'photo' && bgPhoto) {
    ctx.fillStyle = SOLID_PRESETS.carbon;
    ctx.fillRect(0, 0, W, H);
    drawCoverZoomOffset(ctx, bgPhoto, W, H, project.photoZoom, project.photoOffsetX, project.photoOffsetY);

    const alphaBase = clamp(project.overlayPct ?? 68, 0, 95) / 100;
    const scrimGrad = ctx.createLinearGradient(0, 0, 0, H);
    scrimGrad.addColorStop(0, `rgba(6, 12, 9, ${Math.min(0.96, alphaBase + 0.08)})`);
    scrimGrad.addColorStop(0.5, `rgba(6, 12, 9, ${alphaBase})`);
    scrimGrad.addColorStop(1, `rgba(6, 12, 9, ${Math.min(0.98, alphaBase + 0.14)})`);
    ctx.fillStyle = scrimGrad;
    ctx.fillRect(0, 0, W, H);
  } else {
    const grad = ctx.createLinearGradient(0, 0, W * 0.25, H);
    grad.addColorStop(0, shiftHex(activeHex, isLightSolid ? 4 : 6));
    grad.addColorStop(0.55, activeHex);
    grad.addColorStop(1, shiftHex(activeHex, isLightSolid ? -8 : -10));
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    const glow = ctx.createRadialGradient(W * 0.5, H * 0.2, 10, W * 0.5, H * 0.2, W * 0.78);
    glow.addColorStop(0, isLightSolid ? 'rgba(212, 175, 55, 0.12)' : 'rgba(212, 175, 55, 0.16)');
    glow.addColorStop(1, 'rgba(212, 175, 55, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, W, H);
  }

  if (project.vignette) {
    const vig = ctx.createRadialGradient(W / 2, H * 0.48, W * 0.28, W / 2, H * 0.48, Math.max(W, H) * 0.8);
    vig.addColorStop(0, 'rgba(0, 0, 0, 0)');
    vig.addColorStop(1, isLightSolid ? 'rgba(5, 7, 6, 0.16)' : 'rgba(5, 7, 6, 0.52)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, W, H);
  }

  if (project.frameMode && project.frameMode !== 'none') {
    const m = clamp(project.frameMargin || 44, 20, 110);
    ctx.strokeStyle = isLightSolid ? 'rgba(179, 143, 36, 0.52)' : 'rgba(232, 199, 102, 0.48)';
    ctx.lineWidth = 1.6;
    ctx.strokeRect(m, m, W - m * 2, H - m * 2);
    if (project.frameMode === 'double') {
      ctx.strokeStyle = isLightSolid ? 'rgba(179, 143, 36, 0.34)' : 'rgba(232, 199, 102, 0.28)';
      ctx.lineWidth = 1;
      ctx.strokeRect(m + 12, m + 12, W - (m + 12) * 2, H - (m + 12) * 2);
    }
  }
  ctx.restore();
}

function drawDiamond(ctx, cx, cy, halfDiag, fill) {
  ctx.save();
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.moveTo(cx, cy - halfDiag);
  ctx.lineTo(cx + halfDiag, cy);
  ctx.lineTo(cx, cy + halfDiag);
  ctx.lineTo(cx - halfDiag, cy);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawHairlineDivider(ctx, cx, cy, totalWidth, color) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.3;
  const halfW = totalWidth / 2;
  const gap = 14;
  ctx.beginPath();
  ctx.moveTo(cx - halfW, cy);
  ctx.lineTo(cx - gap, cy);
  ctx.moveTo(cx + gap, cy);
  ctx.lineTo(cx + halfW, cy);
  ctx.stroke();
  drawDiamond(ctx, cx, cy, 4, color);
  ctx.restore();
}

/* ------------------------ Layer Measure & Render -------------------------- */
function measureLayerGeometry(ctx, layer, assets) {
  const { isotipoImg, logotipoImg, stickerMap, imageMap } = assets;
  const cx = Math.round(layer.x);
  const cy = Math.round(layer.y);

  if (layer.type === 'logo') {
    const reqSize = clamp(layer.size || 156, 50, 420);
    if (layer.logoMode === 'logotipo' && logotipoImg) {
      const ratio = logotipoImg.naturalWidth / logotipoImg.naturalHeight;
      const w = clamp(Math.round(reqSize * 2.5), 180, 960);
      const h = Math.round(w / ratio);
      return { cx, cy, left: cx - w / 2, top: cy - h / 2, width: w, height: h, imgW: w, imgH: h, sigGap: 0, sigSize: 0 };
    }
    const img = isotipoImg;
    const ratio = img && img.naturalHeight ? img.naturalWidth / img.naturalHeight : 1;
    const imgH = reqSize;
    const imgW = Math.round(imgH * ratio);
    if (layer.logoMode === 'both') {
      const sigSize = Math.max(22, Math.round(reqSize * 0.22));
      const sigGap = 14;
      const totalH = imgH + sigGap + sigSize;
      ctx.font = `600 ${sigSize}px ${FONT_CHOICES.fraunces}`;
      const sigW = ctx.measureText(layer.sigText || 'Can Trencadís').width;
      const w = Math.max(imgW, sigW + 20);
      return { cx, cy, left: cx - w / 2, top: cy - totalH / 2, width: w, height: totalH, imgW, imgH, sigGap, sigSize };
    }
    return { cx, cy, left: cx - imgW / 2, top: cy - imgH / 2, width: imgW, height: imgH, imgW, imgH, sigGap: 0, sigSize: 0 };
  }

  if (layer.type === 'text') {
    const boxW = clamp(layer.width || 840, 200, 1020);
    const fontSize = clamp(layer.fontSize || 42, 14, 150);
    const fontFamily = FONT_CHOICES[layer.fontId] || FONT_CHOICES.fraunces;
    const lh = Math.round(fontSize * clamp(layer.lineHeight || 1.25, 0.95, 2.2));
    const tracking = Number(layer.letterSpacing) || 0;
    const lines = wrapRichParagraphs(
      ctx,
      layer.text || '',
      boxW,
      fontSize,
      layer.fontWeight || 400,
      fontFamily,
      Boolean(layer.uppercase),
      tracking
    );
    const ruleExtra = layer.ruleTop ? 24 : 0;
    const textH = Math.max(lh, lines.reduce((acc, l) => acc + (l.isGap ? Math.round(lh * 0.55) : lh), 0));
    const totalH = ruleExtra + textH;
    return {
      cx,
      cy,
      left: cx - boxW / 2,
      top: cy - totalH / 2,
      width: boxW,
      height: totalH,
      lines,
      lh,
      fontSize,
      fontFamily,
      tracking,
      ruleExtra,
    };
  }

  if (layer.type === 'shelf') {
    const boxW = clamp(layer.width || 880, 320, 1000);
    const valSize = clamp(layer.fontSize || 25, 16, 48);
    const labelSize = Math.max(15, Math.round(valSize * 0.72));
    const labelLH = Math.round(labelSize * 1.28);
    const valLH = Math.round(valSize * 1.32);
    const sansFont = FONT_CHOICES.jakarta;
    const cols = [
      { label: (layer.col1Label || '').trim(), val: (layer.col1Val || '').trim() },
      { label: (layer.col2Label || '').trim(), val: (layer.col2Val || '').trim() },
      { label: (layer.col3Label || '').trim(), val: (layer.col3Val || '').trim() },
    ]
      .slice(0, clamp(layer.cols || 3, 1, 3))
      .filter((c) => c.label || c.val);

    const activeCols = cols.length ? cols : [{ label: 'HORARIO', val: '13:00 – 16:00' }];
    const colCount = activeCols.length;
    const padX = layer.style === 'glass' ? 32 : 16;
    const padY = layer.style === 'minimal' ? 12 : 26;
    const colGap = colCount > 1 ? 26 : 0;
    const colW = (boxW - padX * 2 - colGap * (colCount - 1)) / colCount;

    const measuredCols = activeCols.map((col) => {
      ctx.font = `700 ${labelSize}px ${sansFont}`;
      const labelLines = col.label ? wrapPlainLines(ctx, col.label.toUpperCase(), colW) : [];
      ctx.font = `600 ${valSize}px ${sansFont}`;
      const valLines = col.val ? wrapPlainLines(ctx, col.val, colW) : [];
      const h =
        labelLines.length * labelLH +
        (labelLines.length && valLines.length ? 8 : 0) +
        valLines.length * valLH;
      return { labelLines, valLines, h };
    });

    const maxColH = Math.max(36, ...measuredCols.map((c) => c.h));
    const totalH = padY * 2 + maxColH;

    return {
      cx,
      cy,
      left: cx - boxW / 2,
      top: cy - totalH / 2,
      width: boxW,
      height: totalH,
      padX,
      padY,
      colGap,
      colW,
      colCount,
      labelSize,
      labelLH,
      valSize,
      valLH,
      measuredCols,
      maxColH,
    };
  }

  if (layer.type === 'sticker') {
    const spec = stickerMap.get(layer.id) || { ratio: 1, img: null };
    const size = clamp(layer.size || 84, 32, 320);
    const ratio = spec.ratio || 1;
    const h = ratio > 1.5 ? Math.round(size / ratio) : size;
    const w = ratio > 1.5 ? size : Math.round(h * ratio);
    return { cx, cy, left: cx - w / 2, top: cy - h / 2, width: w, height: h, img: spec.img };
  }

  if (layer.type === 'image') {
    const img = imageMap.get(layer.id) || null;
    const w = clamp(layer.width || 440, 100, 1020);
    const ratio =
      img && img.naturalHeight
        ? img.naturalWidth / img.naturalHeight
        : layer.naturalRatio || 4 / 3;
    const h = Math.max(60, Math.round(w / ratio));
    return { cx, cy, left: cx - w / 2, top: cy - h / 2, width: w, height: h, img };
  }

  return { cx, cy, left: cx - 100, top: cy - 30, width: 200, height: 60 };
}

function drawLayerContent(ctx, layer, geom, assets) {
  const { isotipoImg, logotipoImg } = assets;
  const opacity = clamp(layer.opacity ?? 100, 5, 100) / 100;

  ctx.save();
  ctx.globalAlpha = opacity;

  if (layer.type === 'logo') {
    const imgTop = geom.top;
    const drawX = geom.cx - geom.imgW / 2;
    if (layer.halo) {
      const haloR = Math.max(geom.imgW, geom.imgH) * 0.92;
      const halo = ctx.createRadialGradient(geom.cx, imgTop + geom.imgH / 2, geom.imgH * 0.08, geom.cx, imgTop + geom.imgH / 2, haloR);
      halo.addColorStop(0, 'rgba(232, 199, 102, 0.34)');
      halo.addColorStop(0.5, 'rgba(212, 175, 55, 0.12)');
      halo.addColorStop(1, 'rgba(212, 175, 55, 0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(geom.cx, imgTop + geom.imgH / 2, haloR, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.shadowColor = 'rgba(5, 7, 6, 0.42)';
    ctx.shadowBlur = 18;
    ctx.shadowOffsetY = 6;
    if (layer.logoMode === 'logotipo' && logotipoImg) {
      ctx.drawImage(logotipoImg, drawX, imgTop, geom.imgW, geom.imgH);
    } else if (isotipoImg) {
      ctx.drawImage(isotipoImg, drawX, imgTop, geom.imgW, geom.imgH);
      if (layer.logoMode === 'both') {
        ctx.shadowBlur = 0;
        ctx.shadowOffsetY = 0;
        ctx.font = `600 ${geom.sigSize}px ${FONT_CHOICES.fraunces}`;
        ctx.fillStyle = normalizeHex(layer.color, '#e8c766');
        ctx.textBaseline = 'middle';
        ctx.textAlign = 'center';
        ctx.fillText(layer.sigText || 'Can Trencadís', geom.cx, imgTop + geom.imgH + geom.sigGap + geom.sigSize * 0.5);
      }
    }
  } else if (layer.type === 'text') {
    const primaryColor = normalizeHex(layer.color, '#f7f2e9');
    const boldColor = normalizeHex(layer.boldColor, '#e8c766');
    const baseWeight = clamp(layer.fontWeight || 400, 400, 700);
    const regularFont = `${baseWeight} ${geom.fontSize}px ${geom.fontFamily}`;
    const boldFont = `700 ${geom.fontSize}px ${geom.fontFamily}`;
    const isLightText = getRelativeLuminance(primaryColor) > 0.45;

    let y = geom.top;
    if (layer.ruleTop) {
      drawHairlineDivider(ctx, geom.cx, y + 6, Math.min(260, geom.width * 0.55), rgbaFromHex(boldColor, 0.62));
      y += geom.ruleExtra;
    }

    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    if (isLightText) {
      ctx.shadowColor = 'rgba(5, 7, 6, 0.55)';
      ctx.shadowBlur = 12;
      ctx.shadowOffsetY = 3;
    }

    for (const line of geom.lines) {
      if (line.isGap) {
        y += Math.round(geom.lh * 0.55);
        continue;
      }
      const lineCY = y + geom.lh * 0.5;
      let startX = geom.left;
      if (layer.align === 'center') {
        startX = geom.cx - line.lineW / 2;
      } else if (layer.align === 'right') {
        startX = geom.left + geom.width - line.lineW;
      }

      let curX = startX;
      for (const atom of line.lineAtoms) {
        for (const run of atom.runs) {
          const drawnW = drawStringWithTracking(
            ctx,
            run.text,
            curX,
            lineCY,
            run.bold ? boldFont : regularFont,
            run.bold ? boldColor : primaryColor,
            geom.tracking
          );
          curX += drawnW + (geom.tracking || 0);
        }
      }
      y += geom.lh;
    }
  } else if (layer.type === 'shelf') {
    const bodyColor = normalizeHex(layer.color, '#f7f2e9');
    const accentColor = normalizeHex(layer.accentColor, '#e8c766');
    const borderStroke = rgbaFromHex(accentColor, 0.52);
    const glassFill = getRelativeLuminance(bodyColor) < 0.35 ? 'rgba(255, 252, 245, 0.72)' : 'rgba(10, 18, 13, 0.62)';
    const dividerStroke = rgbaFromHex(accentColor, 0.36);
    const sansFont = FONT_CHOICES.jakarta;

    if (layer.style === 'glass') {
      ctx.fillStyle = glassFill;
      ctx.strokeStyle = borderStroke;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.roundRect(geom.left, geom.top, geom.width, geom.height, 16);
      ctx.fill();
      ctx.stroke();
    } else if (layer.style === 'hairline') {
      ctx.strokeStyle = borderStroke;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(geom.left, geom.top);
      ctx.lineTo(geom.left + geom.width, geom.top);
      ctx.moveTo(geom.left, geom.top + geom.height);
      ctx.lineTo(geom.left + geom.width, geom.top + geom.height);
      ctx.stroke();
    }

    const innerStartX = geom.left + geom.padX;
    const colsTopY = geom.top + geom.padY;

    geom.measuredCols.forEach((col, i) => {
      const colStartX = innerStartX + i * (geom.colW + geom.colGap);
      const colCenterX = colStartX + geom.colW / 2;
      let colY = colsTopY + Math.max(0, (geom.maxColH - col.h) / 2);

      if (i > 0 && layer.style !== 'minimal') {
        const divX = colStartX - geom.colGap / 2;
        ctx.save();
        ctx.strokeStyle = dividerStroke;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(divX, colsTopY + 6);
        ctx.lineTo(divX, colsTopY + geom.maxColH - 6);
        ctx.stroke();
        ctx.restore();
      }

      ctx.textBaseline = 'middle';

      const labelFont = `700 ${geom.labelSize}px ${sansFont}`;
      ctx.textAlign = 'left';
      for (const l of col.labelLines) {
        const lw = measureStringWithTracking(ctx, l, labelFont, 2.2);
        drawStringWithTracking(ctx, l, colCenterX - lw / 2, colY + geom.labelLH * 0.5, labelFont, accentColor, 2.2);
        colY += geom.labelLH;
      }

      if (col.labelLines.length && col.valLines.length) colY += 8;

      ctx.textAlign = 'center';
      ctx.font = `600 ${geom.valSize}px ${sansFont}`;
      ctx.fillStyle = bodyColor;
      for (const v of col.valLines) {
        ctx.fillText(v, colCenterX, colY + geom.valLH * 0.5);
        colY += geom.valLH;
      }
    });
  } else if (layer.type === 'sticker' && geom.img) {
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(geom.img, geom.left, geom.top, geom.width, geom.height);
  } else if (layer.type === 'image') {
    const r = clamp(layer.radius || 0, 0, Math.min(geom.width, geom.height) / 2);
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(geom.left, geom.top, geom.width, geom.height, r);
    ctx.clip();
    if (geom.img) {
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(geom.img, geom.left, geom.top, geom.width, geom.height);
    } else {
      ctx.fillStyle = 'rgba(232, 199, 102, 0.16)';
      ctx.fillRect(geom.left, geom.top, geom.width, geom.height);
    }
    ctx.restore();

    if (layer.borderGold) {
      ctx.save();
      ctx.strokeStyle = 'rgba(232, 199, 102, 0.72)';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.roundRect(geom.left, geom.top, geom.width, geom.height, r);
      ctx.stroke();
      ctx.restore();
    }
  }

  ctx.restore();
}

function getLayerHandles(geom, layerType) {
  const handles = [
    { name: 'nw', x: geom.left, y: geom.top },
    { name: 'ne', x: geom.left + geom.width, y: geom.top },
    { name: 'se', x: geom.left + geom.width, y: geom.top + geom.height },
    { name: 'sw', x: geom.left, y: geom.top + geom.height },
  ];
  if (layerType === 'text' || layerType === 'shelf') {
    handles.push(
      { name: 'w', x: geom.left, y: geom.top + geom.height / 2 },
      { name: 'e', x: geom.left + geom.width, y: geom.top + geom.height / 2 }
    );
  }
  return handles;
}

function drawSelectionAndGuides(ctx, W, H, selectedGeom, selectedLayer) {
  ctx.save();

  // Magnetic snap guide lines visible strictly during live pointer drag
  if (dragState && activeSnapGuides.x !== null) {
    ctx.strokeStyle = '#e8c766';
    ctx.lineWidth = 2;
    ctx.setLineDash([12, 10]);
    ctx.beginPath();
    ctx.moveTo(activeSnapGuides.x, 0);
    ctx.lineTo(activeSnapGuides.x, H);
    ctx.stroke();
  }
  if (dragState && activeSnapGuides.y !== null) {
    ctx.strokeStyle = '#e8c766';
    ctx.lineWidth = 2;
    ctx.setLineDash([12, 10]);
    ctx.beginPath();
    ctx.moveTo(0, activeSnapGuides.y);
    ctx.lineTo(W, activeSnapGuides.y);
    ctx.stroke();
  }

  if (selectedGeom && selectedLayer) {
    const pad = 10;
    const left = selectedGeom.left - pad;
    const top = selectedGeom.top - pad;
    const w = selectedGeom.width + pad * 2;
    const h = selectedGeom.height + pad * 2;

    ctx.setLineDash([8, 6]);
    ctx.strokeStyle = '#e8c766';
    ctx.lineWidth = 2.4;
    ctx.strokeRect(left, top, w, h);
    ctx.setLineDash([]);

    const expandedGeom = { left, top, width: w, height: h };
    const handles = getLayerHandles(expandedGeom, selectedLayer.type);
    for (const hnd of handles) {
      ctx.fillStyle = '#0d1912';
      ctx.strokeStyle = '#e8c766';
      ctx.lineWidth = 3;
      ctx.beginPath();
      if (hnd.name === 'w' || hnd.name === 'e') {
        ctx.roundRect(hnd.x - 6, hnd.y - 16, 12, 32, 6);
      } else {
        ctx.arc(hnd.x, hnd.y, 11, 0, Math.PI * 2);
      }
      ctx.fill();
      ctx.stroke();
    }
  }

  ctx.restore();
}

/* ----------------------------- Main Render -------------------------------- */
async function renderCanvas(opts = {}) {
  const canvas = document.getElementById('ig-canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const token = ++renderToken;
  const fmt = FORMATS[project.format] || FORMATS.story;
  const W = fmt.width;
  const H = fmt.height;

  if (canvas.width !== W || canvas.height !== H) {
    canvas.width = W;
    canvas.height = H;
  }

  await ensureFontsLoaded();

  const bgPhotoSrc = project.bgKind === 'photo' ? project.customPhotoSrc || project.photoSrc : '';
  const needsIsotipo = project.layers.some((l) => l.visible && l.type === 'logo' && l.logoMode !== 'logotipo');
  const needsLogotipo = project.layers.some((l) => l.visible && l.type === 'logo' && l.logoMode === 'logotipo');

  const stickerPromises = [];
  const stickerMap = new Map();
  const imagePromises = [];
  const imageMap = new Map();

  for (const layer of project.layers) {
    if (!layer.visible) continue;
    if (layer.type === 'sticker') {
      const spec = buildStickerSpec(
        layer.stickerId || 'clock',
        normalizeHex(layer.color, '#e8c766'),
        normalizeHex(layer.accentColor, '#963d22')
      );
      const cacheKey = `${layer.stickerId}_${layer.color}_${layer.accentColor}`;
      stickerPromises.push(
        loadSvgBitmap(cacheKey, spec.svg).then((img) => {
          stickerMap.set(layer.id, { ratio: spec.ratio, img });
        })
      );
    } else if (layer.type === 'image' && layer.src) {
      imagePromises.push(
        loadBitmap(layer.src).then((img) => {
          imageMap.set(layer.id, img);
        })
      );
    }
  }

  const [bgPhoto, isotipoImg, logotipoImg] = await Promise.all([
    bgPhotoSrc ? loadBitmap(bgPhotoSrc) : Promise.resolve(null),
    needsIsotipo ? loadBitmap(ISOTIPO_SRC) : Promise.resolve(null),
    needsLogotipo ? loadBitmap(LOGOTIPO_SRC) : Promise.resolve(null),
    ...stickerPromises,
    ...imagePromises,
  ]);

  if (!opts.exportClean && token !== renderToken) return;

  const assets = { isotipoImg, logotipoImg, stickerMap, imageMap };

  ctx.clearRect(0, 0, W, H);
  drawBackground(ctx, W, H, bgPhoto);

  lastLayerBoxes.clear();
  let selectedGeom = null;
  let selectedLayer = null;

  for (const layer of project.layers) {
    if (!layer.visible) continue;
    const geom = measureLayerGeometry(ctx, layer, assets);
    lastLayerBoxes.set(layer.id, {
      ...geom,
      right: geom.left + geom.width,
      bottom: geom.top + geom.height,
    });
    drawLayerContent(ctx, layer, geom, assets);
    if (layer.id === project.selectedLayerId) {
      selectedGeom = geom;
      selectedLayer = layer;
    }
  }

  if (!opts.exportClean) {
    drawSelectionAndGuides(ctx, W, H, selectedGeom, selectedLayer);
    updateInlineEditOverlay(selectedGeom, selectedLayer);
  }
}

/* --------------------- Inline Canvas Text / Shelf Editor ------------------ */
let inlineEditingLayerId = '';

function isInlineEditableLayer(layer) {
  return Boolean(layer && layer.visible && (layer.type === 'text' || layer.type === 'shelf'));
}

function serializeShelfToInlineText(layer) {
  const cols = clamp(Number(layer.cols || 3), 1, 3);
  const lines = [];
  for (let i = 1; i <= cols; i++) {
    const lbl = String(layer[`col${i}Label`] || '').trim();
    const val = String(layer[`col${i}Val`] || '').trim();
    lines.push(`${lbl} | ${val}`);
  }
  return lines.join('\n');
}

function applyInlineTextToShelf(layer, rawText) {
  const lines = String(rawText || '').split(/\r?\n/);
  const maxCols = clamp(Number(layer.cols || 3), 1, 3);
  for (let i = 1; i <= maxCols; i++) {
    const line = lines[i - 1] ?? '';
    const pipeIdx = line.indexOf('|');
    if (pipeIdx >= 0) {
      layer[`col${i}Label`] = line.slice(0, pipeIdx).trim();
      layer[`col${i}Val`] = line.slice(pipeIdx + 1).trim();
    } else {
      layer[`col${i}Label`] = '';
      layer[`col${i}Val`] = line.trim();
    }
  }
}

function positionOverlayNearGeom(el, canvas, geom, placeMode = 'above') {
  if (!el || !canvas || !geom) return;
  const stage = document.getElementById('ig-canvas-stage');
  const stageW = stage ? stage.clientWidth : canvas.clientWidth;
  const stageH = stage ? stage.clientHeight : canvas.clientHeight;
  if (!stageW || !stageH || !canvas.width || !canvas.height) return;

  const scaleX = stageW / canvas.width;
  const scaleY = stageH / canvas.height;
  const boxLeft = geom.left * scaleX;
  const boxTop = geom.top * scaleY;
  const boxW = geom.width * scaleX;
  const boxH = geom.height * scaleY;
  const centerX = boxLeft + boxW / 2;

  const elW = el.offsetWidth || (placeMode === 'above' ? 128 : Math.min(stageW - 16, 300));
  const elH = el.offsetHeight || (placeMode === 'above' ? 44 : 156);

  const left = clamp(centerX - elW / 2, 8, Math.max(8, stageW - elW - 8));
  let top = placeMode === 'above' ? boxTop - elH - 8 : boxTop + Math.max(0, (boxH - elH) / 2);
  if (placeMode === 'above' && top < 8) {
    top = clamp(boxTop + boxH + 8, 8, Math.max(8, stageH - elH - 8));
  } else {
    top = clamp(top, 8, Math.max(8, stageH - elH - 8));
  }

  el.style.left = `${Math.round(left)}px`;
  el.style.top = `${Math.round(top)}px`;
}

function updateInlineEditOverlay(selectedGeom, selectedLayer) {
  const btn = document.getElementById('ig-inline-edit-btn');
  const editor = document.getElementById('ig-inline-editor');
  const canvas = document.getElementById('ig-canvas');
  if (!btn || !canvas) return;

  const isEditing = Boolean(editor && !editor.hidden && inlineEditingLayerId && selectedLayer && selectedLayer.id === inlineEditingLayerId);
  if (!isInlineEditableLayer(selectedLayer) || !selectedGeom || dragState) {
    btn.hidden = true;
    if (editor && !editor.hidden && (!selectedLayer || selectedLayer.id !== inlineEditingLayerId || dragState)) {
      closeInlineEditor(false);
    }
    return;
  }

  if (isEditing) {
    btn.hidden = true;
    positionOverlayNearGeom(editor, canvas, selectedGeom, 'center');
    return;
  }

  btn.hidden = false;
  positionOverlayNearGeom(btn, canvas, selectedGeom, 'above');
}

function openInlineEditor(layer) {
  if (!isInlineEditableLayer(layer)) return;
  const editor = document.getElementById('ig-inline-editor');
  const textarea = document.getElementById('ig-inline-textarea');
  const titleEl = document.getElementById('ig-inline-editor-title');
  const hintEl = document.getElementById('ig-inline-hint');
  const btn = document.getElementById('ig-inline-edit-btn');
  const canvas = document.getElementById('ig-canvas');
  if (!editor || !textarea || !canvas) return;

  inlineEditingLayerId = layer.id;
  if (titleEl) {
    titleEl.textContent = tAdmin(layer.type === 'shelf' ? 'ig.inlineEditTitleShelf' : 'ig.inlineEditTitleText');
  }
  if (hintEl) hintEl.hidden = layer.type !== 'shelf';

  textarea.value = layer.type === 'shelf' ? serializeShelfToInlineText(layer) : String(layer.text || '');
  editor.hidden = false;
  if (btn) btn.hidden = true;

  const geom = lastLayerBoxes.get(layer.id);
  if (geom) positionOverlayNearGeom(editor, canvas, geom, 'center');
  window.requestAnimationFrame(() => {
    textarea.focus();
    const len = textarea.value.length;
    try {
      textarea.setSelectionRange(len, len);
    } catch (_) {}
  });
}

function closeInlineEditor(commit = true) {
  const editor = document.getElementById('ig-inline-editor');
  if (!editor || editor.hidden) {
    inlineEditingLayerId = '';
    return;
  }
  editor.hidden = true;
  inlineEditingLayerId = '';
  if (commit) {
    commitHistory();
    syncInspectorPanel();
  }
  const sel = getSelectedLayer();
  const geom = sel ? lastLayerBoxes.get(sel.id) : null;
  updateInlineEditOverlay(geom, sel);
}

/* ------------------------ Pointer Drag & Resize --------------------------- */
function getCanvasCoordsFromEvent(canvas, clientX, clientY) {
  const rect = canvas.getBoundingClientRect();
  return {
    px: ((clientX - rect.left) / Math.max(1, rect.width)) * canvas.width,
    py: ((clientY - rect.top) / Math.max(1, rect.height)) * canvas.height,
  };
}

function getSelectedLayer() {
  return project.layers.find((l) => l.id === project.selectedLayerId) || null;
}

function hitTestCanvas(px, py) {
  // 1. Check resize handles on currently selected visible layer first
  const selected = getSelectedLayer();
  if (selected && selected.visible && lastLayerBoxes.has(selected.id)) {
    const geom = lastLayerBoxes.get(selected.id);
    const expanded = {
      left: geom.left - 10,
      top: geom.top - 10,
      width: geom.width + 20,
      height: geom.height + 20,
    };
    const handles = getLayerHandles(expanded, selected.type);
    for (const hnd of handles) {
      const dist = Math.hypot(px - hnd.x, py - hnd.y);
      if (dist <= HANDLE_HIT_RADIUS) {
        return { mode: 'resize', handle: hnd.name, layer: selected, geom };
      }
    }
  }

  // 2. Hit-test layers top-to-bottom (reverse render order)
  for (let i = project.layers.length - 1; i >= 0; i--) {
    const layer = project.layers[i];
    if (!layer.visible) continue;
    const geom = lastLayerBoxes.get(layer.id);
    if (!geom) continue;
    const pad = 14;
    if (
      px >= geom.left - pad &&
      px <= geom.right + pad &&
      py >= geom.top - pad &&
      py <= geom.bottom + pad
    ) {
      return { mode: 'move', handle: null, layer, geom };
    }
  }

  return null;
}

function updateLiveCoordsUI(layer) {
  const coordsEl = document.getElementById('ig-layer-coords');
  if (!coordsEl) return;
  if (!layer) {
    coordsEl.textContent = '—';
    return;
  }
  const geom = lastLayerBoxes.get(layer.id);
  const wStr = geom ? ` · ${Math.round(geom.width)}×${Math.round(geom.height)}` : '';
  coordsEl.textContent = `X: ${Math.round(layer.x)} · Y: ${Math.round(layer.y)}${wStr}`;
}

function initCanvasPointerEvents() {
  const canvas = document.getElementById('ig-canvas');
  if (!canvas) return;

  canvas.addEventListener('pointerdown', (e) => {
    if (e.button !== undefined && e.button !== 0 && e.pointerType === 'mouse') return;
    const { px, py } = getCanvasCoordsFromEvent(canvas, e.clientX, e.clientY);
    const hit = hitTestCanvas(px, py);

    if (!hit) {
      if (project.selectedLayerId) {
        project.selectedLayerId = '';
        syncInspectorPanel();
        renderLayerList();
        renderCanvas();
      }
      return;
    }

    e.preventDefault();
    try {
      canvas.setPointerCapture(e.pointerId);
    } catch (_) {}

    const prevSelected = project.selectedLayerId;
    project.selectedLayerId = hit.layer.id;
    dragState = {
      pointerId: e.pointerId,
      mode: hit.mode,
      handle: hit.handle,
      layerId: hit.layer.id,
      startPx: px,
      startPy: py,
      origLayer: deepClone(hit.layer),
      origGeom: { ...hit.geom },
      moved: false,
    };
    activeSnapGuides = { x: null, y: null };
    canvas.classList.add('is-dragging');

    if (prevSelected !== hit.layer.id) {
      closeInlineEditor(false);
      syncInspectorPanel();
      renderLayerList();
    }
    renderCanvas();
  });

  canvas.addEventListener('dblclick', (e) => {
    const { px, py } = getCanvasCoordsFromEvent(canvas, e.clientX, e.clientY);
    const hit = hitTestCanvas(px, py);
    if (!hit || !isInlineEditableLayer(hit.layer)) return;
    e.preventDefault();
    project.selectedLayerId = hit.layer.id;
    syncInspectorPanel();
    renderLayerList();
    renderCanvas().then(() => {
      openInlineEditor(hit.layer);
    });
  });

  canvas.addEventListener('pointermove', (e) => {
    if (!dragState || e.pointerId !== dragState.pointerId) return;
    const layer = project.layers.find((l) => l.id === dragState.layerId);
    if (!layer) return;

    const { px, py } = getCanvasCoordsFromEvent(canvas, e.clientX, e.clientY);
    const dx = px - dragState.startPx;
    const dy = py - dragState.startPy;

    if (Math.abs(dx) > 1.5 || Math.abs(dy) > 1.5) {
      dragState.moved = true;
    }

    const fmt = FORMATS[project.format] || FORMATS.story;
    const W = fmt.width;
    const H = fmt.height;

    if (dragState.mode === 'move') {
      let nextX = clamp(Math.round(dragState.origLayer.x + dx), 40, W - 40);
      let nextY = clamp(Math.round(dragState.origLayer.y + dy), 40, H - 40);

      if (Math.abs(nextX - W / 2) <= SNAP_THRESHOLD) {
        nextX = W / 2;
        activeSnapGuides.x = W / 2;
      } else {
        activeSnapGuides.x = null;
      }

      if (Math.abs(nextY - H / 2) <= SNAP_THRESHOLD) {
        nextY = H / 2;
        activeSnapGuides.y = H / 2;
      } else {
        activeSnapGuides.y = null;
      }

      layer.x = nextX;
      layer.y = nextY;
    } else if (dragState.mode === 'resize') {
      const hnd = dragState.handle;
      if (hnd === 'w' || hnd === 'e') {
        const nextW = clamp(Math.round(2 * Math.abs(px - dragState.origLayer.x)), 240, 1000);
        layer.width = Math.round(nextW / 10) * 10;
      } else {
        const dStart = Math.max(24, Math.hypot(dragState.startPx - dragState.origLayer.x, dragState.startPy - dragState.origLayer.y));
        const dNow = Math.max(12, Math.hypot(px - dragState.origLayer.x, py - dragState.origLayer.y));
        const scale = clamp(dNow / dStart, 0.35, 2.8);

        if (layer.type === 'text') {
          layer.fontSize = clamp(Math.round((dragState.origLayer.fontSize || 42) * scale), 16, 130);
          layer.width = clamp(Math.round(((dragState.origLayer.width || 800) * (0.7 + 0.3 * scale)) / 10) * 10, 240, 980);
        } else if (layer.type === 'shelf') {
          layer.fontSize = clamp(Math.round((dragState.origLayer.fontSize || 25) * scale), 18, 44);
          layer.width = clamp(Math.round(((dragState.origLayer.width || 880) * scale) / 10) * 10, 360, 980);
        } else if (layer.type === 'logo') {
          layer.size = clamp(Math.round((dragState.origLayer.size || 150) * scale), 60, 360);
        } else if (layer.type === 'sticker') {
          layer.size = clamp(Math.round((dragState.origLayer.size || 84) * scale), 40, 260);
        } else if (layer.type === 'image') {
          layer.width = clamp(Math.round(((dragState.origLayer.width || 440) * scale) / 10) * 10, 120, 960);
        }
      }
      syncInspectorSlidersOnly();
    }

    updateLiveCoordsUI(layer);
    renderCanvas();
  });

  const endDrag = (e) => {
    if (!dragState || e.pointerId !== dragState.pointerId) return;
    const wasMoved = dragState.moved;
    dragState = null;
    activeSnapGuides = { x: null, y: null };
    canvas.classList.remove('is-dragging');
    try {
      canvas.releasePointerCapture(e.pointerId);
    } catch (_) {}
    if (wasMoved) {
      commitHistory();
      syncInspectorPanel();
    }
    renderCanvas();
  };

  canvas.addEventListener('pointerup', endDrag);
  canvas.addEventListener('pointercancel', endDrag);
}

/* -------------------------- Inspector & Layer List ------------------------ */
function getLayerTypeBadge(type) {
  switch (type) {
    case 'logo':
      return tAdmin('ig.layerTypeLogo');
    case 'shelf':
      return tAdmin('ig.layerTypeShelf');
    case 'sticker':
      return tAdmin('ig.layerTypeSticker');
    case 'image':
      return tAdmin('ig.layerTypeImage');
    case 'text':
    default:
      return tAdmin('ig.layerTypeText');
  }
}

function renderLayerList() {
  const listEl = document.getElementById('ig-layer-list');
  if (!listEl) return;
  listEl.replaceChildren();

  // Visual stack: top layer first -> bottom layer last
  const indices = [];
  for (let i = project.layers.length - 1; i >= 0; i--) indices.push(i);

  for (const idx of indices) {
    const layer = project.layers[idx];
    const isSelected = layer.id === project.selectedLayerId;

    const item = document.createElement('div');
    item.className = `ig-layer-item${isSelected ? ' is-selected' : ''}${layer.visible ? '' : ' is-hidden-layer'}`;
    item.setAttribute('role', 'option');
    item.setAttribute('aria-selected', isSelected ? 'true' : 'false');

    const selBtn = document.createElement('button');
    selBtn.type = 'button';
    selBtn.className = 'ig-layer-select-btn';
    selBtn.addEventListener('click', () => {
      project.selectedLayerId = layer.id;
      syncInspectorPanel();
      renderLayerList();
      renderCanvas();
    });

    const badge = document.createElement('span');
    badge.className = 'ig-layer-type-badge';
    badge.textContent = getLayerTypeBadge(layer.type);

    const nameSpan = document.createElement('span');
    nameSpan.className = 'ig-layer-item-name';
    nameSpan.textContent = layer.name || getLayerTypeBadge(layer.type);

    selBtn.append(badge, nameSpan);

    const visBtn = document.createElement('button');
    visBtn.type = 'button';
    visBtn.className = 'ig-layer-vis-btn';
    visBtn.setAttribute('aria-label', `${tAdmin('ig.layerVisibleSwitch')}: ${layer.name || ''}`);
    visBtn.setAttribute('aria-pressed', layer.visible ? 'true' : 'false');
    visBtn.innerHTML = layer.visible
      ? '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M1 12s4-7 11-7 11 7 11 7-4 7-11 7-11-7-11-7z"/><circle cx="12" cy="12" r="3"/></svg>'
      : '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M17.94 17.94A10.9 10.9 0 0 1 12 19c-7 0-11-7-11-7a21.8 21.8 0 0 1 5.06-5.94"/><path d="M9.9 4.24A10.9 10.9 0 0 1 12 4c7 0 11 7 11 7a21.8 21.8 0 0 1-3.16 4.19"/><line x1="1" y1="1" x2="23" y2="23"/></svg>';
    visBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      layer.visible = !layer.visible;
      commitHistory();
      syncInspectorPanel();
      renderLayerList();
      renderCanvas();
    });

    item.append(selBtn, visBtn);
    listEl.appendChild(item);
  }
}

function setTextValue(id, val) {
  const el = document.getElementById(id);
  if (el && el.textContent !== val) el.textContent = val;
}

function setInputValue(id, val) {
  const el = document.getElementById(id);
  if (!el) return;
  if (document.activeElement !== el) {
    el.value = String(val ?? '');
  }
}

function syncInspectorSlidersOnly() {
  const layer = getSelectedLayer();
  if (!layer) return;
  if (layer.type === 'text') {
    setInputValue('ig-layer-fontsize-range', layer.fontSize);
    setTextValue('ig-layer-fontsize-val', `${layer.fontSize} px`);
    setInputValue('ig-layer-width-range', layer.width);
    setTextValue('ig-layer-width-val', `${layer.width} px`);
  } else if (layer.type === 'shelf') {
    setInputValue('ig-shelf-width-range', layer.width);
    setTextValue('ig-shelf-width-val', `${layer.width} px`);
    setInputValue('ig-shelf-size-range', layer.fontSize);
    setTextValue('ig-shelf-size-val', `${layer.fontSize} px`);
  } else if (layer.type === 'logo') {
    setInputValue('ig-logo-size-range', layer.size);
    setTextValue('ig-logo-size-val', `${layer.size} px`);
  } else if (layer.type === 'sticker') {
    setInputValue('ig-sticker-size-range', layer.size);
    setTextValue('ig-sticker-size-val', `${layer.size} px`);
  } else if (layer.type === 'image') {
    setInputValue('ig-image-width-range', layer.width);
    setTextValue('ig-image-width-val', `${layer.width} px`);
  }
}

function syncInspectorPanel() {
  const layer = getSelectedLayer();
  const idx = layer ? project.layers.indexOf(layer) : -1;

  updateLiveCoordsUI(layer);

  const upBtn = document.getElementById('ig-layer-up-btn');
  const downBtn = document.getElementById('ig-layer-down-btn');
  const centerBtn = document.getElementById('ig-layer-center-btn');
  const dupBtn = document.getElementById('ig-layer-dup-btn');
  const delBtn = document.getElementById('ig-layer-del-btn');

  if (upBtn) upBtn.disabled = !layer || idx >= project.layers.length - 1;
  if (downBtn) downBtn.disabled = !layer || idx <= 0;
  if (centerBtn) centerBtn.disabled = !layer;
  if (dupBtn) dupBtn.disabled = !layer;
  if (delBtn) delBtn.disabled = !layer;

  const emptyEl = document.getElementById('ig-panel-empty');
  const commonEl = document.getElementById('ig-panel-common');
  const textEl = document.getElementById('ig-panel-text');
  const shelfEl = document.getElementById('ig-panel-shelf');
  const stickerEl = document.getElementById('ig-panel-sticker');
  const logoEl = document.getElementById('ig-panel-logo');
  const imageEl = document.getElementById('ig-panel-image');

  if (emptyEl) emptyEl.hidden = Boolean(layer);
  if (commonEl) commonEl.hidden = !layer;
  if (textEl) textEl.hidden = !layer || layer.type !== 'text';
  if (shelfEl) shelfEl.hidden = !layer || layer.type !== 'shelf';
  if (stickerEl) stickerEl.hidden = !layer || layer.type !== 'sticker';
  if (logoEl) logoEl.hidden = !layer || layer.type !== 'logo';
  if (imageEl) imageEl.hidden = !layer || layer.type !== 'image';

  if (!layer) return;

  setInputValue('ig-layer-name-input', layer.name || '');
  const visToggle = document.getElementById('ig-layer-visible');
  if (visToggle) visToggle.checked = Boolean(layer.visible);
  setInputValue('ig-layer-opacity-range', layer.opacity ?? 100);
  setTextValue('ig-layer-opacity-val', `${layer.opacity ?? 100}%`);

  if (layer.type === 'text') {
    setInputValue('ig-layer-text-input', layer.text || '');
    document.querySelectorAll('[data-ig-layer-font]').forEach((b) => {
      const act = b.dataset.igLayerFont === (layer.fontId || 'fraunces');
      b.classList.toggle('is-active', act);
      b.setAttribute('aria-pressed', act ? 'true' : 'false');
    });
    setInputValue('ig-layer-fontsize-range', layer.fontSize || 42);
    setTextValue('ig-layer-fontsize-val', `${layer.fontSize || 42} px`);
    setInputValue('ig-layer-width-range', layer.width || 840);
    setTextValue('ig-layer-width-val', `${layer.width || 840} px`);
    const lh = Number(layer.lineHeight || 1.25);
    setInputValue('ig-layer-lh-range', lh);
    setTextValue('ig-layer-lh-val', lh.toFixed(2));
    const ls = Number(layer.letterSpacing || 0);
    setInputValue('ig-layer-ls-range', ls);
    setTextValue('ig-layer-ls-val', `${ls} px`);

    document.querySelectorAll('[data-ig-layer-align]').forEach((b) => {
      const act = b.dataset.igLayerAlign === (layer.align || 'center');
      b.classList.toggle('is-active', act);
      b.setAttribute('aria-pressed', act ? 'true' : 'false');
    });

    const uc = document.getElementById('ig-layer-uppercase');
    if (uc) uc.checked = Boolean(layer.uppercase);
    const rt = document.getElementById('ig-layer-rule');
    if (rt) rt.checked = Boolean(layer.ruleTop);

    const col = normalizeHex(layer.color, '#f7f2e9');
    const bCol = normalizeHex(layer.boldColor, '#e8c766');
    setInputValue('ig-layer-color-input', col);
    setTextValue('ig-layer-color-hex', col.toUpperCase());
    setInputValue('ig-layer-boldcolor-input', bCol);
    setTextValue('ig-layer-boldcolor-hex', bCol.toUpperCase());
  } else if (layer.type === 'shelf') {
    document.querySelectorAll('[data-ig-shelf-cols]').forEach((b) => {
      const act = Number(b.dataset.igShelfCols) === Number(layer.cols || 3);
      b.classList.toggle('is-active', act);
      b.setAttribute('aria-pressed', act ? 'true' : 'false');
    });
    document.querySelectorAll('[data-ig-shelf-style]').forEach((b) => {
      const act = b.dataset.igShelfStyle === (layer.style || 'hairline');
      b.classList.toggle('is-active', act);
      b.setAttribute('aria-pressed', act ? 'true' : 'false');
    });
    setInputValue('ig-shelf-width-range', layer.width || 880);
    setTextValue('ig-shelf-width-val', `${layer.width || 880} px`);
    setInputValue('ig-shelf-size-range', layer.fontSize || 25);
    setTextValue('ig-shelf-size-val', `${layer.fontSize || 25} px`);

    const cols = Number(layer.cols || 3);
    [1, 2, 3].forEach((n) => {
      const card = document.getElementById(`ig-shelf-col-card-${n}`);
      if (card) card.hidden = n > cols;
    });
    setInputValue('ig-col1-label', layer.col1Label || '');
    setInputValue('ig-col1-val', layer.col1Val || '');
    setInputValue('ig-col2-label', layer.col2Label || '');
    setInputValue('ig-col2-val', layer.col2Val || '');
    setInputValue('ig-col3-label', layer.col3Label || '');
    setInputValue('ig-col3-val', layer.col3Val || '');

    const col = normalizeHex(layer.color, '#f7f2e9');
    const acc = normalizeHex(layer.accentColor, '#e8c766');
    setInputValue('ig-shelf-color-input', col);
    setTextValue('ig-shelf-color-hex', col.toUpperCase());
    setInputValue('ig-shelf-accent-input', acc);
    setTextValue('ig-shelf-accent-hex', acc.toUpperCase());
  } else if (layer.type === 'sticker') {
    document.querySelectorAll('[data-ig-sticker]').forEach((b) => {
      const act = b.dataset.igSticker === (layer.stickerId || 'clock');
      b.classList.toggle('is-active', act);
      b.setAttribute('aria-pressed', act ? 'true' : 'false');
    });
    setInputValue('ig-sticker-size-range', layer.size || 84);
    setTextValue('ig-sticker-size-val', `${layer.size || 84} px`);
    const col = normalizeHex(layer.color, '#e8c766');
    const acc = normalizeHex(layer.accentColor, '#963d22');
    setInputValue('ig-sticker-color-input', col);
    setTextValue('ig-sticker-color-hex', col.toUpperCase());
    setInputValue('ig-sticker-accent-input', acc);
    setTextValue('ig-sticker-accent-hex', acc.toUpperCase());
  } else if (layer.type === 'logo') {
    document.querySelectorAll('[data-ig-logo-mode]').forEach((b) => {
      const act = b.dataset.igLogoMode === (layer.logoMode || 'isotipo');
      b.classList.toggle('is-active', act);
      b.setAttribute('aria-pressed', act ? 'true' : 'false');
    });
    setInputValue('ig-logo-sig-input', layer.sigText || 'Can Trencadís');
    setInputValue('ig-logo-size-range', layer.size || 156);
    setTextValue('ig-logo-size-val', `${layer.size || 156} px`);
    const halo = document.getElementById('ig-logo-halo-toggle');
    if (halo) halo.checked = Boolean(layer.halo);
    const col = normalizeHex(layer.color, '#e8c766');
    setInputValue('ig-logo-color-input', col);
    setTextValue('ig-logo-color-hex', col.toUpperCase());
  } else if (layer.type === 'image') {
    setInputValue('ig-image-width-range', layer.width || 440);
    setTextValue('ig-image-width-val', `${layer.width || 440} px`);
    setInputValue('ig-image-radius-range', layer.radius ?? 18);
    setTextValue('ig-image-radius-val', `${layer.radius ?? 18} px`);
    const bdr = document.getElementById('ig-image-border-toggle');
    if (bdr) bdr.checked = Boolean(layer.borderGold);
  }
}

function syncBackgroundAndToolbarUI() {
  document.querySelectorAll('[data-ig-format]').forEach((b) => {
    const act = b.dataset.igFormat === project.format;
    b.classList.toggle('is-active', act);
    b.setAttribute('aria-pressed', act ? 'true' : 'false');
  });

  document.querySelectorAll('[data-ig-copy-lang]').forEach((b) => {
    const act = b.dataset.igCopyLang === project.copyLang;
    b.classList.toggle('is-active', act);
    b.setAttribute('aria-pressed', act ? 'true' : 'false');
  });

  document.querySelectorAll('[data-ig-template]').forEach((b) => {
    const act = b.dataset.igTemplate === project.template;
    b.classList.toggle('is-active', act);
    b.setAttribute('aria-pressed', act ? 'true' : 'false');
  });

  const safeToggle = document.getElementById('ig-safe-zones-toggle');
  if (safeToggle) safeToggle.checked = Boolean(project.showSafeZones);
  const safeOverlay = document.getElementById('ig-safe-overlay');
  if (safeOverlay) safeOverlay.hidden = !(project.showSafeZones && project.format === 'story');

  document.querySelectorAll('[data-ig-solid]').forEach((b) => {
    const act = project.bgKind === 'solid' && b.dataset.igSolid === project.solidId;
    b.classList.toggle('is-active', act);
    b.setAttribute('aria-pressed', act ? 'true' : 'false');
  });

  const bgHex = normalizeHex(project.bgColor, '#0d1912');
  setInputValue('ig-bg-color-input', bgHex);
  setTextValue('ig-bg-color-hex', bgHex.toUpperCase());

  document.querySelectorAll('[data-ig-photo]').forEach((b) => {
    const act = project.bgKind === 'photo' && !project.customPhotoSrc && b.dataset.igPhoto === project.photoSrc;
    b.classList.toggle('is-active', act);
    b.setAttribute('aria-pressed', act ? 'true' : 'false');
  });

  const clearBgBtn = document.getElementById('ig-clear-photo-btn');
  if (clearBgBtn) clearBgBtn.hidden = !project.customPhotoSrc;

  setInputValue('ig-overlay-range', project.overlayPct ?? 68);
  setTextValue('ig-overlay-val', `${project.overlayPct ?? 68}%`);
  setInputValue('ig-zoom-range', project.photoZoom ?? 100);
  setTextValue('ig-zoom-val', `${project.photoZoom ?? 100}%`);
  setInputValue('ig-offset-x-range', project.photoOffsetX ?? 0);
  setTextValue('ig-offset-x-val', `${project.photoOffsetX ?? 0}%`);
  setInputValue('ig-offset-y-range', project.photoOffsetY ?? 0);
  setTextValue('ig-offset-y-val', `${project.photoOffsetY ?? 0}%`);

  const vig = document.getElementById('ig-vignette-toggle');
  if (vig) vig.checked = Boolean(project.vignette);

  document.querySelectorAll('[data-ig-frame]').forEach((b) => {
    const act = b.dataset.igFrame === (project.frameMode || 'none');
    b.classList.toggle('is-active', act);
    b.setAttribute('aria-pressed', act ? 'true' : 'false');
  });
  setInputValue('ig-frame-margin-range', project.frameMargin ?? 44);
  setTextValue('ig-frame-margin-val', `${project.frameMargin ?? 44} px`);

  const fmt = FORMATS[project.format] || FORMATS.story;
  setTextValue('ig-dim-badge', tAdmin(fmt.badgeKey));

  const stage = document.getElementById('ig-canvas-stage');
  if (stage) {
    stage.classList.toggle('is-post', project.format === 'post');
    stage.classList.toggle('is-square', project.format === 'square');
    stage.classList.toggle('is-zoom-75', project.previewZoom === '75');
    stage.classList.toggle('is-zoom-100', project.previewZoom === '100');
  }

  document.querySelectorAll('[data-ig-preview-zoom]').forEach((b) => {
    const act = b.dataset.igPreviewZoom === (project.previewZoom || 'fit');
    b.classList.toggle('is-active', act);
    b.setAttribute('aria-pressed', act ? 'true' : 'false');
  });
}

function syncAllUI() {
  syncBackgroundAndToolbarUI();
  renderLayerList();
  syncInspectorPanel();
}

/* --------------------------- Saved Projects CRUD -------------------------- */
function loadSavedProjects() {
  try {
    const raw = localStorage.getItem(PROJECTS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch (_) {}

  // Migrate legacy single/array presets if present
  const migrated = [];
  try {
    const legacyList = JSON.parse(localStorage.getItem(LEGACY_TEMPLATES_KEY) || '[]');
    if (Array.isArray(legacyList)) {
      legacyList.forEach((item) => {
        if (item && item.name && item.data) {
          migrated.push({ id: item.id || makeId('proj'), name: item.name, updatedAt: Date.now(), data: item.data });
        }
      });
    }
    const legacySingle = localStorage.getItem(LEGACY_PRESET_KEY);
    if (legacySingle) {
      const parsedSingle = JSON.parse(legacySingle);
      if (parsedSingle && !migrated.length) {
        migrated.push({ id: makeId('proj'), name: 'Diseño anterior', updatedAt: Date.now(), data: parsedSingle });
      }
    }
  } catch (_) {}
  return migrated;
}

function saveProjectsList(list) {
  try {
    localStorage.setItem(PROJECTS_STORAGE_KEY, JSON.stringify(list));
  } catch (_) {}
}

function refreshSavedProjectsDropdown() {
  const selectEl = document.getElementById('ig-saved-tpl-select');
  const delBtn = document.getElementById('ig-delete-tpl-btn');
  if (!selectEl) return;

  const list = loadSavedProjects();
  const prev = selectedProjectId;
  selectEl.replaceChildren();

  const emptyOpt = document.createElement('option');
  emptyOpt.value = '';
  emptyOpt.textContent = tAdmin('ig.savedNoneOption');
  selectEl.appendChild(emptyOpt);

  list.forEach((entry) => {
    const opt = document.createElement('option');
    opt.value = entry.id;
    opt.textContent = entry.name;
    selectEl.appendChild(opt);
  });

  if (prev && list.some((e) => e.id === prev)) {
    selectEl.value = prev;
  } else {
    selectedProjectId = '';
    selectEl.value = '';
  }

  if (delBtn) delBtn.disabled = !selectedProjectId;
}

function hydrateProjectObject(rawData) {
  if (rawData && rawData.version === 2 && Array.isArray(rawData.layers)) {
    const base = buildPresetProject(rawData.template || 'official', rawData.copyLang || 'ca', rawData.format || 'story');
    return {
      ...base,
      ...deepClone(rawData),
      version: 2,
      layers: deepClone(rawData.layers),
    };
  }
  // Legacy v1 object migration into layers
  const fmt = rawData?.format || 'story';
  const lang = rawData?.copyLang || 'ca';
  const base = buildPresetProject(rawData?.template || 'official', lang, fmt);
  if (rawData && typeof rawData === 'object') {
    base.bgKind = rawData.bgKind || base.bgKind;
    base.bgColor = rawData.bgColor || base.bgColor;
    base.photoSrc = rawData.photoSrc || base.photoSrc;
    base.customPhotoSrc = rawData.customPhotoSrc || '';
    if (typeof rawData.overlayPct === 'number') base.overlayPct = rawData.overlayPct;
    const headL = base.layers.find((l) => l.id === 'layer-headline');
    if (headL && rawData.headline) headL.text = rawData.headline;
  }
  return base;
}

/* ----------------------------- Event Wiring ------------------------------- */
function switchFormat(nextFormat) {
  if (!FORMATS[nextFormat] || project.format === nextFormat) return;
  const oldH = (FORMATS[project.format] || FORMATS.story).height;
  const newH = FORMATS[nextFormat].height;
  const ratioY = newH / oldH;

  project.format = nextFormat;
  project.layers.forEach((layer) => {
    layer.y = clamp(Math.round(layer.y * ratioY), 70, newH - 70);
  });

  commitHistory();
  syncAllUI();
  renderCanvas();
}

function bindEvents() {
  // Format pills (top toolbar)
  document.querySelectorAll('[data-ig-format]').forEach((btn) => {
    btn.addEventListener('click', () => {
      closeInlineEditor(false);
      switchFormat(btn.dataset.igFormat);
    });
  });

  // Inline Canvas Text / Shelf Editor
  document.getElementById('ig-inline-edit-btn')?.addEventListener('click', () => {
    const layer = getSelectedLayer();
    if (isInlineEditableLayer(layer)) openInlineEditor(layer);
  });

  document.getElementById('ig-inline-done-btn')?.addEventListener('click', () => {
    closeInlineEditor(true);
  });

  document.getElementById('ig-inline-textarea')?.addEventListener('input', (e) => {
    const layer = project.layers.find((l) => l.id === inlineEditingLayerId) || getSelectedLayer();
    if (!isInlineEditableLayer(layer)) return;
    if (layer.type === 'shelf') {
      applyInlineTextToShelf(layer, e.target.value);
      setInputValue('ig-col1-label', layer.col1Label || '');
      setInputValue('ig-col1-val', layer.col1Val || '');
      setInputValue('ig-col2-label', layer.col2Label || '');
      setInputValue('ig-col2-val', layer.col2Val || '');
      setInputValue('ig-col3-label', layer.col3Label || '');
      setInputValue('ig-col3-val', layer.col3Val || '');
    } else {
      layer.text = e.target.value;
      setInputValue('ig-layer-text-input', layer.text);
    }
    renderCanvas();
    scheduleInputCommit();
  });

  document.getElementById('ig-inline-textarea')?.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' || ((e.ctrlKey || e.metaKey) && e.key === 'Enter')) {
      e.preventDefault();
      closeInlineEditor(true);
    }
  });

  window.addEventListener('resize', () => {
    const sel = getSelectedLayer();
    const geom = sel ? lastLayerBoxes.get(sel.id) : null;
    updateInlineEditOverlay(geom, sel);
  });

  // Undo / Redo buttons
  document.getElementById('ig-undo-btn')?.addEventListener('click', undoHistory);
  document.getElementById('ig-redo-btn')?.addEventListener('click', redoHistory);

  // Add Text Layer
  document.getElementById('ig-add-text-btn')?.addEventListener('click', () => {
    const H = (FORMATS[project.format] || FORMATS.story).height;
    const newLayer = {
      id: makeId('text'),
      type: 'text',
      name: `Texto ${project.layers.filter((l) => l.type === 'text').length + 1}`,
      visible: true,
      opacity: 100,
      x: 540,
      y: Math.round(H * 0.5),
      width: 780,
      text: 'Texto libre · **Destacado**',
      fontId: 'fraunces',
      fontSize: 44,
      fontWeight: 600,
      lineHeight: 1.25,
      letterSpacing: 0,
      align: 'center',
      uppercase: false,
      ruleTop: false,
      color: '#f7f2e9',
      boldColor: '#e8c766',
    };
    project.layers.push(newLayer);
    project.selectedLayerId = newLayer.id;
    commitHistory();
    syncAllUI();
    renderCanvas();
  });

  // Add Shelf Layer
  document.getElementById('ig-add-shelf-btn')?.addEventListener('click', () => {
    const H = (FORMATS[project.format] || FORMATS.story).height;
    const newLayer = {
      id: makeId('shelf'),
      type: 'shelf',
      name: `Horarios ${project.layers.filter((l) => l.type === 'shelf').length + 1}`,
      visible: true,
      opacity: 100,
      x: 540,
      y: Math.round(H * 0.68),
      width: 860,
      fontSize: 24,
      cols: 2,
      style: 'glass',
      col1Label: 'MEDIODÍA',
      col1Val: '13:00 – 16:00',
      col2Label: 'NOCHE',
      col2Val: '20:00 – 23:30',
      col3Label: 'TELÉFONO',
      col3Val: '934 50 89 78',
      color: '#f7f2e9',
      accentColor: '#e8c766',
    };
    project.layers.push(newLayer);
    project.selectedLayerId = newLayer.id;
    commitHistory();
    syncAllUI();
    renderCanvas();
  });

  // Add Sticker Layer
  document.getElementById('ig-add-sticker-btn')?.addEventListener('click', () => {
    const H = (FORMATS[project.format] || FORMATS.story).height;
    const newLayer = {
      id: makeId('sticker'),
      type: 'sticker',
      name: `Sticker ${project.layers.filter((l) => l.type === 'sticker').length + 1}`,
      visible: true,
      opacity: 100,
      x: 540,
      y: Math.round(H * 0.42),
      stickerId: 'stars',
      size: 110,
      color: '#e8c766',
      accentColor: '#963d22',
    };
    project.layers.push(newLayer);
    project.selectedLayerId = newLayer.id;
    commitHistory();
    syncAllUI();
    renderCanvas();
  });

  // Add Floating Photo Layer
  document.getElementById('ig-add-photo-input')?.addEventListener('change', (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      const dataUrl = String(reader.result || '');
      if (!dataUrl) return;
      const img = await loadBitmap(dataUrl);
      const H = (FORMATS[project.format] || FORMATS.story).height;
      const naturalRatio = img && img.naturalHeight ? img.naturalWidth / img.naturalHeight : 4 / 3;
      const newLayer = {
        id: makeId('img'),
        type: 'image',
        name: file.name.replace(/\.[^.]+$/, '').slice(0, 26) || 'Foto añadida',
        visible: true,
        opacity: 100,
        x: 540,
        y: Math.round(H * 0.5),
        src: dataUrl,
        width: 460,
        naturalRatio,
        radius: 18,
        borderGold: true,
      };
      project.layers.push(newLayer);
      project.selectedLayerId = newLayer.id;
      commitHistory();
      syncAllUI();
      renderCanvas();
      showAdminToast(tAdmin('ig.photoLoadedToast'), 'success');
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  });

  // Layer ordering & actions bar
  document.getElementById('ig-layer-up-btn')?.addEventListener('click', () => {
    const idx = project.layers.findIndex((l) => l.id === project.selectedLayerId);
    if (idx < 0 || idx >= project.layers.length - 1) return;
    const [item] = project.layers.splice(idx, 1);
    project.layers.splice(idx + 1, 0, item);
    commitHistory();
    syncAllUI();
    renderCanvas();
  });

  document.getElementById('ig-layer-down-btn')?.addEventListener('click', () => {
    const idx = project.layers.findIndex((l) => l.id === project.selectedLayerId);
    if (idx <= 0) return;
    const [item] = project.layers.splice(idx, 1);
    project.layers.splice(idx - 1, 0, item);
    commitHistory();
    syncAllUI();
    renderCanvas();
  });

  document.getElementById('ig-layer-center-btn')?.addEventListener('click', () => {
    const layer = getSelectedLayer();
    if (!layer) return;
    layer.x = 540;
    commitHistory();
    syncInspectorPanel();
    renderCanvas();
  });

  document.getElementById('ig-layer-dup-btn')?.addEventListener('click', () => {
    const idx = project.layers.findIndex((l) => l.id === project.selectedLayerId);
    if (idx < 0) return;
    const clone = deepClone(project.layers[idx]);
    clone.id = makeId(clone.type);
    clone.name = `${clone.name || clone.type} (copia)`;
    clone.x = clamp(clone.x + 24, 60, 1020);
    clone.y = clamp(clone.y + 28, 60, (FORMATS[project.format] || FORMATS.story).height - 60);
    project.layers.splice(idx + 1, 0, clone);
    project.selectedLayerId = clone.id;
    commitHistory();
    syncAllUI();
    renderCanvas();
  });

  document.getElementById('ig-layer-del-btn')?.addEventListener('click', () => {
    const idx = project.layers.findIndex((l) => l.id === project.selectedLayerId);
    if (idx < 0) return;
    project.layers.splice(idx, 1);
    project.selectedLayerId = project.layers[Math.min(idx, project.layers.length - 1)]?.id || '';
    commitHistory();
    syncAllUI();
    renderCanvas();
  });

  // Common Inspector Inputs
  document.getElementById('ig-layer-name-input')?.addEventListener('input', (e) => {
    const layer = getSelectedLayer();
    if (!layer) return;
    layer.name = e.target.value;
    renderLayerList();
    scheduleInputCommit();
  });

  document.getElementById('ig-layer-visible')?.addEventListener('change', (e) => {
    const layer = getSelectedLayer();
    if (!layer) return;
    layer.visible = Boolean(e.target.checked);
    commitHistory();
    renderLayerList();
    renderCanvas();
  });

  document.getElementById('ig-layer-opacity-range')?.addEventListener('input', (e) => {
    const layer = getSelectedLayer();
    if (!layer) return;
    layer.opacity = Number(e.target.value);
    setTextValue('ig-layer-opacity-val', `${layer.opacity}%`);
    renderCanvas();
    scheduleInputCommit();
  });

  // Text Layer Inspector Inputs
  document.getElementById('ig-layer-text-input')?.addEventListener('input', (e) => {
    const layer = getSelectedLayer();
    if (!layer || layer.type !== 'text') return;
    layer.text = e.target.value;
    renderCanvas();
    scheduleInputCommit();
  });

  document.querySelectorAll('[data-ig-layer-font]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const layer = getSelectedLayer();
      if (!layer || layer.type !== 'text') return;
      layer.fontId = btn.dataset.igLayerFont;
      commitHistory();
      syncInspectorPanel();
      renderCanvas();
    });
  });

  document.getElementById('ig-layer-fontsize-range')?.addEventListener('input', (e) => {
    const layer = getSelectedLayer();
    if (!layer || layer.type !== 'text') return;
    layer.fontSize = Number(e.target.value);
    setTextValue('ig-layer-fontsize-val', `${layer.fontSize} px`);
    renderCanvas();
    scheduleInputCommit();
  });

  document.getElementById('ig-layer-width-range')?.addEventListener('input', (e) => {
    const layer = getSelectedLayer();
    if (!layer || layer.type !== 'text') return;
    layer.width = Number(e.target.value);
    setTextValue('ig-layer-width-val', `${layer.width} px`);
    renderCanvas();
    scheduleInputCommit();
  });

  document.getElementById('ig-layer-lh-range')?.addEventListener('input', (e) => {
    const layer = getSelectedLayer();
    if (!layer || layer.type !== 'text') return;
    layer.lineHeight = Number(e.target.value);
    setTextValue('ig-layer-lh-val', layer.lineHeight.toFixed(2));
    renderCanvas();
    scheduleInputCommit();
  });

  document.getElementById('ig-layer-ls-range')?.addEventListener('input', (e) => {
    const layer = getSelectedLayer();
    if (!layer || layer.type !== 'text') return;
    layer.letterSpacing = Number(e.target.value);
    setTextValue('ig-layer-ls-val', `${layer.letterSpacing} px`);
    renderCanvas();
    scheduleInputCommit();
  });

  document.querySelectorAll('[data-ig-layer-align]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const layer = getSelectedLayer();
      if (!layer || layer.type !== 'text') return;
      layer.align = btn.dataset.igLayerAlign;
      commitHistory();
      syncInspectorPanel();
      renderCanvas();
    });
  });

  document.getElementById('ig-layer-uppercase')?.addEventListener('change', (e) => {
    const layer = getSelectedLayer();
    if (!layer || layer.type !== 'text') return;
    layer.uppercase = Boolean(e.target.checked);
    commitHistory();
    renderCanvas();
  });

  document.getElementById('ig-layer-rule')?.addEventListener('change', (e) => {
    const layer = getSelectedLayer();
    if (!layer || layer.type !== 'text') return;
    layer.ruleTop = Boolean(e.target.checked);
    commitHistory();
    renderCanvas();
  });

  document.getElementById('ig-layer-color-input')?.addEventListener('input', (e) => {
    const layer = getSelectedLayer();
    if (!layer || layer.type !== 'text') return;
    layer.color = normalizeHex(e.target.value, '#f7f2e9');
    setTextValue('ig-layer-color-hex', layer.color.toUpperCase());
    renderCanvas();
    scheduleInputCommit();
  });

  document.getElementById('ig-layer-boldcolor-input')?.addEventListener('input', (e) => {
    const layer = getSelectedLayer();
    if (!layer || layer.type !== 'text') return;
    layer.boldColor = normalizeHex(e.target.value, '#e8c766');
    setTextValue('ig-layer-boldcolor-hex', layer.boldColor.toUpperCase());
    renderCanvas();
    scheduleInputCommit();
  });

  // Shelf Layer Inspector Inputs
  document.querySelectorAll('[data-ig-shelf-cols]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const layer = getSelectedLayer();
      if (!layer || layer.type !== 'shelf') return;
      layer.cols = Number(btn.dataset.igShelfCols) || 3;
      commitHistory();
      syncInspectorPanel();
      renderCanvas();
    });
  });

  document.querySelectorAll('[data-ig-shelf-style]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const layer = getSelectedLayer();
      if (!layer || layer.type !== 'shelf') return;
      layer.style = btn.dataset.igShelfStyle;
      commitHistory();
      syncInspectorPanel();
      renderCanvas();
    });
  });

  document.getElementById('ig-shelf-width-range')?.addEventListener('input', (e) => {
    const layer = getSelectedLayer();
    if (!layer || layer.type !== 'shelf') return;
    layer.width = Number(e.target.value);
    setTextValue('ig-shelf-width-val', `${layer.width} px`);
    renderCanvas();
    scheduleInputCommit();
  });

  document.getElementById('ig-shelf-size-range')?.addEventListener('input', (e) => {
    const layer = getSelectedLayer();
    if (!layer || layer.type !== 'shelf') return;
    layer.fontSize = Number(e.target.value);
    setTextValue('ig-shelf-size-val', `${layer.fontSize} px`);
    renderCanvas();
    scheduleInputCommit();
  });

  [
    ['ig-col1-label', 'col1Label'],
    ['ig-col1-val', 'col1Val'],
    ['ig-col2-label', 'col2Label'],
    ['ig-col2-val', 'col2Val'],
    ['ig-col3-label', 'col3Label'],
    ['ig-col3-val', 'col3Val'],
  ].forEach(([elId, prop]) => {
    document.getElementById(elId)?.addEventListener('input', (e) => {
      const layer = getSelectedLayer();
      if (!layer || layer.type !== 'shelf') return;
      layer[prop] = e.target.value;
      renderCanvas();
      scheduleInputCommit();
    });
  });

  document.getElementById('ig-shelf-color-input')?.addEventListener('input', (e) => {
    const layer = getSelectedLayer();
    if (!layer || layer.type !== 'shelf') return;
    layer.color = normalizeHex(e.target.value, '#f7f2e9');
    setTextValue('ig-shelf-color-hex', layer.color.toUpperCase());
    renderCanvas();
    scheduleInputCommit();
  });

  document.getElementById('ig-shelf-accent-input')?.addEventListener('input', (e) => {
    const layer = getSelectedLayer();
    if (!layer || layer.type !== 'shelf') return;
    layer.accentColor = normalizeHex(e.target.value, '#e8c766');
    setTextValue('ig-shelf-accent-hex', layer.accentColor.toUpperCase());
    renderCanvas();
    scheduleInputCommit();
  });

  // Sticker Layer Inspector Inputs
  document.querySelectorAll('[data-ig-sticker]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const layer = getSelectedLayer();
      if (!layer || layer.type !== 'sticker') return;
      layer.stickerId = btn.dataset.igSticker;
      commitHistory();
      syncInspectorPanel();
      renderCanvas();
    });
  });

  document.getElementById('ig-sticker-size-range')?.addEventListener('input', (e) => {
    const layer = getSelectedLayer();
    if (!layer || layer.type !== 'sticker') return;
    layer.size = Number(e.target.value);
    setTextValue('ig-sticker-size-val', `${layer.size} px`);
    renderCanvas();
    scheduleInputCommit();
  });

  document.getElementById('ig-sticker-color-input')?.addEventListener('input', (e) => {
    const layer = getSelectedLayer();
    if (!layer || layer.type !== 'sticker') return;
    layer.color = normalizeHex(e.target.value, '#e8c766');
    setTextValue('ig-sticker-color-hex', layer.color.toUpperCase());
    renderCanvas();
    scheduleInputCommit();
  });

  document.getElementById('ig-sticker-accent-input')?.addEventListener('input', (e) => {
    const layer = getSelectedLayer();
    if (!layer || layer.type !== 'sticker') return;
    layer.accentColor = normalizeHex(e.target.value, '#963d22');
    setTextValue('ig-sticker-accent-hex', layer.accentColor.toUpperCase());
    renderCanvas();
    scheduleInputCommit();
  });

  // Logo Layer Inspector Inputs
  document.querySelectorAll('[data-ig-logo-mode]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const layer = getSelectedLayer();
      if (!layer || layer.type !== 'logo') return;
      layer.logoMode = btn.dataset.igLogoMode;
      commitHistory();
      syncInspectorPanel();
      renderCanvas();
    });
  });

  document.getElementById('ig-logo-sig-input')?.addEventListener('input', (e) => {
    const layer = getSelectedLayer();
    if (!layer || layer.type !== 'logo') return;
    layer.sigText = e.target.value;
    renderCanvas();
    scheduleInputCommit();
  });

  document.getElementById('ig-logo-size-range')?.addEventListener('input', (e) => {
    const layer = getSelectedLayer();
    if (!layer || layer.type !== 'logo') return;
    layer.size = Number(e.target.value);
    setTextValue('ig-logo-size-val', `${layer.size} px`);
    renderCanvas();
    scheduleInputCommit();
  });

  document.getElementById('ig-logo-halo-toggle')?.addEventListener('change', (e) => {
    const layer = getSelectedLayer();
    if (!layer || layer.type !== 'logo') return;
    layer.halo = Boolean(e.target.checked);
    commitHistory();
    renderCanvas();
  });

  document.getElementById('ig-logo-color-input')?.addEventListener('input', (e) => {
    const layer = getSelectedLayer();
    if (!layer || layer.type !== 'logo') return;
    layer.color = normalizeHex(e.target.value, '#e8c766');
    setTextValue('ig-logo-color-hex', layer.color.toUpperCase());
    renderCanvas();
    scheduleInputCommit();
  });

  // Floating Image Layer Inspector Inputs
  document.getElementById('ig-image-width-range')?.addEventListener('input', (e) => {
    const layer = getSelectedLayer();
    if (!layer || layer.type !== 'image') return;
    layer.width = Number(e.target.value);
    setTextValue('ig-image-width-val', `${layer.width} px`);
    renderCanvas();
    scheduleInputCommit();
  });

  document.getElementById('ig-image-radius-range')?.addEventListener('input', (e) => {
    const layer = getSelectedLayer();
    if (!layer || layer.type !== 'image') return;
    layer.radius = Number(e.target.value);
    setTextValue('ig-image-radius-val', `${layer.radius} px`);
    renderCanvas();
    scheduleInputCommit();
  });

  document.getElementById('ig-image-border-toggle')?.addEventListener('change', (e) => {
    const layer = getSelectedLayer();
    if (!layer || layer.type !== 'image') return;
    layer.borderGold = Boolean(e.target.checked);
    commitHistory();
    renderCanvas();
  });

  // Background & Safe-Zone Accordion
  document.getElementById('ig-safe-zones-toggle')?.addEventListener('change', (e) => {
    project.showSafeZones = Boolean(e.target.checked);
    syncBackgroundAndToolbarUI();
  });

  document.querySelectorAll('[data-ig-solid]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.igSolid;
      project.bgKind = 'solid';
      project.solidId = id;
      project.bgColor = SOLID_PRESETS[id] || SOLID_PRESETS.emerald;
      commitHistory();
      syncBackgroundAndToolbarUI();
      renderCanvas();
    });
  });

  document.getElementById('ig-bg-color-input')?.addEventListener('input', (e) => {
    project.bgKind = 'solid';
    project.solidId = 'custom';
    project.bgColor = normalizeHex(e.target.value, '#0d1912');
    syncBackgroundAndToolbarUI();
    renderCanvas();
    scheduleInputCommit();
  });

  document.querySelectorAll('[data-ig-photo]').forEach((btn) => {
    btn.addEventListener('click', () => {
      project.bgKind = 'photo';
      project.customPhotoSrc = '';
      project.photoSrc = btn.dataset.igPhoto;
      commitHistory();
      syncBackgroundAndToolbarUI();
      renderCanvas();
    });
  });

  document.getElementById('ig-photo-input')?.addEventListener('change', (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      project.bgKind = 'photo';
      project.customPhotoSrc = String(reader.result || '');
      commitHistory();
      syncBackgroundAndToolbarUI();
      renderCanvas();
      showAdminToast(tAdmin('ig.photoLoadedToast'), 'success');
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  });

  document.getElementById('ig-clear-photo-btn')?.addEventListener('click', () => {
    project.customPhotoSrc = '';
    commitHistory();
    syncBackgroundAndToolbarUI();
    renderCanvas();
    showAdminToast(tAdmin('ig.photoClearedToast'), 'info');
  });

  document.getElementById('ig-overlay-range')?.addEventListener('input', (e) => {
    project.overlayPct = Number(e.target.value);
    setTextValue('ig-overlay-val', `${project.overlayPct}%`);
    renderCanvas();
    scheduleInputCommit();
  });

  document.getElementById('ig-zoom-range')?.addEventListener('input', (e) => {
    project.photoZoom = Number(e.target.value);
    setTextValue('ig-zoom-val', `${project.photoZoom}%`);
    renderCanvas();
    scheduleInputCommit();
  });

  document.getElementById('ig-offset-x-range')?.addEventListener('input', (e) => {
    project.photoOffsetX = Number(e.target.value);
    setTextValue('ig-offset-x-val', `${project.photoOffsetX}%`);
    renderCanvas();
    scheduleInputCommit();
  });

  document.getElementById('ig-offset-y-range')?.addEventListener('input', (e) => {
    project.photoOffsetY = Number(e.target.value);
    setTextValue('ig-offset-y-val', `${project.photoOffsetY}%`);
    renderCanvas();
    scheduleInputCommit();
  });

  document.getElementById('ig-vignette-toggle')?.addEventListener('change', (e) => {
    project.vignette = Boolean(e.target.checked);
    commitHistory();
    renderCanvas();
  });

  document.querySelectorAll('[data-ig-frame]').forEach((btn) => {
    btn.addEventListener('click', () => {
      project.frameMode = btn.dataset.igFrame;
      commitHistory();
      syncBackgroundAndToolbarUI();
      renderCanvas();
    });
  });

  document.getElementById('ig-frame-margin-range')?.addEventListener('input', (e) => {
    project.frameMargin = Number(e.target.value);
    setTextValue('ig-frame-margin-val', `${project.frameMargin} px`);
    renderCanvas();
    scheduleInputCommit();
  });

  // Quick Official Presets
  document.querySelectorAll('[data-ig-copy-lang]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const nextLang = btn.dataset.igCopyLang || 'ca';
      project = buildPresetProject(project.template || 'official', nextLang, project.format);
      commitHistory();
      syncAllUI();
      renderCanvas();
    });
  });

  document.querySelectorAll('[data-ig-template]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const tplId = btn.dataset.igTemplate || 'official';
      project = buildPresetProject(tplId, project.copyLang || 'ca', project.format);
      commitHistory();
      syncAllUI();
      renderCanvas();
    });
  });

  // Preview Zoom Pills
  document.querySelectorAll('[data-ig-preview-zoom]').forEach((btn) => {
    btn.addEventListener('click', () => {
      project.previewZoom = btn.dataset.igPreviewZoom || 'fit';
      syncBackgroundAndToolbarUI();
    });
  });

  // Saved Projects CRUD + JSON Export/Import
  document.getElementById('ig-save-named-tpl-btn')?.addEventListener('click', () => {
    const nameInput = document.getElementById('ig-tpl-name-input');
    const name = String(nameInput?.value || '').trim();
    if (!name) {
      showAdminToast(tAdmin('ig.tplNameRequiredToast'), 'warning');
      nameInput?.focus();
      return;
    }
    const list = loadSavedProjects();
    const existingIdx = list.findIndex((e) => e.name.toLowerCase() === name.toLowerCase());
    const entry = {
      id: existingIdx >= 0 ? list[existingIdx].id : makeId('proj'),
      name,
      updatedAt: Date.now(),
      data: deepClone(project),
    };
    if (existingIdx >= 0) {
      list[existingIdx] = entry;
    } else {
      list.unshift(entry);
    }
    saveProjectsList(list);
    selectedProjectId = entry.id;
    refreshSavedProjectsDropdown();
    showAdminToast(tAdmin('ig.tplSavedToast', { name }), 'success');
  });

  document.getElementById('ig-saved-tpl-select')?.addEventListener('change', (e) => {
    const id = e.target.value;
    selectedProjectId = id;
    const delBtn = document.getElementById('ig-delete-tpl-btn');
    if (delBtn) delBtn.disabled = !id;
    if (!id) return;

    const list = loadSavedProjects();
    const found = list.find((entry) => entry.id === id);
    if (!found || !found.data) return;
    project = hydrateProjectObject(found.data);
    const nameInput = document.getElementById('ig-tpl-name-input');
    if (nameInput) nameInput.value = found.name;
    commitHistory();
    syncAllUI();
    renderCanvas();
    showAdminToast(tAdmin('ig.tplLoadedToast', { name: found.name }), 'success');
  });

  document.getElementById('ig-delete-tpl-btn')?.addEventListener('click', () => {
    if (!selectedProjectId) return;
    const list = loadSavedProjects();
    const found = list.find((e) => e.id === selectedProjectId);
    const next = list.filter((e) => e.id !== selectedProjectId);
    saveProjectsList(next);
    selectedProjectId = '';
    refreshSavedProjectsDropdown();
    if (found) showAdminToast(tAdmin('ig.tplDeletedToast', { name: found.name }), 'info');
  });

  document.getElementById('ig-export-json-btn')?.addEventListener('click', () => {
    const blob = new Blob([JSON.stringify(project, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Can-Trencadis-IG-${project.format}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    showAdminToast(tAdmin('ig.jsonExportedToast'), 'success');
  });

  document.getElementById('ig-import-json-input')?.addEventListener('change', (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result || '{}'));
        if (!parsed || typeof parsed !== 'object' || (!Array.isArray(parsed.layers) && !parsed.headline)) {
          throw new Error('Invalid JSON');
        }
        project = hydrateProjectObject(parsed);
        commitHistory();
        syncAllUI();
        renderCanvas();
        showAdminToast(tAdmin('ig.jsonImportedToast'), 'success');
      } catch (_) {
        showAdminToast(tAdmin('ig.jsonInvalidToast'), 'error');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  });

  document.getElementById('ig-reset-btn')?.addEventListener('click', () => {
    project = buildPresetProject('official', project.copyLang || 'ca', 'story');
    commitHistory();
    syncAllUI();
    renderCanvas();
    showAdminToast(tAdmin('ig.resetToast'), 'info');
  });

  // Clean PNG HD Export (no selection box, no handles, no snap guides)
  const triggerExportPng = async () => {
    const canvas = document.getElementById('ig-canvas');
    if (!canvas) return;
    await renderCanvas({ exportClean: true });
    const fmt = FORMATS[project.format] || FORMATS.story;
    canvas.toBlob(
      (blob) => {
        if (!blob) return;
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = fmt.filename;
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), 1500);
        showAdminToast(tAdmin('ig.downloadedToast', { file: fmt.filename }), 'success');
        // Restore visual selection frame on live canvas after export
        renderCanvas();
      },
      'image/png',
      1.0
    );
  };

  document.getElementById('ig-download-top-btn')?.addEventListener('click', triggerExportPng);
  document.getElementById('ig-download-btn')?.addEventListener('click', triggerExportPng);

  document.getElementById('ig-share-btn')?.addEventListener('click', async () => {
    const canvas = document.getElementById('ig-canvas');
    if (!canvas) return;
    await renderCanvas({ exportClean: true });
    const fmt = FORMATS[project.format] || FORMATS.story;
    canvas.toBlob(async (blob) => {
      if (!blob) {
        renderCanvas();
        return;
      }
      try {
        const file = new File([blob], fmt.filename, { type: 'image/png' });
        if (navigator.share && navigator.canShare && navigator.canShare({ files: [file] })) {
          await navigator.share({
            files: [file],
            title: 'Can Trencadís · Instagram',
          });
          showAdminToast(tAdmin('ig.sharedToast'), 'success');
        } else {
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = fmt.filename;
          a.click();
          setTimeout(() => URL.revokeObjectURL(url), 1500);
          showAdminToast(tAdmin('ig.shareUnsupported'), 'info');
        }
      } catch (_) {
        renderCanvas();
      }
      renderCanvas();
    }, 'image/png', 1.0);
  });

  // Keyboard shortcuts (Ctrl+Z, Ctrl+Y, Delete, Arrow keys)
  document.addEventListener('keydown', (e) => {
    const activeTag = document.activeElement?.tagName;
    const isEditingField = activeTag === 'INPUT' || activeTag === 'TEXTAREA' || activeTag === 'SELECT';

    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
      if (isEditingField) return;
      e.preventDefault();
      if (e.shiftKey) {
        redoHistory();
      } else {
        undoHistory();
      }
      return;
    }

    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') {
      if (isEditingField) return;
      e.preventDefault();
      redoHistory();
      return;
    }

    if (isEditingField) return;

    const layer = getSelectedLayer();
    if (!layer) return;

    if (e.key === 'Delete' || e.key === 'Backspace') {
      e.preventDefault();
      const idx = project.layers.findIndex((l) => l.id === layer.id);
      if (idx >= 0) {
        project.layers.splice(idx, 1);
        project.selectedLayerId = project.layers[Math.min(idx, project.layers.length - 1)]?.id || '';
        commitHistory();
        syncAllUI();
        renderCanvas();
      }
      return;
    }

    const step = e.shiftKey ? 10 : 2;
    const fmt = FORMATS[project.format] || FORMATS.story;
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      layer.x = clamp(layer.x - step, 40, fmt.width - 40);
      syncInspectorPanel();
      renderCanvas();
      scheduleInputCommit();
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      layer.x = clamp(layer.x + step, 40, fmt.width - 40);
      syncInspectorPanel();
      renderCanvas();
      scheduleInputCommit();
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      layer.y = clamp(layer.y - step, 40, fmt.height - 40);
      syncInspectorPanel();
      renderCanvas();
      scheduleInputCommit();
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      layer.y = clamp(layer.y + step, 40, fmt.height - 40);
      syncInspectorPanel();
      renderCanvas();
      scheduleInputCommit();
    }
  });
}

/* ----------------------------- Bootstrap ---------------------------------- */
async function bootstrap() {
  initAdminShell('instagram');
  mountAdminAuthBar({
    localHint: tAdmin('ig.localHint'),
    onAuthChange: () => {
      syncAllUI();
      renderCanvas();
    },
  });

  const adminLang = getAdminLang();
  project = buildPresetProject('official', adminLang === 'es' || adminLang === 'en' ? adminLang : 'ca', 'story');
  resetHistory();

  preloadAssets();
  bindEvents();
  initCanvasPointerEvents();
  refreshSavedProjectsDropdown();
  syncAllUI();

  await ensureFontsLoaded();
  renderCanvas();

  window.addEventListener('ct:admin-lang-change', () => {
    refreshSavedProjectsDropdown();
    syncAllUI();
    renderCanvas();
  });
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', bootstrap, { once: true });
} else {
  bootstrap();
}
