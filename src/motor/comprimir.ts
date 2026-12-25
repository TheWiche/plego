// Compresión: reduce imágenes según el tamaño al que se ven, limpia lo que sobra y reescribe la estructura.
import { PDFDict, PDFDocument, PDFName, PDFNumber, PDFRawStream, PDFRef, PDFStream, type PDFObject } from '@cantoo/pdf-lib';
import { N, cargar, dicDe, guardar, mult, nombre, num, nums, type Matriz } from './base';
import { leerFlujo, Nombre } from './flujo';
import { aJpeg, descomprime, filtros, leerImagen, reducir, lienzo } from './imagenes';
import { qpdfUno } from './qpdf';

export interface Ajuste { ppp: number; calidad: number; gris?: boolean; limpiar?: boolean }
export const NIVELES: Record<'suave' | 'media' | 'fuerte', Ajuste> = {
  suave: { ppp: 220, calidad: 0.86 }, media: { ppp: 150, calidad: 0.74, limpiar: true }, fuerte: { ppp: 96, calidad: 0.5, limpiar: true },
};

/** Tamaño máximo (en puntos) al que se muestra cada imagen en todo el documento. */
function tamanosVistos(d: PDFDocument) {
  const max = new Map<string, [number, number]>();
  const recorre = (contenido: Uint8Array, res: PDFDict | undefined, base: Matriz, nivel: number, vistos: Set<string>) => {
    if (nivel > 6 || !res) return;
    const xo = res.lookup(N('XObject')); if (!(xo instanceof PDFDict)) return;
    let m = base; const pila: Matriz[] = [];
    for (const { op, args } of leerFlujo(contenido)) {
      if (op === 'q') pila.push(m); else if (op === 'Q') m = pila.pop() ?? base;
      else if (op === 'cm') { if (args.length === 6 && args.every((x) => typeof x === 'number')) m = mult(args as unknown as Matriz, m); }
      else if (op === 'Do' && args[0] instanceof Nombre) {
        const ref = xo.get(N(args[0].n)), o = d.context.lookup(ref); if (!(o instanceof PDFRawStream)) continue;
        const sub = nombre(o.dict.lookup(N('Subtype')) as PDFObject), k = ref instanceof PDFRef ? ref.toString() : '';
        if (sub === 'Image') { const w = Math.hypot(m[0], m[1]), h = Math.hypot(m[2], m[3]), a = max.get(k) ?? [0, 0]; max.set(k, [Math.max(a[0], w), Math.max(a[1], h)]); }
        else if (sub === 'Form' && !vistos.has(k)) {
          const fm = nums(o.dict.lookup(N('Matrix')) as PDFObject), r = o.dict.lookup(N('Resources'));
          const s2 = new Set(vistos).add(k);
          try { recorre(descomprime(o).datos, r instanceof PDFDict ? r : res, fm.length === 6 ? mult(fm as unknown as Matriz, m) : m, nivel + 1, s2); } catch { /* flujo ilegible */ }
        }
      }
    }
  };
  for (const p of d.getPages()) try { recorre(contenidoPagina(p.node), p.node.Resources(), [1, 0, 0, 1, 0, 0], 0, new Set()); } catch { /* página rara: se deja como está */ }
  return max;
}
export function contenidoPagina(nodo: PDFDict): Uint8Array {
  const c = nodo.lookup(N('Contents')) as any; const partes: Uint8Array[] = [];
  const mete = (s: unknown) => { if (s instanceof PDFRawStream) partes.push(descomprime(s).datos); else if (s instanceof PDFStream) partes.push((s as any).getUnencodedContents?.() ?? s.getContents()); };
  if (c?.asArray) for (const r of c.asArray()) mete(nodo.context.lookup(r)); else mete(c);
  const t = partes.reduce((a, x) => a + x.length + 1, 0), o = new Uint8Array(t); let k = 0;
  for (const x of partes) { o.set(x, k); k += x.length; o[k++] = 10; }
  return o;
}

