import { defineConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';

// Un seul fichier HTML autonome : JS, CSS, polices, photos et rendus sont intégrés.
export default defineConfig({
  base: './',
  plugins: [viteSingleFile({ removeViteModuleLoader: true })],
  build: {
    target: 'es2020',
    assetsInlineLimit: 100_000_000,
    cssCodeSplit: false,
    chunkSizeWarningLimit: 20_000,
    reportCompressedSize: false,
    rollupOptions: { input: 'index.html' },
  },
  server: { port: 5173, strictPort: false },
  preview: { port: 4173 },
});
