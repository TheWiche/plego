import '../nucleo/antiguos';
// Hilo de trabajo: aquí ocurre todo el proceso, sin bloquear la interfaz ni enviar nada fuera.
import { PDFDocument, PDFHexString, PDFString, type PDFDict } from '@cantoo/pdf-lib';
import { Aviso, rangoOrdenado } from '../nucleo/util';
import { N, cargar, dicDe, guardar } from './base';
import { qpdf, qpdfUno } from './qpdf';
import { DocPdfium, type Caja } from './pdfium';
import * as pag from './paginas';
import * as comp from './comprimir';
import { aPdfA, fijar, type NivelA } from './pdfa';
import { ponerCapa, type Palabra } from './capa';
import { sobreponer, estampar, dibujar, type Elemento } from './estampar';
import { guardarFormulario, leerCampos, type CampoNuevo } from './formularios';
import { aJpeg, lienzo } from './imagenes';

type Av = (f: number, t?: string) => void;
export interface OpProteger { clave: string; propietario?: string; imprimir: boolean; copiar: boolean; modificar: boolean; anotar: boolean }
export interface PaginaPintada { nombre: string; datos: Blob; ancho: number; alto: number }
export interface OpImagen { formato: 'jpg' | 'png' | 'webp'; ppp: number; calidad: number; transparente: boolean; gris: boolean; paginas: number[] | null }

