// Utilidades comunes sobre pdf-lib
import { PDFArray, PDFDict, PDFDocument, PDFName, PDFNumber, PDFRawStream, PDFRef, PDFStream, PDFObject, PDFPage, PDFPageLeaf, concatTransformationMatrix, popGraphicsState, pushGraphicsState, rgb, type PDFFont } from '@cantoo/pdf-lib';
import fontkit from '@cantoo/fontkit';
import { RAIZ } from '../nucleo/idioma';

export const N = PDFName.of;
// pdf-lib apunta la letra otra vez en cada página; si todas comparten recursos, el PDF engorda con el cuadrado de las páginas. Aquí se reutiliza la que ya está.
{ const L = PDFPageLeaf.prototype as any; for (const [f, k] of [['newFontDictionary', 'Font'], ['newXObject', 'XObject'], ['newExtGState', 'ExtGState']] as const) { const antes = L[f]; L[f] = function (this: any, t: string, r: PDFObject) { const d: PDFDict = this.normalizedEntries()[k], v = r instanceof PDFRef ? null : String(r); for (const [n, x] of d.entries()) if (x === r || (v && !(x instanceof PDFRef) && String(x) === v)) return n; return antes.call(this, t, r); }; } }
export const cargar = (b: Uint8Array) => PDFDocument.load(b, { updateMetadata: false, ignoreEncryption: true, throwOnInvalidObject: false, parseSpeed: Infinity } as any);
export const guardar = (d: PDFDocument, objetos = true) => d.save({ useObjectStreams: objetos, addDefaultPage: false, updateFieldAppearances: false, objectsPerTick: Infinity });

export type Matriz = [number, number, number, number, number, number];
export const mult = (m: Matriz, n: Matriz): Matriz => [
  m[0] * n[0] + m[1] * n[2], m[0] * n[1] + m[1] * n[3], m[2] * n[0] + m[3] * n[2], m[2] * n[1] + m[3] * n[3],
  m[4] * n[0] + m[5] * n[2] + n[4], m[4] * n[1] + m[5] * n[3] + n[5]];
export const aplica = (m: Matriz, x: number, y: number): [number, number] => [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]];
export const inversa = (m: Matriz): Matriz => { const d = m[0] * m[3] - m[1] * m[2] || 1e-9; return [m[3] / d, -m[1] / d, -m[2] / d, m[0] / d, (m[2] * m[5] - m[3] * m[4]) / d, (m[1] * m[4] - m[0] * m[5]) / d]; };

export const color3 = (h: string) => { const v = parseInt(h.replace('#', ''), 16); return rgb((v >> 16) / 255, ((v >> 8) & 255) / 255, (v & 255) / 255); };
export interface Visual { ancho: number; alto: number; giro: number; /** visual (origen abajo-izquierda, tal como se ve) → usuario */ aUsuario: Matriz }
/** Geometría de la página tal y como se ve: aplica recorte y giro. */
export function visual(p: PDFPage): Visual {
  const m = p.getMediaBox(); let c = p.getCropBox();
  const x0 = Math.max(c.x, m.x), y0 = Math.max(c.y, m.y), x1 = Math.min(c.x + c.width, m.x + m.width), y1 = Math.min(c.y + c.height, m.y + m.height);
  c = x1 > x0 && y1 > y0 ? { x: x0, y: y0, width: x1 - x0, height: y1 - y0 } : m;
  const g = ((Math.round(p.getRotation().angle / 90) * 90) % 360 + 360) % 360;
  const X = c.x + c.width, Y = c.y + c.height;
  const a: Matriz = g === 90 ? [0, 1, -1, 0, X, c.y] : g === 180 ? [-1, 0, 0, -1, X, Y] : g === 270 ? [0, -1, 1, 0, c.x, Y] : [1, 0, 0, 1, c.x, c.y];
  return { ancho: g % 180 ? c.height : c.width, alto: g % 180 ? c.width : c.height, giro: g, aUsuario: a };
}
/** Dibuja en coordenadas visuales: dentro de `f`, (0,0) es la esquina inferior izquierda tal como se ve. */
export function enVisual(p: PDFPage, f: (v: Visual) => void) {
  const v = visual(p);
  p.pushOperators(pushGraphicsState(), concatTransformationMatrix(...v.aUsuario));
  f(v);
  p.pushOperators(popGraphicsState());
}

