// Piezas que se colocan encima de una página (texto, imagen, forma, trazo…) y su paso al motor.
import type { Elemento } from '../motor/estampar';
import type { Letra } from '../motor/paginas';
import type { Caja } from '../motor/pdfium';
import { cargaLetra, mide, renglones } from './letras';
import { uid } from './util';
export type Forma = 'rect' | 'elipse' | 'linea' | 'flecha' | 'visto' | 'cruz';
interface Comun extends Caja { id: string; pag: number; giro?: number; opacidad?: number }
export interface PTexto extends Comun { t: 'texto'; texto: string; letra: Letra; alinea: 'izq' | 'centro' | 'der'; fondo: string; /** el ancho sigue al texto */ libre: boolean; inter?: number; de?: Origen; papel?: 'fecha' | 'nombre' | 'iniciales' }
/** Renglón del documento que se está reescribiendo. */
export interface Origen { texto: string; cajas: Caja[]; ancho: number; /** ancho real entre el de nuestra letra */ f: number; fondo: string; foto: boolean }
export interface PImagen extends Comun { t: 'imagen'; url: string; razon: number; papel?: 'firma' | 'iniciales' }
export interface PForma extends Comun { t: 'forma'; forma: Forma; borde: string; relleno: string; grosor: number; /** línea y flecha: de aquí a allí */ p?: [number, number, number, number] }
export interface PTrazo extends Comun { t: 'trazo'; puntos: number[][]; caja0: Caja; color: string; grosor: number; resalta?: boolean; hora?: number }
export interface PResalte extends Comun { t: 'resalte'; cajas: Caja[]; color: string; modo: 'fondo' | 'subrayado' | 'tachado' }
export interface PQuita extends Comun { t: 'quita'; fondo: string }
export type Pieza = PTexto | PImagen | PForma | PTrazo | PResalte | PQuita;
export const INTER = 1.2, aire = (p: PTexto) => (p.fondo ? p.letra.tam * 0.28 : 0);
/** Renglones y tamaño de un texto tal como quedará. */
export function mideTexto(p: PTexto): { ls: string[]; w: number; h: number; anchos?: (number | undefined)[] } {
  const a = aire(p), ls = p.libre ? p.texto.replace(/\r/g, '').split('\n') : renglones(p.texto, p.letra, Math.max(4, p.w - 2 * a)), lh = p.letra.tam * (p.inter ?? INTER), ns = ls.map((l) => mide(l, p.letra)), d = p.de, anchos = d && p.libre && ls.length === 1 && ls[0].trim().includes(' ') ? ns.map((n) => { const x = n * d.f; return Math.abs(x - d.ancho) < d.ancho * 0.05 || (d.f > 1.05 && n < d.ancho && n > d.ancho * 0.72) ? d.ancho : x; /* un renglón justificado sigue llegando al margen */ }) : undefined; return { ls, w: p.libre ? Math.max(2, ...(anchos as number[] | undefined ?? ns)) + 2 * a : p.w, h: ls.length * lh + 2 * a, anchos };
}
export const cajaDe = (p: Pieza): Caja & { giro?: number } => { if (p.t !== 'texto') return p; const m = mideTexto(p); return { x: p.x, y: p.y, w: m.w, h: m.h, giro: p.giro }; };
/** Cambia el texto o la letra sin que se mueva el lado que manda. */
export function conTexto(p: PTexto, c: Partial<PTexto>): PTexto { const a = mideTexto(p), n = { ...p, ...c }, b = mideTexto(n), d = b.w - a.w; if (n.libre && n.alinea !== 'izq') n.x -= n.alinea === 'centro' ? d / 2 : d; if (c.letra && c.letra.tam !== p.letra.tam) n.y -= (b.h - a.h) / (2 * a.ls.length); return { ...n, w: b.w, h: b.h }; }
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
      if (p.de) { if (p.de.texto === p.texto && !p.papel && sinCambios(p)) continue; if (p.de.foto) { const q = p.de.cajas.reduce((a, b) => ({ x: Math.min(a.x, b.x), y: Math.min(a.y, b.y), w: 0, h: 0 })), X = Math.max(...p.de.cajas.map((k) => k.x + k.w)), Y = Math.max(...p.de.cajas.map((k) => k.y + k.h)), z = { x: q.x - 1, y: q.y - 1, w: X - q.x + 2, h: Y - q.y + 2 }; o.push({ ...c, ...z, giro: undefined, t: 'tapa', cajas: [z] }); parches.push({ ...c, ...z, giro: undefined, opacidad: 1, t: 'forma', forma: 'rect', relleno: p.de.fondo, borde: null, grosor: 0 }); } else o.push({ ...c, t: 'tapa', letras: true, cajas: p.de.cajas.map((k) => ({ x: k.x + k.w * 0.3, y: k.y + k.h * 0.3, w: Math.max(0.05, k.w * 0.4), h: Math.max(0.05, k.h * 0.4) })) }); }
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
