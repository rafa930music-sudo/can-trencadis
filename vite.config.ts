import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { defineConfig } from 'vite';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

function collectFiles(dir: string, exts: Set<string>, out: string[] = []): string[] {
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) collectFiles(full, exts, out);
    else if (exts.has(path.extname(entry.name).toLowerCase())) out.push(full);
  }
  return out;
}

function sha256File(filePath: string): string {
  return crypto.createHash('sha256').update(fs.readFileSync(filePath)).digest('hex');
}

function deduplicateDistImages(distDir: string): void {
  const distAssetsDir = path.join(distDir, 'assets');
  if (!fs.existsSync(distAssetsDir)) return;
  const imgExts = new Set(['.webp', '.avif', '.jpg', '.jpeg', '.png']);

  const canonicalByHash = new Map<string, string>();
  for (const sub of ['img', 'aistudio']) {
    const subDir = path.join(distAssetsDir, sub);
    for (const full of collectFiles(subDir, imgExts)) {
      const hash = sha256File(full);
      const relFromDist = path.relative(distDir, full).replace(/\\/g, '/');
      if (!canonicalByHash.has(hash)) {
        canonicalByHash.set(hash, relFromDist);
      }
    }
  }

  const replacements: Array<{ name: string; canonicalFromDist: string; canonicalFromAssets: string }> = [];
  const toDelete: string[] = [];
  for (const entry of fs.readdirSync(distAssetsDir, { withFileTypes: true })) {
    if (!entry.isFile()) continue;
    if (!imgExts.has(path.extname(entry.name).toLowerCase())) continue;
    const full = path.join(distAssetsDir, entry.name);
    const hash = sha256File(full);
    const canonical = canonicalByHash.get(hash);
    if (canonical) {
      const canonicalFromAssets = canonical.replace(/^assets\//, '');
      replacements.push({
        name: entry.name,
        canonicalFromDist: canonical,
        canonicalFromAssets,
      });
      toDelete.push(full);
    }
  }

  if (replacements.length === 0) return;

  const textExts = new Set(['.html', '.css', '.js']);
  for (const file of collectFiles(distDir, textExts)) {
    let content = fs.readFileSync(file, 'utf8');
    let changed = false;
    const inDistAssetsRoot = path.dirname(file) === distAssetsDir;
    for (const { name, canonicalFromDist, canonicalFromAssets } of replacements) {
      const rootRef = `assets/${name}`;
      if (content.includes(rootRef)) {
        content = content.split(rootRef).join(canonicalFromDist);
        changed = true;
      }
      if (inDistAssetsRoot) {
        const relRef = `./${name}`;
        if (content.includes(relRef)) {
          content = content.split(relRef).join(`./${canonicalFromAssets}`);
          changed = true;
        }
      }
    }
    if (changed) fs.writeFileSync(file, content, 'utf8');
  }

  for (const file of toDelete) {
    fs.unlinkSync(file);
  }
}

export default defineConfig(() => {
  return {
    base: './',
    build: {
      target: 'es2020',
      cssCodeSplit: true,
      emptyOutDir: true,
      cssMinify: true,
      rollupOptions: {
        input: {
          main: path.resolve(__dirname, 'index.html'),
          carta: path.resolve(__dirname, 'carta.html'),
          cartaPdf: path.resolve(__dirname, 'carta/pdf.html'),
          historia: path.resolve(__dirname, 'historia.html'),
          eventos: path.resolve(__dirname, 'eventos.html'),
          visita: path.resolve(__dirname, 'visita.html'),
          reservar: path.resolve(__dirname, 'reservar.html'),
          gracias: path.resolve(__dirname, 'gracias.html'),
          contacto: path.resolve(__dirname, 'contacto.html'),
          avisoLegal: path.resolve(__dirname, 'aviso-legal.html'),
          privacidad: path.resolve(__dirname, 'privacidad.html'),
          cookies: path.resolve(__dirname, 'cookies.html'),
          condicionesReserva: path.resolve(__dirname, 'condiciones-reserva.html'),
          accesibilidad: path.resolve(__dirname, 'accesibilidad.html'),
          legal: path.resolve(__dirname, 'legal.html'),
          notFound: path.resolve(__dirname, '404.html'),
          offline: path.resolve(__dirname, 'offline.html'),
          admin: path.resolve(__dirname, 'admin.html'),
          adminIndex: path.resolve(__dirname, 'admin/index.html'),
          adminMenu: path.resolve(__dirname, 'admin/menu/index.html'),
          adminReservas: path.resolve(__dirname, 'admin/reservas/index.html'),
          adminReservasBandeja: path.resolve(__dirname, 'admin/reservas/bandeja.html'),
          adminInstagram: path.resolve(__dirname, 'admin/instagram/index.html'),
          adminAyuda: path.resolve(__dirname, 'admin/ayuda.html'),
        },
      },
    },
    plugins: [
      {
        name: 'copy-static-vanilla-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) return;
          const distDir = path.resolve(__dirname, 'dist');
          if (!fs.existsSync(distDir)) return;

          // Copy static Cloudflare Pages deployment & SEO files
          const rootFilesToCopy = [
            'sitemap.xml',
            'robots.txt',
            '_headers',
          ];
          for (const fileName of rootFilesToCopy) {
            const srcFile = path.resolve(__dirname, fileName);
            if (fs.existsSync(srcFile)) {
              fs.copyFileSync(srcFile, path.resolve(distDir, fileName));
            }
          }

          // Copy assets/ (AVIF/WebP/JPEG images and JSON data) into dist/assets
          const rootAssets = path.resolve(__dirname, 'assets');
          const distRootAssets = path.resolve(__dirname, 'dist', 'assets');
          if (fs.existsSync(rootAssets)) {
            fs.cpSync(rootAssets, distRootAssets, { recursive: true, force: true });
          }

          // Remove redundant Vite-hashed image copies that match canonical dist/assets/{img,aistudio}
          deduplicateDistImages(distDir);
        },
      },
    ],
    server: {
      headers: {
        'Cache-Control': 'no-store, no-cache, must-revalidate, max-age=0',
        'Pragma': 'no-cache',
        'Expires': '0',
      },
      hmr: process.env.DISABLE_HMR !== 'true',
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
