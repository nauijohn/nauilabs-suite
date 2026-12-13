/// <reference types='vitest' />
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { nxReadySignal } from '@nx/vite/plugins/nx-ready-signal.plugin';
import { tanstackRouter } from '@tanstack/router-plugin/vite'

export default defineConfig(() => ({
  root: import.meta.dirname,
  cacheDir: '../../../node_modules/.vite/apps/web/constellation',
  server: {
    port: 4202,
    host: 'localhost',
    // Same-origin API: the auth cookies are httpOnly, SameSite and Path=/api,
    // so the browser must see /api as this app's origin (apps/web/orbit/docs/calling-the-api.md).
    // CONSTELLATION_API_URL points it at a backend on another port, e.g. one started from a worktree.
    // `ws` lets a board's live connection (a WebSocket under /api) through the proxy too.
    proxy: {
      '/api': { target: process.env.CONSTELLATION_API_URL ?? 'http://localhost:3000', ws: true },
    },
  },
  preview: {
    port: 4302,
    host: 'localhost',
  },
  plugins: [
    // Please make sure that '@tanstack/router-plugin' is passed before '@vitejs/plugin-react'
    tanstackRouter({
      target: 'react',
      autoCodeSplitting: true,
    }),
    react(),
    tailwindcss(),
    nxReadySignal()
  ],
  // Uncomment this if you are using workers.
  // worker: {
  //  plugins: [],
  // },
  build: {
    outDir: './dist',
    emptyOutDir: true,
    reportCompressedSize: true,
    commonjsOptions: {
      transformMixedEsModules: true,
    },
  },
  test: {
    name: '@nauilabs/constellation',
    watch: false,
    globals: true,
    environment: 'jsdom',
    include: ['{src,tests}/**/*.{test,spec}.{js,mjs,cjs,ts,mts,cts,jsx,tsx}'],
    reporters: ['default'],
    passWithNoTests: true,
    coverage: {
      reportsDirectory: './test-output/vitest/coverage',
      provider: 'v8' as const,
    },
  },
}));
