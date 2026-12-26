// Copia a public/vendor los binarios que cada motor carga bajo demanda.
import { cp, mkdir, readFile, writeFile, stat, readdir, rm } from 'node:fs/promises';
import { createWriteStream, createReadStream, existsSync } from 'node:fs';
import { createGzip } from 'node:zlib';
import { pipeline } from 'node:stream/promises';
import path from 'node:path';

const raiz = path.resolve(import.meta.dirname, '..');
const nm = path.join(raiz, 'node_modules');
const destino = path.join(raiz, 'public/vendor');
const marca = path.join(destino, '.version');
const lock = await readFile(path.join(raiz, 'package-lock.json'), 'utf8').catch(() => '');
const guion = await readFile(import.meta.filename, 'utf8');
const { createHash } = await import('node:crypto');
const huella = createHash('sha1').update(lock).update(guion).update(await readFile(path.join(raiz, 'scripts/office-obrero.js'))).update(await readFile(path.join(raiz, 'scripts/ocr-obrero.js'))).update(await readFile(path.join(raiz, 'scripts/traduce-obrero.js'))).digest('hex');
if (existsSync(marca) && (await readFile(marca, 'utf8')) === huella) process.exit(0);

await rm(destino, { recursive: true, force: true });
await mkdir(destino, { recursive: true });
const copia = (de, a) => cp(path.join(nm, de), path.join(destino, a), { recursive: true });

// pdf.js: mapas de caracteres, fuentes estándar, decodificadores y perfiles
for (const d of ['cmaps', 'standard_fonts', 'wasm', 'iccs']) await copia(`pdfjs-dist/${d}`, `pdfjs/${d}`);

// Motores en WebAssembly
await copia('@embedpdf/pdfium/dist/pdfium.wasm', 'pdfium.wasm');
await copia('@neslinesli93/qpdf-wasm/dist/qpdf.wasm', 'qpdf.wasm');

// Redes neuronales de Plego Img: en procesador siempre, en tarjeta gráfica donde el navegador sabe
for (const f of ['ort.wasm.min.mjs', 'ort.jspi.min.mjs', 'ort-wasm-simd-threaded.mjs', 'ort-wasm-simd-threaded.wasm', 'ort-wasm-simd-threaded.jspi.mjs', 'ort-wasm-simd-threaded.jspi.wasm']) await copia(`onnxruntime-web/dist/${f}`, `ort/${f}`);

// OCR: solo los núcleos LSTM, y dos idiomas en local (el resto llega del CDN)
await mkdir(path.join(destino, 'ocr'), { recursive: true }); await writeFile(path.join(destino, 'ocr/obrero.js'), (await readFile(path.join(raiz, 'scripts/ocr-obrero.js'), 'utf8')) + '\n' + (await readFile(path.join(nm, 'tesseract.js/dist/worker.min.js'), 'utf8')));
for (const v of ['lstm', 'simd-lstm', 'relaxedsimd-lstm']) await copia(`tesseract.js-core/tesseract-core-${v}.wasm.js`, `ocr/tesseract-core-${v}.wasm.js`);
for (const l of ['spa', 'eng']) await copia(`@tesseract.js-data/${l}/4.0.0_best_int/${l}.traineddata.gz`, `ocr/lang/${l}.traineddata.gz`);

// Cambio de velocidad y de tono: solo el motor, sin su envoltorio de AudioWorklet
{ const t = await readFile(path.join(nm, 'signalsmith-stretch/SignalsmithStretch.mjs'), 'utf8'), i = t.indexOf("if (typeof exports === 'object'"); if (i < 0) throw new Error('signalsmith-stretch ha cambiado'); await mkdir(path.join(destino, 'audio'), { recursive: true }); await writeFile(path.join(destino, 'audio/estira.mjs'), t.slice(0, i) + 'export default SignalsmithStretch;\n'); }

// Traducción en el dispositivo (los modelos de cada idioma se descargan al usarlos)
await mkdir(path.join(destino, 'traduce'), { recursive: true }); for (const [de, a] of [['js', 'bergamot.js'], ['wasm', 'bergamot.wasm']]) await copia(`@browsermt/bergamot-translator/worker/bergamot-translator-worker.${de}`, `traduce/${a}`); await cp(path.join(raiz, 'scripts/traduce-obrero.js'), path.join(destino, 'traduce/obrero.js'));