const crear = (avance: Av) => ({
  // ── Apertura
  async descifrar(b: Uint8Array, clave: string) { return qpdfUno(['--decrypt', '--password=' + clave, 'e.pdf'], { 'e.pdf': b }); },
  async sanear(b: Uint8Array) { try { return await qpdfUno(['e.pdf'], { 'e.pdf': b }); } catch { const d = await DocPdfium.abrir(b); try { if (!d.paginas) throw new Error('vacío'); return d.guardar(); } finally { d.cerrar(); } } },
  medidas: (b: Uint8Array) => pag.medidas(b),
  // ── Organizar
  unir: (p: pag.Pieza[], o: pag.OpUnir) => pag.unir(p, o, avance),
  componer: (d: Uint8Array[], h: pag.Hoja[]) => pag.componer(d, h, avance),
  partir: (b: Uint8Array, p: number[][]) => pag.partir(b, p, avance),
  partirPorPeso: (b: Uint8Array, m: number) => pag.partirPorPeso(b, m, avance),
  capitulos: (b: Uint8Array) => pag.capitulos(b),
  async rotar(b: Uint8Array, giros: number[]) {
    const g = new Map<number, number[]>(); giros.forEach((x, i) => { const k = ((x % 360) + 360) % 360; if (k) (g.get(k) ?? g.set(k, []).get(k)!).push(i + 1); });
    return g.size ? qpdfUno(['e.pdf', ...[...g].map(([k, p]) => `--rotate=+${k}:${rangoOrdenado(p)}`)], { 'e.pdf': b }) : b;
  },
  imagenes: (x: pag.ImagenLista[], o: pag.OpImagenes) => pag.imagenesAPdf(x, o, avance),
  porHoja: (b: Uint8Array, n: number, papel: { ancho: number; alto: number }, margen: number) => pag.porHoja(b, n, papel, margen, avance),
  // ── Poner a punto
  comprimir: (b: Uint8Array, a: comp.Ajuste) => comp.comprimir(b, a, avance),
  hastaPeso: (b: Uint8Array, o: number, gris: boolean) => comp.hastaPeso(b, o, gris, avance),
  async reparar(b: Uint8Array): Promise<{ bytes: Uint8Array; notas: string[]; paginas: number }> {
    const notas: string[] = [], cuenta = async (x: Uint8Array) => { const d = await DocPdfium.abrir(x); const n = d.paginas; d.cerrar(); return n; };
    // Basura antes de la cabecera (típico de descargas por correo)
    const cab = new TextDecoder('latin1').decode(b.subarray(0, 4096)), i = cab.indexOf('%PDF-'); if (i > 0) { b = b.slice(i); notas.push('Había datos ajenos antes del comienzo del PDF'); } else if (i < 0) { const h = new TextEncoder().encode('%PDF-1.7\n%âãÏÓ\n'), n = new Uint8Array(h.length + b.length); n.set(h); n.set(b, h.length); b = n; notas.push('Faltaba la cabecera del archivo'); }
    if (!new TextDecoder('latin1').decode(b.subarray(-2048)).includes('%%EOF')) notas.push('El archivo estaba cortado al final');
    avance(0.15, 'Leyendo la estructura'); const rev = await qpdf(['--check', 'e.pdf'], { 'e.pdf': b }); if (/xref|startxref|cross-reference/i.test(rev.texto)) notas.push('La tabla de referencias estaba dañada y se ha reconstruido'); if (/stream|flate|inflate/i.test(rev.texto)) notas.push('Había flujos de datos defectuosos'); if (/trailer/i.test(rev.texto)) notas.push('Se ha rehecho el tráiler');
    const cand: { b: Uint8Array; n: number; via: string }[] = [], prueba = async (via: string, f: () => Promise<Uint8Array>) => { try { const x = await f(), n = await cuenta(x); if (n) cand.push({ b: x, n, via }); } catch { /* siguiente método */ } };
    avance(0.3, 'Método 1: reconstruir referencias'); await prueba('referencias reconstruidas', () => qpdfUno(['e.pdf', '--object-streams=generate'], { 'e.pdf': b }));
    avance(0.5, 'Método 2: releer con otro motor'); await prueba('relectura completa', async () => { const d = await DocPdfium.abrir(b); try { return d.guardar(); } finally { d.cerrar(); } });
    avance(0.7, 'Método 3: rescatar objetos sueltos'); if (!cand.length) await prueba('rescate de objetos', async () => rescatar(b));
    if (!cand.length) { avance(0.85, 'Método 4: salvar las imágenes'); await prueba('solo se han podido salvar las imágenes', async () => fotosSueltas(b)); }
    if (!cand.length) throw new Aviso('No se ha encontrado ninguna página recuperable en este archivo.');
    cand.sort((x, y) => y.n - x.n); const g = cand[0]; if (!notas.length) notas.push('No se han encontrado daños: se ha reescrito el archivo con una estructura limpia'); notas.push(`Método que ha funcionado: ${g.via}`); return { bytes: g.b, notas, paginas: g.n };
  },
  inclinar: (b: Uint8Array, g: { pag: number; grados: number }[]) => pag.inclinar(b, g),
  async capaOcr(b: Uint8Array, capas: { pag: number; palabras: Palabra[] }[]) { const d = await cargar(b), p = d.getPages(); for (const c of capas) ponerCapa(d, p[c.pag - 1], c.palabras); return guardar(d); },
  async letras(b: Uint8Array, pagina: number) { const d = await DocPdfium.abrir(b); try { return d.letras(pagina - 1); } finally { d.cerrar(); } },
  async renglones(b: Uint8Array, pagina: number) { const d = await DocPdfium.abrir(b); try { return d.renglones(pagina - 1); } finally { d.cerrar(); } },
  /** Letras de varias páginas de una vez: texto corrido y cuatro números (x0, y0, x1, y1) por letra. */
  async textos(b: Uint8Array, desde: number, cuantas: number) { const d = await DocPdfium.abrir(b), out: { t: string; c: Float32Array }[] = []; try { for (let p = desde; p < Math.min(desde + cuantas, d.paginas + 1); p++) { avance((p - desde) / cuantas); let l: import('./pdfium').Letra[] = []; try { l = d.letras(p - 1); } catch { /* página ilegible */ } const c = new Float32Array(l.length * 4); l.forEach((x, i) => c.set([x.x0, x.y0, x.x1, x.y1], i * 4)); out.push({ t: l.map((x) => (x.c.length > 1 ? '\ufffd' : x.c)).join(''), c }); } return out; } finally { d.cerrar(); } },
  /** Número de caracteres por página: sirve para saber si es un escaneo. */
  async cuentaTexto(b: Uint8Array, max = 400) { const d = await DocPdfium.abrir(b); try { return Array.from({ length: Math.min(d.paginas, max) }, (_, i) => d.conPagina(i, (p) => { const t = d.m.FPDFText_LoadPage(p), n = d.m.FPDFText_CountChars(t); d.m.FPDFText_ClosePage(t); return n; })); } finally { d.cerrar(); } },
  /** Páginas con algo pintado pero sin texto legible: son las que necesitan OCR. */
  async mudas(b: Uint8Array, max = 3000): Promise<number[]> {
    const d = await DocPdfium.abrir(b), out: number[] = []; try { const n = Math.min(d.paginas, max); for (let i = 0; i < n; i++) if (d.conPagina(i, (p) => { const t = d.m.FPDFText_LoadPage(p), c = Math.min(4000, d.m.FPDFText_CountChars(t)); let bien = 0, mal = 0; for (let k = 0; k < c; k++) { const u = d.m.FPDFText_GetUnicode(t, k); if (u <= 32 && u !== 0) continue; if (u === 0 || u === 0xfffd || u === 0xfffe || (u >= 0xe000 && u <= 0xf8ff) || (u >= 0x7f && u < 0xa0)) mal++; else bien++; } d.m.FPDFText_ClosePage(t); return (bien < 12 || (mal > 30 && mal > bien * 0.6)) && d.m.FPDFPage_CountObjects(p) > 0; })) out.push(i + 1); return out; } finally { d.cerrar(); }
  },
  async impresionASvg(I: import('./imprenta/tipos').Impresion) { return (await import('./imprenta/svg')).aSvg(I); },
  async imprimir(I: import('./imprenta/tipos').Impresion) { return (await import('./imprenta/escribir')).imprimir(I, avance); },
  // ── Editar
  numerar: (b: Uint8Array, o: pag.OpNumerar) => pag.numerar(b, o, avance),
  marcar: (b: Uint8Array, o: pag.OpMarca) => pag.marcar(b, o, avance),
  async recortar(b: Uint8Array, r: pag.Recorte[], borrar: boolean) {
    if (borrar) { const d = await DocPdfium.abrir(b); try { for (const k of r) { const { ancho: W, alto: H } = d.medida(k.pag - 1), x = k.x * W, y = k.y * H, w = k.w * W, h = k.h * H, M = 2000; const c: Caja[] = [{ x: -M, y: -M, w: M + x, h: H + 2 * M }, { x: x + w, y: -M, w: W - x - w + M, h: H + 2 * M }, { x: -M, y: -M, w: W + 2 * M, h: M + y }, { x: -M, y: y + h, w: W + 2 * M, h: H - y - h + M }]; d.censurar(k.pag - 1, c, false); } b = d.guardar(); } finally { d.cerrar(); } }
    return pag.recortar(b, r);
  },
  /** Caja que ocupa el contenido visible de cada página, en proporciones 0..1. */
  async contenido(b: Uint8Array, paginas: number[]) {
    const d = await DocPdfium.abrir(b); try { return paginas.map((p, k) => { avance(k / paginas.length); const im = d.pintar(p - 1, 0.7), q = im.data; let x0 = im.width, y0 = im.height, x1 = -1, y1 = -1; const f = [q[0], q[1], q[2]]; for (let y = 0; y < im.height; y++) for (let x = 0; x < im.width; x++) { const i = (y * im.width + x) * 4; if (Math.abs(q[i] - f[0]) + Math.abs(q[i + 1] - f[1]) + Math.abs(q[i + 2] - f[2]) > 36) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; } } return x1 < 0 ? null : { x: x0 / im.width, y: y0 / im.height, w: (x1 - x0 + 1) / im.width, h: (y1 - y0 + 1) / im.height }; }); } finally { d.cerrar(); }
  },
  estampar: (b: Uint8Array, e: Elemento[]) => estampar(b, e),
  async censurar(b: Uint8Array, zonas: { pag: number; cajas: Caja[] }[], color: string | null, limpiarDatos: boolean) {
    const original = b, d = await DocPdfium.abrir(b); try { for (const z of zonas) { avance(z.pag / d.paginas, `Página ${z.pag}`); if (!d.censurar(z.pag - 1, z.cajas, false)) throw new Error('No se ha podido borrar una zona'); } b = d.guardar(); } finally { d.cerrar(); }
    const p = await cargar(b); await comp.comoEstaban(original, p);
    // Anotaciones que tocan una zona: fuera, con su contenido
    for (const z of zonas) { const g = p.getPage(z.pag - 1), an = g.node.Annots(), v = pag_visual(g); if (an) for (let i = an.size() - 1; i >= 0; i--) { const a = dicDe(an.lookup(i)); const r = a?.lookup(N('Rect')) as any; if (!r?.asRectangle) continue; const q = r.asRectangle(), c = v(q); if (z.cajas.some((k) => c.x < k.x + k.w && c.x + c.w > k.x && c.y < k.y + k.h && c.y + c.h > k.y)) an.remove(i); } }
    if (color) await dibujar(p, zonas.flatMap((z) => z.cajas.map((c) => ({ t: 'forma', forma: 'rect', pag: z.pag, ...c, relleno: color, borde: null, grosor: 0 }) as Elemento)));
    if (limpiarDatos) { comp.limpiar(p); p.catalog.delete(N('Metadata')); p.catalog.delete(N('StructTreeRoot')); p.catalog.delete(N('Outlines')); const inf = p.context.lookup(p.context.trailerInfo.Info) as PDFDict | undefined; if (inf) for (const [k] of inf.entries()) inf.delete(k); const nm = dicDe(p.catalog.lookup(N('Names'))); nm?.delete(N('EmbeddedFiles')); nm?.delete(N('JavaScript')); }
    // Pasar por qpdf elimina del archivo los objetos que ya nadie usa
    return qpdfUno(['e.pdf', '--object-streams=generate', '--remove-unreferenced-resources=yes'], { 'e.pdf': await guardar(p) });
  },
  /** Para páginas que se resisten: se tapan los píxeles y la página queda como imagen. */
  async censurarComoImagen(b: Uint8Array, zonas: { pag: number; cajas: Caja[] }[], color: string) { const p = await cargar(b); await dibujar(p, zonas.flatMap((z) => z.cajas.map((c) => ({ t: 'forma', forma: 'rect', pag: z.pag, ...c, relleno: color, borde: null, grosor: 0 }) as Elemento))); const t = await guardar(p), d = await cargar(t), f = await DocPdfium.abrir(t); try { for (const z of zonas) await fijar(d, d.getPage(z.pag - 1), f, z.pag - 1, 220); } finally { f.cerrar(); } return qpdfUno(['e.pdf', '--object-streams=generate', '--remove-unreferenced-resources=yes'], { 'e.pdf': await guardar(d) }); },
  leerCampos: (b: Uint8Array) => leerCampos(b),
  guardarFormulario: (b: Uint8Array, v: Record<string, string | boolean | string[]>, n: CampoNuevo[], o: { fijar: boolean; quitar?: string[] }) => guardarFormulario(b, v, n, o),
  // ── Seguridad
  async proteger(b: Uint8Array, o: OpProteger) {
    const p = o.propietario || crypto.getRandomValues(new Uint8Array(18)).reduce((s, x) => s + x.toString(36), ''), x = (v: boolean) => (v ? 'y' : 'n');
    return qpdfUno(['--encrypt', o.clave, p, '256', '--print=' + (o.imprimir ? 'full' : 'none'), '--extract=' + x(o.copiar), '--modify=' + (o.modificar ? 'all' : o.anotar ? 'annotate' : 'none'), '--', 'e.pdf'], { 'e.pdf': b });
  },
  async permisos(b: Uint8Array) { const r = await qpdf(['--show-encryption', 'e.pdf'], { 'e.pdf': b }); return r.texto; },
  // ── Salidas
  pdfa: (b: Uint8Array, n: NivelA) => aPdfA(b, n, avance),
  async pintar(b: Uint8Array, base: string, o: OpImagen): Promise<PaginaPintada[]> {
    const d = await DocPdfium.abrir(b), out: PaginaPintada[] = []; try {
      const ps = o.paginas ?? Array.from({ length: d.paginas }, (_, i) => i + 1), ceros = String(d.paginas).length;
      for (let i = 0; i < ps.length; i++) { avance(i / ps.length, `Página ${ps[i]}`); const im = d.pintar(ps[i] - 1, o.ppp / 72, { transparente: o.transparente && o.formato !== 'jpg', maxPx: 90e6 }); if (o.gris) for (let k = 0, q = im.data; k < q.length; k += 4) q[k] = q[k + 1] = q[k + 2] = 0.299 * q[k] + 0.587 * q[k + 1] + 0.114 * q[k + 2]; const l = lienzo(im.width, im.height); l.getContext('2d')!.putImageData(im, 0, 0); const mime = { jpg: 'image/jpeg', png: 'image/png', webp: 'image/webp' }[o.formato]; let datos = await l.convertToBlob({ type: mime, quality: o.calidad }); let ext: string = o.formato; if (datos.type !== mime) ext = 'png'; if (ext !== 'webp') datos = new Blob([conPpp(new Uint8Array(await datos.arrayBuffer()), o.ppp)], { type: datos.type }); out.push({ nombre: `${base}-${String(ps[i]).padStart(ceros, '0')}.${ext}`, datos, ancho: im.width, alto: im.height }); }
      return out;
    } finally { d.cerrar(); }
  },
  sobreponer: (b: Uint8Array, capa: Uint8Array, pags: number[], quitar: { pag: number; cajas: Caja[] }[], idioma?: string) => sobreponer(b, capa, pags, quitar, idioma),
  enfrenta: async (a: Uint8Array, b: Uint8Array) => (await import('./informe')).enfrenta(a, b),
  async informe(a: Uint8Array, b: Uint8Array, I: import('./informe').DatosInforme) { const plana = async (x: Uint8Array) => { const d = await DocPdfium.abrir(x); try { for (let i = 0; i < d.paginas; i++) d.aplanar(i); return d.guardar(); } finally { d.cerrar(); } }; return (await import('./informe')).informeCambios(await plana(a), await plana(b), I, avance); },
  /** Página a mapa de bits para OCR o comparación. */
  async mapa(b: Uint8Array, pagina: number, escala: number) { const d = await DocPdfium.abrir(b); try { return d.pintar(pagina - 1, escala, { maxPx: 24e6 }); } finally { d.cerrar(); } },
  async fotosInternas(b: Uint8Array, base: string): Promise<PaginaPintada[]> { return extraerFotos(b, base, avance); },
  async aplanar(b: Uint8Array) { const d = await DocPdfium.abrir(b); try { for (let i = 0; i < d.paginas; i++) d.aplanar(i); return d.guardar(); } finally { d.cerrar(); } },
  async rasterizar(b: Uint8Array, paginas: number[], ppp: number) { const d = await cargar(b), f = await DocPdfium.abrir(b); try { for (const p of paginas) await fijar(d, d.getPage(p - 1), f, p - 1, ppp); } finally { f.cerrar(); } return guardar(d); },
  // ── Firma digital
  async firmar(b: Uint8Array, cert: { p12?: Uint8Array; clave?: string; nombre?: string }, o: import('./firma').OpFirma) { const f = await import('./firma'); return f.firmarDigital(b, cert.p12 ? await f.abrirCertificado(cert.p12, cert.clave ?? '') : await f.crearIdentidad(cert.nombre || 'Firmante'), o); },
  async verCertificado(p12: Uint8Array, clave: string) { const f = await import('./firma'), i = await f.abrirCertificado(p12, clave); return { nombre: i.nombre, emisor: i.emisor, hasta: i.hasta, caducado: i.caducado }; },
  async titulo(b: Uint8Array, t: string) { const d = await cargar(b); d.setTitle(t); return guardar(d); },
});
export type Motor = ReturnType<typeof crear>;

