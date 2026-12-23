// Operaciones sobre páginas: unir, reordenar, numerar, marcar, recortar y componer imágenes.
import { PDFDocument, PDFName, degrees, rgb, type PDFFont, type PDFImage, type PDFPage } from '@cantoo/pdf-lib';
import { N, cargar, enVisual, fuente, guardar, legible, visual, aplica, type Familia } from './base';
import { hexRgb, rangoOrdenado, sinExt } from '../nucleo/util';
import { qpdfUno } from './qpdf';
import { escribirMarcadores, leerMarcadores, type Marcador } from './marcadores';
import { coloca, pngDirecto, type Directo } from './png';

type Avance = (f: number, t?: string) => void;
export interface Pieza { bytes: Uint8Array; nombre: string; imagen?: boolean; giro?: number }
/** Elemento de una composición: página `pag` (1..n) del archivo `doc`, o una página en blanco. */
export interface Hoja { doc: number; pag: number; giro: number; blanco?: { ancho: number; alto: number } }

const color = (h: string) => { const [r, g, b] = hexRgb(h); return rgb(r / 255, g / 255, b / 255); };

/** Compone un PDF con páginas de varios documentos, en cualquier orden y con giros. */
export async function componer(docs: Uint8Array[], hojas: Hoja[], avance?: Avance): Promise<Uint8Array> {
  const ent: Record<string, Uint8Array> = {}; docs.forEach((b, i) => (ent[`d${i}.pdf`] = b));
  // Páginas en blanco: un documento auxiliar con las medidas necesarias
  const blancos = hojas.filter((h) => h.blanco);
  if (blancos.length) { const v = await PDFDocument.create(); for (const h of blancos) { v.addPage([h.blanco!.ancho, h.blanco!.alto]); } ent['b.pdf'] = await guardar(v); }
  const args = [docs.length === 1 && !blancos.length ? 'd0.pdf' : '--empty', '--pages']; let nb = 0;
  for (let i = 0; i < hojas.length; ) {
    const h = hojas[i];
    if (h.blanco) { args.push('b.pdf', String(++nb)); i++; continue; }
    const seg: number[] = []; while (i < hojas.length && !hojas[i].blanco && hojas[i].doc === h.doc) seg.push(hojas[i++].pag);
    args.push(`d${h.doc}.pdf`, rangoOrdenado(seg));
  }
  args.push('--'); const giros = new Map<number, number[]>();
  hojas.forEach((h, i) => { const g = ((h.giro % 360) + 360) % 360; if (g) (giros.get(g) ?? giros.set(g, []).get(g)!).push(i + 1); });
  for (const [g, ps] of giros) args.push(`--rotate=+${g}:${rangoOrdenado(ps)}`);
  args.push('--object-streams=generate', '--remove-unreferenced-resources=yes'); avance?.(0.3, 'Colocando páginas');
  return qpdfUno(args, ent);
}

export interface OpUnir { indice: boolean; caras: boolean }
export async function unir(piezas: Pieza[], op: OpUnir, avance?: Avance): Promise<Uint8Array> {
  const docs: Uint8Array[] = [], mapa: Marcador[] = [], hojas: Hoja[] = []; let total = 0, tipica: [number, number] = [595.28, 841.89], fijada = false;
  for (const p of piezas) if (!p.imagen && !fijada) { const d = await cargar(p.bytes); if (d.getPageCount()) { const v = visual(d.getPage(0)); tipica = [v.ancho, v.alto]; fijada = true; } break; }
  for (let i = 0; i < piezas.length; i++) {
    const p = piezas[i]; avance?.(0.1 + 0.6 * (i / piezas.length), p.nombre);
    const b = p.imagen ? await imagenesAPdf([{ bytes: p.bytes, giro: 0 }], { papel: { ancho: tipica[0], alto: tipica[1] }, orientacion: 'auto', margen: 0, separar: false }) .then((r) => r[0]) : p.bytes;
    const d = await cargar(b), n = d.getPageCount(); docs.push(b);
    const mueve = (ms: Marcador[]): Marcador[] => ms.map((m) => ({ ...m, pagina: m.pagina === null ? null : m.pagina + total, hijos: mueve(m.hijos) }));
    if (op.indice) mapa.push({ titulo: sinExt(p.nombre), pagina: total, hijos: p.imagen ? [] : mueve(leerMarcadores(d)) });
    for (let k = 1; k <= n; k++) hojas.push({ doc: i, pag: k, giro: p.giro ?? 0 }); total += n;
    if (op.caras && n % 2 && i < piezas.length - 1) { const v = visual(d.getPage(n - 1)); hojas.push({ doc: -1, pag: 0, giro: 0, blanco: { ancho: v.ancho, alto: v.alto } }); total++; }
  }
  avance?.(0.75, 'Uniendo'); const out = await componer(docs, hojas);
  if (!op.indice) return out;
  const f = await cargar(out); escribirMarcadores(f, mapa); avance?.(0.95, 'Creando el índice'); return guardar(f);
}

