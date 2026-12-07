import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';

export default defineConfig(() => {
  return {
    base: './',
    plugins: [
      react(),
      tailwindcss(),
      // Copies src/assets into dist/ and data/*.json into dist/data/portal so
      // relative-path deployments (GitHub Pages, Cloudflare Pages, Netlify, 虚拟主机)
      // work cleanly without a Node server.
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
          const distAistudioAssets = path.resolve(distDir, 'assets/aistudio');
          if (fs.existsSync(distAistudioAssets)) {
            fs.rmSync(distAistudioAssets, {recursive: true, force: true});
          }
          const srcData = path.resolve(__dirname, 'data');
          const distPortalData = path.resolve(distDir, 'data/portal');
          if (fs.existsSync(distDir) && fs.existsSync(srcData)) {
            fs.cpSync(srcData, distPortalData, {
              recursive: true,
              force: true,
              filter: (src) => !path.basename(src).startsWith('.'),
            });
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