import { aplica, inversa, visual, nombre, num, PDFRawStream, type PDFPage, type PDFObject, PDFRef } from './base';
import { leerImagen, descomprime } from './imagenes';
const pag_visual = (g: PDFPage) => { const v = visual(g), m = inversa(v.aUsuario); return (q: { x: number; y: number; width: number; height: number }) => { const a = aplica(m, q.x, q.y), z = aplica(m, q.x + q.width, q.y + q.height); return { x: Math.min(a[0], z[0]), y: v.alto - Math.max(a[1], z[1]), w: Math.abs(z[0] - a[0]), h: Math.abs(z[1] - a[1]) }; }; };
/** Escribe la resolución en la cabecera para que al imprimir mida lo que debe. */
function conPpp(b: Uint8Array, ppp: number): Uint8Array<ArrayBuffer> {
  if (b[0] === 0xff && b[2] === 0xff && b[3] === 0xe0) { b[13] = 1; b[14] = ppp >> 8; b[15] = ppp & 255; b[16] = ppp >> 8; b[17] = ppp & 255; return b as Uint8Array<ArrayBuffer>; }
  if (b[0] !== 0x89) return b as Uint8Array<ArrayBuffer>; const m = Math.round(ppp / 0.0254), t = new Uint8Array(21), v = new DataView(t.buffer); v.setUint32(0, 9); t.set([112, 72, 89, 115], 4); v.setUint32(8, m); v.setUint32(12, m); t[16] = 1; let c = ~0; for (let i = 4; i < 17; i++) { c ^= t[i]; for (let k = 0; k < 8; k++) c = c & 1 ? (c >>> 1) ^ 0xedb88320 : c >>> 1; } v.setUint32(17, ~c >>> 0); const o = new Uint8Array(b.length + 21); o.set(b.subarray(0, 33)); o.set(t, 33); o.set(b.subarray(33), 54); return o;
}
/** Último intento: localiza objetos «n g obj» sin fiarse de ninguna tabla y crea un documento con las páginas que aparezcan. */
async function rescatar(b: Uint8Array): Promise<Uint8Array> {
  const t = new TextDecoder('latin1').decode(b), pos = new Map<number, number>(); for (const m of t.matchAll(/(?:^|[\r\n\s])(\d{1,8})\s+(\d{1,5})\s+obj\b/g)) pos.set(+m[1], m.index! + m[0].search(/\d/));
  if (!pos.size) throw new Error('sin objetos'); let raiz = 0; const paginas: number[] = []; for (const [n, i] of pos) { const s = t.slice(i, i + 600); if (/\/Type\s*\/Catalog/.test(s)) raiz = n; if (/\/Type\s*\/Page(?![a-zA-Z])/.test(s)) paginas.push(n); }
  let cuerpo = t.replace(/startxref[\s\S]*$/, ''); const max = Math.max(...pos.keys()) + 1; if (!raiz) { if (!paginas.length) throw new Error('sin páginas'); raiz = max; cuerpo += `\n${raiz} 0 obj\n<</Type/Catalog/Pages ${max + 1} 0 R>>\nendobj\n${max + 1} 0 obj\n<</Type/Pages/Count ${paginas.length}/Kids[${paginas.map((p) => `${p} 0 R`).join(' ')}]>>\nendobj\n`; }
  cuerpo += `\ntrailer\n<</Root ${raiz} 0 R/Size ${max + 2}>>\nstartxref\n0\n%%EOF`; const o = new Uint8Array(cuerpo.length); for (let i = 0; i < o.length; i++) o[i] = cuerpo.charCodeAt(i) & 255; const d = await DocPdfium.abrir(latin(t, cuerpo, b)); try { return d.guardar(); } finally { d.cerrar(); void o; }
}
/** Sin páginas que rescatar, al menos se recuperan los JPEG completos que haya dentro. */
async function fotosSueltas(b: Uint8Array): Promise<Uint8Array> {
  const xs: pag.ImagenLista[] = [];
  for (let i = 0; i < b.length - 3 && xs.length < 500; i++) {
    if (b[i] !== 0xff || b[i + 1] !== 0xd8 || b[i + 2] !== 0xff) continue;
    let f = i + 3; while (f < b.length - 1 && !(b[f] === 0xff && b[f + 1] === 0xd9)) f++;
    if (f >= b.length - 1) break; const j = b.slice(i, f + 2); if (j.length > 2000 && (await createImageBitmap(new Blob([j])).catch(() => null))) xs.push({ bytes: j, giro: 0 }); i = f + 1;
  }
  if (!xs.length) throw new Error('sin imágenes');
  return (await pag.imagenesAPdf(xs, { papel: { ancho: 595.28, alto: 841.89 }, orientacion: 'auto', margen: 24, separar: false }))[0];
}
/** TextDecoder('latin1') usa windows-1252: se recuperan los bytes exactos del original. */
function latin(orig: string, nuevo: string, b: Uint8Array) { let k = 0; const l = Math.min(orig.length, nuevo.length); while (k < l && orig[k] === nuevo[k]) k++; const cola = new TextEncoder().encode(nuevo.slice(k)), o = new Uint8Array(k + cola.length); o.set(b.subarray(0, k)); o.set(cola, k); return o; }
async function extraerFotos(b: Uint8Array, base: string, avance: Av): Promise<PaginaPintada[]> {
  const d = await PDFDocument.load(b, { updateMetadata: false, ignoreEncryption: true, throwOnInvalidObject: false } as any), out: PaginaPintada[] = [], todos = d.context.enumerateIndirectObjects().filter(([, o]) => o instanceof PDFRawStream && nombre(o.dict.lookup(N('Subtype')) as PDFObject) === 'Image') as [PDFRef, PDFRawStream][], mas = new Set(todos.flatMap(([, s]) => ['SMask', 'Mask'].map((k) => s.dict.get(N(k))).filter((x) => x instanceof PDFRef).map(String))); let n = 0;
  for (let i = 0; i < todos.length; i++) {
    const [r, s] = todos[i]; avance(i / todos.length, `Imagen ${i + 1} de ${todos.length}`); if (mas.has(String(r)) || s.dict.lookup(N('ImageMask'))) continue; const w = num(s.dict.lookup(N('Width')) as PDFObject), h = num(s.dict.lookup(N('Height')) as PDFObject); if (w < 24 || h < 24) continue;
    try {
      const { datos, resto } = descomprime(s), sm = s.dict.lookup(N('SMask')); if ((resto === 'DCTDecode' || resto === 'DCT') && !sm) { out.push({ nombre: `${base}-foto-${++n}.jpg`, datos: new Blob([datos as BlobPart], { type: 'image/jpeg' }), ancho: w, alto: h }); continue; } if (resto === 'JPXDecode') { out.push({ nombre: `${base}-foto-${++n}.jp2`, datos: new Blob([datos as BlobPart], { type: 'image/jp2' }), ancho: w, alto: h }); continue; }
      const m = await leerImagen(s); if (!m) continue; if (sm instanceof PDFRawStream) { const a = await leerImagen(sm); if (a) { const x = m.c.getContext('2d')!, p = x.getImageData(0, 0, w, h), l = lienzo(w, h), y = l.getContext('2d')!; y.drawImage(a.c, 0, 0, w, h); const q = y.getImageData(0, 0, w, h).data; for (let k = 0; k < q.length; k += 4) p.data[k + 3] = q[k]; x.putImageData(p, 0, 0); } }
      out.push({ nombre: `${base}-foto-${++n}.png`, datos: await m.c.convertToBlob({ type: 'image/png' }), ancho: w, alto: h });
    } catch { /* imagen ilegible */ }
  }
  return out;
}
export { aJpeg, PDFString, PDFHexString };

self.onmessage = async ({ data: { id, fn, args } }: MessageEvent) => {
  const m = crear((avance, texto) => postMessage({ id, avance, texto })) as any;
  try {
    const valor = await m[fn](...args), trans: Transferable[] = []; const junta = (x: any, p = 0) => { if (!x || p > 3) return; if (x instanceof Uint8Array) { if (x.byteOffset === 0 && x.byteLength === x.buffer.byteLength && x.buffer instanceof ArrayBuffer && !trans.includes(x.buffer)) trans.push(x.buffer); } else if (Array.isArray(x)) x.forEach((y) => junta(y, p + 1)); else if (typeof x === 'object' && x.constructor === Object) Object.values(x).forEach((y) => junta(y, p + 1)); }; junta(valor);
    postMessage({ id, valor }, { transfer: trans });
  } catch (e: any) { postMessage({ id, error: String(e?.message ?? e), aviso: e instanceof Aviso }); }
};
