import {execFileSync} from 'child_process';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';
import {VitePWA} from 'vite-plugin-pwa';

export default defineConfig(() => {
  return {
    plugins: [
      react(),
      tailwindcss(),
      VitePWA({
        registerType: 'autoUpdate',
        includeAssets: [
          'assets/aistudio/favicon-32_214c3c71.png',
          'assets/aistudio/apple-touch-icon_36bd7471.png',
          'assets/aistudio/icon-192_f1b601c2.png',
          'assets/aistudio/icon-512_4754a455.png',
          'assets/aistudio/icon-maskable-512_799bd083.png',
        ],
        manifest: {
          id: '/',
          name: 'BiasharaStart KE',
          short_name: 'BiasharaKE',
          description:
            'Plan what your Kenyan business really costs before you start. Compare bare minimum, recommended, and comfortable budgets across all 47 counties.',
          theme_color: '#14533c',
          background_color: '#f7f6f2',
          display: 'standalone',
          start_url: '/',
          scope: '/',
          icons: [
            {
              src: '/assets/aistudio/icon-192_f1b601c2.png',
              sizes: '192x192',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: '/assets/aistudio/icon-512_4754a455.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: '/assets/aistudio/icon-maskable-512_799bd083.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'maskable',
            },
          ],
        },
        workbox: {
          navigateFallbackDenylist: [/^\/download-source\.zip$/],
          globPatterns: ['**/*.{js,css,html,ico,png,svg,woff,woff2}'],
          globIgnores: [
            'assets/aistudio/*.js',
            'assets/aistudio/*.html',
            'assets/aistudio/*.css',
            'assets/aistudio/*.webmanifest',
          ],
          runtimeCaching: [
            {
              urlPattern: /^https:\/\/fonts\.googleapis\.com\/.*/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'google-fonts-cache',
                expiration: {
                  maxEntries: 15,
                  maxAgeSeconds: 60 * 60 * 24 * 365,
                },
                cacheableResponse: {
                  statuses: [0, 200],
                },
              },
            },
            {
              urlPattern: /^https:\/\/fonts\.gstatic\.com\/.*/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'gstatic-fonts-cache',
                expiration: {
                  maxEntries: 30,
                  maxAgeSeconds: 60 * 60 * 24 * 365,
                },
                cacheableResponse: {
                  statuses: [0, 200],
                },
              },
            },
          ],
        },
        devOptions: {
          enabled: true,
          type: 'module',
        },
      }),
      {
        name: 'dev-source-zip-download',
        apply: 'serve',
        configureServer(server) {
          server.middlewares.use('/download-source.zip', (_req, res) => {
            try {
              const zipPath = '/tmp/biasharastart-ke.zip';
              const pyScript = `
import os, zipfile
root = ${JSON.stringify(path.resolve(__dirname))}
out = ${JSON.stringify(zipPath)}
skip_dirs = {'node_modules', 'dist', 'dev-dist', '.git'}
skip_ext = {'.js', '.html', '.css', '.webmanifest'}
with zipfile.ZipFile(out, 'w', zipfile.ZIP_DEFLATED) as zf:
    for dirpath, dirnames, filenames in os.walk(root):
        dirnames[:] = [d for d in dirnames if d not in skip_dirs]
        for fname in filenames:
            full = os.path.join(dirpath, fname)
            rel = os.path.relpath(full, root).replace('\\\\', '/')
            if rel.startswith('public/assets/aistudio/') and os.path.splitext(fname)[1] in skip_ext:
                continue
            zf.write(full, rel)
`;
              execFileSync('python3', ['-c', pyScript], {cwd: __dirname});
              const data = fs.readFileSync(zipPath);
              res.statusCode = 200;
              res.setHeader('Content-Type', 'application/zip');
              res.setHeader(
                'Content-Disposition',
                'attachment; filename="biasharastart-ke.zip"',
              );
              res.setHeader('Content-Length', data.length);
              res.end(data);
            } catch (err) {
              res.statusCode = 500;
              res.end('Failed to create archive');
            }
          });
        },
      },
      // Copies src/assets into dist/ so root-relative URLs like
      // "/src/assets/images/..." (e.g. generate_image output) still resolve
      // in production builds. Do not remove.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(__dirname, 'dist');
          const srcAssets = path.resolve(__dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }
        },
      },
    ],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