export async function capitulos(b: Uint8Array) { return leerMarcadores(await cargar(b)); }

/** Divide en varios archivos; cada parte es una lista de páginas (1..n). */
export async function partir(b: Uint8Array, partes: number[][], avance?: Avance): Promise<Uint8Array[]> {
  const out: Uint8Array[] = [];
  for (let i = 0; i < partes.length; i++) { avance?.(i / partes.length, `Parte ${i + 1} de ${partes.length}`); out.push(await qpdfUno(['e.pdf', '--pages', '.', rangoOrdenado(partes[i]), '--', '--object-streams=generate', '--remove-unreferenced-resources=yes'], { 'e.pdf': b })); }
  return out;
}
/** Agrupa páginas consecutivas para que cada parte pese como mucho `max` bytes. */
export async function partirPorPeso(b: Uint8Array, max: number, avance?: Avance): Promise<{ partes: Uint8Array[]; paginas: number[][]; excedidas: number }> {
  const n = (await cargar(b)).getPageCount(), partes: Uint8Array[] = [], paginas: number[][] = []; let a = 1, excedidas = 0;
  const corta = (x: number, y: number) => partir(b, [Array.from({ length: y - x + 1 }, (_, i) => x + i)]).then((r) => r[0]);
  while (a <= n) {
    avance?.((a - 1) / n, `Página ${a} de ${n}`); let lo = a, hi = n, mejor = await corta(a, a), fin = a; if (mejor.length > max) excedidas++;
    else { let paso = Math.max(1, Math.floor((max / Math.max(1, b.length)) * n)); hi = Math.min(n, a + paso * 2); lo = a + 1; let r = hi > a ? await corta(a, hi) : mejor; if (r.length <= max) { mejor = r; fin = hi; lo = hi + 1; hi = n; }
      while (lo <= hi) { const m = (lo + hi) >> 1; r = await corta(a, m); if (r.length <= max) { mejor = r; fin = m; lo = m + 1; } else hi = m - 1; } }
    partes.push(mejor); paginas.push(Array.from({ length: fin - a + 1 }, (_, i) => a + i)); a = fin + 1;
  }
  return { partes, paginas, excedidas };
}

