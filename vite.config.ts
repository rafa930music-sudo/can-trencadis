import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { defineConfig } from 'vite';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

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
          adminMenu: path.resolve(__dirname, 'admin/menu/index.html'),
          adminReservas: path.resolve(__dirname, 'admin/reservas/index.html'),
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

          // Copy static deployment & SEO files
          const rootFilesToCopy = [
            'sitemap.xml',
            'robots.txt',
            '_headers',
            'netlify.toml',
            'vercel.json',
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