export const num = (o: PDFObject | undefined, def = 0) => (o instanceof PDFNumber ? o.asNumber() : def);
export const nums = (o: PDFObject | undefined) => (o instanceof PDFArray ? o.asArray().map((_, i) => num(o.lookup(i) as PDFObject)) : []);
export const nombre = (o: PDFObject | undefined) => (o instanceof PDFName ? o.decodeText() : '');
export const dicDe = (o: PDFObject | undefined) => (o instanceof PDFDict ? o : o instanceof PDFStream ? o.dict : undefined);
export { PDFArray, PDFDict, PDFDocument, PDFName, PDFNumber, PDFRawStream, PDFRef, PDFStream, PDFObject, PDFPage };

/** Fuentes TTF propias, con caché en el hilo. */
const ttf = new Map<string, Promise<Uint8Array>>();
export const FUENTES = { sans: 'arimo', serif: 'tinos', mono: 'cousine', carlito: 'carlito', caladea: 'caladea', caveat: 'caveat', dancing: 'dancing-script', sacramento: 'sacramento', apple: 'homemade-apple', anton: 'anton', bangers: 'bangers' } as const;
export type Familia = keyof typeof FUENTES;
export function bytesFuente(f: Familia, negrita = false, cursiva = false) {
  const una = ['caveat', 'dancing', 'sacramento', 'apple', 'anton', 'bangers'].includes(f);
  const ruta = `${FUENTES[f]}-${una ? 'R' : (negrita ? 'B' : '') + (cursiva ? 'I' : '') || 'R'}.ttf`;
  let p = ttf.get(ruta);
  if (!p) { p = fetch(`${RAIZ}vendor/fuentes/${ruta}`).then(async (r) => { if (!r.ok) throw new Error('No se pudo cargar la tipografía'); return new Uint8Array(await r.arrayBuffer()); }); ttf.set(ruta, p); p.catch(() => ttf.delete(ruta)); }
  return p;
}
const puestas = new WeakMap<PDFDocument, Map<string, Promise<PDFFont>>>();
/** `lisa`: sin ligaduras ni ajustes entre letras, para que cada carácter mida siempre lo mismo. */
export function fuente(d: PDFDocument, f: Familia = 'sans', negrita = false, cursiva = false, lisa = false): Promise<PDFFont> {
  let m = puestas.get(d); if (!m) { m = new Map(); puestas.set(d, m); d.registerFontkit(fontkit as any); }
  const k = `${f}${+negrita}${+cursiva}${+lisa}`; let p = m.get(k);
  if (!p) { p = bytesFuente(f, negrita, cursiva).then((b) => d.embedFont(b, { subset: true, ...(lisa ? { features: { liga: false, clig: false, calt: false, dlig: false, hlig: false, kern: false, ccmp: false, locl: false } as any } : {}) })); m.set(k, p); }
  return p;
}
/** Quita lo que la fuente no sabe dibujar para que no falle el guardado. */
export function legible(f: PDFFont, t: string) {
  const s = new Set(f.getCharacterSet());
  return [...t.replace(/\r\n?/g, '\n').replace(/\t/g, '    ')].map((c) => (c === '\n' || s.has(c.codePointAt(0)!) ? c : c.normalize('NFD').replace(/[\u0300-\u036f]/g, '').split('').every((x) => s.has(x.codePointAt(0)!)) ? c.normalize('NFD').replace(/[\u0300-\u036f]/g, '') : '?')).join('');
}