// ─────────── Imágenes
export interface ImagenLista { bytes: Uint8Array; giro: number; /** medidas propias de su página */ hoja?: { ancho: number; alto: number } }
export interface OpImagenes { papel: { ancho: number; alto: number } | null; orientacion: 'auto' | 'vertical' | 'horizontal'; margen: number; separar: boolean }
/** Orientación EXIF de un JPEG (1 si no consta). */
export function exif(b: Uint8Array) {
  if (b[0] !== 0xff || b[1] !== 0xd8) return 1; const v = new DataView(b.buffer, b.byteOffset, b.length);
  for (let i = 2; i < b.length - 12; ) {
    if (b[i] !== 0xff) return 1; const m = b[i + 1], l = v.getUint16(i + 2);
    if (m === 0xe1 && v.getUint32(i + 4) === 0x45786966) {
      const t = i + 10, le = v.getUint16(t) === 0x4949, d = t + v.getUint32(t + 4, le); if (d + 2 > b.length) return 1;
      for (let k = 0, n = v.getUint16(d, le); k < n && d + 14 + k * 12 <= b.length; k++) if (v.getUint16(d + 2 + k * 12, le) === 0x112) return v.getUint16(d + 10 + k * 12, le) || 1; return 1;
    }
    if (m === 0xda) return 1; i += 2 + l;
  }
  return 1;
}
export async function imagenesAPdf(xs: ImagenLista[], op: OpImagenes, avance?: Avance): Promise<Uint8Array[]> {
  const docs: PDFDocument[] = []; let d: PDFDocument | null = null;
  for (let i = 0; i < xs.length; i++) {
    avance?.(i / xs.length, `Imagen ${i + 1} de ${xs.length}`); if (!d || op.separar) docs.push((d = await PDFDocument.create()));
    const b = xs[i].bytes, jpg = b[0] === 0xff && b[1] === 0xd8; const dir = jpg ? null : pngDirecto(d, b); let img: PDFImage | Directo; try { img = dir ?? (jpg ? await d.embedJpg(b) : await d.embedPng(b)); } catch { throw new Error('No se puede leer una de las imágenes'); }
    const o = jpg ? exif(b) : 1, girado = ({ 3: 180, 6: 90, 8: 270 } as Record<number, number>)[o] ?? 0, g = (girado + xs[i].giro + 360) % 360, w = g % 180 ? img.height : img.width, h = g % 180 ? img.width : img.height;
    let W: number, H: number; const mg = op.margen, pr = xs[i].hoja;
    if (pr) { W = pr.ancho; H = pr.alto; } else if (!op.papel) { const k = 72 / 150; W = w * k + 2 * mg; H = h * k + 2 * mg; const lim = 14000 / Math.max(W, H); if (lim < 1) { W *= lim; H *= lim; } }
    else { const [a, z] = [Math.min(op.papel.ancho, op.papel.alto), Math.max(op.papel.ancho, op.papel.alto)], hor = op.orientacion === 'horizontal' || (op.orientacion === 'auto' && w > h); W = hor ? z : a; H = hor ? a : z; }
    const p = d.addPage([W, H]), k = Math.min((W - 2 * mg) / w, (H - 2 * mg) / h), iw = w * k, ih = h * k, x = (W - iw) / 2, y = (H - ih) / 2;
    // Se gira en sentido antihorario alrededor de la esquina inferior izquierda
    const pinta = (px: number, py: number, w1: number, h1: number, gr = 0) => (dir ? coloca(p, dir, px, py, w1, h1, gr) : p.drawImage(img as PDFImage, { x: px, y: py, width: w1, height: h1, rotate: degrees(gr) }));
    if (g === 90) pinta(x, y + ih, ih, iw, -90); else if (g === 180) pinta(x + iw, y + ih, iw, ih, 180); else if (g === 270) pinta(x + iw, y, ih, iw, 90); else pinta(x, y, iw, ih);
  }
  return Promise.all(docs.map((x) => guardar(x)));
}

/** Varias páginas en cada hoja, para imprimir. Elige la rejilla y la orientación que las deja más grandes. */
export async function porHoja(b: Uint8Array, n: number, papel: { ancho: number; alto: number }, margen: number, avance?: Avance): Promise<Uint8Array> {
  const o = await cargar(b), d = await PDFDocument.create(), ps = o.getPages(); if (o.getTitle()) d.setTitle(o.getTitle()!); const { width: pw, height: ph } = ps[0].getSize(); let mejor = { k: 0, c: 1, f: n, W: papel.ancho, H: papel.alto }; const g = margen * 0.6;
  for (const [W, H] of [[papel.ancho, papel.alto], [papel.alto, papel.ancho]]) for (let c = 1; c <= n; c++) { const f = Math.ceil(n / c); if (c * f > n + 1) continue; const k = Math.min((W - 2 * margen - (c - 1) * g) / c / pw, (H - 2 * margen - (f - 1) * g) / f / ph); if (k > mejor.k * 1.02) mejor = { k, c, f, W, H }; }
  const { c, f, W, H } = mejor, cw = (W - 2 * margen - (c - 1) * g) / c, ch = (H - 2 * margen - (f - 1) * g) / f, es = await d.embedPages(ps); for (let i = 0; i < es.length; i += n) { avance?.(i / es.length); const p = d.addPage([W, H]); es.slice(i, i + n).forEach((e, j) => { const k = Math.min(cw / e.width, ch / e.height), w = e.width * k, h = e.height * k, x = margen + (j % c) * (cw + g) + (cw - w) / 2, y = H - margen - Math.floor(j / c) * (ch + g) - (ch + h) / 2; p.drawPage(e, { x, y, width: w, height: h }); p.drawRectangle({ x, y, width: w, height: h, borderColor: color('#b9c1da'), borderWidth: 0.6 }); }); }
  return guardar(d);
}

