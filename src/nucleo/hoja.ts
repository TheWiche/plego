// Una hoja escaneada, de la foto a la página: recortar, enderezar, limpiar y comprimir.
import { zlibSync } from 'fflate';
import { aplana, cuarto, medida, tamano, type Esquinas } from './escaner';
import { limpia, type Filtro } from './papel';
export interface Corte { esq: Esquinas; giro: number; filtro: Filtro; papel: string; tope: number }
export interface Pedido extends Corte { mapa: ImageBitmap }
export interface Hecha { datos: Uint8Array; tipo: 'jpg' | 'png'; ancho: number; alto: number; hoja: { ancho: number; alto: number } }
const lienzo = (w: number, h: number): OffscreenCanvas | HTMLCanvasElement => { if (typeof OffscreenCanvas !== 'undefined') return new OffscreenCanvas(w, h); const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const T = new Uint32Array(256).map((_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
const crc = (b: Uint8Array) => { let c = 0xffffffff; for (let i = 0; i < b.length; i++) c = T[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
/** PNG de un bit por punto: una hoja de texto ocupa unas decenas de kB. */
export function png1(im: ImageData): Uint8Array {
  const { width: w, height: h, data: d } = im, bp = (w + 7) >> 3, r = new Uint8Array((bp + 1) * h); for (let y = 0, i = 0; y < h; y++) { const o = y * (bp + 1) + 1; for (let x = 0; x < w; x++, i += 4) if (d[i] > 127) r[o + (x >> 3)] |= 128 >> (x & 7); }
  const z = zlibSync(r, { level: 9 }), parte = (t: string, b: Uint8Array) => { const o = new Uint8Array(12 + b.length), v = new DataView(o.buffer); v.setUint32(0, b.length); for (let i = 0; i < 4; i++) o[4 + i] = t.charCodeAt(i); o.set(b, 8); v.setUint32(8 + b.length, crc(o.subarray(4, 8 + b.length))); return o; }, cab = new Uint8Array(13), v = new DataView(cab.buffer); v.setUint32(0, w); v.setUint32(4, h); cab[8] = 1;
  const ps = [new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]), parte('IHDR', cab), parte('IDAT', z), parte('IEND', new Uint8Array())], o = new Uint8Array(ps.reduce((a, p) => a + p.length, 0)); let k = 0; for (const p of ps) { o.set(p, k); k += p.length; } return o;
}
export function pixeles(mapa: ImageBitmap): ImageData { const w = mapa.width, h = mapa.height, c = lienzo(w, h), x = c.getContext('2d', { willReadFrequently: true }) as CanvasRenderingContext2D; x.drawImage(mapa, 0, 0); const im = x.getImageData(0, 0, w, h); c.width = c.height = 0; return im; }
/** Recorta, endereza y limpia; devuelve los píxeles de la hoja ya en su posición final. */
export function prepara(src: ImageData, { esq, giro, filtro, papel, tope }: Corte): { im: ImageData; hoja: { ancho: number; alto: number } } {
  const m = medida(esq, src.width, src.height), hoja = tamano(m.ancho, m.alto, papel), r = hoja.ancho / hoja.alto; let W = m.ancho, H = W / r; if (H < m.alto) { H = m.alto; W = H * r; } const k = Math.min(1, tope / Math.max(W, H)), im = cuarto(limpia(aplana(src, esq, Math.max(8, Math.round(W * k)), Math.max(8, Math.round(H * k))), filtro), giro); return { im, hoja: giro % 180 ? { ancho: hoja.alto, alto: hoja.ancho } : hoja };
}
export async function produce(p: Pedido): Promise<Hecha> {
  const { im, hoja } = prepara(pixeles(p.mapa), p); if (p.filtro === 'bn') return { datos: png1(im), tipo: 'png', ancho: im.width, alto: im.height, hoja };
  const c = lienzo(im.width, im.height); (c.getContext('2d') as CanvasRenderingContext2D).putImageData(im, 0, 0); const q = p.filtro === 'original' ? 0.86 : 0.8, b = 'convertToBlob' in c ? await c.convertToBlob({ type: 'image/jpeg', quality: q }) : await new Promise<Blob>((ok, no) => c.toBlob((z) => (z ? ok(z) : no(new Error('lienzo'))), 'image/jpeg', q)); return { datos: new Uint8Array(await b.arrayBuffer()), tipo: 'jpg', ancho: im.width, alto: im.height, hoja };
}
