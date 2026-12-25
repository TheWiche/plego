import { defineConfig } from 'vite';
import preact from '@preact/preset-vite';

// SharedArrayBuffer (LibreOffice en WASM) exige aislamiento de origen cruzado.
const aislamiento = {
  'Cross-Origin-Opener-Policy': 'same-origin',
  'Cross-Origin-Embedder-Policy': 'require-corp',
};

export default defineConfig({
  base: process.env.PLEGO_BASE || '/',
  plugins: [preact({ prerender: { enabled: false } })],
  worker: { format: 'es' },
  server: { headers: aislamiento, proxy: { '/api': { target: 'http://localhost:8787', ws: true } } },
  preview: { headers: aislamiento },
  optimizeDeps: { include: ['@neslinesli93/qpdf-wasm', '@cantoo/pdf-lib', '@cantoo/fontkit', 'node-forge', 'fflate', 'omggif', 'svgo/browser', 'wasm-feature-detect'], exclude: ['@embedpdf/pdfium', 'libheif-js', 'libraw-wasm', '@jsquash/jpeg', '@jsquash/webp', '@jsquash/avif', '@jsquash/oxipng'] },
  build: { target: ['es2022', 'safari16.4', 'chrome111', 'firefox114'], assetsInlineLimit: 2048, chunkSizeWarningLimit: 1600 },
});
