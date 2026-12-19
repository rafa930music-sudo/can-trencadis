/* Can Trencadis — Automated Phase 2 Verification Suite */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildReservationIcs, submitReservationRequest } from '../src/bookingClient.js';
import * as analytics from '../src/analytics.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');

let checks = 0;
function ok(label) {
  checks++;
  console.log(`[phase2] OK: ${label}`);
}

// 1. Verify sitemap.xml URLs exist in dist/ and include eventos.html (0.9)
const sitemap = fs.readFileSync(path.join(rootDir, 'sitemap.xml'), 'utf8');
assert.match(sitemap, /https:\/\/cantrencadis\.com\/eventos\.html/, 'sitemap.xml missing eventos.html');
const locs = [...sitemap.matchAll(/<loc>https:\/\/cantrencadis\.com\/([^<]*)<\/loc>/g)].map((m) => m[1]);
assert.ok(locs.length >= 12, `Expected >= 12 sitemap URLs, found ${locs.length}`);
for (const rel of locs) {
  const target = rel === '' ? 'index.html' : rel;
  const distFile = path.join(rootDir, 'dist', target);
  const rootFile = path.join(rootDir, target);
  assert.ok(fs.existsSync(distFile) || fs.existsSync(rootFile), `Sitemap target missing: ${target}`);
}
ok(`sitemap.xml integrity (${locs.length} URLs including eventos.html)`);

// 2. Verify redirects in vercel.json & netlify.toml never point to dead /es/ or /en/ paths
const vercel = JSON.parse(fs.readFileSync(path.join(rootDir, 'vercel.json'), 'utf8'));
for (const r of vercel.redirects || []) {
  assert.ok(!/^\/(es|en)(\/|$)/.test(r.destination.split('?')[0]), `Dead i18n redirect in vercel.json: ${r.destination}`);
}
const netlify = fs.readFileSync(path.join(rootDir, 'netlify.toml'), 'utf8');
assert.ok(!/to\s*=\s*"\/(?:es|en)(?:\/|")/.test(netlify), 'Dead i18n redirect found in netlify.toml');
ok('vercel.json & netlify.toml i18n redirects aligned to ?lang=');

// 3. Verify CSP public script-src has no https: wildcard or unsafe-inline/unsafe-eval
const publicRule = (vercel.headers || []).find((h) => h.source === '/(.*)');
const vercelCsp = publicRule?.headers?.find((h) => h.key === 'Content-Security-Policy')?.value || '';
const scriptSrc = vercelCsp.match(/script-src\s+[^;]+/i)?.[0] || '';
assert.ok(scriptSrc.length > 0, 'Missing script-src in vercel.json');
assert.ok(!/(^|\s)https:(\s|;|$)/.test(scriptSrc), 'Public script-src still contains https: wildcard');
assert.ok(!/'unsafe-inline'|'unsafe-eval'/.test(scriptSrc), 'Public script-src contains unsafe directive');
const headersRaw = fs.readFileSync(path.join(rootDir, '_headers'), 'utf8');
const headersScriptSrc = headersRaw.match(/script-src\s+[^;]+/i)?.[0] || '';
assert.ok(!/(^|\s)https:(\s|;|$)/.test(headersScriptSrc), '_headers script-src still contains https: wildcard');
ok('CSP script-src hardened across vercel.json and _headers');

