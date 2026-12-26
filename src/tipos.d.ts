declare module 'pdfjs-dist/legacy/build/pdf.worker.min.mjs';
declare module 'pdfjs-dist/legacy/build/pdf.min.mjs' { export * from 'pdfjs-dist'; }
declare module 'pdfjs-dist/legacy/image_decoders/pdf.image_decoders.min.mjs';
declare module 'libheif-js/wasm-bundle';
declare module 'libheif-js/*';
declare module 'utif2';
/** Las otras versiones de la web y cómo se llama allí cada página de esta (scripts/idioma.mjs). */
declare module 'virtual:idiomas' { export const OTROS: { len: string; nombre: string; base: string; rutas: Record<string, string> }[]; export const SUFIJOS: Record<string, string>; /** archivos de ejemplo con su propia versión en este idioma */ export const MUESTRAS: string[]; }
