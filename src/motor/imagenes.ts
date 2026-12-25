// Descodifica imágenes incrustadas en un PDF y las vuelve a codificar.
import { PDFArray, PDFDict, PDFName, PDFRawStream, PDFStream, PDFString, PDFHexString, decodePDFRawStream, type PDFObject } from '@cantoo/pdf-lib';
import { N, nombre, num, nums } from './base';

export const lienzo = (w: number, h: number) => new OffscreenCanvas(Math.max(1, Math.round(w)), Math.max(1, Math.round(h)));
export async function aJpeg(c: OffscreenCanvas, calidad: number) { return new Uint8Array(await (await c.convertToBlob({ type: 'image/jpeg', quality: calidad })).arrayBuffer()); }

export const filtros = (d: PDFDict): string[] => { const f = d.lookup(N('Filter')); return f instanceof PDFArray ? f.asArray().map((x) => nombre(d.context.lookup(x) as PDFObject)) : f ? [nombre(f as PDFObject)] : []; };
export const parametros = (d: PDFDict, i: number): PDFDict | undefined => { const p = d.lookup(N('DecodeParms')); const x = p instanceof PDFArray ? p.lookup(i) : i === 0 ? p : undefined; return x instanceof PDFDict ? x : undefined; };

/** Descomprime aplicando filtros sin pérdida; se detiene en el filtro de imagen, si lo hay. */
export function descomprime(s: PDFRawStream): { datos: Uint8Array; resto: string | null; parms?: PDFDict } {
  const fs = filtros(s.dict), IMG = ['DCTDecode', 'DCT', 'JPXDecode', 'JBIG2Decode', 'CCITTFaxDecode', 'CCF'];
  const corte = fs.findIndex((f) => IMG.includes(f));
  if (corte === 0) return { datos: s.contents, resto: fs[0], parms: parametros(s.dict, 0) };
  if (corte > 0) {
    const d = PDFDict.withContext(s.dict.context); d.set(N('Filter'), s.dict.context.obj(fs.slice(0, corte).map((f) => N(f))));
    return { datos: decodePDFRawStream(PDFRawStream.of(d, s.contents)).decode(), resto: fs[corte], parms: parametros(s.dict, corte) };
  }
  return { datos: decodePDFRawStream(s).decode(), resto: null };
}

interface Espacio { n: number; rgb: (v: Float32Array | number[], o: Uint8ClampedArray, k: number) => void; indexado?: number }
const GRIS: Espacio = { n: 1, rgb: (v, o, k) => { o[k] = o[k + 1] = o[k + 2] = v[0] * 255; } };
const RGB: Espacio = { n: 3, rgb: (v, o, k) => { o[k] = v[0] * 255; o[k + 1] = v[1] * 255; o[k + 2] = v[2] * 255; } };
const CMYK: Espacio = { n: 4, rgb: (v, o, k) => { const q = 1 - v[3]; o[k] = 255 * (1 - v[0]) * q; o[k + 1] = 255 * (1 - v[1]) * q; o[k + 2] = 255 * (1 - v[2]) * q; } };
export function espacio(cs: PDFObject | undefined): Espacio | null {
  if (cs instanceof PDFName) return ({ DeviceGray: GRIS, G: GRIS, CalGray: GRIS, DeviceRGB: RGB, RGB, CalRGB: RGB, DeviceCMYK: CMYK, CMYK } as Record<string, Espacio>)[cs.decodeText()] ?? null;
  if (!(cs instanceof PDFArray)) return null;
  const t = nombre(cs.lookup(0) as PDFObject);
  if (t === 'CalGray') return GRIS; if (t === 'CalRGB') return RGB;
  if (t === 'ICCBased') { const s = cs.lookup(1); const n = s instanceof PDFStream ? num(s.dict.lookup(N('N')) as PDFObject) : 0; return n === 1 ? GRIS : n === 3 ? RGB : n === 4 ? CMYK : null; }
  if (t === 'Indexed' || t === 'I') {
    const base = espacio(cs.lookup(1) as PDFObject); if (!base) return null; const tab = cs.lookup(3);
    const b = tab instanceof PDFRawStream ? descomprime(tab).datos : tab instanceof PDFString || tab instanceof PDFHexString ? tab.asBytes() : null; if (!b) return null;
    const max = num(cs.lookup(2) as PDFObject), pal = new Uint8ClampedArray((max + 1) * 3), v = new Array(base.n);
    for (let i = 0; i <= max; i++) { for (let c = 0; c < base.n; c++) v[c] = (b[i * base.n + c] ?? 0) / 255; base.rgb(v, pal, i * 3); }
    return { n: 1, indexado: max, rgb: (x, o, k) => { const j = Math.min(max, Math.round(x[0])) * 3; o[k] = pal[j]; o[k + 1] = pal[j + 1]; o[k + 2] = pal[j + 2]; } };
  }
  return null;
}

