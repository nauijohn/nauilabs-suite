/// <reference types="vitest" />
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { nxReadySignal } from '@nx/vite/plugins/nx-ready-signal.plugin';

export default defineConfig(() => ({
  root: import.meta.dirname,
  cacheDir: '../../../node_modules/.vite/apps/web/first-light',
  server: { port: 4208, host: 'localhost', strictPort: true },
  preview: { port: 4308, host: 'localhost', strictPort: true },
  plugins: [react(), tailwindcss(), nxReadySignal()],
  test: {
    name: '@nauilabs/first-light',
    watch: false,
    globals: true,
    environment: 'jsdom',
    include: ['src/**/*.test.{ts,tsx}'],
  },
}));
