import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {fileURLToPath} from 'url';
import {defineConfig} from 'vite';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export default defineConfig(() => {
  return {
    base: './',
    plugins: [
      react(),
      tailwindcss(),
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

          // Generate static entrypoints (/b1/ and /b2/) + 404.html
          // so direct URLs work cleanly on GitHub Pages and custom domains.
          const indexPath = path.resolve(distDir, 'index.html');
          if (fs.existsSync(indexPath)) {
            const baseHtml = fs.readFileSync(indexPath, 'utf8');
            const units = ['b1', 'b2'];
            for (const unitSlug of units) {
              const unitDir = path.resolve(distDir, unitSlug);
              fs.mkdirSync(unitDir, {recursive: true});
              const unitHtml = baseHtml
                .replace(/(src|href)="\.\/assets\//g, '$1="../assets/')
                .replace(
                  '</head>',
                  `    <meta name="app-root" content=".." />\n    <meta name="default-branch" content="${unitSlug}" />\n  </head>`
                );
              fs.writeFileSync(path.resolve(unitDir, 'index.html'), unitHtml, 'utf8');
            }

            // Fallback 404.html redirecting unknown /b1/* or /b2/* subpaths cleanly
            const fallbackHtml = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <title>Redirecting…</title>
    <script>
      (function () {
        var path = window.location.pathname || '';
        var isB2 = /\\/b2(\\/|$)/i.test(path);
        var isB1 = /\\/b1(\\/|$)/i.test(path);
        var target = isB2 ? '?b=b2' : isB1 ? '?b=b1' : '';
        var base = path.replace(/\\/b[12](\\/.*)?$/i, '/');
        if (!base.endsWith('/')) base += '/';
        window.location.replace(base + target);
      })();
    </script>
  </head>
  <body></body>
</html>
`;
            fs.writeFileSync(path.resolve(distDir, '404.html'), fallbackHtml, 'utf8');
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