let jpx: Promise<any> | null = null;
/** Descodificadores de pdf.js para los formatos que el navegador no conoce (JPEG 2000, JBIG2). */
export const descodificadores = () => (jpx ??= import('pdfjs-dist/legacy/image_decoders/pdf.image_decoders.min.mjs' as string));

export interface Mapa { c: OffscreenCanvas; ancho: number; alto: number; gris: boolean; bn: boolean }
/** Imagen incrustada → lienzo RGB. Devuelve null si el caso es demasiado raro para tocarlo. */
export async function leerImagen(s: PDFRawStream): Promise<Mapa | null> {
  const d = s.dict, w = num(d.lookup(N('Width')) as PDFObject), h = num(d.lookup(N('Height')) as PDFObject);
  if (!w || !h || w * h > 120e6) return null;
  const { datos, resto } = descomprime(s);
  const c = lienzo(w, h), x = c.getContext('2d', { willReadFrequently: true })!;
  const cs = d.lookup(N('ColorSpace')) as PDFObject | undefined, esp = espacio(cs), dec = nums(d.lookup(N('Decode')) as PDFObject);
  if (resto === 'DCTDecode' || resto === 'DCT') {
    if (dec.length && dec.some((v, i) => v !== i % 2)) return null;
    const comp = componentesJpeg(datos);
    if (comp === 4) return null; // CMYK: se respeta el original para no alterar el color
    if (cs instanceof PDFArray && ['Indexed', 'Separation', 'DeviceN', 'Lab'].includes(nombre(cs.lookup(0) as PDFObject))) return null;
    const b = await createImageBitmap(new Blob([datos as BlobPart], { type: 'image/jpeg' }), { colorSpaceConversion: 'none', imageOrientation: 'none' as ImageOrientation }).catch(() => null);
    if (!b) return null; x.drawImage(b, 0, 0, w, h); b.close();
    return { c, ancho: w, alto: h, gris: comp === 1, bn: false };
  }
  if (resto) return null;
  if (!esp) return null;
  const bpc = num(d.lookup(N('BitsPerComponent')) as PDFObject, 8), fila = Math.ceil((w * esp.n * bpc) / 8);
  if (datos.length < fila * h * 0.98) return null;
  const im = x.createImageData(w, h), o = im.data, max = (1 << bpc) - 1, v = new Float32Array(esp.n);
  const dmin: number[] = [], drg: number[] = [];
  for (let k = 0; k < esp.n; k++) { const a = dec[2 * k] ?? 0, b = dec[2 * k + 1] ?? (esp.indexado !== undefined ? max : 1); dmin.push(a); drg.push((b - a) / max); }
  for (let y = 0, q = 0; y < h; y++) {
    const base = y * fila;
    for (let i = 0; i < w; i++, q += 4) {
      for (let k = 0; k < esp.n; k++) {
        const j = i * esp.n + k;
        const r = bpc === 8 ? datos[base + j] : bpc === 16 ? (datos[base + 2 * j] << 8) | datos[base + 2 * j + 1] : (datos[base + ((j * bpc) >> 3)] >> (8 - bpc - ((j * bpc) & 7))) & max;
        v[k] = dmin[k] + (bpc === 16 ? r / 65535 : r * drg[k]);
      }
      esp.rgb(v, o, q); o[q + 3] = 255;
    }
  }
  x.putImageData(im, 0, 0);
  return { c, ancho: w, alto: h, gris: esp === GRIS, bn: bpc === 1 };
}
export function componentesJpeg(b: Uint8Array) {
  for (let i = 2; i < b.length - 9; ) { if (b[i] !== 0xff) { i++; continue; } const m = b[i + 1]; if (m >= 0xc0 && m <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(m)) return b[i + 9]; if (m === 0xff || (m >= 0xd0 && m <= 0xd9) || m === 1) { i += m === 0xff ? 1 : 2; continue; } i += 2 + ((b[i + 2] << 8) | b[i + 3]); }
  return 3;
}
/** Reduce por mitades para conservar nitidez. */
export function reducir(c: OffscreenCanvas, w: number, h: number) {
  let a = c; w = Math.max(1, Math.round(w)); h = Math.max(1, Math.round(h));
  while (a.width / 2 > w && a.height / 2 > h) { const n = lienzo(a.width / 2, a.height / 2), x = n.getContext('2d')!; x.imageSmoothingQuality = 'high'; x.drawImage(a, 0, 0, n.width, n.height); a = n; }
  if (a.width === w && a.height === h) return a;
  const n = lienzo(w, h), x = n.getContext('2d')!; x.imageSmoothingQuality = 'high'; x.drawImage(a, 0, 0, w, h); return n;
}