// ─────────── Números y marcas
export type Sitio = 'ai' | 'ac' | 'ad' | 'mi' | 'mc' | 'md' | 'bi' | 'bc' | 'bd';
export interface Letra { familia: Familia; tam: number; color: string; negrita?: boolean; cursiva?: boolean; subrayado?: boolean }
export interface OpNumerar { sitio: Sitio; margen: number; formato: string; primero: number; desde: number; hasta: number; enfrentadas: boolean; letra: Letra; opacidad?: number }
export const textoNumero = (f: string, n: number, total: number) => f.replace(/\{n\}/g, String(n)).replace(/\{total\}/g, String(total)).replace(/\{romano\}/g, romano(n));
export function romano(n: number) { let r = ''; for (const [v, s] of [[1000, 'm'], [900, 'cm'], [500, 'd'], [400, 'cd'], [100, 'c'], [90, 'xc'], [50, 'l'], [40, 'xl'], [10, 'x'], [9, 'ix'], [5, 'v'], [4, 'iv'], [1, 'i']] as [number, string][]) while (n >= v) { r += s; n -= v; } return r || '0'; }
export async function numerar(b: Uint8Array, op: OpNumerar, avance?: Avance): Promise<Uint8Array> {
  const d = await cargar(b), f = await fuente(d, op.letra.familia, op.letra.negrita, op.letra.cursiva), ps = d.getPages(), hasta = Math.min(op.hasta || ps.length, ps.length), total = op.primero + hasta - op.desde;
  for (let i = op.desde - 1; i < hasta; i++) {
    if (i % 20 === 0) avance?.(i / ps.length, `Página ${i + 1}`); let s = op.sitio; if (op.enfrentadas && (i - op.desde + 1) % 2) s = (s[0] + ({ i: 'd', d: 'i', c: 'c' } as Record<string, string>)[s[1]]) as Sitio;
    const t = legible(f, textoNumero(op.formato, op.primero + i - op.desde + 1, total));
    enVisual(ps[i], (v) => { const w = f.widthOfTextAtSize(t, op.letra.tam), [x, y] = situar(s, v.ancho, v.alto, w, op.letra.tam * 0.72, op.margen); escribeLinea(ps[i], t, x, y, f, op.letra, op.opacidad ?? 1, w); });
  }
  return guardar(d);
}
export function situar(s: Sitio, W: number, H: number, w: number, h: number, m: number): [number, number] {
  return [s[1] === 'i' ? m : s[1] === 'd' ? W - m - w : (W - w) / 2, s[0] === 'a' ? H - m - h : s[0] === 'b' ? m : (H - h) / 2];
}
function escribeLinea(p: PDFPage, t: string, x: number, y: number, f: PDFFont, l: Letra, op: number, w: number) {
  p.drawText(t, { x, y, size: l.tam, font: f, color: color(l.color), opacity: op }); if (l.subrayado) p.drawLine({ start: { x, y: y - l.tam * 0.14 }, end: { x: x + w, y: y - l.tam * 0.14 }, thickness: l.tam * 0.06, color: color(l.color), opacity: op });
}
export interface OpMarca { tipo: 'texto' | 'imagen'; texto: string; letra: Letra; imagen?: Uint8Array; escala: number; sitio: Sitio; margen: number; giro: number; opacidad: number; mosaico: boolean; debajo: boolean; paginas: number[] | null }
export async function marcar(b: Uint8Array, op: OpMarca, avance?: Avance): Promise<Uint8Array> {
  const d = await cargar(b), ps = d.getPages(), img = op.tipo === 'imagen' && op.imagen ? (op.imagen[0] === 0xff ? await d.embedJpg(op.imagen) : await d.embedPng(op.imagen)) : null, f = await fuente(d, op.letra.familia, op.letra.negrita, op.letra.cursiva), t = legible(f, op.texto).split('\n'), quiero = op.paginas ? new Set(op.paginas) : null;
  for (let i = 0; i < ps.length; i++) {
    if (quiero && !quiero.has(i + 1)) continue; if (i % 20 === 0) avance?.(i / ps.length, `Página ${i + 1}`);
    const p = ps[i];
    enVisual(p, (v) => {
      const k = img ? (v.ancho * op.escala) / img.width : 1, w = img ? img.width * k : Math.max(...t.map((x) => f.widthOfTextAtSize(x, op.letra.tam))), lh = op.letra.tam * 1.2, h = img ? img.height * k : lh * (t.length - 1) + op.letra.tam * 0.72, a = (op.giro * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a);
      const una = (cx: number, cy: number) => { // centro visual → esquina inferior izquierda ya girada
        const q = (dx: number, dy: number): [number, number] => [cx + dx * c - dy * s, cy + dx * s + dy * c];
        if (img) { const [x, y] = q(-w / 2, -h / 2); p.drawImage(img, { x, y, width: w, height: h, rotate: degrees(op.giro), opacity: op.opacidad }); }
        else t.forEach((l, j) => { const lw = f.widthOfTextAtSize(l, op.letra.tam), y0 = h / 2 - op.letra.tam * 0.72 - j * lh, [x, y] = q(-lw / 2, y0); p.drawText(l, { x, y, size: op.letra.tam, font: f, color: color(op.letra.color), opacity: op.opacidad, rotate: degrees(op.giro) }); if (op.letra.subrayado) { const [x1, y1] = q(-lw / 2, y0 - op.letra.tam * 0.14), [x2, y2] = q(lw / 2, y0 - op.letra.tam * 0.14); p.drawLine({ start: { x: x1, y: y1 }, end: { x: x2, y: y2 }, thickness: op.letra.tam * 0.06, color: color(op.letra.color), opacity: op.opacidad }); } });
      };
      if (op.mosaico) { const bw = Math.abs(w * c) + Math.abs(h * s), bh = Math.abs(w * s) + Math.abs(h * c), px = bw + Math.max(40, bw * 0.35), py = bh + Math.max(40, bh * 0.45); let fila = 0; for (let y = v.alto - bh / 2 - 20; y > -bh / 2; y -= py, fila++) for (let x = bw / 2 + 20 - (fila % 2 ? px / 2 : 0); x < v.ancho + bw / 2; x += px) una(x, y); }
      else { const bw = Math.abs(w * c) + Math.abs(h * s), bh = Math.abs(w * s) + Math.abs(h * c), [x, y] = situar(op.sitio, v.ancho, v.alto, bw, bh, op.margen); una(x + bw / 2, y + bh / 2); }
    });
    if (op.debajo) alFondo(p);
  }
  return guardar(d);
}
/** Lleva el último flujo añadido al principio, para que quede debajo del contenido. */
export function alFondo(p: PDFPage) {
  const c = p.node.Contents() as any; if (!c?.asArray || c.size() < 2) return; const u = c.get(c.size() - 1); c.remove(c.size() - 1); c.insert(0, u);
}