export interface Informe { bytes: Uint8Array; imagenes: number; cambiadas: number }
export async function comprimir(b: Uint8Array, a: Ajuste, avance?: (f: number, t?: string) => void): Promise<Informe> {
  const d = await cargar(b), ctx = d.context, vistos = tamanosVistos(d);
  const imgs = ctx.enumerateIndirectObjects().filter(([, o]) => o instanceof PDFRawStream && nombre(o.dict.lookup(N('Subtype')) as PDFObject) === 'Image') as [PDFRef, PDFRawStream][];
  const mascaras = new Set<string>(); for (const [, s] of imgs) { const m = s.dict.get(N('SMask')); if (m instanceof PDFRef) mascaras.add(m.toString()); }
  let cambiadas = 0;
  for (let i = 0; i < imgs.length; i++) {
    const [ref, s] = imgs[i]; avance?.(0.05 + 0.75 * (i / imgs.length), `Imagen ${i + 1} de ${imgs.length}`);
    if (s.contents.length < 4096) continue;
    try { if (mascaras.has(ref.toString()) ? await mascara(ref, s) : await foto(ref, s)) cambiadas++; } catch { /* se conserva la original */ }
  }
  async function foto(ref: PDFRef, s: PDFRawStream) {
    const dic = s.dict; if (dic.lookup(N('ImageMask')) || dic.lookup(N('Mask'))) return false;
    const w = num(dic.lookup(N('Width')) as PDFObject), h = num(dic.lookup(N('Height')) as PDFObject), v = vistos.get(ref.toString());
    const bpc = num(dic.lookup(N('BitsPerComponent')) as PDFObject, 8);
    let k = 1; if (v && v[0] > 0 && v[1] > 0) k = Math.min(1, Math.max((v[0] / 72) * a.ppp / w, (v[1] / 72) * a.ppp / h)); else if (Math.max(w, h) > a.ppp * 14) k = (a.ppp * 14) / Math.max(w, h);
    if (k > 0.85) k = 1;
    if (bpc === 1 && filtros(dic).some((f) => /CCITT|CCF|JBIG2/.test(f))) return false;
    const im = await leerImagen(s); if (!im) return false;
    if (im.bn && k === 1) return false;
    let c = k < 1 ? reducir(im.c, w * k, h * k) : im.c;
    if (a.gris && !im.gris) { const g = lienzo(c.width, c.height), x = g.getContext('2d')!; x.filter = 'grayscale(1)'; x.drawImage(c, 0, 0); if (x.filter !== 'grayscale(1)') grises(x, g); c = g; }
    const planos = plano(c);
    // Gráficos con pocos colores: mejor sin pérdida
    if (planos && !a.gris) { const z = sinPerdida(planos, c.width, c.height); if (z && z.contents.length < s.contents.length * 0.92) { copiaMascara(dic, z.dict); ctx.assign(ref, z); return true; } if (filtros(dic)[0] === 'FlateDecode') return false; }
    const j = await aJpeg(c, a.calidad); if (j.length > s.contents.length * 0.92) return false;
    const n = ctx.obj({ Type: 'XObject', Subtype: 'Image', Width: c.width, Height: c.height, ColorSpace: 'DeviceRGB', BitsPerComponent: 8, Filter: 'DCTDecode', Length: j.length }) as PDFDict;
    copiaMascara(dic, n); ctx.assign(ref, PDFRawStream.of(n, j)); return true;
  }
  async function mascara(ref: PDFRef, s: PDFRawStream) {
    const w = num(s.dict.lookup(N('Width')) as PDFObject), h = num(s.dict.lookup(N('Height')) as PDFObject); if (Math.max(w, h) < 600 || a.ppp > 200) return false;
    const im = await leerImagen(s); if (!im) return false; const k = Math.min(1, (a.ppp * 10) / Math.max(w, h)); if (k > 0.85) return false;
    const c = reducir(im.c, w * k, h * k), px = c.getContext('2d')!.getImageData(0, 0, c.width, c.height).data, g = new Uint8Array(c.width * c.height); for (let i = 0; i < g.length; i++) g[i] = px[i * 4];
    const z = ctx.flateStream(g, { Type: 'XObject', Subtype: 'Image', Width: c.width, Height: c.height, ColorSpace: 'DeviceGray', BitsPerComponent: 8 }); if (z.contents.length > s.contents.length * 0.92) return false; ctx.assign(ref, z); return true;
  }
  function copiaMascara(de: PDFDict, a2: PDFDict) { for (const k of ['SMask', 'Intent', 'Interpolate', 'OC']) { const v = de.get(N(k)); if (v) a2.set(N(k), v); } }
  function sinPerdida(p: { idx: Uint8Array; pal: number[][] }, w: number, h: number) {
    const bits = p.pal.length <= 2 ? 1 : p.pal.length <= 4 ? 2 : p.pal.length <= 16 ? 4 : 8, fila = Math.ceil((w * bits) / 8), o = new Uint8Array(fila * h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) o[y * fila + ((x * bits) >> 3)] |= p.idx[y * w + x] << (8 - bits - ((x * bits) & 7));
    const tab = p.pal.flat().map((v) => v.toString(16).padStart(2, '0')).join('');
    const z = ctx.flateStream(o, { Type: 'XObject', Subtype: 'Image', Width: w, Height: h, BitsPerComponent: bits });
    z.dict.set(N('ColorSpace'), ctx.obj([N('Indexed'), N('DeviceRGB'), PDFNumber.of(p.pal.length - 1), hexStr(tab)])); return z;
  }
  if (a.limpiar) limpiar(d);
  avance?.(0.85, 'Reescribiendo la estructura');
  let out: Uint8Array = await guardar(d);
  try { out = await qpdfUno(['ent.pdf', '--object-streams=generate', '--recompress-flate', '--compression-level=9', '--remove-unreferenced-resources=yes'], { 'ent.pdf': out }); } catch { /* vale la versión anterior */ }
  // Nunca devolver algo más pesado que el original
  return { bytes: out.length < b.length ? out : b, imagenes: imgs.length, cambiadas };
}
/** PDFium guarda sin comprimir las fotos que ha retocado: las que eran JPEG vuelven a serlo. */
export async function comoEstaban(original: Uint8Array, d: PDFDocument) {
  const xs = d.context.enumerateIndirectObjects().filter(([, o]) => o instanceof PDFRawStream && o.contents.length > 60000 && nombre(o.dict.lookup(N('Subtype')) as PDFObject) === 'Image' && filtros(o.dict)[0] === 'FlateDecode') as [PDFRef, PDFRawStream][]; if (!xs.length) return; const a = await cargar(original);
  for (const [r, s] of xs) { const o = a.context.lookup(r); if (!(o instanceof PDFRawStream) || !/DCT|JPX/.test(filtros(o.dict).at(-1) ?? '') || num(o.dict.lookup(N('Width')) as PDFObject) !== num(s.dict.lookup(N('Width')) as PDFObject)) continue; try { const im = await leerImagen(s); if (!im) continue; const j = await aJpeg(im.c, 0.9), n = d.context.obj({ Type: 'XObject', Subtype: 'Image', Width: im.c.width, Height: im.c.height, ColorSpace: 'DeviceRGB', BitsPerComponent: 8, Filter: 'DCTDecode', Length: j.length }) as PDFDict; for (const k of ['SMask', 'Intent', 'Interpolate', 'OC']) { const v = s.dict.get(N(k)); if (v) n.set(N(k), v); } if (j.length < s.contents.length) d.context.assign(r, PDFRawStream.of(n, j)); } catch { /* se queda sin pérdida */ } }
}
import { PDFHexString } from '@cantoo/pdf-lib';
const hexStr = (h: string) => PDFHexString.of(h);
function grises(x: OffscreenCanvasRenderingContext2D, c: OffscreenCanvas) { const i = x.getImageData(0, 0, c.width, c.height), p = i.data; for (let k = 0; k < p.length; k += 4) p[k] = p[k + 1] = p[k + 2] = 0.299 * p[k] + 0.587 * p[k + 1] + 0.114 * p[k + 2]; x.putImageData(i, 0, 0); }
/** Si la imagen usa 256 colores o menos, devuelve su paleta. */
function plano(c: OffscreenCanvas) {
  const p = new Uint32Array(c.getContext('2d', { willReadFrequently: true })!.getImageData(0, 0, c.width, c.height).data.buffer), m = new Map<number, number>(), idx = new Uint8Array(p.length), pal: number[][] = [];
  for (let i = 0; i < p.length; i++) { let k = m.get(p[i]); if (k === undefined) { if (m.size === 256) return null; k = m.size; m.set(p[i], k); pal.push([p[i] & 255, (p[i] >> 8) & 255, (p[i] >> 16) & 255]); } idx[i] = k; }
  return { idx, pal };
}
/** Retira datos que no se ven: miniaturas, datos privados de programas de diseño, metadatos sueltos. */
export function limpiar(d: PDFDocument) {
  for (const [, o] of d.context.enumerateIndirectObjects()) { const x = dicDe(o); if (!x) continue; for (const k of ['PieceInfo', 'Thumb', 'LastModified']) x.delete(N(k)); if (nombre(x.lookup(N('Type')) as PDFObject) !== 'Catalog') x.delete(N('Metadata')); }
}
/** Busca la mejor calidad que cabe en `objetivo` bytes. */
export async function hastaPeso(b: Uint8Array, objetivo: number, gris: boolean, avance?: (f: number, t?: string) => void): Promise<Informe & { cabe: boolean }> {
  const esc: Ajuste[] = [{ ppp: 220, calidad: 0.86 }, { ppp: 170, calidad: 0.78 }, { ppp: 150, calidad: 0.68 }, { ppp: 120, calidad: 0.6 }, { ppp: 100, calidad: 0.5 }, { ppp: 84, calidad: 0.42 }, { ppp: 72, calidad: 0.34 }, { ppp: 56, calidad: 0.26 }];
  let a = 0, z = esc.length - 1, mejor: Informe | null = null, ultimo: Informe | null = null, paso = 0;
  while (a <= z) {
    const m = (a + z) >> 1, r = await comprimir(b, { ...esc[m], gris, limpiar: true }, (f) => avance?.((paso + f) / 3, `Prueba ${paso + 1}: ${esc[m].ppp} ppp`)); paso++;
    if (r.bytes.length <= objetivo) { mejor = r; z = m - 1; } else { ultimo = !ultimo || r.bytes.length < ultimo.bytes.length ? r : ultimo; a = m + 1; }
  }
  return mejor ? { ...mejor, cabe: true } : { ...ultimo!, cabe: false };
}
export { PDFName, PDFDocument };
