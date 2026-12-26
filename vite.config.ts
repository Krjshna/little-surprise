import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Relative base keeps every asset working on GitHub Pages project sites.
export default defineConfig({
  base: './',
  optimizeDeps: { exclude: ['@mediapipe/tasks-vision'] },
  plugins: [
    react(),
    {
      name: 'local-only-vision',
      enforce: 'pre',
      transform(code, id) {
        if (!id.includes('/@mediapipe/tasks-vision/vision_bundle.mjs')) return;
        // This version unconditionally schedules a telemetry flush. Drop the
        // transport call for both dev and production. Review on dependency updates.
        const transport = 'this.o.send({url:"https://odml.pa.googleapis.com/v1/log"';
        if (!code.includes(transport)) this.error('Review MediaPipe telemetry before updating.');
        return code.replace(transport, 'void 0;return;' + transport);
      },
    },
  ],
  server: {
    host: true,
    port: 5173,
    strictPort: true,
  },
  preview: {
    host: true,
    port: 4173,
  },
  build: {
    target: 'es2020',
    cssCodeSplit: true,
    assetsInlineLimit: 4096,
  },
});
