import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Relative base keeps every asset working on GitHub Pages project sites.
export default defineConfig({
  base: './',
  plugins: [react()],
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
