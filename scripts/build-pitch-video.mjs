#!/usr/bin/env node
/**
 * Can Trencadis — Ultra-Cinematic Sales Film + Complete Interactive Dossier
 *
 * Single self-contained HTML file (docs/video-venta-can-trencadis.html) featuring:
 *   1. Cinema Mode: 14-scene / 6-act film with real live screenshots inside
 *      MacBook & iPhone frames, 6 clip-path transitions, mouse parallax,
 *      golden ember canvas FX, count-ups, subtitles, chapter drawer & ambient audio.
 *   2. Complete Dossier Mode (1-click toggle): searchable full breakdown of
 *      Historia & Brand, 21 pages, all 52 real dishes, 14 allergens, JS/CSS/Cloudflare
 *      architecture, 9 real screenshots gallery, honest pending list & editable quote.
 *
 * Usage:
 *   node scripts/build-pitch-video.mjs
 */

import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const OUT_FILE = path.join(ROOT, 'docs', 'video-venta-can-trencadis.html');

function esc(val) {
  return String(val ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function toWebpUri(absOrRel, maxW = 900, quality = 60) {
  const full = path.isAbsolute(absOrRel) ? absOrRel : path.join(ROOT, absOrRel);
  if (!fs.existsSync(full)) return '';
  const safe = path.basename(full).replace(/[^a-z0-9.]/gi, '_');
  const tmp = path.join('/tmp', `ct-full-${safe}.webp`);
  try {
    execFileSync('convert', [full, '-strip', '-resize', `${maxW}x>`, '-quality', String(quality), tmp], {
      stdio: 'ignore',
    });
    const buf = fs.readFileSync(tmp);
    fs.unlinkSync(tmp);
    return `data:image/webp;base64,${buf.toString('base64')}`;
  } catch {
    const ext = path.extname(full).toLowerCase();
    const mime = ext === '.png' ? 'image/png' : ext === '.webp' ? 'image/webp' : 'image/jpeg';
    return `data:${mime};base64,${fs.readFileSync(full).toString('base64')}`;
  }
}

console.log('[pitch-master] Reading real canonical data from repo...');
const contenido = JSON.parse(fs.readFileSync(path.join(ROOT, 'assets/data/contenido.json'), 'utf8'));
const menuJson = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data/menu.json'), 'utf8'));
const menuById = new Map((Array.isArray(menuJson) ? menuJson : []).map((m) => [m.id, m]));
const esI18n = JSON.parse(fs.readFileSync(path.join(ROOT, 'assets/data/i18n/es.json'), 'utf8'));
const hp = esI18n.historyPage || {};

const srcModules = fs.readdirSync(path.join(ROOT, 'src')).filter((f) => f.endsWith('.js')).sort();
const cssFiles = fs.readdirSync(path.join(ROOT, 'src/styles')).filter((f) => f.endsWith('.css')).sort();
const cfFunctions = [
  'functions/admin/_middleware.ts',
  'functions/admin/api/publish.ts',
  'functions/admin/api/logout.ts',
  'functions/admin.ts',
  'functions/admin.html.ts',
];
const netlifyFns = ['netlify/edge-functions/admin-auth.ts', 'netlify/edge-functions/admin-publish.ts'];

const CAT_LABELS = {
  pica: 'Per Compartir',
  horta: "De l'Hort",
  ous: 'Ous Estrellats',
  arrossos: 'Arrossos i Pasta',
  carns: 'Carns a la Brasa',
  mar: 'Del Mar i Llotja',
  postres: 'Postres i Celler',
};

const BLOCK_NON_DISH = new Set(['sala.webp', 'sobretaula.webp', 'terrassa.webp', 'barra.webp']);
const totalDishes = contenido.carta.reduce((s, c) => s + (c.platos?.length || 0), 0);
let realPhotoDishes = 0;

const dishesHtml = contenido.carta
  .map((cat) => {
    const label = CAT_LABELS[cat.id] || cat.id;
    const rows = (cat.platos || [])
      .map((dish) => {
        const en = menuById.get(dish.id) || {};
        const bn = path.basename(String(en.imagenUrl || en.image || '')).toLowerCase();
        const hasReal = en.hasPhoto !== false && bn && !BLOCK_NON_DISH.has(bn);
        if (hasReal) realPhotoDishes++;
        const algs = (Array.isArray(en.alergenos) && en.alergenos.length ? en.alergenos : dish.tags || []).join(', ');
        const price = `${(Number(dish.precio) || 0).toFixed(2).replace('.', ',')} €`;
        return `<tr class="searchable">
          <td><strong>${esc(dish.nombre)}</strong><br/><span class="tbl-sub">${esc(dish.descripcion || '')}</span></td>
          <td class="tbl-num">${esc(price)}</td>
          <td>${esc(algs || '—')}</td>
          <td>${hasReal ? '<span class="pill pill--ok">Foto real</span>' : '<span class="pill pill--wait">Foto en preparació</span>'}</td>
        </tr>`;
      })
      .join('');
    return `<div class="dossier-block">
      <h4 class="cat-h">${esc(label)} <span>${cat.platos.length} platos</span></h4>
      <div class="tbl-wrap"><table class="tbl"><thead><tr><th>Plato y descripción</th><th>Precio</th><th>Alérgenos / Etiquetas</th><th>Estado foto</th></tr></thead><tbody>${rows}</tbody></table></div>
    </div>`;
  })
  .join('');

const reviewsHtml = (contenido.resenas || [])
  .map(
    (r) => `<div class="card rv-card">
      <div class="stars">${'★'.repeat(r.puntos || 5)}</div>
      <p class="quote-txt">«${esc(r.cita)}»</p>
      <div class="quote-by"><strong>${esc(r.autor)}</strong> · ${esc(r.fuente)}</div>
    </div>`
  )
  .join('');

const PAGES_LIST = [
  ['index.html', 'Pública', 'Portada hero, filosofía, brasa, destacados, galería, menú mediodía, reseñas, mapa RGPD y reserva.'],
  ['carta.html', 'Pública', 'Carta interactiva completa (52 platos), filtros por categoría/14 alérgenos, ofertas, agotados y comanda.'],
  ['historia.html', 'Pública', 'Relato editorial Can Trencadís: origen del trencadís, brasa viva, fondo de roca y equipo (Santi, Shan, Patrick).'],
  ['eventos.html', 'Pública', 'Celebraciones, grupos y comidas de empresa con menú de grupo (37,50 €) y formulario directo.'],
  ['visita.html', 'Pública', 'Rambla del Poblenou, 88, horarios reales, coordenadas, transporte y mapa Google click-to-load.'],
  ['reservar.html', 'Conversión', 'Formulario completo de reservas con selector visual de país (.phone-combobox) y enlace a TheFork.'],
  ['gracias.html', 'Conversión', 'Página de confirmación personalizada con resumen guardado (ct_ultima_reserva) y acceso WhatsApp.'],
  ['contacto.html', 'Pública', 'Canal directo de contacto, teléfono +34 934 50 89 78, correo, horario y mapa RGPD.'],
  ['carta/pdf.html', 'Imprimible', 'Vista editorial de la carta pensada para impresión y previsualización de la versión A4.'],
  ['aviso-legal.html', 'Legal', 'Identificación legal y términos de uso conforme a LSSI-CE.'],
  ['privacidad.html', 'Legal', 'Política de privacidad y tratamiento de datos RGPD.'],
  ['cookies.html', 'Legal', 'Política de cookies con botón de revocación de consentimiento en 1 clic.'],
  ['condiciones-reserva.html', 'Legal', 'Condiciones de reserva, umbral de grupos (>12 personas) e información de alérgenos.'],
  ['accesibilidad.html', 'Legal', 'Declaración de accesibilidad WCAG 2.2 AA del sitio.'],
  ['legal.html', 'Legal', 'Hub unificado que enlaza toda la documentación legal de Can Trencadís.'],
  ['404.html', 'Resiliencia', 'Página de error 404 personalizada con misma cabecera, idioma y vuelta rápida a la carta.'],
  ['offline.html', 'Resiliencia', 'Página sin conexión para que el visitante no vea errores del navegador.'],
  ['admin.html', 'Admin', 'Panel CMS protegido para editar textos generales de la web pública.'],
  ['admin/menu/index.html', 'Admin', 'Editor completo de los 52 platos: precios, agotados, rebajas, % masivo, CA/ES/EN, CSV/JSON y Publicar.'],
  ['admin/reservas/index.html', 'Admin', 'Panel de apoyo para la gestión organizada de reservas del restaurante.'],
  ['admin/ayuda.html', 'Admin', 'Guía ilustrada en español para el propietario y equipo (sin conocimientos técnicos).'],
];

const pagesRowsHtml = PAGES_LIST.map(
  ([file, group, desc]) =>
    `<tr class="searchable"><td><code>${esc(file)}</code></td><td><span class="pill">${esc(group)}</span></td><td>${esc(desc)}</td></tr>`
).join('');

console.log('[pitch-master] Embedding real screenshots & brand photos...');
const IMG = {
  iso: toWebpUri('public/isotipo.webp', 180, 74),
  logo: toWebpUri('public/logotipo.webp', 520, 76),
  splash: toWebpUri('public/assets/aistudio/horizontal-Splash-screen_a9ec3b42.webp', 920, 54),
  platoEstrella: toWebpUri('assets/img/plato-estrella.webp', 880, 58),
  cocina: toWebpUri('assets/img/cocina.webp', 760, 56),
  sala: toWebpUri('assets/img/espai/sala.webp', 760, 56),
  sobretaula: toWebpUri('assets/img/espai/sobretaula.webp', 760, 56),
  og: toWebpUri('assets/img/og-image.jpg', 640, 62),
  // Real dish thumbnails
  croquetas: toWebpUri('assets/img/platos/croquetas-ibericas.webp', 320, 54),
  ensalada: toWebpUri('assets/img/platos/ensalada-horta.webp', 320, 54),
  lubina: toWebpUri('assets/img/platos/lubina-brasa.webp', 320, 54),
  fideua: toWebpUri('assets/img/platos/fideua-palamos.webp', 320, 54),
  bacalao: toWebpUri('assets/img/platos/bacalao-llauna.webp', 320, 54),
  calamares: toWebpUri('assets/img/platos/calamares-andalusa.webp', 320, 54),
  canelones: toWebpUri('assets/img/platos/canelones-rostits.webp', 320, 54),
  cheesecake: toWebpUri('assets/img/platos/cheesecake-artesano.webp', 320, 54),
  coca: toWebpUri('assets/img/platos/coca-anchoas.webp', 320, 54),
  vermut: toWebpUri('assets/img/platos/vermut-artesano.webp', 320, 54),
  cava: toWebpUri('assets/img/platos/cava-brut-nature.webp', 320, 54),
  garnatxa: toWebpUri('assets/img/platos/garnatxa-negra.webp', 320, 54),
  // Real live screenshots from dist/
  shotHome: toWebpUri('/tmp/ct-shots/home-hero.jpg', 880, 62),
  shotHomeMob: toWebpUri('/tmp/ct-shots/home-mobile.jpg', 340, 60),
  shotHistoria: toWebpUri('/tmp/ct-shots/historia-desk.jpg', 880, 62),
  shotCarta: toWebpUri('/tmp/ct-shots/carta-desk.jpg', 880, 62),
  shotCartaMob: toWebpUri('/tmp/ct-shots/carta-mobile.jpg', 340, 60),
  shotReservar: toWebpUri('/tmp/ct-shots/reservar-desk.jpg', 880, 62),
  shotEventos: toWebpUri('/tmp/ct-shots/eventos-desk.jpg', 880, 62),
  shotAdmin: toWebpUri('/tmp/ct-shots/admin-desk.jpg', 880, 62),
  shotPdf: toWebpUri('/tmp/ct-shots/pdf-desk.jpg', 880, 62),
};

const html = `<!doctype html>
<html lang="es">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<meta name="robots" content="noindex, nofollow" />
<title>Can Trencadís · Película Cinematográfica + Expediente Completo</title>
<style>
  :root {
    --carbon: #040605;
    --emerald-deep: #0b1610;
    --emerald-mid: #172920;
    --emerald-hi: #223b2e;
    --stone: #f7f2e9;
    --stone-soft: #e6dccb;
    --oro: #d4af37;
    --oro-brillo: #f2d479;
    --oro-profundo: #9e7818;
    --oro-line: rgba(212, 175, 55, 0.34);
    --terracotta: #963d22;
    --terracotta-hi: #d46a44;
    --ok: #6ee7b7;
    --muted: rgba(247, 242, 233, 0.8);
    --serif: Georgia, "Times New Roman", serif;
    --sans: system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
    --mono: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
    --ease: cubic-bezier(0.22, 1, 0.36, 1);
    --ease-d: cubic-bezier(0.77, 0, 0.175, 1);
  }
  *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
  html, body {
    width: 100%; height: 100%;
    background: var(--carbon); color: var(--stone);
    font-family: var(--sans); overflow: hidden;
    -webkit-font-smoothing: antialiased;
  }
  body.mode-dossier { overflow-y: auto; height: auto; }

  /* ======== MODE SWITCHER BAR (ALWAYS TOP) ======== */
  .top-bar {
    position: fixed; top: 0; left: 0; right: 0; z-index: 90;
    padding: max(8px, env(safe-area-inset-top)) clamp(12px, 2.5vw, 28px) 8px;
    display: flex; align-items: center; justify-content: space-between; gap: 10px;
    background: linear-gradient(180deg, rgba(4,6,5,0.92) 0%, rgba(4,6,5,0.0) 100%);
    pointer-events: none;
  }
  body.mode-dossier .top-bar {
    background: rgba(6, 11, 8, 0.96);
    border-bottom: 1px solid var(--oro-line);
    backdrop-filter: blur(14px);
    pointer-events: auto;
  }
  .top-bar > * { pointer-events: auto; }
  .brand-mini { display: flex; align-items: center; gap: 8px; font-size: 11px; letter-spacing: 0.16em; text-transform: uppercase; color: var(--oro-brillo); font-weight: 800; }
  .brand-mini img { width: 24px; height: 24px; object-fit: contain; }
  .mode-pills { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; justify-content: flex-end; }
  .mpill {
    min-height: 34px; padding: 6px 13px; border-radius: 99px;
    border: 1px solid var(--oro-line); background: rgba(8,14,10,0.78);
    color: var(--stone); font-size: 11.5px; font-weight: 700; cursor: pointer;
    backdrop-filter: blur(10px); transition: all 0.2s ease; white-space: nowrap;
  }
  .mpill:hover { border-color: var(--oro-brillo); color: var(--oro-brillo); }
  .mpill.is-active {
    background: linear-gradient(135deg, var(--oro-profundo), var(--oro), var(--oro-brillo));
    color: var(--carbon); border-color: var(--oro-brillo);
  }
  @media (max-width: 560px) { .brand-mini span { display: none; } .top-bar { gap: 6px; } .mode-pills { gap: 4px; } .mpill { min-height: 30px; padding: 4px 10px; font-size: 11px; } }

  /* ======== CINEMA TIMELINE ======== */
  .timeline {
    position: fixed; top: calc(max(8px, env(safe-area-inset-top)) + 44px);
    left: clamp(12px, 2.5vw, 28px); right: clamp(12px, 2.5vw, 28px);
    z-index: 80; display: grid; grid-template-columns: repeat(14, 1fr); gap: 4px;
  }
  @media (max-width: 560px) { .timeline { top: calc(max(8px, env(safe-area-inset-top)) + 74px); } }
  body.mode-dossier .timeline { display: none; }
  .seg { height: 4px; border-radius: 99px; background: rgba(247,242,233,0.18); overflow: hidden; cursor: pointer; border: 0; padding: 0; }
  .seg:hover { transform: scaleY(2); }
  .seg-fill { display: block; height: 100%; width: 0%; background: linear-gradient(90deg, var(--terracotta-hi), var(--oro), var(--oro-brillo)); }
  .seg.is-done .seg-fill { width: 100%; }

  /* ======== STAGE & FX ======== */
  #fx-canvas { position: fixed; inset: 0; z-index: 20; pointer-events: none; opacity: 0.72; }
  .vignette { position: fixed; inset: 0; z-index: 21; pointer-events: none; background: radial-gradient(ellipse 84% 78% at 50% 48%, transparent 48%, rgba(4,6,5,0.72) 100%); }
  .light-sweep {
    position: fixed; inset: 0; z-index: 35; pointer-events: none;
    background: linear-gradient(106deg, transparent 22%, rgba(242,212,121,0.0) 40%, rgba(242,212,121,0.28) 50%, rgba(212,175,55,0.0) 60%, transparent 78%);
    transform: translateX(-110%); opacity: 0;
  }
  .light-sweep.is-flashing { animation: sweepFlash 0.95s var(--ease) forwards; }
  @keyframes sweepFlash { 0% { transform: translateX(-100%); opacity: 0; } 35% { opacity: 1; } 100% { transform: translateX(100%); opacity: 0; } }
  body.mode-dossier #fx-canvas, body.mode-dossier .vignette, body.mode-dossier .light-sweep { display: none; }

  .stage { position: relative; width: 100vw; height: 100dvh; overflow: hidden; background: var(--carbon); perspective: 1400px; }
  body.mode-dossier .stage { display: none; }

  /* Letterbox bars for cinematic trailer feel */
  .lb-bar { position: fixed; left: 0; right: 0; height: 10px; background: #020302; z-index: 40; pointer-events: none; }
  .lb-bar--t { top: 0; } .lb-bar--b { bottom: 0; }
  body.mode-dossier .lb-bar { display: none; }

  /* ======== SCENES & TRANSITIONS ======== */
  .scene {
    position: absolute; inset: 0;
    display: flex; align-items: center; justify-content: center;
    padding: clamp(66px, 9.5vh, 96px) clamp(14px, 3.8vw, 54px) clamp(112px, 15vh, 134px);
    opacity: 0; visibility: hidden; pointer-events: none; z-index: 1;
  }
  .scene.is-leaving { opacity: 0; visibility: visible; z-index: 5; transform: scale(0.95); transition: opacity 0.65s var(--ease), transform 0.85s var(--ease); }
  .scene.is-active { opacity: 1; visibility: visible; pointer-events: auto; z-index: 10; }
  .fx-iris.is-active { animation: fxIris 0.72s var(--ease) both; }
  @keyframes fxIris { from { clip-path: circle(14% at 50% 50%); opacity: 0.65; } to { clip-path: circle(145% at 50% 50%); opacity: 1; } }
  .fx-wipe-r.is-active { animation: fxWR 0.68s var(--ease) both; }
  @keyframes fxWR { from { clip-path: inset(0 88% 0 0); transform: translateX(-16px); } to { clip-path: inset(0 0 0 0); transform: translateX(0); } }
  .fx-wipe-u.is-active { animation: fxWU 0.68s var(--ease) both; }
  @keyframes fxWU { from { clip-path: inset(88% 0 0 0); transform: translateY(18px); } to { clip-path: inset(0 0 0 0); transform: translateY(0); } }
  .fx-zoom.is-active { animation: fxZ 0.7s var(--ease) both; }
  @keyframes fxZ { from { transform: scale(1.12); opacity: 0.25; filter: blur(6px); } to { transform: scale(1); opacity: 1; filter: blur(0); } }
  .fx-split.is-active { animation: fxSp 0.68s var(--ease) both; }
  @keyframes fxSp { from { clip-path: inset(0 42% 0 42%); opacity: 0.6; } to { clip-path: inset(0 0 0 0); opacity: 1; } }
  .fx-diag.is-active { animation: fxDg 0.72s var(--ease) both; }
  @keyframes fxDg { from { clip-path: polygon(0 0, 18% 0, 6% 100%, 0 100%); } to { clip-path: polygon(0 0, 145% 0, 115% 100%, 0 100%); } }

  /* Parallax BG Photo */
  .bg-photo { position: absolute; inset: -3%; z-index: 0; overflow: hidden; transform: translate3d(var(--px, 0px), var(--py, 0px), 0); transition: transform 0.25s ease-out; }
  .bg-photo img { width: 100%; height: 100%; object-fit: cover; filter: brightness(0.28) saturate(0.96) contrast(1.08); }
  .scene.is-active .bg-photo img { animation: kb 13s ease-out forwards; }
  .scene.alt-kb.is-active .bg-photo img { animation: kb2 13s ease-out forwards; }
  @keyframes kb { from { transform: scale(1); } to { transform: scale(1.13) translate3d(-1.8%, -1.2%, 0); } }
  @keyframes kb2 { from { transform: scale(1.12) translate3d(1.5%, -1%, 0); } to { transform: scale(1.02) translate3d(-0.6%, 1%, 0); } }
  .bg-scrim { position: absolute; inset: 0; background: radial-gradient(circle at 20% 20%, rgba(212,175,55,0.12), transparent 50%), linear-gradient(135deg, rgba(4,6,5,0.88) 0%, rgba(11,22,16,0.62) 48%, rgba(4,6,5,0.92) 100%); }

  .scene-inner { position: relative; z-index: 2; width: 100%; max-width: 1240px; max-height: 100%; overflow-y: auto; scrollbar-width: none; }
  .scene-inner::-webkit-scrollbar { display: none; }

  /* Typography */
  .act-tag {
    display: inline-flex; align-items: center; gap: 10px;
    font-size: 11px; font-weight: 800; letter-spacing: 0.24em; text-transform: uppercase;
    color: var(--oro-brillo); margin-bottom: 10px;
  }
  .act-tag::before { content: ""; width: 30px; height: 1.5px; background: linear-gradient(90deg, var(--terracotta-hi), var(--oro-brillo)); }
  .h-hero { font-family: var(--serif); font-size: clamp(2.15rem, 5.4vw, 4.9rem); font-weight: 600; line-height: 1.03; letter-spacing: -0.025em; text-wrap: balance; }
  .h-sec { font-family: var(--serif); font-size: clamp(1.5rem, 3.2vw, 2.75rem); font-weight: 600; line-height: 1.08; text-wrap: balance; }
  .gold { background: linear-gradient(120deg, var(--oro-profundo) 0%, var(--oro-brillo) 44%, #fff3c9 54%, var(--oro) 82%); background-size: 220% auto; -webkit-background-clip: text; background-clip: text; color: transparent; }
  .scene.is-active .gold { animation: shimmer 4.5s ease-in-out infinite; }
  @keyframes shimmer { 0%, 100% { background-position: 0% center; } 50% { background-position: 100% center; } }
  .lead { margin-top: 10px; max-width: 64ch; font-size: clamp(0.9rem, 1.22vw, 1.1rem); line-height: 1.58; color: var(--muted); }

  /* Reveals */
  .scene .rv { opacity: 0; transform: translate3d(0, 26px, 0) scale(0.985); transition: opacity 0.7s var(--ease), transform 0.78s var(--ease); }
  .scene.is-active .rv { opacity: 1; transform: translate3d(0, 0, 0) scale(1); }
  .scene.is-active .d1 { transition-delay: 0.12s; }
  .scene.is-active .d2 { transition-delay: 0.26s; }
  .scene.is-active .d3 { transition-delay: 0.40s; }
  .scene.is-active .d4 { transition-delay: 0.54s; }
  .scene.is-active .d5 { transition-delay: 0.68s; }
  .scene.is-active .d6 { transition-delay: 0.82s; }

  /* Layouts */
  .g2 { display: grid; grid-template-columns: 1fr; gap: clamp(14px, 2.2vw, 28px); align-items: center; margin-top: 16px; }
  .g3 { display: grid; grid-template-columns: repeat(auto-fit, minmax(210px, 1fr)); gap: 14px; margin-top: 16px; }
  .g4 { display: grid; grid-template-columns: repeat(auto-fit, minmax(170px, 1fr)); gap: 12px; margin-top: 16px; }
  @media (min-width: 840px) {
    .g2 { grid-template-columns: 0.96fr 1.04fr; }
    .g2--flip { grid-template-columns: 1.12fr 0.88fr; }
    .g2--even { grid-template-columns: 1fr 1fr; }
  }

  .card {
    background: linear-gradient(162deg, rgba(23,41,32,0.8) 0%, rgba(8,16,11,0.94) 100%);
    border: 1px solid var(--oro-line); border-radius: 16px;
    padding: clamp(13px, 1.8vw, 20px);
    box-shadow: 0 22px 48px -18px rgba(0,0,0,0.85);
    backdrop-filter: blur(10px);
  }
  .card h3 { font-family: var(--serif); font-size: clamp(1rem, 1.4vw, 1.2rem); color: var(--oro-brillo); margin-bottom: 6px; }
  .card p, .card li { font-size: clamp(0.82rem, 0.98vw, 0.94rem); line-height: 1.5; color: var(--muted); }
  .list { list-style: none; display: flex; flex-direction: column; gap: 7px; margin-top: 6px; }
  .list li { display: flex; gap: 8px; align-items: flex-start; }
  .chk { flex: 0 0 17px; height: 17px; border-radius: 50%; background: rgba(212,175,55,0.2); border: 1px solid var(--oro); color: var(--oro-brillo); display: inline-flex; align-items: center; justify-content: center; font-size: 10px; font-weight: 800; margin-top: 2px; }

  /* REAL DEVICE MOCKUPS (MACBOOK + IPHONE) */
  .device-stage { position: relative; display: flex; align-items: flex-end; justify-content: center; padding-bottom: 8px; transform-style: preserve-3d; transform: rotateY(var(--ry, 0deg)) rotateX(var(--rx, 0deg)); transition: transform 0.28s ease-out; }
  .macbook { width: 100%; max-width: 600px; }
  .mac-lid {
    border-radius: 14px 14px 4px 4px;
    padding: 8px 8px 6px;
    background: linear-gradient(180deg, #2a312d 0%, #111613 100%);
    border: 1px solid rgba(212,175,55,0.52);
    box-shadow: 0 28px 64px rgba(0,0,0,0.88), 0 0 40px rgba(212,175,55,0.08);
    position: relative;
  }
  .mac-cam { width: 5px; height: 5px; border-radius: 50%; background: #3b443e; margin: 0 auto 5px; }
  .mac-screen { border-radius: 6px; overflow: hidden; border: 1px solid rgba(0,0,0,0.7); background: #000; aspect-ratio: 16 / 10; position: relative; }
  .mac-screen img { width: 100%; height: 100%; object-fit: cover; object-position: top center; display: block; }
  .mac-screen::after { content: ""; position: absolute; inset: 0; background: linear-gradient(125deg, rgba(255,255,255,0.09) 0%, transparent 32%); pointer-events: none; }
  .mac-base { height: 11px; margin: 0 -4%; border-radius: 0 0 12px 12px; background: linear-gradient(180deg, #b9ad97 0%, #6f6759 100%); box-shadow: 0 10px 26px rgba(0,0,0,0.7); }

  .iphone-float {
    position: absolute; right: -2%; bottom: -6px;
    width: clamp(106px, 16vw, 152px);
    border-radius: 22px; padding: 5px;
    background: linear-gradient(160deg, #3c3a34, #0f1411);
    border: 1.5px solid var(--oro);
    box-shadow: 0 22px 48px rgba(0,0,0,0.92);
    transform: translateZ(40px);
  }
  .iphone-float img { width: 100%; border-radius: 17px; display: block; aspect-ratio: 390 / 844; object-fit: cover; object-position: top center; }
  @media (max-width: 600px) { .iphone-float { width: 82px; right: 2px; bottom: -10px; border-radius: 15px; } .iphone-float img { border-radius: 11px; } }

  /* Cover */
  .cover { text-align: center; display: flex; flex-direction: column; align-items: center; }
  .cover-iso { width: clamp(64px, 9vw, 96px); margin-bottom: 10px; filter: drop-shadow(0 8px 28px rgba(0,0,0,0.85)); }
  .cover-logo { width: clamp(220px, 38vw, 450px); margin-bottom: 14px; filter: drop-shadow(0 8px 22px rgba(0,0,0,0.85)); }
  .cta-gold {
    margin-top: 20px; padding: 14px 30px; border-radius: 14px; border: 1px solid var(--oro-brillo);
    background: linear-gradient(135deg, var(--oro-profundo), var(--oro), var(--oro-brillo));
    color: var(--carbon); font-size: 14px; font-weight: 800; letter-spacing: 0.08em; text-transform: uppercase;
    cursor: pointer; box-shadow: 0 12px 34px rgba(212,175,55,0.38); transition: transform 0.2s ease;
  }
  .cta-gold:hover { transform: translateY(-2px) scale(1.03); }

  /* Quote / Review Cards */
  .rv-card { padding: 14px 16px; }
  .stars { color: var(--oro-brillo); font-size: 14px; letter-spacing: 2px; margin-bottom: 6px; }
  .quote-txt { font-family: var(--serif); font-style: italic; font-size: 0.92rem; color: var(--stone); line-height: 1.48; }
  .quote-by { margin-top: 8px; font-size: 11.5px; color: var(--oro-brillo); }

  /* Mosaic */
  .mosaic { display: grid; grid-template-columns: repeat(4, 1fr); gap: 7px; }
  @media (max-width: 600px) { .mosaic { grid-template-columns: repeat(3, 1fr); } }
  .tile { border-radius: 9px; overflow: hidden; border: 1px solid var(--oro-line); }
  .tile img { width: 100%; aspect-ratio: 4 / 3; object-fit: cover; display: block; }
  .scene.is-active .tile:nth-child(odd) { animation: flt 5.5s ease-in-out infinite; }
  .scene.is-active .tile:nth-child(even) { animation: flt 6.5s ease-in-out infinite reverse; }
  @keyframes flt { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-4px); } }

  /* KPIs */
  .kpi { text-align: center; padding: 16px 10px; border-radius: 14px; background: linear-gradient(170deg, rgba(23,41,32,0.88), rgba(4,6,5,0.92)); border: 1px solid var(--oro-line); }
  .kpi-n { font-family: var(--serif); font-size: clamp(1.7rem, 3.2vw, 2.7rem); font-weight: 700; color: var(--oro-brillo); line-height: 1.05; font-variant-numeric: tabular-nums; }
  .kpi-l { margin-top: 5px; font-size: 11.5px; color: var(--muted); }

  /* Chips */
  .chips { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 10px; }
  .chip { padding: 4px 10px; border-radius: 99px; border: 1px solid var(--oro-line); background: rgba(23,41,32,0.75); font-size: 11px; color: var(--stone); font-weight: 600; }
  .chip--g { border-color: var(--oro); color: var(--oro-brillo); background: rgba(212,175,55,0.16); }

  /* Category Bars */
  .cat-bar { display: grid; grid-template-columns: 120px 1fr 28px; align-items: center; gap: 8px; font-size: 12px; margin-bottom: 6px; }
  .cat-t { height: 9px; border-radius: 99px; background: rgba(247,242,233,0.12); overflow: hidden; }
  .cat-f { height: 100%; width: 0%; background: linear-gradient(90deg, var(--terracotta-hi), var(--oro-brillo)); transition: width 1.1s var(--ease) 0.25s; }
  .scene.is-active .cat-f { width: var(--pct, 50%); }

  /* Subtitles */
  .subtitle {
    position: fixed; bottom: calc(max(12px, env(safe-area-inset-bottom)) + 56px); left: 50%; transform: translateX(-50%);
    z-index: 70; width: min(900px, calc(100vw - 24px)); text-align: center;
    padding: 7px 16px; border-radius: 12px;
    background: rgba(3, 5, 4, 0.78); border: 1px solid rgba(212,175,55,0.24);
    backdrop-filter: blur(10px); font-size: clamp(11.5px, 1.1vw, 13.5px); line-height: 1.4;
    color: var(--stone-soft); pointer-events: none; transition: opacity 0.3s ease;
  }
  .subtitle b { color: var(--oro-brillo); }
  .subtitle.is-hidden, body.mode-dossier .subtitle { opacity: 0; visibility: hidden; }

  /* Bottom Controls */
  .controls {
    position: fixed; bottom: max(12px, env(safe-area-inset-bottom)); left: 50%; transform: translateX(-50%);
    z-index: 75; display: flex; align-items: center; gap: 4px; padding: 5px 9px; border-radius: 99px;
    background: rgba(6,11,8,0.92); border: 1px solid var(--oro-line);
    box-shadow: 0 14px 36px rgba(0,0,0,0.88); backdrop-filter: blur(14px);
    max-width: calc(100vw - 14px);
  }
  body.mode-dossier .controls { display: none; }
  .cbtn { min-width: 34px; height: 34px; padding: 0 9px; border-radius: 99px; border: 0; background: transparent; color: var(--stone); font-size: 12px; font-weight: 700; cursor: pointer; display: inline-flex; align-items: center; justify-content: center; }
  .cbtn:hover { background: rgba(212,175,55,0.2); color: var(--oro-brillo); }
  .cbtn--play { background: linear-gradient(135deg, var(--oro-profundo), var(--oro-brillo)); color: var(--carbon); padding: 0 14px; }
  .ctime { font-family: var(--mono); font-size: 11px; color: var(--muted); padding: 0 5px; white-space: nowrap; }

  /* Chapter Drawer */
  .drawer {
    position: fixed; top: 0; right: 0; bottom: 0; width: min(350px, 92vw); z-index: 95;
    background: rgba(7,12,9,0.97); border-left: 1px solid var(--oro); backdrop-filter: blur(18px);
    transform: translateX(102%); transition: transform 0.42s var(--ease); display: flex; flex-direction: column; padding: 18px;
  }
  .drawer.is-open { transform: translateX(0); }
  .drawer-head { display: flex; justify-content: space-between; align-items: center; padding-bottom: 12px; border-bottom: 1px solid var(--oro-line); margin-bottom: 10px; }
  .drawer-list { overflow-y: auto; display: flex; flex-direction: column; gap: 4px; }
  .di { display: flex; gap: 9px; padding: 8px 10px; border-radius: 9px; border: 1px solid transparent; background: transparent; color: var(--stone-soft); text-align: left; cursor: pointer; font-size: 12.5px; }
  .di:hover { background: rgba(212,175,55,0.14); color: var(--oro-brillo); }
  .di.is-active { background: rgba(212,175,55,0.22); border-color: var(--oro); color: var(--oro-brillo); font-weight: 700; }

  /* ======== COMPLETE INTERACTIVE DOSSIER VIEW ======== */
  .dossier { display: none; padding: 78px clamp(14px, 4vw, 48px) 64px; max-width: 1260px; margin: 0 auto; }
  @media (max-width: 720px) { .dossier { padding-top: 102px; } }
  body.mode-dossier .dossier { display: block; }
  .dossier-hero {
    padding: clamp(20px, 3.5vw, 36px); border-radius: 20px;
    border: 1px solid var(--oro);
    background: linear-gradient(145deg, rgba(23,41,32,0.94), rgba(5,8,6,0.98));
    margin-bottom: 22px;
  }
  .dossier-hero h1 { font-family: var(--serif); font-size: clamp(1.7rem, 3.4vw, 2.8rem); color: var(--oro-brillo); margin-top: 6px; }
  .search-bar { display: flex; flex-wrap: wrap; gap: 10px; margin: 18px 0; align-items: center; }
  .search-in {
    flex: 1; min-width: 220px; min-height: 44px; padding: 10px 14px; border-radius: 12px;
    border: 1px solid var(--oro); background: rgba(8,14,10,0.9); color: var(--stone); font-size: 15px;
  }
  .dtabs { display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 18px; }
  .dtab {
    min-height: 40px; padding: 8px 14px; border-radius: 10px;
    border: 1px solid var(--oro-line); background: rgba(14,26,19,0.9);
    color: var(--stone-soft); font-size: 12.5px; font-weight: 700; cursor: pointer;
  }
  .dtab.is-active { background: linear-gradient(135deg, var(--oro-profundo), var(--oro-brillo)); color: var(--carbon); border-color: var(--oro-brillo); }
  .dpanel { display: none; }
  .dpanel.is-active { display: block; }
  .dossier-block { margin-bottom: 24px; }
  .cat-h { font-family: var(--serif); font-size: 1.3rem; color: var(--oro-brillo); margin-bottom: 10px; display: flex; justify-content: space-between; border-bottom: 1px solid var(--oro-line); padding-bottom: 6px; }
  .cat-h span { font-family: var(--mono); font-size: 0.82rem; color: var(--stone-soft); }
  .tbl-wrap { overflow-x: auto; border-radius: 12px; border: 1px solid var(--oro-line); background: rgba(9,16,12,0.88); }
  .tbl { width: 100%; border-collapse: collapse; font-size: 13px; min-width: 600px; }
  .tbl th { text-align: left; padding: 10px 12px; background: rgba(212,175,55,0.12); color: var(--oro-brillo); font-size: 11px; letter-spacing: 0.1em; text-transform: uppercase; border-bottom: 1px solid var(--oro-line); }
  .tbl td { padding: 9px 12px; border-bottom: 1px solid rgba(212,175,55,0.12); color: var(--stone-soft); vertical-align: top; }
  .tbl tr:last-child td { border-bottom: 0; }
  .tbl-sub { font-size: 11.5px; color: var(--muted); }
  .tbl-num { font-family: var(--mono); color: var(--oro-brillo); font-weight: 700; white-space: nowrap; }
  .pill { display: inline-block; padding: 2px 8px; border-radius: 99px; font-size: 10.5px; font-weight: 700; border: 1px solid var(--oro-line); color: var(--stone); }
  .pill--ok { border-color: rgba(110,231,183,0.5); color: var(--ok); background: rgba(110,231,183,0.12); }
  .pill--wait { border-color: rgba(212,175,55,0.45); color: var(--oro-brillo); background: rgba(212,175,55,0.12); }
  .shot-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(290px, 1fr)); gap: 16px; }
  .shot-card { border-radius: 14px; overflow: hidden; border: 1px solid var(--oro-line); background: #0c1510; }
  .shot-card img { width: 100%; display: block; object-fit: cover; }
  .shot-card figcaption { padding: 10px 14px; font-size: 12.5px; color: var(--oro-brillo); font-weight: 600; }
  .price-box { border: 1.5px dashed var(--oro); border-radius: 16px; padding: 20px; background: rgba(212,175,55,0.08); display: flex; flex-direction: column; gap: 10px; }
  .p-in { width: 100%; padding: 10px; border-radius: 10px; border: 1px solid var(--oro-line); background: rgba(4,6,5,0.8); color: var(--oro-brillo); font-family: var(--serif); font-size: 1.4rem; font-weight: 700; text-align: center; }
  .n-in { width: 100%; padding: 9px; border-radius: 8px; border: 1px solid var(--oro-line); background: rgba(4,6,5,0.75); color: var(--stone); font-size: 13px; text-align: center; }
  .btn { min-height: 40px; padding: 8px 15px; border-radius: 10px; border: 1px solid var(--oro); background: rgba(23,41,32,0.92); color: var(--oro-brillo); font-size: 12.5px; font-weight: 700; cursor: pointer; }
  .btn--p { background: linear-gradient(135deg, var(--oro-profundo), var(--oro-brillo)); color: var(--carbon); }
  .code-list { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 8px; }
  .code-list code { padding: 4px 8px; border-radius: 6px; background: rgba(247,242,233,0.07); border: 1px solid rgba(212,175,55,0.2); font-family: var(--mono); font-size: 11.5px; color: var(--stone); }
  .is-filtered-out { display: none !important; }

  @media (prefers-reduced-motion: reduce) {
    .scene, .scene .rv, .bg-photo img, .light-sweep, .gold, .tile { animation: none !important; transition: none !important; }
    #fx-canvas { display: none; }
  }
  @media print {
    @page { size: A4 landscape; margin: 8mm; }
    html, body { overflow: visible; height: auto; background: #0b1610; }
    .top-bar, .timeline, .controls, .subtitle, .drawer, #fx-canvas, .vignette, .light-sweep, .lb-bar, .search-bar, .dtabs { display: none !important; }
    body .stage { display: none !important; }
    body .dossier { display: block !important; padding: 0; }
    .dpanel { display: block !important; page-break-after: always; }
  }
</style>
</head>
<body>
<canvas id="fx-canvas" aria-hidden="true"></canvas>
<div class="vignette" aria-hidden="true"></div>
<div class="light-sweep" id="light-sweep" aria-hidden="true"></div>
<div class="lb-bar lb-bar--t" aria-hidden="true"></div>
<div class="lb-bar lb-bar--b" aria-hidden="true"></div>

<!-- ALWAYS-VISIBLE SWITCHER -->
<header class="top-bar">
  <div class="brand-mini">
    ${IMG.iso ? `<img src="${IMG.iso}" alt="" />` : ''}
    <span>CAN TRENCADÍS · PRESENTACIÓN TOTAL</span>
  </div>
  <div class="mode-pills">
    <button type="button" class="mpill is-active" id="mode-film">▶ Película (14 escenas)</button>
    <button type="button" class="mpill" id="mode-dossier">📋 Expediente Completo (TODO)</button>
    <button type="button" class="mpill" id="btn-drawer">☰ Capítulos</button>
  </div>
</header>

<nav class="timeline" id="timeline" aria-label="Progreso de la película"></nav>

<aside class="drawer" id="drawer" aria-label="Capítulos">
  <div class="drawer-head">
    <h3 style="font-family:var(--serif);color:var(--oro-brillo);">14 escenas · 6 actos</h3>
    <button type="button" class="cbtn" id="btn-close-drawer">✕</button>
  </div>
  <div class="drawer-list" id="drawer-list"></div>
</aside>

<!-- ======================================================================= -->
<!-- MODE 1: ULTRA-CINEMATIC FILM WITH REAL LIVE SCREENSHOTS                 -->
<!-- ======================================================================= -->
<main class="stage" id="stage">

  <!-- 01 · OPENING TITLES -->
  <section class="scene fx-iris is-active" data-label="Obertura" data-duration="7500" data-sub="<b>Can Trencadís</b> · Una película completa sobre la web que va a representar tu restaurante en Poblenou.">
    <div class="bg-photo">${IMG.platoEstrella ? `<img src="${IMG.platoEstrella}" alt="" />` : ''}<div class="bg-scrim"></div></div>
    <div class="scene-inner cover">
      ${IMG.iso ? `<img src="${IMG.iso}" alt="" class="cover-iso rv d1" />` : ''}
      ${IMG.logo ? `<img src="${IMG.logo}" alt="Can Trencadís" class="cover-logo rv d1" />` : ''}
      <h1 class="h-hero rv d2">Piezas sencillas,<br/><span class="gold">unidas con oficio</span></h1>
      <p class="lead rv d3" style="text-align:center;">Película ejecutiva con capturas reales de la web en vivo, nuestra historia, los 52 platos y cada detalle técnico que estás adquiriendo.</p>
      <div class="chips rv d4" style="justify-content:center;margin-top:14px;">
        <span class="chip chip--g">Rambla del Poblenou, 88 · Barcelona</span>
        <span class="chip">934 50 89 78</span>
        <span class="chip">21 páginas · 52 platos · 3 idiomas</span>
      </div>
      <div style="display:flex;flex-wrap:wrap;gap:12px;justify-content:center;align-items:center;margin-top:22px;" class="rv d5">
        <button type="button" class="cta-gold" id="btn-start" style="margin-top:0;">▶ Ver película (2:15)</button>
        <button type="button" class="btn" id="btn-jump-dossier" style="min-height:48px;">📋 Ir directo al Expediente Completo</button>
      </div>
    </div>
  </section>

  <!-- 02 · LIVE HOME SHOWCASE (REAL SCREENSHOTS MACBOOK + IPHONE) -->
  <section class="scene fx-zoom alt-kb" data-label="La web en vivo (Inicio)" data-duration="9000" data-sub="<b>Así luce tu portada real hoy:</b> escritorio y móvil en perfecta armonía verde esmeralda y oro.">
    <div class="bg-photo">${IMG.splash ? `<img src="${IMG.splash}" alt="" />` : ''}<div class="bg-scrim"></div></div>
    <div class="scene-inner">
      <div class="g2">
        <div>
          <p class="act-tag rv d1">Acto I · Portada real</p>
          <h2 class="h-sec rv d1">Tu web real, <span class="gold">en directo</span> en escritorio y móvil</h2>
          <p class="lead rv d2">Capturas reales extraídas de la compilación de producción (<code>dist/</code>). Arranque sin parpadeo (anti-FOUC), splash adaptativo y navegación instantánea.</p>
          <ul class="list rv d3">
            <li><span class="chk">✓</span><span>Cabecera viva que muestra <strong>Abierto / Cerrado</strong> en hora de Barcelona.</span></li>
            <li><span class="chk">✓</span><span>Paleta unificada en <code>tokens.css</code> (cero valores sueltos).</span></li>
            <li><span class="chk">✓</span><span>Barra inferior de 5 accesos rápidos en móvil y botones flotantes sin solapes.</span></li>
          </ul>
        </div>
        <div class="device-stage rv d4">
          <div class="macbook">
            <div class="mac-lid"><div class="mac-cam"></div><div class="mac-screen">${IMG.shotHome ? `<img src="${IMG.shotHome}" alt="Captura real Inicio" />` : ''}</div></div>
            <div class="mac-base"></div>
          </div>
          <div class="iphone-float">${IMG.shotHomeMob ? `<img src="${IMG.shotHomeMob}" alt="Inicio móvil" />` : ''}</div>
        </div>
      </div>
    </div>
  </section>

  <!-- 03 · HISTORIA: THE SOUL OF CAN TRENCADÍS -->
  <section class="scene fx-wipe-r" data-label="La Historia real" data-duration="10500" data-sub="<b>El alma de Can Trencadís:</b> del trencadís catalán a la brasa de encina, el fondo de roca y el equipo de sala.">
    <div class="bg-photo">${IMG.cocina ? `<img src="${IMG.cocina}" alt="" />` : ''}<div class="bg-scrim"></div></div>
    <div class="scene-inner">
      <div class="g2 g2--flip">
        <div class="device-stage rv d2">
          <div class="macbook">
            <div class="mac-lid"><div class="mac-cam"></div><div class="mac-screen">${IMG.shotHistoria ? `<img src="${IMG.shotHistoria}" alt="Captura real Historia" />` : ''}</div></div>
            <div class="mac-base"></div>
          </div>
        </div>
        <div>
          <p class="act-tag rv d1">Acto I · Historia y Alma</p>
          <h2 class="h-sec rv d1">«El trencadís»: <span class="gold">el relato que vende</span> tu restaurante</h2>
          <p class="lead rv d2" style="font-style:italic;color:var(--stone);">«${esc(contenido.historia?.pullquote || '')}»</p>
          <div class="card rv d3" style="margin-top:12px;">
            <ul class="list">
              <li><span class="chk">✓</span><span><strong>Página dedicada (<code>historia.html</code>):</strong> explica el oficio de la brasa de encina, el sofrito lento, el fondo de roca y el arroz bomba del Delta del Ebro.</span></li>
              <li><span class="chk">✓</span><span><strong>Equipo real con nombre propio:</strong> Santi, Shan, Patrick y el equipo de sala y cocina.</span></li>
              <li><span class="chk">✓</span><span><strong>Traducida al completo</strong> en Catalán, Castellano e Inglés.</span></li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  </section>

  <!-- 04 · REVIEWS, DAILY MENU & SCHEDULE -->
  <section class="scene fx-split alt-kb" data-label="Reseñas y Menú del Día" data-duration="9000" data-sub="<b>Prueba social y negocio diario:</b> 3 reseñas 5★ de Google, menú de mediodía a <b>14,95 €</b> y horarios exactos.">
    <div class="bg-photo">${IMG.sobretaula ? `<img src="${IMG.sobretaula}" alt="" />` : ''}<div class="bg-scrim"></div></div>
    <div class="scene-inner">
      <p class="act-tag rv d1">Acto I · Confianza y Facturación Diaria</p>
      <h2 class="h-sec rv d1">Reseñas reales <span class="gold">5 estrellas</span> + Menú Mediodía</h2>
      <div class="g3 rv d2">${reviewsHtml}</div>
      <div class="g2 rv d3" style="margin-top:14px;">
        <div class="card">
          <h3>Menú de Mediodía · <span class="gold">14,95 €</span></h3>
          <p>${esc(contenido.menuDia?.dias || '')}: ${(contenido.menuDia?.incluye || []).map(esc).join(' · ')}.</p>
        </div>
        <div class="card">
          <h3>Menú de Grupo · <span class="gold">37,50 €</span> · Horarios</h3>
          <p>Martes a domingo <strong>13:00–16:00 / 20:00–23:30</strong> · Lunes cerrado · <code>41°23'56"N · 02°12'13"E</code>.</p>
        </div>
      </div>
    </div>
  </section>

  <!-- 05 · CARTA REAL LIVE SCREENSHOTS -->
  <section class="scene fx-diag" data-label="Carta en vivo" data-duration="9500" data-sub="<b>Captura real de carta.html:</b> 52 platos, filtros instantáneos, comanda flotante y vista móvil perfecta.">
    <div class="bg-photo">${IMG.platoEstrella ? `<img src="${IMG.platoEstrella}" alt="" />` : ''}<div class="bg-scrim"></div></div>
    <div class="scene-inner">
      <div class="g2">
        <div>
          <p class="act-tag rv d1">Acto II · Carta Digital</p>
          <h2 class="h-sec rv d1"><span class="gold" data-count="52">52</span> platos reales listos para pedir</h2>
          <div class="card rv d2" style="margin-top:12px;">
            <div class="cat-bar"><span>Per Compartir</span><div class="cat-t"><div class="cat-f" style="--pct:100%"></div></div><strong style="color:var(--oro-brillo)">19</strong></div>
            <div class="cat-bar"><span>Carns a la Brasa</span><div class="cat-t"><div class="cat-f" style="--pct:37%"></div></div><strong style="color:var(--oro-brillo)">7</strong></div>
            <div class="cat-bar"><span>Del Mar i Llotja</span><div class="cat-t"><div class="cat-f" style="--pct:37%"></div></div><strong style="color:var(--oro-brillo)">7</strong></div>
            <div class="cat-bar"><span>Postres i Celler</span><div class="cat-t"><div class="cat-f" style="--pct:37%"></div></div><strong style="color:var(--oro-brillo)">7</strong></div>
            <div class="cat-bar"><span>Arrossos i Pasta</span><div class="cat-t"><div class="cat-f" style="--pct:26%"></div></div><strong style="color:var(--oro-brillo)">5</strong></div>
            <div class="cat-bar"><span>Ous Estrellats</span><div class="cat-t"><div class="cat-f" style="--pct:21%"></div></div><strong style="color:var(--oro-brillo)">4</strong></div>
            <div class="cat-bar"><span>De l'Hort</span><div class="cat-t"><div class="cat-f" style="--pct:16%"></div></div><strong style="color:var(--oro-brillo)">3</strong></div>
          </div>
          <p class="lead rv d3" style="font-size:0.86rem;">Incluye los <strong>14 alérgenos oficiales</strong>, precomanda flotante, ofertas tachadas y etiqueta <em>«Esgotat avui»</em>.</p>
        </div>
        <div class="device-stage rv d4">
          <div class="macbook">
            <div class="mac-lid"><div class="mac-cam"></div><div class="mac-screen">${IMG.shotCarta ? `<img src="${IMG.shotCarta}" alt="Captura real Carta" />` : ''}</div></div>
            <div class="mac-base"></div>
          </div>
          <div class="iphone-float">${IMG.shotCartaMob ? `<img src="${IMG.shotCartaMob}" alt="Carta móvil" />` : ''}</div>
        </div>
      </div>
    </div>
  </section>

  <!-- 06 · DISH PHOTOGRAPHY & 14 ALLERGENS -->
  <section class="scene fx-wipe-u alt-kb" data-label="Fotos, Alérgenos y 3 Idiomas" data-duration="9000" data-sub="Fotografía gastronómica real en mosaico, <b>14 alérgenos filtrables</b> y <b>1.037 textos</b> en Catalán, Castellano e Inglés.">
    <div class="bg-photo">${IMG.sala ? `<img src="${IMG.sala}" alt="" />` : ''}<div class="bg-scrim"></div></div>
    <div class="scene-inner">
      <div class="g2">
        <div class="mosaic rv d2">
          ${[IMG.croquetas, IMG.ensalada, IMG.lubina, IMG.fideua, IMG.bacalao, IMG.calamares, IMG.canelones, IMG.cheesecake, IMG.coca, IMG.vermut, IMG.cava, IMG.garnatxa]
            .map((src) => `<div class="tile">${src ? `<img src="${src}" alt="" />` : ''}</div>`)
            .join('')}
        </div>
        <div>
          <p class="act-tag rv d1">Acto II · Producto e Idiomas</p>
          <h2 class="h-sec rv d1"><span class="gold" data-count="14">14</span> alérgenos + <span class="gold" data-count="1037">1037</span> claves i18n</h2>
          <div class="chips rv d3">
            ${['Gluten', 'Crustáceos', 'Huevos', 'Pescado', 'Cacahuetes', 'Soja', 'Lácteos', 'Frutos secos', 'Apio', 'Mostaza', 'Sésamo', 'Sulfitos', 'Altramuces', 'Moluscos']
              .map((a) => `<span class="chip chip--g">${a}</span>`)
              .join('')}
          </div>
          <div class="card rv d4" style="margin-top:12px;">
            <p><strong>Català · Español · English:</strong> cambio instantáneo en 1 clic sin recargar y etiquetas <code>hreflang</code> para posicionar en los 3 idiomas. Los platos sin foto real todavía muestran <em>«Foto en preparació»</em> (cero imágenes falsas).</p>
          </div>
        </div>
      </div>
    </div>
  </section>

  <!-- 07 · RESERVAS LIVE SCREENSHOT -->
  <section class="scene fx-iris" data-label="Reservas en vivo" data-duration="9000" data-sub="<b>Captura real de reservar.html:</b> reservas directas sin comisiones, confirmación <b>/gracias.html</b> y enlace a TheFork.">
    <div class="bg-photo">${IMG.sobretaula ? `<img src="${IMG.sobretaula}" alt="" />` : ''}<div class="bg-scrim"></div></div>
    <div class="scene-inner">
      <div class="g2 g2--flip">
        <div class="device-stage rv d2">
          <div class="macbook">
            <div class="mac-lid"><div class="mac-cam"></div><div class="mac-screen">${IMG.shotReservar ? `<img src="${IMG.shotReservar}" alt="Captura real Reservar" />` : ''}</div></div>
            <div class="mac-base"></div>
          </div>
        </div>
        <div>
          <p class="act-tag rv d1">Acto III · Conversión Directa</p>
          <h2 class="h-sec rv d1">Reservar mesa <span class="gold">en 30 segundos</span></h2>
          <div class="card rv d3">
            <ul class="list">
              <li><span class="chk">✓</span><span><strong>Selector visual de país (<code>.phone-combobox</code>)</strong> y teclado numérico móvil.</span></li>
              <li><span class="chk">✓</span><span><strong>Formbase seguro:</strong> validación en vivo, horarios y umbral de grupos (&gt;12 personas).</span></li>
              <li><span class="chk">✓</span><span><strong>Página <code>/gracias.html</code>:</strong> resumen guardado (<code>ct_ultima_reserva</code>) y botón WhatsApp.</span></li>
              <li><span class="chk">✓</span><span><strong>Enlace oficial TheFork (<code>r862792</code>)</strong> para quien prefiera reservar por portal.</span></li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  </section>

  <!-- 08 · EVENTOS, VISITA, CONTACTO & GALLERY -->
  <section class="scene fx-wipe-r alt-kb" data-label="Eventos y Grupos" data-duration="8500" data-sub="<b>Captura real de eventos.html:</b> diseñada para cerrar comidas de empresa, celebraciones y grupos grandes.">
    <div class="bg-photo">${IMG.sala ? `<img src="${IMG.sala}" alt="" />` : ''}<div class="bg-scrim"></div></div>
    <div class="scene-inner">
      <div class="g2">
        <div>
          <p class="act-tag rv d1">Acto III · Más Ticket Medio</p>
          <h2 class="h-sec rv d1">Eventos, Visita, <span class="gold">Galería y Audio</span></h2>
          <div class="card rv d2" style="margin-top:10px;">
            <ul class="list">
              <li><span class="chk">✓</span><span><strong><code>eventos.html</code>:</strong> comidas de empresa y menús a medida (37,50 €) con formulario propio.</span></li>
              <li><span class="chk">✓</span><span><strong><code>visita.html</code> y <code>contacto.html</code>:</strong> mapa Google <em>click-to-load</em> respetuoso con RGPD.</span></li>
              <li><span class="chk">✓</span><span><strong>Galería <em>lightbox</em> pantalla completa</strong> + FAQ desplegable + música ambiental suave opcional.</span></li>
            </ul>
          </div>
        </div>
        <div class="device-stage rv d3">
          <div class="macbook">
            <div class="mac-lid"><div class="mac-cam"></div><div class="mac-screen">${IMG.shotEventos ? `<img src="${IMG.shotEventos}" alt="Captura real Eventos" />` : ''}</div></div>
            <div class="mac-base"></div>
          </div>
        </div>
      </div>
    </div>
  </section>

  <!-- 09 · ADMIN LIVE SCREENSHOT -->
  <section class="scene fx-zoom" data-label="Admin real en vivo" data-duration="9500" data-sub="<b>Captura real de /admin/menu/:</b> editas precios, agotados, rebajas y traducciones tú mismo, protegido con contraseña.">
    <div class="bg-photo">${IMG.cocina ? `<img src="${IMG.cocina}" alt="" />` : ''}<div class="bg-scrim"></div></div>
    <div class="scene-inner">
      <div class="g2 g2--flip">
        <div class="device-stage rv d2">
          <div class="macbook">
            <div class="mac-lid"><div class="mac-cam"></div><div class="mac-screen">${IMG.shotAdmin ? `<img src="${IMG.shotAdmin}" alt="Captura real Admin" />` : ''}</div></div>
            <div class="mac-base"></div>
          </div>
        </div>
        <div>
          <p class="act-tag rv d1">Acto IV · Control Total</p>
          <h2 class="h-sec rv d1">4 paneles privados, <span class="gold">cero llamadas al técnico</span></h2>
          <div class="card rv d3">
            <ul class="list">
              <li><span class="chk">✓</span><span><strong><code>/admin/menu/</code>:</strong> precios, ofertas, <em>Agotado hoy</em>, % masivo, Deshacer, CA/ES/EN y CSV/JSON.</span></li>
              <li><span class="chk">✓</span><span><strong><code>/admin.html</code> + <code>/admin/reservas/</code> + <code>/admin/ayuda.html</code>:</strong> CMS de textos, gestión y manual paso a paso.</span></li>
              <li><span class="chk">✓</span><span><strong>Botón «Publicar en la web»:</strong> actualiza GitHub y Cloudflare Pages (~30 s) con seguridad fail-closed.</span></li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  </section>

  <!-- 10 · AUTOMATIC PDF LIVE SCREENSHOT -->
  <section class="scene fx-split alt-kb" data-label="PDF automático (264 KB)" data-duration="8500" data-sub="<b>Captura real de carta/pdf.html:</b> tu carta oficial A4 se genera sola en <b>305 ms</b> y pesa solo <b>264 KB</b>.">
    <div class="bg-photo">${IMG.platoEstrella ? `<img src="${IMG.platoEstrella}" alt="" />` : ''}<div class="bg-scrim"></div></div>
    <div class="scene-inner">
      <div class="g2">
        <div>
          <p class="act-tag rv d1">Acto IV · De la Web al Papel</p>
          <h2 class="h-sec rv d1">PDF oficial en <span class="gold" data-count="305">305</span> ms · <span class="gold" data-count="264">264</span> KB</h2>
          <div class="g3 rv d2" style="grid-template-columns:1fr 1fr;margin-top:12px;">
            <div class="kpi"><div class="kpi-n">8</div><div class="kpi-l">Hojas A4 editoriales (Portada + 7 secciones)</div></div>
            <div class="kpi"><div class="kpi-n">52</div><div class="kpi-l">Platos sincronizados con alérgenos y fotos</div></div>
          </div>
          <p class="lead rv d3" style="font-size:0.88rem;">Generado en Node puro con <code>pdf-lib</code> en cada despliegue. Abre al instante por WhatsApp o QR en mesa y nunca queda desactualizado.</p>
        </div>
        <div class="device-stage rv d4">
          <div class="macbook">
            <div class="mac-lid"><div class="mac-cam"></div><div class="mac-screen">${IMG.shotPdf ? `<img src="${IMG.shotPdf}" alt="Captura real PDF" />` : ''}</div></div>
            <div class="mac-base"></div>
          </div>
        </div>
      </div>
    </div>
  </section>

  <!-- 11 · PERFORMANCE & OPTIMIZATION -->
  <section class="scene fx-diag" data-label="Velocidad e Ingeniería" data-duration="8500" data-sub="<b>−82,7% en peso de imágenes</b>, 125 WebP + 73 AVIF, 0 errores, CLS 0 y build completo en menos de 1 segundo.">
    <div class="bg-photo">${IMG.splash ? `<img src="${IMG.splash}" alt="" />` : ''}<div class="bg-scrim"></div></div>
    <div class="scene-inner">
      <p class="act-tag rv d1">Acto V · Ingeniería Invisible</p>
      <h2 class="h-sec rv d1">Velocidad extrema en <span class="gold">4G y cualquier dispositivo</span></h2>
      <div class="g4">
        <div class="kpi rv d2"><div class="kpi-n">−82,7%</div><div class="kpi-l">Ahorro de peso en imágenes (WebP/AVIF)</div></div>
        <div class="kpi rv d3"><div class="kpi-n">125 / 73</div><div class="kpi-l">Imágenes WebP / AVIF + <code>srcset</code></div></div>
        <div class="kpi rv d4"><div class="kpi-n">0</div><div class="kpi-l">Errores de consola · 0 violaciones CSP · CLS 0</div></div>
        <div class="kpi rv d5"><div class="kpi-n">954 ms</div><div class="kpi-l">Compilación completa (Vite multipágina)</div></div>
      </div>
      <div class="card rv d6" style="margin-top:14px;">
        <p><strong>Arquitectura modular limpia:</strong> <strong>${srcModules.length} módulos JS</strong> nativos, <strong>${cssFiles.length} hojas CSS</strong> basadas en tokens, <strong>${cfFunctions.length} Cloudflare Pages Functions</strong>, <strong>${netlifyFns.length} Netlify Edge Functions</strong>, copias originales seguras en <code>docs/backups-originales/</code> y script <code>npm run optimize:img</code>.</p>
      </div>
    </div>
  </section>

  <!-- 12 · LEGAL, WCAG, SECURITY, SEO & WHATSAPP -->
  <section class="scene fx-wipe-u alt-kb" data-label="RGPD, SEO y WhatsApp" data-duration="8500" data-sub="<b>Seguridad CSP, cumplimiento RGPD/WCAG 2.2 AA</b> y tarjeta enriquecida lista para WhatsApp e Instagram.">
    <div class="bg-photo">${IMG.sobretaula ? `<img src="${IMG.sobretaula}" alt="" />` : ''}<div class="bg-scrim"></div></div>
    <div class="scene-inner">
      <p class="act-tag rv d1">Acto V · Blindaje y Visibilidad</p>
      <h2 class="h-sec rv d1">Segura, legal y <span class="gold">preparada para Google</span></h2>
      <div class="g2">
        <div class="g2" style="grid-template-columns:1fr 1fr;gap:10px;margin-top:0;">
          <div class="card rv d2"><h3>RGPD y Cookies</h3><p>Banner real revocable en 1 clic y analítica sin cookies opcional.</p></div>
          <div class="card rv d3"><h3>CSP con hashes</h3><p>Cabeceras estrictas en <code>_headers</code> (0 violaciones verificadas).</p></div>
          <div class="card rv d4"><h3>WCAG 2.2 AA</h3><p>Tipografía fluida, inputs ≥16 px, 320–1440 px sin overflow, tap ≥44 px.</p></div>
          <div class="card rv d5"><h3>SEO + PWA</h3><p>Schema.org, <code>sitemap.xml</code>, <code>robots.txt</code>, <code>hreflang</code> e iconos PWA.</p></div>
        </div>
        <div class="card rv d6">
          <p style="font-size:10.5px;letter-spacing:0.14em;text-transform:uppercase;color:var(--oro-brillo);font-weight:700;margin-bottom:8px;">Vista previa real en WhatsApp / Redes</p>
          <div style="border-radius:12px;overflow:hidden;border:1px solid var(--oro-line);background:#0b130e;">
            ${IMG.og ? `<img src="${IMG.og}" alt="OG Can Trencadís" style="width:100%;aspect-ratio:1200/630;object-fit:cover;display:block;" />` : ''}
            <div style="padding:9px 12px;"><strong style="font-size:12.5px;">Can Trencadís · Cuina de mercat i arrossos al Poblenou</strong><p style="font-size:11px;margin-top:2px;">Arrossos a la brasa d'alzina, peix de llotja i celler català. Reserva taula sense intermediaris.</p></div>
          </div>
        </div>
      </div>
    </div>
  </section>

  <!-- 13 · FREE HOSTING & OWNERSHIP -->
  <section class="scene fx-zoom" data-label="Hosting gratis y propiedad" data-duration="8000" data-sub="<b>Cloudflare Pages gratuito</b>, portátil a Netlify/Vercel y <b>100% propiedad del restaurante</b>.">
    <div class="bg-photo">${IMG.sala ? `<img src="${IMG.sala}" alt="" />` : ''}<div class="bg-scrim"></div></div>
    <div class="scene-inner">
      <p class="act-tag rv d1">Acto VI · Rentabilidad</p>
      <h2 class="h-sec rv d1">Sin cuotas mensuales ocultas. <span class="gold">Todo es tuyo.</span></h2>
      <div class="g3">
        <div class="card rv d2"><h3>Cloudflare Pages Gratis</h3><p>Ancho de banda ilimitado, SSL automático, 500 builds/mes y protección de <code>/admin</code> en servidor.</p></div>
        <div class="card rv d3"><h3>Sin ataduras</h3><p>También configurado para Netlify y Vercel (<code>netlify.toml</code>, <code>vercel.json</code>, <code>_headers</code>).</p></div>
        <div class="card rv d4"><h3>Entrega documentada</h3><p>Guías reales incluidas: <code>README.md</code>, <code>docs/PDF.md</code>, <code>docs/IMAGENES.md</code>, <code>admin/ayuda.html</code>.</p></div>
      </div>
    </div>
  </section>

  <!-- 14 · GRAND FINALE -->
  <section class="scene fx-iris alt-kb" data-label="Cierre y Expediente" data-duration="14000" data-sub="Pulsa <b>«Expediente Completo (TODO)»</b> arriba para revisar cada una de las 21 páginas, los 52 platos y cada archivo.">
    <div class="bg-photo">${IMG.platoEstrella ? `<img src="${IMG.platoEstrella}" alt="" />` : ''}<div class="bg-scrim"></div></div>
    <div class="scene-inner">
      <p class="act-tag rv d1">Acto VI · Gran Final</p>
      <h2 class="h-sec rv d1">Todo listo para <span class="gold">activar y entregar</span></h2>
      <div class="g2 g2--flip">
        <div class="card rv d2">
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px 14px;font-size:12.5px;">
            <ul class="list" style="margin:0;">
              <li><span class="chk">✓</span><span>21 páginas multipágina</span></li>
              <li><span class="chk">✓</span><span>Historia real + reseñas 5★</span></li>
              <li><span class="chk">✓</span><span>52 platos / 7 categorías</span></li>
              <li><span class="chk">✓</span><span>14 alérgenos + comanda</span></li>
              <li><span class="chk">✓</span><span>3 idiomas (1.037 claves)</span></li>
              <li><span class="chk">✓</span><span>Capturas reales verificadas</span></li>
            </ul>
            <ul class="list" style="margin:0;">
              <li><span class="chk">✓</span><span>Reservas + /gracias + TheFork</span></li>
              <li><span class="chk">✓</span><span>4 paneles Admin + Publicar</span></li>
              <li><span class="chk">✓</span><span>PDF automático (264 KB / 8 pág.)</span></li>
              <li><span class="chk">✓</span><span>WebP/AVIF (−82,7% de peso)</span></li>
              <li><span class="chk">✓</span><span>RGPD, CSP, WCAG 2.2 AA, SEO</span></li>
              <li><span class="chk">✓</span><span>Cloudflare Pages + docs</span></li>
            </ul>
          </div>
          <div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:14px;">
            <button type="button" class="btn btn--p" id="btn-open-dossier-end">📋 Abrir Expediente Completo (TODO)</button>
            <button type="button" class="btn" id="btn-replay">↺ Repetir película</button>
            <button type="button" class="btn" id="btn-print-end">⎙ Imprimir / Guardar PDF</button>
          </div>
        </div>
        <div class="price-box rv d3">
          <span style="font-size:10.5px;letter-spacing:0.16em;text-transform:uppercase;color:var(--oro-brillo);font-weight:700;text-align:center;">Acuerdo comercial (editable)</span>
          <input type="text" class="p-in" value="Importe acordado" aria-label="Importe acordado" />
          <input type="text" class="n-in" value="Ej.: 50% al aprobar · 50% al publicar" aria-label="Condiciones de pago" />
          <p style="font-size:11.5px;color:var(--muted);line-height:1.45;text-align:center;">Transparencia: quedan por aportar datos legales/festivos y las 18 fotos reales pendientes (<code>docs/fotos-pendientes.md</code>).</p>
        </div>
      </div>
    </div>
  </section>
</main>

<div class="subtitle" id="subtitle"></div>

<div class="controls" role="region" aria-label="Controles de vídeo">
  <button type="button" class="cbtn" id="btn-prev" title="Anterior (←)">⟨</button>
  <button type="button" class="cbtn cbtn--play" id="btn-play" title="Play / Pausa (Espacio)">❚❚</button>
  <button type="button" class="cbtn" id="btn-next" title="Siguiente (→)">⟩</button>
  <span class="ctime" id="ctime">0:00 / 2:07</span>
  <button type="button" class="cbtn" id="btn-speed">1x</button>
  <button type="button" class="cbtn" id="btn-sub">CC</button>
  <button type="button" class="cbtn" id="btn-audio">🔇</button>
  <button type="button" class="cbtn" id="btn-fs">⛶</button>
</div>

<!-- ======================================================================= -->
<!-- MODE 2: COMPLETE SEARCHABLE DOSSIER (EVERY SINGLE DETAIL OF THE WEB)    -->
<!-- ======================================================================= -->
<section class="dossier" id="dossier" aria-label="Expediente completo de Can Trencadís">
  <div class="dossier-hero">
    <span class="act-tag">Expediente Ejecutivo Completo · Todo en uno</span>
    <h1>Can Trencadís · Análisis total de lo que incluye tu web</h1>
    <p class="lead">Aquí tienes cada página, cada plato, la historia completa, capturas reales en vivo, módulos técnicos, seguridad, cumplimiento legal y pendientes con total transparencia.</p>
    <div class="search-bar">
      <input type="search" class="search-in" id="dossier-search" placeholder="Buscar cualquier plato, página, módulo o detalle (ej.: arròs, alérgenos, admin, historia, PDF)..." />
      <button type="button" class="btn btn--p" id="btn-print-dossier">⎙ Imprimir / Guardar Dossier</button>
      <button type="button" class="btn" id="btn-back-film">▶ Volver a la Película</button>
    </div>
  </div>

  <div class="dtabs" role="tablist">
    <button type="button" class="dtab is-active" data-tab="historia">Historia & Marca</button>
    <button type="button" class="dtab" data-tab="paginas">21 Páginas</button>
    <button type="button" class="dtab" data-tab="platos">Los 52 Platos (${realPhotoDishes} fotos reales)</button>
    <button type="button" class="dtab" data-tab="capturas">9 Capturas Reales</button>
    <button type="button" class="dtab" data-tab="tecnico">Ingeniería & Seguridad</button>
    <button type="button" class="dtab" data-tab="cierre">Pendientes & Presupuesto</button>
  </div>

  <!-- TAB 1: HISTORIA & MARCA -->
  <div class="dpanel is-active" data-panel="historia">
    <div class="g2 g2--even" style="margin-top:0;">
      <div class="card">
        <h3>${esc(hp.title || contenido.historia?.titulo || 'Historia de Can Trencadís')}</h3>
        <p style="margin-top:8px;">${esc(hp.p1 || contenido.historia?.parrafos?.[0] || '')}</p>
        <p style="margin-top:10px;">${esc(hp.p2 || contenido.historia?.parrafos?.[1] || '')}</p>
        <p style="margin-top:10px;font-family:var(--serif);font-style:italic;color:var(--oro-brillo);">«${esc(contenido.historia?.pullquote || '')}»</p>
      </div>
      <div class="card">
        <h3>La cocina y el servicio de sala</h3>
        <p style="margin-top:8px;">${esc(contenido.cocina?.parrafos?.[0] || '')}</p>
        <p style="margin-top:10px;">${esc(contenido.cocina?.parrafos?.[1] || '')}</p>
        <p style="margin-top:10px;"><strong>Equipo destacado en la web:</strong> Santi, Shan, Patrick y equipo de sala y cocina.</p>
        <p style="margin-top:6px;"><strong>Cita de cocina:</strong> <em>«${esc(contenido.cocina?.quote || '')}»</em></p>
      </div>
    </div>
    <div class="g3" style="margin-top:14px;">${reviewsHtml}</div>
    <div class="g2 g2--even" style="margin-top:14px;">
      <div class="card"><h3>Datos del restaurante</h3><p><strong>${esc(contenido.restaurante?.nombre)}</strong><br/>${esc(contenido.restaurante?.direccion)}, ${esc(contenido.restaurante?.ciudad)} (${esc(contenido.restaurante?.barrio)})<br/>Tel./WhatsApp: +34 934 50 89 78<br/>Correo: ${esc(contenido.restaurante?.email)}<br/>Coordenadas: ${esc(contenido.restaurante?.coordenadas)}</p></div>
      <div class="card"><h3>Menús y horarios reales</h3><p><strong>Menú mediodía:</strong> 14,95 € (${esc(contenido.menuDia?.dias)})<br/><strong>Menú de grupo:</strong> 37,50 €<br/><strong>Horarios:</strong> Martes a domingo 13:00–16:00 y 20:00–23:30 · Lunes cerrado.</p></div>
    </div>
  </div>

  <!-- TAB 2: 21 PAGES -->
  <div class="dpanel" data-panel="paginas">
    <div class="dossier-block">
      <h4 class="cat-h">Las 21 páginas reales incluidas en el build <span>dist/</span></h4>
      <div class="tbl-wrap"><table class="tbl"><thead><tr><th>Archivo</th><th>Grupo</th><th>Función para el restaurante</th></tr></thead><tbody>${pagesRowsHtml}</tbody></table></div>
    </div>
  </div>

  <!-- TAB 3: ALL 52 DISHES -->
  <div class="dpanel" data-panel="platos">
    <p style="margin-bottom:14px;color:var(--muted);">Datos extraídos directamente de la fuente canónica <code>assets/data/contenido.json</code> y <code>public/data/menu.json</code>. Total: <strong>${totalDishes} platos</strong> (${realPhotoDishes} con fotografía real verificada de plato y ${totalDishes - realPhotoDishes} con placeholder editorial <em>«Foto en preparació»</em>).</p>
    ${dishesHtml}
  </div>

  <!-- TAB 4: 9 REAL SCREENSHOTS -->
  <div class="dpanel" data-panel="capturas">
    <div class="shot-grid">
      <figure class="shot-card">${IMG.shotHome ? `<img src="${IMG.shotHome}" alt="Inicio" />` : ''}<figcaption>index.html · Escritorio (1280×800)</figcaption></figure>
      <figure class="shot-card">${IMG.shotHistoria ? `<img src="${IMG.shotHistoria}" alt="Historia" />` : ''}<figcaption>historia.html · Historia y Oficio</figcaption></figure>
      <figure class="shot-card">${IMG.shotCarta ? `<img src="${IMG.shotCarta}" alt="Carta" />` : ''}<figcaption>carta.html · Carta interactiva</figcaption></figure>
      <figure class="shot-card">${IMG.shotReservar ? `<img src="${IMG.shotReservar}" alt="Reservar" />` : ''}<figcaption>reservar.html · Reservas directas + TheFork</figcaption></figure>
      <figure class="shot-card">${IMG.shotEventos ? `<img src="${IMG.shotEventos}" alt="Eventos" />` : ''}<figcaption>eventos.html · Grupos y Celebraciones</figcaption></figure>
      <figure class="shot-card">${IMG.shotAdmin ? `<img src="${IMG.shotAdmin}" alt="Admin" />` : ''}<figcaption>/admin/menu/ · Editor de Carta</figcaption></figure>
      <figure class="shot-card">${IMG.shotPdf ? `<img src="${IMG.shotPdf}" alt="PDF" />` : ''}<figcaption>carta/pdf.html · Vista previa PDF A4</figcaption></figure>
      <figure class="shot-card" style="max-width:300px;margin:0 auto;">${IMG.shotHomeMob ? `<img src="${IMG.shotHomeMob}" alt="Inicio móvil" />` : ''}<figcaption>index.html · Móvil (390×844)</figcaption></figure>
      <figure class="shot-card" style="max-width:300px;margin:0 auto;">${IMG.shotCartaMob ? `<img src="${IMG.shotCartaMob}" alt="Carta móvil" />` : ''}<figcaption>carta.html · Móvil (390×844)</figcaption></figure>
    </div>
  </div>

  <!-- TAB 5: TECHNICAL ARCHITECTURE -->
  <div class="dpanel" data-panel="tecnico">
    <div class="g2 g2--even" style="margin-top:0;">
      <div class="card searchable">
        <h3>Módulos JavaScript (${srcModules.length} en <code>src/</code>)</h3>
        <div class="code-list">${srcModules.map((f) => `<code>${esc(f)}</code>`).join('')}</div>
      </div>
      <div class="card searchable">
        <h3>Sistema de diseño CSS (${cssFiles.length} hojas en <code>src/styles/</code>)</h3>
        <div class="code-list">${cssFiles.map((f) => `<code>${esc(f)}</code>`).join('')}</div>
        <p style="margin-top:10px;">Pureza verificada por <code>qa:check</code>: 0 colores o fuentes sueltas fuera de <code>tokens.css</code>. Tipografía fluida WCAG 2.2 AA (16/17 px body, ≥16 px inputs, H1 ≤3 líneas en 375 px).</p>
      </div>
    </div>
    <div class="g2 g2--even" style="margin-top:14px;">
      <div class="card searchable">
        <h3>Serverless y Protección <code>/admin</code></h3>
        <p><strong>Cloudflare Pages Functions (${cfFunctions.length}):</strong></p>
        <div class="code-list">${cfFunctions.map((f) => `<code>${esc(f)}</code>`).join('')}</div>
        <p style="margin-top:10px;"><strong>Compatibilidad Netlify Edge (${netlifyFns.length}):</strong></p>
        <div class="code-list">${netlifyFns.map((f) => `<code>${esc(f)}</code>`).join('')}</div>
      </div>
      <div class="card searchable">
        <h3>PDF, Optimización, Seguridad y QA</h3>
        <ul class="list">
          <li><span class="chk">✓</span><span><strong>PDF automático (<code>pdf-lib</code>):</strong> 264 KB, 8 hojas A4, 305 ms, sin navegador.</span></li>
          <li><span class="chk">✓</span><span><strong>Imágenes:</strong> 125 WebP + 73 AVIF + <code>og-image.jpg</code> 211 KB (−82,7% peso).</span></li>
          <li><span class="chk">✓</span><span><strong>i18n:</strong> 1.037 claves alineadas en Catalán, Castellano e Inglés.</span></li>
          <li><span class="chk">✓</span><span><strong>CSP + RGPD + SEO:</strong> hashes SHA-256, cookies revocables, Schema.org, <code>sitemap.xml</code>, <code>robots.txt</code>, PWA.</span></li>
        </ul>
      </div>
    </div>
  </div>

  <!-- TAB 6: PENDING & BUDGET -->
  <div class="dpanel" data-panel="cierre">
    <div class="g2 g2--even" style="margin-top:0;">
      <div class="card">
        <h3>Transparencia: qué falta aportar para publicar</h3>
        <ul class="list">
          <li><span class="chk">1</span><span>Fotos reales de los 18 platos prioritarios (<code>docs/fotos-pendientes.md</code>) y las 34 de stock.</span></li>
          <li><span class="chk">2</span><span>Traducciones ES/EN de los 40 platos restantes (hoy muestran CA automáticamente).</span></li>
          <li><span class="chk">3</span><span>Datos fiscales/legales finales, festivos cerrados y correo receptor de Formbase.</span></li>
          <li><span class="chk">4</span><span>Configurar en Cloudflare Pages el comando: <code>npm run sync:menu &amp;&amp; npm run build:pdf &amp;&amp; npm run build</code>.</span></li>
          <li><span class="chk">5</span><span>Cambiar <code>preHandoverPreview: false</code> el día oficial de entrega.</span></li>
        </ul>
      </div>
      <div class="price-box">
        <span style="font-size:11px;letter-spacing:0.16em;text-transform:uppercase;color:var(--oro-brillo);font-weight:700;text-align:center;">Propuesta económica (editable antes de enviar)</span>
        <input type="text" class="p-in" value="Importe total acordado" aria-label="Importe total" />
        <input type="text" class="n-in" value="Forma de pago: Ej. 50% firma · 50% publicación" aria-label="Forma de pago" />
        <input type="text" class="n-in" value="Plazo de publicación final: tras recibir fotos/datos" aria-label="Plazo" />
        <button type="button" class="btn btn--p" onclick="window.print()">⎙ Exportar / Imprimir Dossier en PDF</button>
      </div>
    </div>
  </div>
</section>

<script>
(() => {
  const body = document.body;
  const scenes = Array.from(document.querySelectorAll('.scene'));
  const timeline = document.getElementById('timeline');
  const subBar = document.getElementById('subtitle');
  const timeEl = document.getElementById('ctime');
  const playBtn = document.getElementById('btn-play');
  const speedBtn = document.getElementById('btn-speed');
  const subBtn = document.getElementById('btn-sub');
  const audioBtn = document.getElementById('btn-audio');
  const sweep = document.getElementById('light-sweep');
  const drawer = document.getElementById('drawer');
  const drawerList = document.getElementById('drawer-list');
  const modeFilmBtn = document.getElementById('mode-film');
  const modeDossierBtn = document.getElementById('mode-dossier');

  const durations = scenes.map((s) => Number(s.dataset.duration) || 8500);
  const totalMs = durations.reduce((a, b) => a + b, 0);
  let idx = 0, elapsed = 0, playing = true, speed = 1, showSub = true, inDossier = false;
  let lastTs = performance.now();

  const fills = [], segs = [], dItems = [];
  scenes.forEach((s, i) => {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'seg';
    b.setAttribute('aria-label', 'Escena ' + (i + 1));
    const f = document.createElement('span'); f.className = 'seg-fill'; b.appendChild(f);
    b.addEventListener('click', () => goTo(i));
    timeline.appendChild(b); segs.push(b); fills.push(f);

    const di = document.createElement('button');
    di.type = 'button'; di.className = 'di';
    di.innerHTML = '<span style="font-family:var(--mono);color:var(--oro);min-width:22px">' + String(i + 1).padStart(2, '0') + '</span><span>' + (s.dataset.label || '') + '</span>';
    di.addEventListener('click', () => { drawer.classList.remove('is-open'); setMode('film'); goTo(i); });
    drawerList.appendChild(di); dItems.push(di);
  });

  function setMode(m) {
    inDossier = m === 'dossier';
    body.classList.toggle('mode-dossier', inDossier);
    modeFilmBtn.classList.toggle('is-active', !inDossier);
    modeDossierBtn.classList.toggle('is-active', inDossier);
    if (inDossier) { playing = false; renderProgress(); window.scrollTo(0, 0); }
    else { lastTs = performance.now(); }
  }
  modeFilmBtn.addEventListener('click', () => setMode('film'));
  modeDossierBtn.addEventListener('click', () => setMode('dossier'));
  document.getElementById('btn-jump-dossier').addEventListener('click', () => setMode('dossier'));
  document.getElementById('btn-open-dossier-end').addEventListener('click', () => setMode('dossier'));
  document.getElementById('btn-back-film').addEventListener('click', () => { setMode('film'); playing = true; renderProgress(); });

  // Dossier tabs
  document.querySelectorAll('.dtab').forEach((tab) => {
    tab.addEventListener('click', () => {
      document.querySelectorAll('.dtab').forEach((t) => t.classList.toggle('is-active', t === tab));
      const id = tab.dataset.tab;
      document.querySelectorAll('.dpanel').forEach((p) => p.classList.toggle('is-active', p.dataset.panel === id));
    });
  });

  // Dossier live search across all rows/cards
  document.getElementById('dossier-search').addEventListener('input', (e) => {
    const q = e.target.value.trim().toLowerCase();
    document.querySelectorAll('.searchable').forEach((el) => {
      el.classList.toggle('is-filtered-out', q.length > 0 && !el.textContent.toLowerCase().includes(q));
    });
    if (q.length > 1) {
      document.querySelectorAll('.dpanel').forEach((p) => p.classList.add('is-active'));
    } else {
      const active = document.querySelector('.dtab.is-active')?.dataset.tab || 'historia';
      document.querySelectorAll('.dpanel').forEach((p) => p.classList.toggle('is-active', p.dataset.panel === active));
    }
  });

  function fmt(ms) { const s = Math.max(0, Math.round(ms / 1000)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); }
  function elapsedTotal() { let sum = 0; for (let i = 0; i < idx; i++) sum += durations[i]; return Math.min(totalMs, sum + elapsed); }

  function animateCounts(sc) {
    sc.querySelectorAll('[data-count]').forEach((el) => {
      const target = Number(el.dataset.count) || 0, st = performance.now(), dur = 1100;
      const run = (n) => { const p = Math.min(1, (n - st) / dur); el.textContent = Math.round(target * (1 - Math.pow(1 - p, 3))).toLocaleString('es-ES'); if (p < 1) requestAnimationFrame(run); };
      requestAnimationFrame(run);
    });
  }

  function renderProgress() {
    segs.forEach((seg, i) => {
      seg.classList.toggle('is-done', i < idx);
      fills[i].style.width = i < idx ? '100%' : i > idx ? '0%' : Math.min(100, (elapsed / durations[i]) * 100) + '%';
    });
    timeEl.textContent = fmt(elapsedTotal()) + ' / ' + fmt(totalMs);
    playBtn.textContent = playing ? '❚❚' : '▶';
  }

  function goTo(target) {
    const prev = idx, next = (target + scenes.length) % scenes.length;
    if (next !== prev) {
      scenes[prev].classList.remove('is-active');
      scenes[prev].classList.add('is-leaving');
      const lv = scenes[prev]; setTimeout(() => lv.classList.remove('is-leaving'), 750);
      sweep.classList.remove('is-flashing'); void sweep.offsetWidth; sweep.classList.add('is-flashing');
    }
    idx = next; elapsed = 0; lastTs = performance.now();
    scenes.forEach((s, i) => { if (i !== idx) s.classList.remove('is-active'); });
    scenes[idx].classList.add('is-active');
    dItems.forEach((d, i) => d.classList.toggle('is-active', i === idx));
    subBar.innerHTML = scenes[idx].dataset.sub || '';
    subBar.classList.toggle('is-hidden', !showSub);
    animateCounts(scenes[idx]);
    renderProgress();
    chime(idx === 0 || idx === scenes.length - 1);
  }

  function togglePlay() { playing = !playing; lastTs = performance.now(); renderProgress(); }
  function toggleFs() { if (!document.fullscreenElement) document.documentElement.requestFullscreen?.().catch(() => {}); else document.exitFullscreen?.().catch(() => {}); }

  // Mouse 3D parallax & device tilt
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!reduced) {
    window.addEventListener('pointermove', (e) => {
      if (inDossier) return;
      const nx = (e.clientX / window.innerWidth) - 0.5;
      const ny = (e.clientY / window.innerHeight) - 0.5;
      const sc = scenes[idx];
      const bg = sc.querySelector('.bg-photo');
      const dv = sc.querySelector('.device-stage');
      if (bg) { bg.style.setProperty('--px', (-nx * 18) + 'px'); bg.style.setProperty('--py', (-ny * 12) + 'px'); }
      if (dv) { dv.style.setProperty('--ry', (nx * 9) + 'deg'); dv.style.setProperty('--rx', (-ny * 6) + 'deg'); }
    });
  }

  // Optional ambient Web Audio score
  let actx = null, audioOn = false, pTimer = null, ci = 0;
  const CHORDS = [[196, 246.94, 293.66, 392], [174.61, 220, 261.63, 349.23], [164.81, 196, 246.94, 329.63], [146.83, 220, 261.63, 329.63]];
  function pad() {
    if (!audioOn || !actx) return;
    const now = actx.currentTime;
    CHORDS[ci++ % CHORDS.length].forEach((f, n) => {
      const o = actx.createOscillator(), g = actx.createGain();
      o.type = n % 2 ? 'triangle' : 'sine'; o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, now); g.gain.exponentialRampToValueAtTime(0.015, now + 1.4); g.gain.exponentialRampToValueAtTime(0.0001, now + 4.8);
      o.connect(g); g.connect(actx.destination); o.start(now); o.stop(now + 5);
    });
  }
  function chime(big) {
    if (!audioOn || !actx) return;
    const now = actx.currentTime, o = actx.createOscillator(), g = actx.createGain();
    o.type = 'sine'; o.frequency.value = big ? 659.25 : 523.25;
    g.gain.setValueAtTime(0.0001, now); g.gain.exponentialRampToValueAtTime(0.025, now + 0.03); g.gain.exponentialRampToValueAtTime(0.0001, now + 0.65);
    o.connect(g); g.connect(actx.destination); o.start(now); o.stop(now + 0.7);
  }
  function toggleAudio() {
    if (!actx) actx = new (window.AudioContext || window.webkitAudioContext)();
    audioOn = !audioOn; audioBtn.textContent = audioOn ? '🔊' : '🔇';
    if (audioOn) { actx.resume?.(); pad(); pTimer = setInterval(pad, 4400); }
    else if (pTimer) { clearInterval(pTimer); pTimer = null; }
  }

  // Golden ember particles
  const canvas = document.getElementById('fx-canvas'), ctx = canvas.getContext('2d');
  let W = 0, H = 0;
  const parts = Array.from({ length: 48 }, () => ({ x: Math.random(), y: Math.random(), r: Math.random() * 2 + 0.6, vy: Math.random() * 0.0003 + 0.00008, vx: (Math.random() - 0.5) * 0.00015, a: Math.random() * 0.45 + 0.16 }));
  function rs() { W = canvas.width = window.innerWidth; H = canvas.height = window.innerHeight; }
  rs(); window.addEventListener('resize', rs);

  function tick(now) {
    const dt = (now - lastTs) * speed; lastTs = now;
    if (playing && !inDossier) {
      elapsed += dt;
      if (elapsed >= durations[idx]) { if (idx < scenes.length - 1) goTo(idx + 1); else { elapsed = durations[idx]; playing = false; renderProgress(); } }
      else renderProgress();
    }
    if (!reduced && !inDossier) {
      ctx.clearRect(0, 0, W, H);
      for (const p of parts) {
        p.y -= p.vy * (playing ? 1 : 0.2); p.x += p.vx;
        if (p.y < -0.02) { p.y = 1.02; p.x = Math.random(); }
        if (p.x < -0.02) p.x = 1.02; if (p.x > 1.02) p.x = -0.02;
        ctx.beginPath(); ctx.arc(p.x * W, p.y * H, p.r, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(242,212,121,' + p.a + ')'; ctx.fill();
      }
    }
    requestAnimationFrame(tick);
  }

  document.getElementById('btn-play').addEventListener('click', togglePlay);
  document.getElementById('btn-prev').addEventListener('click', () => goTo(idx - 1));
  document.getElementById('btn-next').addEventListener('click', () => goTo(idx + 1));
  document.getElementById('btn-audio').addEventListener('click', toggleAudio);
  document.getElementById('btn-fs').addEventListener('click', toggleFs);
  document.getElementById('btn-replay').addEventListener('click', () => { playing = true; goTo(0); });
  document.getElementById('btn-print-end').addEventListener('click', () => { setMode('dossier'); setTimeout(() => window.print(), 200); });
  document.getElementById('btn-print-dossier').addEventListener('click', () => window.print());
  document.getElementById('btn-drawer').addEventListener('click', () => drawer.classList.add('is-open'));
  document.getElementById('btn-close-drawer').addEventListener('click', () => drawer.classList.remove('is-open'));
  document.getElementById('btn-start').addEventListener('click', () => { playing = true; if (!audioOn) toggleAudio(); goTo(1); });
  speedBtn.addEventListener('click', () => { speed = speed === 1 ? 1.5 : speed === 1.5 ? 2 : 1; speedBtn.textContent = speed + 'x'; });
  subBtn.addEventListener('click', () => { showSub = !showSub; subBar.classList.toggle('is-hidden', !showSub); subBtn.style.opacity = showSub ? '1' : '0.45'; });

  window.addEventListener('keydown', (e) => {
    if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA' || inDossier) return;
    if (e.code === 'Space') { e.preventDefault(); togglePlay(); }
    else if (e.key === 'ArrowRight') goTo(idx + 1);
    else if (e.key === 'ArrowLeft') goTo(idx - 1);
    else if (e.key === 'f' || e.key === 'F') toggleFs();
    else if (e.key === 'm' || e.key === 'M') toggleAudio();
    else if (e.key === 'c' || e.key === 'C') subBtn.click();
    else if (e.key === 'r' || e.key === 'R') { playing = true; goTo(0); }
    else if (e.key === 'Escape') drawer.classList.remove('is-open');
  });
  document.querySelectorAll('.p-in, .n-in').forEach((inp) => inp.addEventListener('focus', () => { playing = false; renderProgress(); }));

  dItems[0].classList.add('is-active');
  subBar.innerHTML = scenes[0].dataset.sub || '';
  renderProgress();
  requestAnimationFrame(tick);
})();
</script>
</body>
</html>
`;

fs.mkdirSync(path.dirname(OUT_FILE), { recursive: true });
fs.writeFileSync(OUT_FILE, html, 'utf8');
const kb = (fs.statSync(OUT_FILE).size / 1024).toFixed(1);
console.log(`[pitch-master] OK: ${OUT_FILE} (${kb} KB, 14 escenas + expediente completo con 9 capturas reales, ${totalDishes} platos, 21 páginas)`);