// 4. Verify bfcache-safe Cache-Control on public HTML
const publicCache = publicRule?.headers?.find((h) => h.key === 'Cache-Control')?.value || '';
assert.ok(!/no-store/i.test(publicCache), 'vercel.json public Cache-Control still sets no-store');
const indexHtml = fs.readFileSync(path.join(rootDir, 'index.html'), 'utf8');
assert.ok(!/http-equiv=["']Cache-Control["']/i.test(indexHtml), 'index.html still contains Cache-Control meta tag');
ok('bfcache-compatible caching on public HTML');

// 5. Verify cartaPro.js clean relative menu fetch
const cartaPro = fs.readFileSync(path.join(rootDir, 'src/cartaPro.js'), 'utf8');
assert.ok(cartaPro.includes("fetch('./data/menu.json', { cache: 'default' })"), 'cartaPro.js missing clean relative fetch');
assert.ok(!cartaPro.includes('?_t='), 'cartaPro.js still contains cache-buster ?_t=');
ok('cartaPro.js relative cached menu fetch verified');

// 6. Verify public/data/menu.json integrity & local image existence
const menu = JSON.parse(fs.readFileSync(path.join(rootDir, 'public/data/menu.json'), 'utf8'));
assert.ok(Array.isArray(menu) && menu.length >= 10, 'menu.json invalid or too small');
for (const dish of menu) {
  assert.ok(dish.id && dish.nombre && dish.nombre_es && dish.nombre_en, `Missing i18n title for dish ${dish.id}`);
  assert.ok(Number(dish.precio) > 0, `Invalid price for dish ${dish.id}`);
  const imgRel = String(dish.image || '').replace(/^\.\//, '');
  assert.ok(fs.existsSync(path.join(rootDir, imgRel)), `Missing image for dish ${dish.id}: ${dish.image}`);
}
ok(`menu.json integrity (${menu.length} dishes, all i18n titles & image files exist)`);

// 7. Verify Phase 1 analytics exports
for (const fnName of [
  'trackBookingSubmit',
  'trackEventsSubmit',
  'trackPhoneClick',
  'trackWhatsAppClick',
  'trackTheForkClick',
  'trackGiftCardClick',
]) {
  assert.equal(typeof analytics[fnName], 'function', `Missing analytics export: ${fnName}`);
}
ok('src/analytics.js exports all 6 conversion tracking helpers');

// 8. Verify bookingClient ICS RFC 5545 generation
const ics = buildReservationIcs({
  reference: 'CT-4821',
  date: '2026-12-20',
  time: '21:00',
  summary: 'Taula Can Trencadis, 4 pax',
  location: 'Rambla del Poblenou, 88, Barcelona',
  description: 'Reserva confirmada; terrassa',
});
assert.match(ics, /BEGIN:VCALENDAR/);
assert.match(ics, /DTSTART;TZID=Europe\/Madrid:20261220T210000/);
assert.match(ics, /DTEND;TZID=Europe\/Madrid:20261220T223000/);
assert.match(ics, /SUMMARY:Taula Can Trencadis\\, 4 pax/);
assert.match(ics, /DESCRIPTION:Reserva confirmada\\; terrassa/);
ok('bookingClient buildReservationIcs() RFC 5545 escaping & Europe/Madrid TZID');

// 9. Verify bookingClient API-first fallback to Formbase and 409 slot-full error propagation
let calls = [];
const okApiRes = await submitReservationRequest({
  payload: { fecha: '2026-12-20' },
  formData: {},
  formbaseEndpoint: 'https://formbase.example/test',
  reservasApiEndpoint: 'https://proj.supabase.co/functions/v1/reservas',
  fetchImpl: async (url) => {
    calls.push(url);
    return { ok: true, status: 201, json: async () => ({ ok: true, referencia: 'CT-1234' }) };
  },
});
assert.equal(okApiRes.channel, 'api');
assert.equal(calls.length, 1);

calls = [];
const fallbackRes = await submitReservationRequest({
  payload: { fecha: '2026-12-20' },
  formData: {},
  formbaseEndpoint: 'https://formbase.example/test',
  reservasApiEndpoint: 'https://proj.supabase.co/functions/v1/reservas',
  fetchImpl: async (url) => {
    calls.push(url);
    if (url.includes('supabase')) return { ok: false, status: 500 };
    return { ok: true, status: 200 };
  },
});
assert.equal(fallbackRes.channel, 'formbase');
assert.equal(calls.length, 2);

await assert.rejects(
  () =>
    submitReservationRequest({
      payload: { fecha: '2026-12-20' },
      formData: {},
      formbaseEndpoint: 'https://formbase.example/test',
      reservasApiEndpoint: 'https://proj.supabase.co/functions/v1/reservas',
      fetchImpl: async () => ({ ok: false, status: 409 }),
    }),
  (err) => err.message === 'SLOT_FULL' && err.status === 409
);
ok('bookingClient API-first, 5xx Formbase fallback, and 409 SLOT_FULL contract');

console.log(`[phase2] All ${checks} automated checks passed.`);
