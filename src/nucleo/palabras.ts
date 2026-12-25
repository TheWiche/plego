// El texto de cada página con su sitio exacto: palabras, renglones y búsquedas que devuelven recuadros.
import { bytes, type Doc } from './documento';
import { motor } from '../motor/cliente';
import type { Caja } from '../motor/pdfium';
export interface Pal extends Caja { t: string; r: number; /** primera y última letra */ a: number; z: number }
export interface PagTexto { t: string; c: Float32Array; ps: Pal[]; rs: Caja[] }
const TANDA = 30, guardadas = new WeakMap<Blob, Map<number, Promise<PagTexto[]>>>();
function reparte({ t, c }: { t: string; c: Float32Array }): PagTexto {
  const ps: Pal[] = [], rs: Caja[] = []; let a: Pal | null = null, r: Caja | null = null, salto = true; const cierra = () => { if (a) { const q = a; if (salto || !r || q.y > r.y + r.h * 0.75 || q.y + q.h < r.y + r.h * 0.25) { r = { x: q.x, y: q.y, w: q.w, h: q.h }; rs.push(r); } else { const x = Math.min(r.x, q.x), y = Math.min(r.y, q.y); r.w = Math.max(r.x + r.w, q.x + q.w) - x; r.h = Math.max(r.y + r.h, q.y + q.h) - y; r.x = x; r.y = y; } q.r = rs.length - 1; ps.push(q); salto = false; } a = null; };
  for (let i = 0; i < t.length; i++) {
    const k = t[i], x0 = c[i * 4], y0 = c[i * 4 + 1], x1 = c[i * 4 + 2], y1 = c[i * 4 + 3]; if (/\s/.test(k)) { cierra(); if (k === '\n' || k === '\r') salto = true; continue; } if (x1 - x0 < 0.01 && y1 - y0 < 0.01) continue;
    if (a) { const h = Math.max(a.h, y1 - y0); if (x0 - (a.x + a.w) > h * 0.9 || x0 < a.x - h || y0 > a.y + a.h * 1.1 || y1 < a.y - a.h * 0.1) { const s = y0 > a.y + a.h * 0.8; cierra(); if (s) salto = true; } } if (!a) a = { t: k, x: x0, y: y0, w: x1 - x0, h: y1 - y0, r: 0, a: i, z: i }; else { const x = Math.min(a.x, x0), y = Math.min(a.y, y0); a.w = Math.max(a.x + a.w, x1) - x; a.h = Math.max(a.y + a.h, y1) - y; a.x = x; a.y = y; a.t += k; a.z = i; }
  } cierra(); return { t, c, ps, rs };
}
/** Texto de una página (1…n). Se lee por tandas para no abrir el documento una vez por página. */
export function textoDe(d: Doc, pag: number): Promise<PagTexto> {
  let m = guardadas.get(d.datos); if (!m) guardadas.set(d.datos, (m = new Map())); const k = Math.floor((pag - 1) / TANDA); let p = m.get(k); if (!p) { p = bytes(d.datos).then((b) => motor().textos(b, k * TANDA + 1, TANDA)).then((x) => x.map(reparte)); m.set(k, p); p.catch(() => m!.delete(k)); } return p.then((x) => x[(pag - 1) % TANDA] ?? { t: '', c: new Float32Array(), ps: [], rs: [] });
}
export const llana = (t: string) => { let o = ''; for (const k of t) { const n = k.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase(); o += k.length === 1 ? (n[0] ?? k) : k; } return o; };
/** Recuadros, uno por renglón, que cubren las letras [i, f). */
export function cajasDe(p: PagTexto, i: number, f: number, aire = 0.6): Caja[] {
  const o: Caja[] = []; let r: Caja | null = null; for (let k = i; k < f; k++) { if (/\s/.test(p.t[k])) continue; const x = p.c[k * 4], y = p.c[k * 4 + 1], X = p.c[k * 4 + 2], Y = p.c[k * 4 + 3]; if (X - x < 0.01 && Y - y < 0.01) continue; if (r && Math.min(Y, r.y + r.h) - Math.max(y, r.y) > 0.3 * Math.min(Y - y, r.h) && x > r.x - r.h) { const nx = Math.min(r.x, x), ny = Math.min(r.y, y); r.w = Math.max(r.x + r.w, X) - nx; r.h = Math.max(r.y + r.h, Y) - ny; r.x = nx; r.y = ny; } else { r = { x, y, w: X - x, h: Y - y }; o.push(r); } }
  return o.map((q) => ({ x: q.x - aire, y: q.y - aire, w: q.w + 2 * aire, h: q.h + 2 * aire }));
}
export interface Hallazgo { pag: number; i: number; f: number; texto: string; antes: string; despues: string; cajas: Caja[] }
const limpio = (s: string) => s.replace(/\s+/g, ' ');
export function hallazgo(p: PagTexto, pag: number, i: number, f: number): Hallazgo { return { pag, i, f, texto: limpio(p.t.slice(i, f)), antes: limpio(p.t.slice(Math.max(0, i - 28), i)), despues: limpio(p.t.slice(f, f + 34)), cajas: cajasDe(p, i, f) }; }
/** Busca sin distinguir tildes ni mayúsculas; un espacio vale también por un salto de línea. */
export function busca(p: PagTexto, pag: number, q: string, entera = false): Hallazgo[] {
  const x = llana(q.trim()); if (!x) return []; const re = new RegExp(x.split(/\s+/).map((s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('\\s+'), 'gu'), t = llana(p.t), o: Hallazgo[] = []; for (const m of t.matchAll(re)) { const i = m.index!, f = i + m[0].length; if (entera && (/[\p{L}\p{N}]/u.test(t[i - 1] ?? '') || /[\p{L}\p{N}]/u.test(t[f] ?? ''))) continue; o.push(hallazgo(p, pag, i, f)); } return o;
}
/** Palabras entre dos puntos de la página, como al seleccionar con el ratón. */
export function entre(p: PagTexto, x0: number, y0: number, x1: number, y1: number): { cajas: Caja[]; texto: string } {
  if (!p.ps.length) return { cajas: [], texto: '' }; const cerca = (x: number, y: number) => { let m = 0, d = 1e9; p.ps.forEach((w, i) => { const dy = Math.max(w.y - y, 0, y - w.y - w.h), dx = Math.max(w.x - x, 0, x - w.x - w.w), e = dy * 6 + dx; if (e < d) { d = e; m = i; } }); return m; }; let a = cerca(x0, y0), z = cerca(x1, y1); if (a > z) [a, z] = [z, a];
  return { cajas: cajasDe(p, p.ps[a].a, p.ps[z].z + 1, 0), texto: limpio(p.t.slice(p.ps[a].a, p.ps[z].z + 1)) };
}
/** true si en ese punto hay una palabra (con algo de margen para el dedo). */
export const sobre = (p: PagTexto, x: number, y: number, m = 3) => p.ps.find((w) => x > w.x - m && x < w.x + w.w + m && y > w.y - m && y < w.y + w.h + m);