// Tipografías con licencia abierta para componer PDF
const fuentes = {
  arimo: ['400Regular', '700Bold', '400Regular_Italic', '700Bold_Italic'],
  tinos: ['400Regular', '700Bold', '400Regular_Italic', '700Bold_Italic'],
  cousine: ['400Regular', '700Bold', '400Regular_Italic', '700Bold_Italic'],
  carlito: ['400Regular', '700Bold', '400Regular_Italic', '700Bold_Italic'],
  caladea: ['400Regular', '700Bold', '400Regular_Italic', '700Bold_Italic'],
  anton: ['400Regular'], bangers: ['400Regular'], caveat: ['600SemiBold'], 'dancing-script': ['600SemiBold'], sacramento: ['400Regular'], 'homemade-apple': ['400Regular'],
  // Plego Crear
  'playfair-display': ['400Regular', '700Bold', '400Regular_Italic'], 'cormorant-garamond': ['500Medium', '700Bold', '500Medium_Italic'], 'eb-garamond': ['400Regular', '700Bold', '400Regular_Italic'], lora: ['400Regular', '700Bold', '400Regular_Italic'], montserrat: ['400Regular', '700Bold', '400Regular_Italic'], poppins: ['400Regular', '700Bold', '400Regular_Italic'], 'josefin-sans': ['400Regular', '700Bold', '400Regular_Italic'], 'source-sans-3': ['400Regular', '700Bold', '400Regular_Italic'], nunito: ['400Regular', '800ExtraBold', '400Regular_Italic'], 'work-sans': ['400Regular', '700Bold', '400Regular_Italic'],
  gabarito: ['400Regular', '800ExtraBold'], fredoka: ['400Regular', '700Bold'], 'space-grotesk': ['400Regular', '700Bold'], oswald: ['400Regular', '700Bold'], syne: ['400Regular', '800ExtraBold'], 'dm-serif-display': ['400Regular', '400Regular_Italic'], 'bebas-neue': ['400Regular'], 'abril-fatface': ['400Regular'], 'archivo-black': ['400Regular'], righteous: ['400Regular'], limelight: ['400Regular'], 'great-vibes': ['400Regular'], parisienne: ['400Regular'], pacifico: ['400Regular'],
};
const sufijo = { '400Regular': 'R', '700Bold': 'B', '400Regular_Italic': 'I', '700Bold_Italic': 'BI', '600SemiBold': 'R', '500Medium': 'R', '500Medium_Italic': 'I', '800ExtraBold': 'B' };
await mkdir(path.join(destino, 'fuentes'), { recursive: true });
for (const [f, estilos] of Object.entries(fuentes)) {
  const base = path.join(nm, '@expo-google-fonts', f);
  if (!existsSync(base)) { console.warn('Falta la fuente', f); continue; }
  const todos = (await readdir(base, { recursive: true })).filter((x) => x.endsWith('.ttf'));
  for (const e of estilos) {
    const t = todos.find((x) => x.endsWith(`_${e}.ttf`));
    if (t) await cp(path.join(base, t), path.join(destino, 'fuentes', `${f}-${sufijo[e]}.ttf`));
    else console.warn('Falta', f, e);
  }
}

// LibreOffice: comprimido y troceado para no superar el límite por archivo del alojamiento (25 MiB)
if (process.env.PLEGO_SIN_OFFICE !== '1') {
  const lo = path.join(nm, '@matbee/libreoffice-converter/wasm');
  const out = path.join(destino, 'office');
  await mkdir(out, { recursive: true });
  const TROZO = 20 * 1024 * 1024;
  const indice = {};
  await Promise.all(['soffice.wasm', 'soffice.data'].map(async (n) => {
    const tmp = path.join(out, `${n}.gz`);
    await pipeline(createReadStream(path.join(lo, n)), createGzip({ level: 9 }), createWriteStream(tmp));
    const b = await readFile(tmp);
    const partes = [];
    for (let i = 0, k = 0; i < b.length; i += TROZO, k++) {
      const nombre = `${n}.${k}.bin`;
      await writeFile(path.join(out, nombre), b.subarray(i, i + TROZO));
      partes.push({ nombre, bytes: Math.min(TROZO, b.length - i) });
    }
    await rm(tmp);
    indice[n] = { bytes: (await stat(path.join(lo, n))).size, partes };
  }));
  await writeFile(path.join(out, 'indice.json'), JSON.stringify(indice));
  // Con 4 hilos se bloquea al abrir documentos con imágenes; con 12 no.
  const js = await readFile(path.join(lo, 'soffice.js'), 'utf8');
  if (!/pthreadPoolSize ?= ?4\b/.test(js)) throw new Error('soffice.js ha cambiado: revisa pthreadPoolSize');
  await writeFile(path.join(out, 'soffice.js'), js.replace(/pthreadPoolSize ?= ?4\b/, 'pthreadPoolSize=12'));
  await cp(path.join(lo, 'soffice.worker.js'), path.join(out, 'soffice.worker.js'));
  const obrero = (await readFile(path.join(nm, '@matbee/libreoffice-converter/dist/browser.worker.global.js'), 'utf8')).replace(/ENV\.SAL_LOG="\+ALL"/, 'ENV.SAL_LOG="-WARN"').replace(/\/\/# sourceMappingURL=.*/g, '');
  await writeFile(path.join(out, 'obrero.js'), (await readFile(path.join(raiz, 'scripts/office-obrero.js'), 'utf8')) + obrero);
}

await writeFile(marca, huella);
console.log('Recursos listos en public/vendor');
