import { resolve } from 'node:path';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { nxReadySignal } from '@nx/vite/plugins/nx-ready-signal.plugin';
import { albumApi } from './server/album-api.mts';

export default defineConfig({
  root: import.meta.dirname,
  cacheDir: '../../../node_modules/.vite/apps/web/travel-journal',
  server: { port: 4205, host: 'localhost', strictPort: true },
  preview: { port: 4305, host: 'localhost', strictPort: true },
  plugins: [
    react(),
    nxReadySignal(),
    albumApi(
      resolve(
        import.meta.dirname,
        process.env['FIELDNOTES_DATA_DIR'] || '.travel-data',
      ),
    ),
  ],
  build: { outDir: './dist', emptyOutDir: true },
});