// ─────────── Recorte
export interface Recorte { pag: number; x: number; y: number; w: number; h: number } // proporciones 0..1 sobre la página vista, origen arriba-izquierda
export async function recortar(b: Uint8Array, rs: Recorte[]): Promise<Uint8Array> {
  const d = await cargar(b), ps = d.getPages();
  for (const r of rs) { const p = ps[r.pag - 1], v = visual(p), a = aplica(v.aUsuario, r.x * v.ancho, (1 - r.y - r.h) * v.alto), z = aplica(v.aUsuario, (r.x + r.w) * v.ancho, (1 - r.y) * v.alto), x = Math.min(a[0], z[0]), y = Math.min(a[1], z[1]), w = Math.abs(z[0] - a[0]), h = Math.abs(z[1] - a[1]); p.setMediaBox(x, y, w, h); p.setCropBox(x, y, w, h); for (const k of ['TrimBox', 'BleedBox', 'ArtBox']) p.node.delete(PDFName.of(k)); }
  return guardar(d);
}
/** Endereza el contenido de una página: `grados` es lo que está caída hacia la derecha. */
export async function inclinar(b: Uint8Array, gs: { pag: number; grados: number }[]): Promise<Uint8Array> {
  const d = await cargar(b), ps = d.getPages(), c = d.context;
  for (const g of gs) { const p = ps[g.pag - 1], v = visual(p), [x, y] = aplica(v.aUsuario, v.ancho / 2, v.alto / 2), a = (g.grados * Math.PI) / 180, k = Math.cos(a), s = Math.sin(a), n = (q: number) => q.toFixed(6); p.node.normalize(); (p.node as any).wrapContentStreams(c.register(c.flateStream(`q ${n(k)} ${n(s)} ${n(-s)} ${n(k)} ${n(x - x * k + y * s)} ${n(y - x * s - y * k)} cm\n`)), c.register(c.flateStream('\nQ\n'))); }
  return guardar(d);
}
export async function medidas(b: Uint8Array) { return (await cargar(b)).getPages().map((p) => { const v = visual(p); return { ancho: v.ancho, alto: v.alto, giro: v.giro }; }); }
export { N };
