// Utilidades de prueba: levanta Vite y ejecuta funciones dentro de Chromium.
import { createServer } from 'vite'; import fs from 'node:fs'; import path from 'node:path'; import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
export const raiz = path.resolve(import.meta.dirname, '..'); export const salida = path.join(raiz, 'tests/salida'); fs.mkdirSync(salida, { recursive: true });
export const MUESTRAS = process.env.MUESTRAS || path.join(raiz, 'tests/muestras');
export async function abrir({ viewport = { width: 1280, height: 860 }, ...ctx } = {}) {
  const v = await createServer({ root: raiz, logLevel: 'error', server: { port: 0, hmr: false }, cacheDir: path.join(raiz, 'node_modules/.vite-pruebas') }); await v.listen(); const url = v.resolvedUrls.local[0].replace(/\/$/, '');
  const b = await chromium.launch(); const c = await b.newContext({ viewport, acceptDownloads: true, ...ctx }), p = await c.newPage(); const errores = [];
  p.on('pageerror', (e) => errores.push(String(e))); p.on('console', (m) => { if (m.type() === 'error') errores.push(m.text()); });
  await p.route('**/muestras/**', (r) => { const f = path.join(MUESTRAS, decodeURIComponent(new URL(r.request().url()).pathname.split('/muestras/')[1])); fs.existsSync(f) ? r.fulfill({ body: fs.readFileSync(f), headers: { 'cross-origin-resource-policy': 'same-origin' } }) : r.fulfill({ status: 404 }); });
  return { p, c, b, url, errores, cierra: async () => { await b.close(); await v.close(); } };
}
/** Ejecuta `f` en la página; los Uint8Array/Blob que devuelva se guardan como archivos. */
export async function banco(p, url) { await p.goto(url + '/tests/banco.html'); await p.waitForFunction('window.listo'); await p.evaluate(() => { window.lee = async (n) => new Uint8Array(await (await fetch('/muestras/' + n)).arrayBuffer()); window.b64 = async (x) => { const b = x instanceof Blob ? new Uint8Array(await x.arrayBuffer()) : x; let s = ''; for (let i = 0; i < b.length; i += 32768) s += String.fromCharCode(...b.subarray(i, i + 32768)); return btoa(s); }; }); }
export const guarda = (n, b64) => { const f = path.join(salida, n); fs.writeFileSync(f, Buffer.from(b64, 'base64')); return f; };
