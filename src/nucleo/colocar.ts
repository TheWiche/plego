// Piezas que se colocan encima de una página (texto, imagen, forma, trazo…) y su paso al motor.
import type { Elemento } from '../motor/estampar';
import type { Letra } from '../motor/paginas';
import type { Caja } from '../motor/pdfium';
import { cargaLetra, cssLista, mide, renglones } from './letras';
import { uid } from './util';
import { LOCAL } from './idioma';
export type Forma = 'rect' | 'elipse' | 'linea' | 'flecha' | 'visto' | 'cruz';
interface Comun extends Caja { id: string; pag: number; giro?: number; opacidad?: number }
export interface PTexto extends Comun { t: 'texto'; texto: string; letra: Letra; alinea: 'izq' | 'centro' | 'der'; fondo: string; /** el ancho sigue al texto */ libre: boolean; inter?: number; de?: Origen; papel?: 'fecha' | 'nombre' | 'iniciales'; /** solo en imágenes: reborde de la letra y su grosor en proporción al tamaño */ contorno?: string; borde?: number; sombra?: boolean; mayus?: boolean; /** la letra crece o mengua hasta llenar la caja, como mucho `tope` */ cabe?: boolean; tope?: number }
/** Renglón del documento que se está reescribiendo. */
export interface Origen { texto: string; cajas: Caja[]; ancho: number; /** ancho real entre el de nuestra letra */ f: number; fondo: string; foto: boolean }
export interface PImagen extends Comun { t: 'imagen'; url: string; razon: number; papel?: 'firma' | 'iniciales'; /** solo en imágenes */ espejo?: boolean }
export interface PForma extends Comun { t: 'forma'; forma: Forma; borde: string; relleno: string; grosor: number; /** línea y flecha: de aquí a allí */ p?: [number, number, number, number] }
export interface PTrazo extends Comun { t: 'trazo'; puntos: number[][]; caja0: Caja; color: string; grosor: number; resalta?: boolean; hora?: number }
export interface PResalte extends Comun { t: 'resalte'; cajas: Caja[]; color: string; modo: 'fondo' | 'subrayado' | 'tachado' }
export interface PQuita extends Comun { t: 'quita'; fondo: string }
export type Pieza = PTexto | PImagen | PForma | PTrazo | PResalte | PQuita;
export const INTER = 1.2, aire = (p: PTexto) => (p.fondo ? p.letra.tam * 0.28 : 0);
const tamanos = new Map<string, number>(); const dicho = (p: PTexto) => (p.mayus ? p.texto.toLocaleUpperCase(LOCAL) : p.texto);
/** La mayor letra con la que el texto cabe entero en su caja. */
export function tamCabe(p: PTexto): number {
  if (!p.cabe) return p.letra.tam; const t = dicho(p), a = p.fondo ? 6 : 2, W = Math.max(6, p.w - 2 * a), H = Math.max(6, p.h - 2 * a), it = p.inter ?? INTER, k = [t, p.letra.familia, +!!p.letra.negrita, +!!p.letra.cursiva, W.toFixed(1), H.toFixed(1), it, p.tope ?? 0, cssLista(p.letra)].join('|'); let r = tamanos.get(k); if (r) return r;
  const vale = (n: number) => { const l = { ...p.letra, tam: n }; if (t.split(/\s+/).some((w) => mide(w, l) > W)) return false; return renglones(t, l, W).length * n * it <= H + 0.5; }; let lo = 5, hi = Math.min(p.tope ?? 400, H / it); if (vale(hi)) r = hi; else { for (let i = 0; i < 12; i++) { const m = (lo + hi) / 2; if (vale(m)) lo = m; else hi = m; } r = lo; } if (tamanos.size > 400) tamanos.clear(); tamanos.set(k, r); return r;
}
/** El texto con su letra ya decidida. */
export const fijo = (p: PTexto): PTexto => (p.cabe ? { ...p, letra: { ...p.letra, tam: tamCabe(p) } } : p);
/** Renglones y tamaño de un texto tal como quedará. */
export function mideTexto(p: PTexto): { ls: string[]; w: number; h: number; anchos?: (number | undefined)[] } {
  if (p.cabe) { const q = fijo(p), a = p.fondo ? 6 : 2; return { ls: renglones(dicho(p), q.letra, Math.max(4, p.w - 2 * a)), w: p.w, h: p.h }; }
  const tx = dicho(p), a = aire(p), ls = p.libre ? tx.replace(/\r/g, '').split('\n') : renglones(tx, p.letra, Math.max(4, p.w - 2 * a)), lh = p.letra.tam * (p.inter ?? INTER), ns = ls.map((l) => mide(l, p.letra)), d = p.de, anchos = d && p.libre && ls.length === 1 && ls[0].trim().includes(' ') ? ns.map((n) => { const x = n * d.f; return Math.abs(x - d.ancho) < d.ancho * 0.05 || (d.f > 1.05 && n < d.ancho && n > d.ancho * 0.72) ? d.ancho : x; /* un renglón justificado sigue llegando al margen */ }) : undefined; return { ls, w: p.libre ? Math.max(2, ...(anchos as number[] | undefined ?? ns)) + 2 * a : p.w, h: ls.length * lh + 2 * a, anchos };
}
export const cajaDe = (p: Pieza): Caja & { giro?: number } => { if (p.t !== 'texto') return p; const m = mideTexto(p); return { x: p.x, y: p.y, w: m.w, h: m.h, giro: p.giro }; };
/** Cambia el texto o la letra sin que se mueva el lado que manda. */
export function conTexto(p: PTexto, c: Partial<PTexto>): PTexto { const a = mideTexto(p), n = { ...p, ...c }, b = mideTexto(n), d = b.w - a.w; if (n.libre && n.alinea !== 'izq') n.x -= n.alinea === 'centro' ? d / 2 : d; if (c.letra && c.letra.tam !== p.letra.tam) n.y -= (b.h - a.h) / (2 * a.ls.length); return n.cabe ? { ...n, x: p.x, y: p.y } : { ...n, w: b.w, h: b.h }; }
export function copia(p: Pieza, dx = 14, dy = 14): Pieza { const n: any = { ...p, id: uid(), x: p.x + dx, y: p.y + dy }; if (n.p) n.p = [n.p[0] + dx, n.p[1] + dy, n.p[2] + dx, n.p[3] + dy]; if (n.cajas) n.cajas = n.cajas.map((c: Caja) => ({ ...c, x: c.x + dx, y: c.y + dy })); delete n.de; delete n.hora; return n; }
export const cajaLinea = ([a, b, c, d]: [number, number, number, number]): Caja => ({ x: Math.min(a, c), y: Math.min(b, d), w: Math.abs(c - a), h: Math.abs(d - b) });
/** Puntos del trazo en su sitio actual. */
export const puntosDe = (p: PTrazo) => { const { caja0: o } = p, kx = o.w > 0.01 ? p.w / o.w : 1, ky = o.h > 0.01 ? p.h / o.h : 1; return p.puntos.map((t) => t.map((v, i) => (i % 2 ? p.y + (v - o.y) * ky : p.x + (v - o.x) * kx))); };
export const cajaPuntos = (ts: number[][]): Caja => { let x = 1e9, y = 1e9, X = -1e9, Y = -1e9; for (const t of ts) for (let i = 0; i < t.length; i += 2) { x = Math.min(x, t[i]); X = Math.max(X, t[i]); y = Math.min(y, t[i + 1]); Y = Math.max(Y, t[i + 1]); } return { x, y, w: X - x, h: Y - y }; };
export async function aElementos(xs: Pieza[], bytesDe: (url: string) => Uint8Array): Promise<Elemento[]> {
  const o: Elemento[] = [], parches: Elemento[] = [], fotos = new Map<string, Uint8Array>(); await Promise.allSettled(xs.filter((x) => x.t === 'texto').map((x) => cargaLetra((x as PTexto).letra)));
  for (const p of xs) {
    const c = { pag: p.pag, x: p.x, y: p.y, w: p.w, h: p.h, giro: p.giro || undefined, opacidad: p.opacidad };
    if (p.t === 'texto') {
      if (p.de) { if (p.de.texto === p.texto && !p.papel && sinCambios(p)) continue; if (p.de.foto) { const zs = p.de.cajas.map((k) => ({ x: k.x - 1, y: k.y - 0.5, w: k.w + 2, h: k.h + 1 })); o.push({ ...c, ...zs[0], giro: undefined, t: 'tapa', cajas: zs }); for (const z of zs) parches.push({ ...c, ...z, giro: undefined, opacidad: 1, t: 'forma', forma: 'rect', relleno: p.de.fondo, borde: null, grosor: 0 }); } else o.push({ ...c, t: 'tapa', letras: true, cajas: p.de.cajas.map((k) => ({ x: k.x + k.w * 0.3, y: k.y + k.h * 0.3, w: Math.max(0.05, k.w * 0.4), h: Math.max(0.05, k.h * 0.4) })) }); }
      if (!p.texto.trim()) continue; const m = mideTexto(p); o.push({ ...c, w: m.w, h: m.h, t: 'texto', lineas: m.ls, familia: p.letra.familia, tam: p.letra.tam, color: p.letra.color, negrita: p.letra.negrita, cursiva: p.letra.cursiva, subrayado: p.letra.subrayado, alinea: p.alinea, interlinea: p.inter ?? INTER, fondo: p.fondo || null, relleno: aire(p), anchos: m.anchos });
    } else if (p.t === 'imagen') { let b = fotos.get(p.url); if (!b) fotos.set(p.url, (b = bytesDe(p.url))); o.push({ ...c, t: 'imagen', datos: b }); }
    else if (p.t === 'forma') { if (p.p) { const [x1, y1, x2, y2] = p.p, atras = x2 < x1, sube = atras ? y1 < y2 : y2 < y1; o.push({ ...c, ...cajaLinea(p.p), giro: undefined, t: 'forma', forma: p.forma, borde: p.borde || '#111111', grosor: p.grosor, inv: sube, inicio: atras }); } else o.push({ ...c, t: 'forma', forma: p.forma, borde: p.borde || null, relleno: p.relleno || null, grosor: p.borde || p.forma === 'visto' || p.forma === 'cruz' ? p.grosor : 0 }); }
    else if (p.t === 'trazo') o.push({ ...c, t: 'trazo', puntos: puntosDe(p), color: p.color, grosor: p.grosor, resalta: p.resalta });
    else if (p.t === 'resalte') o.push({ ...c, t: 'resalte', cajas: p.cajas, color: p.color, modo: p.modo });
    else { o.push({ ...c, t: 'tapa', cajas: [{ x: p.x, y: p.y, w: p.w, h: p.h }] }); parches.push({ ...c, t: 'forma', forma: 'rect', relleno: p.fondo, borde: null, grosor: 0 }); }
  }
  return [...o.filter((x) => x.t === 'tapa'), ...parches, ...o.filter((x) => x.t !== 'tapa')];
}
const sinCambios = (p: PTexto) => !(p as any).tocado;
