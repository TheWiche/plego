import path from 'node:path';
import { defineConfig } from 'vite';
import preact from '@preact/preset-vite';
// @ts-ignore: guion de compilación, sin tipos
import { IDIOMAS, enIdioma } from './scripts/idioma.mjs';

// SharedArrayBuffer (LibreOffice en WASM) exige aislamiento de origen cruzado.
const aislamiento = {
  'Cross-Origin-Opener-Policy': 'same-origin',
  'Cross-Origin-Embedder-Policy': 'require-corp',
};
// PLEGO_LENG=en compila esa versión en su carpeta; los motores, las letras y las muestras son los de la raíz.
const len = process.env.PLEGO_LENG || 'es', raiz = (process.env.PLEGO_BASE || '/').replace(/\/?$/, '/'), base = raiz + IDIOMAS[len].base;

export default defineConfig(({ command }) => {
  const hecha = command === 'build', otra = len !== 'es';
  return {
    base,
    publicDir: hecha && otra ? false : 'public',
    define: { 'import.meta.env.VITE_LENG': JSON.stringify(len), 'import.meta.env.VITE_RAIZ': JSON.stringify(hecha ? raiz : base) },
    resolve: { alias: { '#ayuda': path.resolve(import.meta.dirname, 'src/ayuda', len) } },
    plugins: [enIdioma(len, hecha ? raiz : base), preact({ prerender: { enabled: false } })],
    worker: { format: 'es', plugins: () => [enIdioma(len)] },
    server: { headers: aislamiento, proxy: { [base + 'api']: { target: 'http://localhost:8787', ws: true }, '/api': { target: 'http://localhost:8787', ws: true } } },
    preview: { headers: aislamiento },
    optimizeDeps: { include: ['@neslinesli93/qpdf-wasm', '@cantoo/pdf-lib', '@cantoo/fontkit', 'node-forge', 'fflate', 'omggif', 'svgo/browser', 'wasm-feature-detect'], exclude: ['@embedpdf/pdfium', 'libheif-js', 'libraw-wasm', '@jsquash/jpeg', '@jsquash/webp', '@jsquash/avif', '@jsquash/oxipng'] },
    build: { outDir: otra ? `dist/${IDIOMAS[len].base}` : 'dist', emptyOutDir: true, target: ['es2022', 'safari16.4', 'chrome111', 'firefox114'], assetsInlineLimit: 2048, chunkSizeWarningLimit: 1600 },
  };
});
