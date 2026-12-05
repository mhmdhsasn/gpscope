import { defineConfig, loadEnv, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

function localApiChatPlugin(): Plugin {
  return {
    name: 'gp-scope-local-api-chat',
    configureServer(server) {
      server.middlewares.use('/api/chat', async (req, res) => {
        try {
          const env = loadEnv(server.config.mode, server.config.root, '');
          const nodeProc = (
            globalThis as { process?: { env?: Record<string, string | undefined> } }
          ).process;
          if (nodeProc?.env && env.GEMINI_API_KEY && !nodeProc.env.GEMINI_API_KEY) {
            nodeProc.env.GEMINI_API_KEY = env.GEMINI_API_KEY;
          }

          const mod = await server.ssrLoadModule('/api/chat.ts');
          if (typeof mod?.default === 'function') {
            await mod.default(req, res);
            return;
          }
          res.statusCode = 500;
          res.setHeader('Content-Type', 'application/json; charset=utf-8');
          res.end(JSON.stringify({ error: 'Invalid /api/chat handler export.' }));
        } catch {
          res.statusCode = 500;
          res.setHeader('Content-Type', 'application/json; charset=utf-8');
          res.end(
            JSON.stringify({
              error: 'Local /api/chat handler failed to execute.',
            })
          );
        }
      });
    },
  };
}

export default defineConfig({
  build: {
    sourcemap: false,
    minify: 'terser',
    terserOptions: {
      compress: {
        drop_console: true,
        drop_debugger: true,
      },
    },
  },
  plugins: [
    react(),
    localApiChatPlugin(),
    VitePWA({
      registerType: 'autoUpdate',
      strategies: 'injectManifest',
      srcDir: 'src',
      filename: 'sw.ts',
      injectManifest: {
        globPatterns: ['**/*.{js,css,html,ico,png,svg,json,woff2}'],
        maximumFileSizeToCacheInBytes: 5 * 1024 * 1024,
      },
      includeAssets: ['logo.png', 'apple-touch-icon.png', 'badge-96.png'],
      manifest: {
        name: 'GP Scope — Clinical Reference & Prescriptions',
        short_name: 'GP Scope',
        description:
          'Offline-capable bilingual prescription reference, drug index, and calculators for doctors in Egypt.',
        theme_color: '#0F766E',
        background_color: '#F1F4F6',
        display: 'standalone',
        orientation: 'portrait',
        start_url: '/',
        scope: '/',
        lang: 'en',
        categories: ['medical', 'health', 'reference'],
        icons: [
          { src: '/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
          { src: '/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
          { src: '/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
    }),
  ],
});
