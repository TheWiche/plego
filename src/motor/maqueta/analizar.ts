// Convierte palabras sueltas en párrafos, listas, tablas, columnas y figuras.
import type { PDFDocumentProxy } from 'pdfjs-dist';
import { leerPagina, recorte, type PaginaLeida, type Palabra, type Tipo } from './leer';
import { respira } from '../../nucleo/util';

export interface Caja { x0: number; y0: number; x1: number; y1: number }
export interface Tramo { t: string; tipo: Tipo; tam: number; color: string; url?: string; sub?: boolean; tach?: boolean; pos?: 'sup' | 'inf'; fondo?: string; tab?: boolean }
export interface Seg extends Caja { base: number; tam: number; ps: Palabra[] }
export interface Linea extends Caja { base: number; tam: number; segs: Seg[] }
export interface Lista { tipo: 'punto' | 'num'; marca: string; nivel: number; x: number; xt: number; n: number; fmt: string; pre: string; suf: string; grupo: number; estilo?: Tramo }
export interface Parrafo extends Caja { clase: 'parrafo'; lineas: Linea[]; tramos: Tramo[]; alin: 'izq' | 'der' | 'centro' | 'just'; tam: number; paso: number; nivel?: number; lista?: Lista; tabs?: { x: number; der: boolean; guia?: string }[]; col: [number, number]; xr: number; sigue?: boolean; et?: string }
export interface Borde { color: string; grosor: number }
export interface Celda extends Caja { f: number; c: number; rs: number; cs: number; fondo?: string; bordes: (Borde | null)[]; bloques: Bloque[]; vert: 'top' | 'center' | 'bottom' }
export interface Tabla extends Caja { clase: 'tabla'; xs: number[]; ys: number[]; celdas: Celda[]; tipo: 'reglada' | 'texto' | 'lado' }
export interface Figura extends Caja { clase: 'figura'; z: number; lienzo: () => Promise<HTMLCanvasElement | null>; foto: boolean }
export interface Filete extends Caja { clase: 'filete'; color: string; grosor: number }
export type Bloque = Parrafo | Tabla | Figura | Filete;
export interface Fondo extends Caja { z: number; color?: string; borde?: Borde; redondo?: boolean; lienzo?: () => Promise<HTMLCanvasElement | null>; linea?: 'h' | 'v' }
export interface Franja extends Caja { columnas: { x0: number; x1: number; bloques: Bloque[] }[] }
export interface PaginaMaqueta { n: number; ancho: number; alto: number; franjas: Franja[]; cabecera: Bloque[]; pie: Bloque[]; fondos: Fondo[]; girados: Palabra[]; leida: PaginaLeida }
export interface Maqueta { paginas: PaginaMaqueta[]; cuerpo: number; fuente: string; margen: [number, number]; desfase: number; idioma: 'es' | 'en' }

const caja = (xs: Caja[]): Caja => ({ x0: Math.min(...xs.map((a) => a.x0)), y0: Math.min(...xs.map((a) => a.y0)), x1: Math.max(...xs.map((a) => a.x1)), y1: Math.max(...xs.map((a) => a.y1)) });
const centroEn = (p: Caja, c: Caja, m = 1) => { const x = (p.x0 + p.x1) / 2, y = (p.y0 + p.y1) / 2; return x > c.x0 - m && x < c.x1 + m && y > c.y0 - m && y < c.y1 + m; };
const mediana = (xs: number[]) => { const o = [...xs].sort((a, b) => a - b); return o.length ? o[o.length >> 1] : 0; };
const racimos = (xs: number[], tol: number) => { const o = [...xs].sort((a, b) => a - b), g: number[][] = []; for (const x of o) if (g.length && x - g.at(-1)!.at(-1)! <= tol) g.at(-1)!.push(x); else g.push([x]); return g.map((q) => q.reduce((a, b) => a + b, 0) / q.length); };
export const textoDe = (ps: Palabra[]) => ps.map((p, i) => (i && p.esp ? ' ' : '') + p.t).join('');
export const textoParrafo = (p: Parrafo) => p.tramos.map((t) => (t.tab ? '\t' : t.t)).join('');

const VINETA = /^[•●▪■◦○‣⁃∙·➢➔❖✓✔☐☒►▸‐–—\-*o§]$/, NUMERO = /^(\()?((\d{1,3})|([a-zA-Z])|([ivxlc]{1,5}|[IVXLC]{1,5}))([.)]|\.\))$/;
const VALE_VINETA = /^[•●▪■◦○‣⁃∙·➢➔❖✓✔►▸]$/;

// ── Palabras → segmentos de línea ────────────────────────────────────────────
interface Raya { p: number; a: number; b: number; color: string; grosor: number; virt: boolean; usada?: boolean }
function exponentes(ps: Palabra[]) {
  const o = [...ps].sort((a, b) => a.x0 - b.x0);
  for (const p of o) for (const q of o) {
    if (p === q || q.tam * 0.8 < p.tam || q.pos) continue; const dy = q.base - p.base, dx = p.x0 - q.x1, dz = q.x0 - p.x1;
    if (Math.abs(dy) < q.tam * 0.1 || dy > q.tam * 0.62 || dy < -q.tam * 0.34 || !((dx > -q.tam * 0.25 && dx < q.tam * 0.3) || (dz > -q.tam * 0.1 && dz < q.tam * 0.12))) continue;
    p.pos = dy > 0 ? 'sup' : 'inf'; p.base = q.base; p.y0 = Math.min(p.y0, q.y0); break;
  }
}
const seg = (ps: Palabra[]): Seg => { const c = caja(ps), norm = ps.filter((p) => !p.pos), t = Math.max(...(norm.length ? norm : ps).map((p) => p.tam)); return { ...c, ps, tam: t, base: mediana((norm.length ? norm : ps).map((p) => p.base)) }; };
function segmentos(ps: Palabra[], vs: Raya[]): Seg[] {
  exponentes(ps); const filas: { b: number; t: number; ps: Palabra[] }[] = [];
  for (const p of [...ps].sort((a, b) => a.base - b.base)) { let f = null; for (let i = filas.length - 1; i >= 0 && filas[i].b > p.base - 40; i--) if (Math.abs(filas[i].b - p.base) <= 0.28 * Math.min(filas[i].t, p.tam) + 0.3) { f = filas[i]; break; } if (f) { f.ps.push(p); f.t = Math.max(f.t, p.tam); } else filas.push({ b: p.base, t: p.tam, ps: [p] }); }
  const out: Seg[] = [], huecos = filas.map((f) => { const o = f.ps.sort((a, b) => a.x0 - b.x0), hs: [number, number][] = []; for (let i = 1; i < o.length; i++) { if (o[i].o !== o[i - 1].o + 1) o[i].esp = o[i].x0 - o[i - 1].x1 > 0.15 * Math.min(o[i].tam, o[i - 1].tam); if (o[i].x0 - o[i - 1].x1 > 0.75 * Math.max(o[i].tam, o[i - 1].tam)) hs.push([o[i - 1].x1, o[i].x0]); } return hs; });
  // Un hueco que se repite línea tras línea en el mismo sitio es un canal entre columnas
  const canal = (k: number, a: number, b: number, t: number) => { let si = 0, no = 0; for (let j = Math.max(0, k - 14); j <= Math.min(filas.length - 1, k + 14); j++) { const f = filas[j].ps; if (Math.abs(filas[j].b - filas[k].b) > 13 * t || f[0].x0 > a || Math.max(...f.map((p) => p.x1)) < b) continue; if (huecos[j].some(([c, d]) => Math.min(b, d) - Math.max(a, c) > 0.7 * t)) si++; else no++; } return si >= 4 && si >= (si + no) * 0.7; };
  for (let k = 0; k < filas.length; k++) {
    const o = filas[k].ps, hs: number[] = []; for (let i = 1; i < o.length; i++) if (o[i].esp) hs.push((o[i].x0 - o[i - 1].x1) / Math.max(o[i].tam, o[i - 1].tam)); const u = Math.min(2.2, Math.max(0.95, hs.length >= 4 ? 3 * mediana(hs) : 0)); let g: Palabra[] = [o[0]]; const partes: Palabra[][] = [];
    for (let i = 1; i < o.length; i++) { const a = o[i - 1], b = o[i], t = Math.max(a.tam, b.tam), y = b.base - t * 0.3, raya = b.x0 - a.x1 > -1 && vs.some((v) => v.p > a.x1 - 1.5 && v.p < b.x0 + 1.5 && v.a < y && v.b > y); if (raya || b.x0 - a.x1 > u * t || (b.x0 - a.x1 > 0.8 * t && canal(k, a.x1, b.x0, t))) { partes.push(g); g = [b]; } else g.push(b); if (raya) b.esp = true; }
    partes.push(g);
    for (let i = 0; i < partes.length; i++) { const q = partes[i], s = partes[i + 1]; if (s && q.length === 1 && (VINETA.test(q[0].t) || NUMERO.test(q[0].t)) && s[0].x0 - q[0].x1 < 4.6 * q[0].tam && !vs.some((v) => v.p > q[0].x1 && v.p < s[0].x0 && v.a < s[0].base && v.b > s[0].base - 4)) { s[0].esp = true; partes[i + 1] = [...q, ...s]; continue; } out.push(seg(q)); }
  }
  return out;
}

// ── Rayas ────────────────────────────────────────────────────────────────────
function funde(rs: Raya[]): Raya[] {
  const out: Raya[] = [];
  for (const r of rs.sort((a, b) => a.p - b.p || a.a - b.a)) { let q: Raya | undefined; for (let i = out.length - 1; i >= 0 && r.p - out[i].p < 1.7; i--) if (r.a <= out[i].b + 2.5 && r.b >= out[i].a - 2.5) { q = out[i]; break; } if (!q) { out.push({ ...r }); continue; } if (q.virt && !r.virt) { q.color = r.color; q.grosor = r.grosor; q.virt = false; q.p = r.p; } q.a = Math.min(q.a, r.a); q.b = Math.max(q.b, r.b); }
  return out;
}
const cubre = (rs: Raya[], p: number, a: number, b: number, tol = 2.6, real = false) => { let s = 0, m: Raya | null = null; for (const r of rs) { if (Math.abs(r.p - p) > tol || (real && r.virt)) continue; const k = Math.min(r.b, b) - Math.max(r.a, a); if (k > 0) { s += k; if (!m || k > 0) m = m && !m.virt ? m : r; } } return s >= (b - a) * 0.55 ? m : null; };

// ── Canales verticales de un conjunto de segmentos ───────────────────────────
function canales(ss: Caja[], filas: number, min: number): [number, number][] {
  if (ss.length < 2) return []; const xs = [...new Set(ss.flatMap((s) => [s.x0, s.x1]))].sort((a, b) => a - b), tol = filas < 4 ? 0 : Math.max(1, Math.floor(filas * 0.12)), out: [number, number][] = [];
  for (let i = 1; i < xs.length; i++) { const a = xs[i - 1], b = xs[i], m = (a + b) / 2, n = ss.filter((s) => s.x0 < m && s.x1 > m).length; if (n > tol) continue; if (out.length && Math.abs(out.at(-1)![1] - a) < 0.01) out.at(-1)![1] = b; else out.push([a, b]); }
  return out.filter(([a, b]) => b - a >= min && ss.filter((s) => s.x1 <= a + 0.1).length >= Math.min(2, filas) && ss.filter((s) => s.x0 >= b - 0.1).length >= Math.min(2, filas));
}
const libre = (cs: Caja[], min: number) => { const o = [...cs].sort((a, b) => a.x0 - b.x0), out: [number, number][] = []; let fin = -Infinity; for (const c of o) { if (fin > -Infinity && c.x0 - fin >= min) out.push([fin, c.x0]); fin = Math.max(fin, c.x1); } return out; };
/** Dónde cortar un canal: si algún texto lo cruza, justo por el hueco entre sus palabras. */
function corteCanal(u: number, v: number, ss: Seg[]): number {
  let a = u, b = v; for (const s of ss) { if (s.x0 > v - 1 || s.x1 < u + 1) continue; let m: [number, number] | null = null, k = -0.5; s.ps.forEach((w, i) => { if (!i || !w.esp) return; const p = s.ps[i - 1].x1, q = w.x0, o = Math.min(q, b) - Math.max(p, a); if (o > k) { k = o; m = [p, q]; } }); const li = Math.min(s.x0, b) - a, ld = b - Math.max(s.x1, a), t = m ? k * 2 + 3 : -3; if (li > t && li >= ld) m = [a, Math.max(s.x0, a + 0.4)]; else if (ld > t) m = [Math.min(s.x1, b - 0.4), b]; if (m) { a = Math.max(a, m[0]); b = Math.min(b, m[1]); } }
  if (b > a && b - a < v - u - 1) return (a + b) / 2; const der = ss.filter((s) => s.x0 >= v - 0.1); return der.length && mediana(der.map((s) => s.x0)) - v < 3 ? v - Math.min(5, (v - u) / 2) : (u + v) / 2;
}
/** Separa los textos que pisan dos columnas cuando sus mitades cuadran con cada una (cabeceras apretadas). */
function parteSegs(ss: Seg[], xs: number[]): Seg[] {
  const colDe = (s: Caja) => { const m = (s.x0 + s.x1) / 2; for (let j = 0; j + 1 < xs.length; j++) if (m < xs[j + 1]) return j; return xs.length - 2; }, lim = xs.slice(0, -1).map((x, j) => { const c = ss.filter((s) => s.x0 > x - 3 && s.x1 < xs[j + 1] + 3); return c.length ? { a: mediana(c.map((s) => s.x0)), b: mediana(c.map((s) => s.x1)), m: mediana(c.map((s) => (s.x0 + s.x1) / 2)) } : null; });
  const cuadra = (s: Caja) => { const j = colDe(s), l = lim[j]; return (s.x0 - xs[j] > -1.7 && s.x0 - xs[j] < 6) || !!l && (Math.abs(s.x0 - l.a) < 3 || Math.abs(s.x1 - l.b) < 3 || Math.abs((s.x0 + s.x1) / 2 - l.m) < 3); };
  const una = (s: Seg): Seg[] => { for (const x of xs.slice(1, -1)) { if (s.x0 > x - 1 || s.x1 < x + 1) continue; let k = -1, d = 9; s.ps.forEach((b, i) => { if (!i || !b.esp) return; const a = s.ps[i - 1], q = x < a.x1 ? a.x1 - x : x > b.x0 ? x - b.x0 : 0; if (q < d) { d = q; k = i; } }); if (k < 0) continue; const a = seg(s.ps.slice(0, k)), b = seg(s.ps.slice(k)); if (colDe(a) < colDe(b) && (cuadra(a) || cuadra(b))) return [...una(a), ...una(b)]; } return [s]; };
  return ss.flatMap(una);
}
function filasBase(ss: Seg[]) { const out: Seg[][] = []; for (const s of [...ss].sort((a, b) => a.base - b.base)) { const u = out.at(-1); if (u && s.base - u[0].base < 0.42 * Math.min(s.tam, u[0].tam)) u.push(s); else out.push([s]); } return out; }
const palabrasSeg = (s: Seg) => s.ps.filter((p, i) => !i || p.esp).length;

class Pagina {
  tablas: Tabla[] = []; figuras: Figura[] = []; fondos: Fondo[] = []; filetes: Filete[] = []; marcos: Caja[] = []; segs: Seg[] = []; hs: Raya[] = []; vs: Raya[] = []; cuerpo = 10; mono = false;
  constructor(public p: PaginaLeida) {}
  dibujos() {
    const { p } = this, W = p.ancho, H = p.alto, area = W * H, ps = p.palabras.filter((q) => !q.giro); this.cuerpo = mediana(ps.map((q) => q.tam)) || 10; this.mono = ps.filter((q) => q.tipo.mono).length > ps.length * 0.6;
    // Casillas y viñetas dibujadas pasan a ser caracteres
    const plantilla: Tipo = ps[0]?.tipo ?? { nombre: 'Arial', familia: 'Arial', negrita: false, cursiva: false, mono: false, serif: false };
    for (const c of p.casillas) { const pegadas = p.casillas.filter((d) => d !== c && Math.abs(d.y0 - c.y0) < 1.5 && (Math.abs(d.x0 - c.x1) < 1.6 || Math.abs(c.x0 - d.x1) < 1.6)).length; if (pegadas) { for (const [a, b, v] of [[c.x0, c.x1, c.y0], [c.x0, c.x1, c.y1]]) p.reglas.push({ h: true, x0: a, x1: b, y0: v, y1: v, color: '#808080', grosor: 0.75 }); for (const [a, b, u] of [[c.y0, c.y1, c.x0], [c.y0, c.y1, c.x1]]) p.reglas.push({ h: false, x0: u, x1: u, y0: a, y1: b, color: '#808080', grosor: 0.75 }); continue; } const marca = ps.find((q) => centroEn(q, c) && q.t.length < 3); if (marca) { marca.t = '☒'; continue; } const vec = ps.filter((q) => q.x0 > c.x0 && q.x0 - c.x1 < 30 && q.y0 < c.y1 && q.y1 > c.y0)[0], tam = vec?.tam ?? (c.y1 - c.y0), base = vec?.base ?? c.y1; const cruz = p.trazados.some((t) => !t.simple && centroEn(t, c) && t.x1 - t.x0 < c.x1 - c.x0 + 2); ps.push({ t: cruz ? '☒' : '☐', x0: c.x0, x1: c.x1, y0: base - tam * 0.76, y1: base + tam * 0.23, base, tam, tipo: { ...plantilla, negrita: false, cursiva: false }, color: vec?.color ?? '#000000', giro: 0, esp: true, o: -9 }); if (vec) vec.esp = true; }
    for (const c of p.puntos) { const m = (c.y0 + c.y1) / 2, vec = ps.filter((q) => q.x0 - c.x1 > 0.5 && q.x0 - c.x1 < 32 && m > q.y0 && m < q.base + 1).sort((a, b) => a.x0 - b.x0)[0], izq = ps.some((q) => q.x1 <= c.x0 + 1 && c.x0 - q.x1 < 40 && m > q.y0 && m < q.y1); if (vec && !izq) { ps.push({ t: c.hueco ? '○' : '•', x0: c.x0, x1: c.x1, y0: vec.y0, y1: vec.y1, base: vec.base, tam: vec.tam, tipo: { ...vec.tipo, negrita: false, cursiva: false }, color: c.color, giro: 0, esp: true, o: -9 }); vec.esp = true; p.rellenos = p.rellenos.filter((r) => !(Math.abs(r.x0 - c.x0) < 1 && Math.abs(r.y0 - c.y0) < 1 && r.x1 - r.x0 < 8)); } }
    p.palabras = [...ps, ...p.palabras.filter((q) => q.giro)];
    // Fondos de página, resaltados y rayas de los rellenos
    p.rellenos = p.rellenos.filter((r) => { const a = (r.x1 - r.x0) * (r.y1 - r.y0), blanco = r.color === '#ffffff'; if (blanco && !r.borde && !p.rellenos.some((q) => q !== r && q.z < r.z && q.color !== '#ffffff' && q.x0 <= r.x0 + 1 && q.x1 >= r.x1 - 1 && q.y0 <= r.y0 + 1 && q.y1 >= r.y1 - 1)) return false; if (a > area * 0.8 || (r.x1 - r.x0 > W * 0.97 && r.x0 < 4)) { this.fondos.push({ ...r, borde: r.borde }); return false; } return true; });
    p.rellenos = p.rellenos.filter((r) => { if (r.borde || r.redondo) return true; const d = ps.filter((q) => centroEn(q, r, 0)); if (!d.length) return true; const c = caja(d), t = d[0].tam; if (r.y1 - r.y0 < t * 1.75 && c.x0 - r.x0 < t * 0.32 && r.x1 - c.x1 < t * 0.36 && Math.max(...d.map((q) => q.base)) - Math.min(...d.map((q) => q.base)) < 1 && ps.some((q) => !d.includes(q) && Math.abs(q.base - d[0].base) < 1 && Math.min(Math.abs(q.x1 - c.x0), Math.abs(q.x0 - c.x1)) < t)) { for (const q of d) q.fondo = r.color; return false; } return true; });
    const hs: Raya[] = [], vs: Raya[] = [];
    for (const r of p.reglas) { if (r.usada) continue; if (r.h) hs.push({ p: (r.y0 + r.y1) / 2, a: r.x0, b: r.x1, color: r.color, grosor: r.grosor, virt: false }); else vs.push({ p: (r.x0 + r.x1) / 2, a: r.y0, b: r.y1, color: r.color, grosor: r.grosor, virt: false }); }
    for (const r of p.rellenos) { if (r.redondo || r.x1 - r.x0 < 8 || r.y1 - r.y0 < 6) continue; const b = r.borde, c = { color: b?.color ?? r.color, grosor: b?.grosor ?? 0, virt: !b }; hs.push({ p: r.y0, a: r.x0, b: r.x1, ...c }, { p: r.y1, a: r.x0, b: r.x1, ...c }); vs.push({ p: r.x0, a: r.y0, b: r.y1, ...c }, { p: r.x1, a: r.y0, b: r.y1, ...c }); }
    this.hs = funde(hs); this.vs = funde(vs); this.segs = segmentos(ps, this.vs.filter((v) => v.b - v.a > 5));
    this.renglonesDeFormulario(); const pend = this.reglados(); this.graficos(pend); this.sueltas();
  }
  /** Líneas para rellenar a mano junto a una etiqueta: se escriben como guiones bajos. */
  renglonesDeFormulario() {
    for (const h of this.hs) { if (h.virt || h.b - h.a < 18 || h.grosor > 1.6 || this.vs.some((v) => Math.min(Math.abs(v.p - h.a), Math.abs(v.p - h.b)) < 2 && v.a < h.p + 2 && v.b > h.p - 2)) continue; const s = this.segs.filter((q) => h.p > q.base - q.tam * 0.25 && h.p < q.base + q.tam * 0.4 && q.x1 < h.a + 2 && h.a - q.x1 < (/[:.)]$/.test(q.ps.at(-1)!.t) ? 3 : 0.9) * q.tam).sort((a, b) => b.x1 - a.x1)[0]; if (!s) continue; const encima = this.segs.some((q) => q !== s && q.x0 > h.a - 2 && q.x1 < h.b + 2 && Math.abs(q.base - s.base) < 4); if (encima) continue; const u = s.ps.at(-1)!, lejos = h.a - s.x1 > s.tam, raya: Palabra = { ...u, t: '_'.repeat(Math.max(3, Math.round((h.b - h.a) / (u.tam * (u.tipo.serif ? 0.5 : 0.556))))), x0: h.a, x1: h.b, esp: true, sub: false, url: undefined, tipo: { ...u.tipo, negrita: false }, o: -9 }; if (lejos) this.segs.push(seg([raya])); else { s.ps.push(raya); s.x1 = h.b; } h.usada = true; }
    this.hs = this.hs.filter((h) => !h.usada);
  }
  /** Tablas con rayas o fondos; devuelve las rayas que no forman ninguna. */
  reglados(): { hs: Raya[]; vs: Raya[] } {
    const { hs, vs, p } = this, n = hs.length, pa = Array.from({ length: n + vs.length }, (_, i) => i), raiz = (i: number): number => (pa[i] === i ? i : (pa[i] = raiz(pa[i])));
    vs.forEach((v, j) => hs.forEach((h, i) => { if (v.p >= h.a - 3 && v.p <= h.b + 3 && h.p >= v.a - 3 && h.p <= v.b + 3) pa[raiz(n + j)] = raiz(i); }));
    const g = new Map<number, { hs: Raya[]; vs: Raya[] }>(); pa.forEach((_, i) => { const r = raiz(i), q = g.get(r) ?? { hs: [], vs: [] }; (i < n ? q.hs : q.vs).push(i < n ? hs[i] : vs[i - n]); g.set(r, q); });
    const quedan = { hs: [] as Raya[], vs: [] as Raya[] }, sueltasH: Raya[] = [], zonas: { c: Caja; hs: Raya[]; vs: Raya[] }[] = [];
    for (const q of g.values()) { if (!q.vs.length) { sueltasH.push(...q.hs); continue; } if (!q.hs.length) { quedan.vs.push(...q.vs); continue; } zonas.push({ hs: q.hs, vs: q.vs, c: { x0: Math.min(...q.hs.map((h) => h.a), ...q.vs.map((v) => v.p)), x1: Math.max(...q.hs.map((h) => h.b), ...q.vs.map((v) => v.p)), y0: Math.min(...q.vs.map((v) => v.a), ...q.hs.map((h) => h.p)), y1: Math.max(...q.vs.map((v) => v.b), ...q.hs.map((h) => h.p)) } }); }
    // Solo rayas horizontales con la misma anchura y texto en columnas entre ellas
    const dis = sueltasH.sort((a, b) => a.p - b.p), tom = new Set<Raya>();
    for (let i = 0; i < dis.length; i++) { if (tom.has(dis[i])) continue; const gr = [dis[i]]; for (let j = i + 1; j < dis.length; j++) { const u = gr.at(-1)!, d = dis[j]; if (tom.has(d) || Math.min(u.b, d.b) - Math.max(u.a, d.a) < Math.min(u.b - u.a, d.b - d.a) * 0.9 || Math.abs(d.a - gr[0].a) > 9 && Math.abs(d.b - gr[0].b) > 9) continue; const en = this.segs.filter((s) => s.base > u.p && s.base < d.p + 1 && s.x0 > gr[0].a - 6 && s.x1 < gr[0].b + 6); if (!en.length) { if (d.p - u.p < 4) { gr.push(d); continue; } break; } const f = filasBase(en); if (f.filter((x) => x.length > 1).length < f.length * 0.5) break; gr.push(d); }
      if (gr.length > 1) { const c = { x0: Math.min(...gr.map((q) => q.a)), x1: Math.max(...gr.map((q) => q.b)), y0: gr[0].p, y1: gr.at(-1)!.p }; gr.forEach((q) => tom.add(q)); zonas.push({ hs: gr, vs: [], c }); } }
    quedan.hs.push(...dis.filter((d) => !tom.has(d)));
    zonas.sort((a, b) => (a.c.x1 - a.c.x0) * (a.c.y1 - a.c.y0) - (b.c.x1 - b.c.x0) * (b.c.y1 - b.c.y0));
    for (const z of zonas) { const t = this.reglada(z); if (t) { for (const r of p.rellenos) if (centroEn(r, t, 1) && r.x1 - r.x0 <= t.x1 - t.x0 + 4) r.usado = true; const dentro = this.tablas.filter((q) => centroEn(q, t)); this.tablas = [...this.tablas.filter((q) => !dentro.includes(q)), t]; } else { quedan.hs.push(...z.hs.filter((h) => !h.usada)); quedan.vs.push(...z.vs.filter((v) => !v.usada)); } }
    return quedan;
  }
  reglada({ c, hs, vs }: { c: Caja; hs: Raya[]; vs: Raya[] }): Tabla | null {
    const { p } = this, area = p.ancho * p.alto, a = (c.x1 - c.x0) * (c.y1 - c.y0), orig = this.segs.filter((s) => centroEn(s, c)); let en = orig; if (c.x1 - c.x0 < 14 || c.y1 - c.y0 < 7) return null;
    const lados = hs.length === 2 && vs.length === 2 && [...hs, ...vs].every((r) => !r.virt); if (!en.length) { if (lados && a < area * 0.9) { this.fondos.push({ ...c, z: 1, borde: { color: hs[0].color, grosor: hs[0].grosor } }); for (const r of [...hs, ...vs]) r.usada = true; } return null; }
    if (a < area * 0.7 && c.x1 - c.x0 > 60 && c.y1 - c.y0 > 50) { const d = p.trazados.filter((t) => t.x0 > c.x0 + 2 && t.x1 < c.x1 - 2 && t.y0 > c.y0 + 2 && t.y1 < c.y1 - 2 && Math.max(t.x1 - t.x0, t.y1 - t.y0) > 4 && t.relleno !== '#ffffff'), pal = en.reduce((s, q) => s + palabrasSeg(q), 0); if (d.length >= 4 && pal / en.length < 3 && !en.some((q) => palabrasSeg(q) > 9) && en.length < 80 && !this.tablas.some((t) => centroEn(t, c) && t.celdas.length > 6) && !(vs.length > 2 && hs.length > 2 && en.length > (racimos(vs.map((v) => v.p), 3).length - 1) * (racimos(hs.map((v) => v.p), 3).length - 1) * 0.4)) { this.marcos.push(c); for (const r of [...hs, ...vs]) r.usada = true; return null; } }
    let xs = racimos(vs.map((v) => v.p), 3.2), ys = racimos(hs.map((h) => h.p), 3); if (!xs.length || xs[0] - c.x0 > 5) xs = [c.x0, ...xs]; if (c.x1 - xs.at(-1)! > 5) xs.push(c.x1); if (!ys.length || ys[0] - c.y0 > 5) ys = [c.y0, ...ys]; if (c.y1 - ys.at(-1)! > 5) ys.push(c.y1); if (xs.length < 2 || ys.length < 2) return null;
    if (xs.length === 2 && ys.length === 2 && (a > area * 0.45 || c.x1 - c.x0 > p.ancho * 0.97)) return null;
    const poda = (q: number[], rs: Raya[], alto: number) => { for (let i = 1; i < q.length - 1; i++) { const real = (v: number) => rs.some((r) => !r.virt && Math.abs(r.p - v) < 2.6); if (!real(q[i]) && ((q[i] - q[i - 1] < alto && real(q[i - 1])) || (q[i + 1] - q[i] < alto && real(q[i + 1])))) q.splice(i--, 1); } }; poda(ys, hs, this.cuerpo * 0.75); poda(xs, vs, this.cuerpo * 0.75);
    const H = [...hs], V = [...vs], conX = xs.length > 2 || ys.length > 2 || vs.length === 0;
    // Columnas que solo marca el texto
    if (conX) { const nx = [...xs]; for (let j = 0; j + 1 < xs.length; j++) { const col = en.filter((s) => s.x0 > xs[j] - 3 && s.x1 < xs[j + 1] + 3 && (s.x0 + s.x1) / 2 > xs[j] && (s.x0 + s.x1) / 2 < xs[j + 1]), f = filasBase(col), dobles = f.filter((q) => q.length > 1).length; if (f.length < 2 && vs.length || dobles < Math.max(xs.length > 2 ? 2 : 1, f.length * 0.5)) continue; for (const [u, v] of canales(col, f.length, this.cuerpo * 0.7)) { const k = corteCanal(u, v, col); nx.push(k); for (let i = 0; i + 1 < ys.length; i++) if (!col.some((s) => s.base > ys[i] && s.base < ys[i + 1] + 1 && s.x0 < k - 1.6 && s.x1 > k + 1.6)) V.push({ p: k, a: ys[i], b: ys[i + 1], color: '', grosor: 0, virt: true }); } } xs = nx.sort((x, y) => x - y); }
    if (vs.length === 0 && xs.length < 3) return null; if (conX && V.length > vs.length) { en = parteSegs(en, xs); for (let j = 1; j + 1 < xs.length; j++) for (let i = 0; i + 1 < ys.length; i++) if (!cubre(V, xs[j], ys[i], ys[i + 1]) && !cubre(vs, xs[j], c.y0, c.y1) && !en.some((s) => s.base > ys[i] && s.base < ys[i + 1] + 1 && s.x0 < xs[j] - 1.6 && s.x1 > xs[j] + 1.6)) V.push({ p: xs[j], a: ys[i], b: ys[i + 1], color: '', grosor: 0, virt: true }); }
    // Filas que solo marca el texto
    if (xs.length > 2) { const ny = [...ys]; for (let i = 0; i + 1 < ys.length; i++) { const tope = (s: Seg, k: number) => { if (k === 0 || k === ys.length - 1) return true; const m = (s.x0 + s.x1) / 2, j = Math.max(0, xs.findIndex((x) => x > m) - 1); return !!cubre(hs, ys[k], xs[j], xs[Math.min(j + 1, xs.length - 1)]); }, fila = en.filter((s) => s.base > ys[i] && s.base <= ys[i + 1] + 1 && tope(s, i) && tope(s, i + 1)), cortes = this.filasTexto(fila, xs, ys.length > 4 ? 4 : 2); for (const y of cortes) { ny.push(y); H.push({ p: y, a: c.x0, b: c.x1, color: '', grosor: 0, virt: true }); } } ys = ny.sort((x, y) => x - y); }
    const t = this.arma(xs, ys, H, V, en, 'reglada'), llenas = t.celdas.filter((q) => q.bloques.length).length, hay = t.celdas.length;
    const lleno = (f: (c: Celda) => boolean) => { const q = t.celdas.filter(f); return q.length > 1 && q.filter((c) => c.bloques.length).length >= q.length * 0.6; }; if (hay > 1 && ((llenas < Math.max(2, hay * 0.2) && !(xs.length > 2 && lleno((c) => c.f === 0)) && !(ys.length > 2 && lleno((c) => c.c === 0))) || (xs.length > 40 && ys.length > 40))) return null;
    if (hay === 1 && a > area * 0.45) return null; const ks = new Set(orig); this.segs = this.segs.filter((s) => !ks.has(s)); return t;
  }
  /** Devuelve los cortes horizontales entre filas de texto alineadas dentro de una misma franja. */
  filasTexto(ss: Seg[], xs: number[], min: number): number[] {
    const col = (s: Caja) => { const m = Math.abs(s.x1 - s.x0) < 3 ? s.x0 : (s.x0 + s.x1) / 2; for (let j = 0; j + 1 < xs.length; j++) if (m < xs[j + 1]) return j; return xs.length - 2; }, f = filasBase(ss); if (f.length < min) return []; const multi = f.filter((q) => new Set(q.filter((s) => q.some((t) => t !== s && col(t) !== col(s) && Math.abs(t.base - s.base) < 1.3)).map(col)).size > 1).length; if (multi < 2 || multi < f.length * 0.5) return [];
    const cols = new Map<number, Seg[]>(); for (const s of ss) { const c = col(s); cols.set(c, [...(cols.get(c) ?? []), s]); } const varias = [...cols.values()].filter((q) => q.length > 1); if (varias.length > 1 && varias.every((q) => q.length > 2 && q.reduce((a, s) => a + palabrasSeg(s), 0) / q.length > 3.6)) return [];
    const der = new Map([...cols].map(([c, q]) => [c, Math.max(...q.map((s) => s.x1))])), saltos = f.slice(1).map((q, i) => q[0].base - f[i][0].base), sm = mediana(saltos), cortes: number[] = [];
    for (let i = 1; i < f.length; i++) { const cs = new Set(f[i].map(col)), sola = cs.size === 1, c = [...cs][0], prev = f[i - 1].find((s) => col(s) === c); let sigue = false; if (sola && prev) { const s = f[i][0], salto = s.base - prev.base; sigue = salto < 1.45 * s.tam && (salto < sm * 0.86 || der.get(c)! - prev.x1 < s.ps[0].x1 - s.ps[0].x0 + s.tam * 0.6); } else if (sola && c > 0 && f[i][0].base - f[i - 1][0].base < 1.4 * f[i][0].tam && multi > f.length * 0.5) sigue = f[i][0].base - f[i - 1][0].base < sm * 0.9; if (!sigue) cortes.push((Math.max(...f[i - 1].map((s) => s.y1)) + Math.min(...f[i].map((s) => s.y0))) / 2); }
    return cortes;
  }
  arma(xs: number[], ys: number[], H: Raya[], V: Raya[], en: Seg[], tipo: Tabla['tipo']): Tabla {
    const nx = xs.length - 1, ny = ys.length - 1, hecho = Array.from({ length: ny }, () => new Array(nx).fill(false)), celdas: Celda[] = [], { p } = this, tab = this.tablas, fig = this.figuras;
    const sv = (i: number, j: number) => cubre(V, xs[j], ys[i], ys[i + 1]), sh = (j: number, i: number) => cubre(H, ys[i], xs[j], xs[j + 1]);
    for (let i = 0; i < ny; i++) for (let j = 0; j < nx; j++) {
      if (hecho[i][j]) continue; let cs = 1, rs = 1; while (j + cs < nx && !hecho[i][j + cs] && !sv(i, j + cs)) cs++; fuera: while (i + rs < ny) { for (let k = 0; k < cs; k++) if (sh(j + k, i + rs) || hecho[i + rs][j + k] || (k && sv(i + rs, j + k))) break fuera; rs++; }
      for (let a = 0; a < rs; a++) for (let b = 0; b < cs; b++) hecho[i + a][j + b] = true;
      const c: Caja = { x0: xs[j], x1: xs[j + cs], y0: ys[i], y1: ys[i + rs] }, br = (r: Raya | null): Borde | null => (r && !r.virt && r.grosor > 0 ? { color: r.color, grosor: Math.min(6, r.grosor) } : null);
      const ss = en.filter((s) => { const m = (s.x0 + s.x1) / 2; return m >= c.x0 && m < c.x1 && s.base > c.y0 && s.base <= c.y1 + 1.5; }), its: Item[] = [...ss, ...tab.filter((t) => centroEn(t, c) && t.x1 - t.x0 < (c.x1 - c.x0) * 1.02), ...fig.filter((f) => centroEn(f, c))];
      const fo = p.rellenos.filter((r) => r.color && !r.redondo && Math.min(r.x1, c.x1) - Math.max(r.x0, c.x0) > (c.x1 - c.x0) * 0.7 && Math.min(r.y1, c.y1) - Math.max(r.y0, c.y0) > (c.y1 - c.y0) * 0.6).sort((a, b) => b.z - a.z)[0];
      const bloques = its.length ? this.region(its, c.x0, c.x1, 1).flatMap((q) => q.columnas.flatMap((k) => k.bloques)) : []; let vert: Celda['vert'] = 'top'; if (bloques.length) { const t = caja(bloques), a = t.y0 - c.y0, b = c.y1 - t.y1; vert = a + b < 5 || a <= Math.min(7, b) ? (Math.abs(a - b) < 3.5 && a + b > 4 ? 'center' : 'top') : Math.abs(a - b) < Math.max(3.5, (a + b) * 0.2) ? 'center' : b < a * 0.6 ? 'bottom' : 'top'; }
      celdas.push({ ...c, f: i, c: j, rs, cs, fondo: fo?.color && fo.color !== '#ffffff' ? fo.color : undefined, bordes: [br(cubre(H, ys[i], c.x0, c.x1, 2.6, true)), br(cubre(V, xs[j + cs], c.y0, c.y1, 2.6, true)), br(cubre(H, ys[i + rs], c.x0, c.x1, 2.6, true)), br(cubre(V, xs[j], c.y0, c.y1, 2.6, true))], bloques, vert });
    }
    for (let j = 0; j < nx; j++) { const ps = celdas.filter((c) => c.c === j && c.cs === 1 && c.bloques.length === 1 && c.bloques[0].clase === 'parrafo').map((c) => c.bloques[0] as Parrafo).filter((q) => q.lineas.length === 1 && !q.lista && !q.tabs); const dif = (v: number[]) => Math.max(...v) - Math.min(...v); for (const g of [ps, ps.slice(1)]) { if (g.length < 2) continue; const a = dif(g.map((q) => q.x0)), b = dif(g.map((q) => q.x1)), c = dif(g.map((q) => (q.x0 + q.x1) / 2)), al = a < 1.6 && b > 2 ? 'izq' : b < 1.6 && a > 2 ? 'der' : c < 1.6 && a > 2 ? 'centro' : null; if (al) { for (const q of g) q.alin = al; if (g !== ps) { const u = ps[0], m = g[0]; if (al === 'der' && Math.abs(u.x1 - m.x1) < 3) u.alin = 'der'; } break; } } }
    return { clase: 'tabla', tipo, xs, ys, celdas, x0: xs[0], x1: xs.at(-1)!, y0: ys[0], y1: ys.at(-1)! };
  }
  /** Agrupa trazos en gráficos y une imágenes partidas en tiras. */
  graficos(pend: { hs: Raya[]; vs: Raya[] }) {
    const { p } = this, W = p.ancho, H = p.alto, en = (c: Caja) => this.tablas.some((t) => centroEn(c, t) && c.x1 - c.x0 < (t.x1 - t.x0) * 1.05);
    // Imágenes
    const ims = p.imagenes.filter((q) => q.alfa > 0.02 && !(p.escaneada && (p.capa) && (q.x1 - q.x0) * (q.y1 - q.y0) > W * H * 0.5)), gr: (typeof ims)[] = [];
    for (const im of ims) { const toca = gr.filter((g) => g.some((q) => { const w = Math.min(q.x1, im.x1) - Math.max(q.x0, im.x0), h = Math.min(q.y1, im.y1) - Math.max(q.y0, im.y0); return (w > 1 && h > 1) || (h > -1.2 && w > Math.min(q.x1 - q.x0, im.x1 - im.x0) * 0.9 && h < 2 && Math.abs(q.x0 - im.x0) < 1.5 && Math.abs(q.x1 - im.x1) < 1.5) || (w > -1.2 && w < 2 && Math.abs(q.y0 - im.y0) < 1.5 && Math.abs(q.y1 - im.y1) < 1.5); })); const n = [im, ...toca.flat()]; for (const t of toca) gr.splice(gr.indexOf(t), 1); gr.push(n); }
    for (const g of gr) { const c = caja(g), f: Figura = { ...c, clase: 'figura', z: g[0].z, foto: true, lienzo: g.length === 1 ? g[0].lienzo : () => recorte(p.proxy, c.x0, c.y0, c.x1, c.y1) }, a = (c.x1 - c.x0) * (c.y1 - c.y0), sobre = this.segs.filter((s) => centroEn(s, c)).length; if (a > W * H * 0.72 || sobre > 0) this.fondos.push({ ...c, z: f.z, lienzo: f.lienzo }); else if (c.x1 - c.x0 > 4 && c.y1 - c.y0 > 4) this.figuras.push(f); }
    for (const m of this.marcos) { const z = { x0: Math.max(0, m.x0 - 1), y0: Math.max(0, m.y0 - 1), x1: Math.min(W, m.x1 + 1), y1: Math.min(H, m.y1 + 1) }, fuera = (c: Caja) => !centroEn(c, z); this.segs = this.segs.filter(fuera); this.tablas = this.tablas.filter(fuera); this.figuras = this.figuras.filter(fuera); this.fondos = this.fondos.filter((f) => fuera(f) || (f.x1 - f.x0) > (z.x1 - z.x0) * 1.05); for (const r of p.rellenos) if (!fuera(r)) r.usado = true; pend.hs = pend.hs.filter((h) => fuera({ x0: h.a, x1: h.b, y0: h.p, y1: h.p })); pend.vs = pend.vs.filter((v) => fuera({ x0: v.p, x1: v.p, y0: v.a, y1: v.b })); this.figuras.push({ ...z, clase: 'figura', z: 1, foto: false, lienzo: () => recorte(p.proxy, z.x0, z.y0, z.x1, z.y1, true) }); }
    // Trazos
    type T = Caja & { peso: number; r?: Raya; t?: Tabla; caja?: boolean }; const pal1 = (t: Tabla): number => t.celdas.reduce((a, c) => a + c.bloques.reduce((b, q) => b + (q.clase === 'parrafo' ? textoParrafo(q).split(/\s+/).length : q.clase === 'tabla' ? pal1(q) : 0), 0), 0), cuadros = this.tablas.filter((t) => t.celdas.length <= 4 && t.x1 - t.x0 < W * 0.42 && t.y1 - t.y0 < H * 0.2 && pal1(t) <= 14), ts: T[] = p.trazados.filter((t) => !t.simple && !en(t) && !this.marcos.some((m) => centroEn(t, m)) && !(t.relleno === '#ffffff' && !t.borde) && t.x1 - t.x0 < W * 0.95 && (t.x1 - t.x0 > 1.5 || t.y1 - t.y0 > 1.5) && !p.rellenos.some((r) => r.redondo && Math.abs(r.x0 - t.x0) < 1 && Math.abs(r.y0 - t.y0) < 1 && Math.abs(r.x1 - t.x1) < 1)).map((t) => ({ ...t, peso: 2 })); for (const d of p.dificil) if ((d.x1 - d.x0) * (d.y1 - d.y0) < W * H * 0.6) ts.push({ ...d, peso: 3 }); else this.fondos.push({ ...d, z: 0, lienzo: () => recorte(p.proxy, d.x0, d.y0, d.x1, d.y1) });
    for (const r of p.rellenos) if (!r.usado && !en(r) && !(r.x1 - r.x0 > W * 0.45 && r.y1 - r.y0 > H * 0.18) && !this.segs.some((s) => centroEn(s, r) && r.x1 - r.x0 > 60 && r.y1 - r.y0 > s.tam * 1.1 && palabrasSeg(s) > 3 && !r.redondo)) ts.push({ ...r, peso: 0.6, caja: r.redondo && this.segs.some((s) => centroEn(s, r)) }); for (const h of pend.hs) if (!h.virt) ts.push({ x0: h.a, x1: h.b, y0: h.p - 0.5, y1: h.p + 0.5, peso: 0.4, r: h }); for (const v of pend.vs) if (!v.virt) ts.push({ x0: v.p - 0.5, x1: v.p + 0.5, y0: v.a, y1: v.b, peso: 0.4, r: v });
    for (const t of cuadros) ts.push({ x0: t.x0, x1: t.x1, y0: t.y0, y1: t.y1, peso: 0.9, t }); let cs: { c: Caja; ts: T[] }[] = []; for (const t of ts) { const M = 5, suelto = (a: T, b: T) => a.caja && b.x0 > a.x0 + 2 && b.x1 < a.x1 - 2 && b.y0 > a.y0 + 2 && b.y1 < a.y1 - 2, toca = cs.filter((q) => q.ts.some((u) => !suelto(t, u) && !suelto(u, t) && t.x0 < u.x1 + M && t.x1 > u.x0 - M && t.y0 < u.y1 + M && t.y1 > u.y0 - M)), l = [t, ...toca.flatMap((q) => q.ts)]; cs = cs.filter((q) => !toca.includes(q)); cs.push({ c: caja(l), ts: l }); }
    for (const q of cs) {
      const c = q.c, w = c.x1 - c.x0, h = c.y1 - c.y0, pes = q.ts.reduce((a, t) => a + t.peso, 0), curvas = q.ts.some((t) => t.peso >= 2), cu = q.ts.filter((t) => t.t); if (q.ts.every((t) => t.caja)) continue; if (cu.length && !(curvas || cu.length > 2 || q.ts.some((t) => t.r)) || (cu.length === 1 && !q.ts.some((t) => !t.t && Math.max(t.x1 - t.x0, t.y1 - t.y0) > 6 && !(t.x0 > cu[0].x0 - 1 && t.x1 < cu[0].x1 + 1 && t.y0 > cu[0].y0 - 1 && t.y1 < cu[0].y1 + 1)))) continue; if (w < 5 || h < 5 || pes < (curvas ? 2 : 2.4) || (!curvas && q.ts.length < 4)) continue;
      const dentro = this.segs.filter((s) => centroEn(s, c)), pal = dentro.reduce((a, s) => a + palabrasSeg(s), 0), prosa = dentro.filter((s) => palabrasSeg(s) > 5 && s.x1 - s.x0 > w * 0.4).length; if (prosa > 2 || pal > 90 || (w * h > W * H * 0.55 && pal > 12)) { this.fondos.push({ ...c, z: 1, lienzo: () => recorte(p.proxy, c.x0, c.y0, c.x1, c.y1) }); continue; }
      // Rótulos de ejes y leyendas pegados al gráfico
      let z: Caja = { ...c }; const mete = new Set(dentro); if (w > 60 && h > 40) for (let v = 0; v < 2; v++) for (const s of this.segs) { if (mete.has(s) || palabrasSeg(s) > 4 || s.tam > this.cuerpo * 1.05) continue; const izq = s.x1 <= z.x0 + 2 && z.x0 - s.x1 < s.tam * 1.3 && s.y1 > z.y0 - 3 && s.y0 < z.y1 + 3, der = s.x0 >= z.x1 - 2 && s.x0 - z.x1 < s.tam * 1.3 && s.y1 > z.y0 - 3 && s.y0 < z.y1 + 3, baj = s.y0 >= z.y1 - 3 && s.y0 - z.y1 < s.tam * 0.9 && s.x1 > z.x0 - 4 && s.x0 < z.x1 + 4 && this.segs.filter((k) => Math.abs(k.base - s.base) < 2 && k.x0 > z.x0 - 20 && k.x1 < z.x1 + 20).length > 1; if (izq || der || baj) mete.add(s); }
      for (const t of cu) this.tablas = this.tablas.filter((k) => k !== t.t); z = caja([z, ...mete]); this.segs = this.segs.filter((s) => !mete.has(s)); const m = 1; const f = { x0: Math.max(0, z.x0 - m), y0: Math.max(0, z.y0 - m), x1: Math.min(W, z.x1 + m), y1: Math.min(H, z.y1 + m) }; this.figuras.push({ ...f, clase: 'figura', z: 1, foto: false, lienzo: () => recorte(p.proxy, f.x0, f.y0, f.x1, f.y1, true) }); for (const t of q.ts) if (t.r) t.r.usada = true; for (const r of p.rellenos) if (centroEn(r, f)) r.usado = true; this.figuras = this.figuras.filter((g) => !(g.foto && centroEn(g, f) && g.x1 - g.x0 < w)); this.fondos = this.fondos.filter((g) => !(g.lienzo && centroEn(g, f) && g.x1 - g.x0 < w));
    }
    const cerca = (a: Caja, b: Caja, m: number) => a.x0 < b.x1 + m && a.x1 > b.x0 - m && a.y0 < b.y1 + m && a.y1 > b.y0 - m; for (let otra = true; otra; ) { otra = false; const vec = this.figuras.filter((f) => !f.foto);
      for (const f of vec) { const t = f.x1 - f.x0 > 50 || f.y1 - f.y0 > 50 ? this.tablas.find((q) => cuadros.includes(q) && cerca(f, q, 14)) : undefined, g = t ? undefined : vec.find((q) => q !== f && cerca(f, q, 7) && (q.x1 - q.x0) * (q.y1 - q.y0) + (f.x1 - f.x0) * (f.y1 - f.y0) > 900); if (!t && !g) continue; const z = caja([f, (t ?? g)!]); this.figuras = this.figuras.filter((q) => q !== f && q !== g); if (t) this.tablas = this.tablas.filter((q) => q !== t); this.segs = this.segs.filter((s) => !centroEn(s, z)); this.figuras.push({ ...z, clase: 'figura', z: 1, foto: false, lienzo: () => recorte(p.proxy, z.x0, z.y0, z.x1, z.y1, true) }); otra = true; break; } }
    for (const r of p.rellenos) if (!r.usado && !en(r)) this.fondos.push({ ...r, color: r.color || undefined, borde: r.borde }); this.hs = pend.hs.filter((h) => !h.virt && !h.usada); this.vs = pend.vs.filter((v) => !v.virt && !v.usada);
  }
  /** Filetes sueltos: los anchos separan bloques; el resto se dibuja en su sitio. */
  sueltas() { const c = this.segs.length ? caja(this.segs) : { x0: 0, x1: this.p.ancho, y0: 0, y1: this.p.alto }; for (const h of this.hs) { const f = { x0: h.a, x1: h.b, y0: h.p - h.grosor / 2, y1: h.p + h.grosor / 2, color: h.color, grosor: h.grosor }; if (h.b - h.a > (c.x1 - c.x0) * 0.4 && h.a > 8 && h.b < this.p.ancho - 8) this.filetes.push({ clase: 'filete', ...f }); else this.fondos.push({ ...f, z: 1, linea: 'h' }); } for (const v of this.vs) this.fondos.push({ x0: v.p - v.grosor / 2, x1: v.p + v.grosor / 2, y0: v.a, y1: v.b, color: v.color, z: 1, linea: 'v' }); }

  // ── Orden de lectura ───────────────────────────────────────────────────────
  region(its: Item[], x0: number, x1: number, prof: number): Franja[] {
    const L = losas(its), out: Franja[] = [], minW = this.cuerpo * 0.8; let suelto: Item[] = [];
    const cierra = () => { if (suelto.length) { out.push({ ...caja(suelto), columnas: [{ x0, x1, bloques: this.flujo(suelto, x0, x1) }] }); suelto = []; } };
    for (let i = 0; i < L.length; ) {
      const b = this.banda(L, i, minW); if (!b) { suelto.push(...L[i]); i++; continue; }
      const todos = L.slice(i, b.fin + 1).flat(), gt = libre(todos, minW); if (gt.length > b.gs.length) b.gs = gt; const xs = [Math.min(...todos.map((t) => t.x0)), ...b.gs.map(([a, c]) => (a + c) / 2), Math.max(...todos.map((t) => t.x1))], cols = b.gs.length + 1, por: Item[][] = Array.from({ length: cols }, () => []); for (const t of todos) { const m = (t.x0 + t.x1) / 2; por[Math.max(0, xs.slice(1).findIndex((v, k) => m < v || k === cols - 1))].push(t); }
      const prosa = por.map((c) => esProsa(c)), solo = por.map((c) => c.filter(esSeg)), alineadas = parecido(solo), nLin = Math.min(...solo.map((s) => filasBase(s).length));
      if (prof === 0 && nLin >= 3 && por.every((c) => Math.max(...c.map((t) => t.x1)) - Math.min(...c.map((t) => t.x0)) > 95) && (prosa.every(Boolean) || (prosa.filter(Boolean).length >= Math.ceil(cols / 2) && alineadas < 0.45 && nLin >= 5))) { cierra(); const lim = b.gs; out.push({ ...caja(todos), columnas: por.map((c, k) => { const a = k ? lim[k - 1][1] : Math.min(x0, xs[0]), z = k < cols - 1 ? lim[k][0] : Math.max(x1, xs.at(-1)!), kx1 = Math.max(...c.map((t) => t.x1)), kx0 = Math.min(...c.map((t) => t.x0)); return { x0: k ? kx0 : Math.min(a, kx0), x1: k < cols - 1 ? kx1 : Math.max(kx1, Math.min(z, kx0 + Math.max(...por.map((q) => Math.max(...q.map((t) => t.x1)) - Math.min(...q.map((t) => t.x0)))))), bloques: this.region(c, kx0, kx1, prof + 1).flatMap((f) => f.columnas.flatMap((q) => q.bloques)) }; }) }); i = b.fin + 1; continue; }
      const t = this.tablaTexto(todos, x0, x1) ?? (prof < 3 ? this.ladoALado(por, b.gs, x0, x1, prof) : null); if (t) suelto.push(t); else suelto.push(...todos); i = b.fin + 1;
    }
    cierra(); return out;
  }
  banda(L: Item[][], i: number, minW: number): { fin: number; gs: [number, number][] } | null {
    let gs = libre(L[i], minW); if (!gs.length) return null; let fin = i, paso = 0;
    for (let j = i + 1; j < L.length; j++) {
      const c = caja(L[j]), a = caja(L[j - 1]), dy = c.y0 - a.y1, lib: [number, number][] = [[-1e6, c.x0], ...libre(L[j], minW), [c.x1, 1e6]], n = gs.flatMap(([u, v]) => lib.map(([p, q]) => [Math.max(u, p), Math.min(v, q)] as [number, number])).filter(([u, v]) => v - u >= minW); const doble = lib.length > 2;
      if (!n.length) break; if (dy > Math.max(2.4 * this.cuerpo, paso * 2.4) && (n.length !== gs.length || !doble)) break; if (dy > 5.5 * this.cuerpo) break;
      if (!doble && j - fin > 1 && dy > 1.2 * this.cuerpo && !L.slice(j, j + 3).some((q) => libre(q, minW).length)) break; if (doble) { fin = j; gs = n; paso = Math.max(paso, dy); }
    }
    const t = L.slice(i, fin + 1).flat(); if (fin === i && t.every(esSeg) && filasBase(t as Seg[]).length < 2) return null;
    // Colas de una sola columna que continúan el último bloque
    while (fin + 1 < L.length) { const c = caja(L[fin + 1]), a = caja(L[fin]); if (libre(L[fin + 1], minW).length || c.y0 - a.y1 > 0.75 * this.cuerpo || !gs.some(([u, v]) => c.x1 <= u + 1 || c.x0 >= v - 1) || !gs.every(([u, v]) => c.x1 <= u + 1 || c.x0 >= v - 1)) break; const s = L[fin + 1].filter(esSeg), ant = L[fin].filter(esSeg).find((q) => s[0] && Math.abs(q.x0 - s[0].x0) < 2 && Math.abs(q.tam - s[0].tam) < 0.5); if (!ant) break; fin++; }
    return { fin, gs };
  }
  tablaTexto(its: Item[], x0: number, x1: number): Tabla | null {
    let ss = its.filter(esSeg); if (ss.length < its.length) return null; const f = filasBase(ss); if (f.length < 2) return null; const gs = canales(ss, f.length, this.cuerpo * 0.7); if (!gs.length) return null; const multi = f.filter((q) => q.length > 1).length; if (multi < 2 || multi < f.length * 0.45 || (f.length < 4 && Math.max(...gs.map(([a, b]) => b - a)) < this.cuerpo * 1.7)) return null;
    const c = caja(ss), xs = [Math.max(0, c.x0 - 2), ...gs.map(([u, v]) => corteCanal(u, v, ss)), c.x1 + 2], _ = (ss = parteSegs(ss, xs)), cortes = this.filasTexto(ss, xs, 2); void _; if (!cortes.length) return null;
    const hr = this.filetes.filter((h) => h.y0 > c.y0 - this.cuerpo && h.y0 < c.y1 + this.cuerpo && h.x0 < c.x1 && h.x1 > c.x0), usa = new Set<Filete>(), ys = [c.y0 - 1.5, ...cortes, c.y1 + 1.5].map((y) => { const h = hr.find((q) => !usa.has(q) && Math.abs(q.y0 - y) < this.cuerpo * 0.8); if (h) { usa.add(h); return (h.y0 + h.y1) / 2; } return y; }), H: Raya[] = [...usa].map((h) => ({ p: (h.y0 + h.y1) / 2, a: h.x0, b: h.x1, color: h.color, grosor: h.grosor, virt: false })), V: Raya[] = []; this.filetes = this.filetes.filter((h) => !usa.has(h));
    for (const y of ys) H.push({ p: y, a: xs[0], b: xs.at(-1)!, color: '', grosor: 0, virt: true }); for (let i = 0; i + 1 < ys.length; i++) for (const x of xs) if (!ss.some((s) => s.base > ys[i] && s.base < ys[i + 1] && s.x0 < x - 1.6 && s.x1 > x + 1.6)) V.push({ p: x, a: ys[i], b: ys[i + 1], color: '', grosor: 0, virt: true }); void x0;
    if (!usa.size) { const ult = ss.filter((s) => s.x0 >= xs.at(-2)! - 0.5), izq = Math.max(...ult.map((s) => s.x0)) - Math.min(...ult.map((s) => s.x0)) < 2; if (izq && x1 > xs.at(-1)!) xs[xs.length - 1] = x1; }
    return this.arma(xs, ys, H, V, ss, 'texto');
  }
  ladoALado(por: Item[][], gs: [number, number][], x0: number, x1: number, prof: number): Tabla | null {
    if (por.every((q) => q.every(esSeg)) && filasBase(por.flat() as Seg[]).length < 4 && Math.max(...gs.map(([a, b]) => b - a)) < this.cuerpo * 1.7) return null;
    const c = caja(por.flat()), xs = [Math.min(x0, c.x0), ...gs.map(([, b]) => b - 2), Math.max(x1, c.x1)], ys = [c.y0, c.y1];
    return { clase: 'tabla', tipo: 'lado', xs, ys, x0: xs[0], x1: xs.at(-1)!, y0: c.y0, y1: c.y1, celdas: por.map((q, j) => { const cc = caja(q); const bl = this.region(q, j ? cc.x0 : xs[0], j < por.length - 1 ? cc.x1 : xs.at(-1)!, prof + 1).flatMap((f) => f.columnas.flatMap((k) => k.bloques)); return { x0: xs[j], x1: xs[j + 1], y0: c.y0, y1: c.y1, f: 0, c: j, rs: 1, cs: 1, bordes: [null, null, null, null], bloques: bl, vert: cc.y0 - c.y0 > 4 && Math.abs(cc.y0 - c.y0 - (c.y1 - cc.y1)) < 5 ? 'center' : 'top' }; }) };
  }

  // ── Líneas → párrafos ──────────────────────────────────────────────────────
  flujo(its: Item[], x0: number, x1: number): Bloque[] {
    const out: Bloque[] = []; let ls: Linea[] = []; const cierra = () => { if (ls.length) out.push(...parrafos(ls, x0, x1, this.mono)); ls = []; };
    const ss = filasBase(its.filter(esSeg)).map(lineaDe), otros = its.filter((i) => !esSeg(i)) as Bloque[], orden: (Linea | Bloque)[] = [...ss, ...otros].sort((a, b) => (a.y0 + a.y1) / 2 - (b.y0 + b.y1) / 2);
    for (const o of orden) if ('segs' in o) ls.push(o); else { cierra(); out.push(o); } cierra(); return out;
  }
}
type Item = Seg | Bloque;
const esSeg = (i: Item): i is Seg => 'ps' in i;
function losas(its: Item[]): Item[][] { const o = its.map((i) => { const m = esSeg(i) ? (i.y1 - i.y0) * 0.22 : Math.min(1.5, (i.y1 - i.y0) * 0.2); return { i, a: i.y0 + m, b: i.y1 - m }; }).sort((p, q) => p.a - q.a), out: Item[][] = []; let fin = -Infinity; for (const q of o) if (q.a >= fin) { out.push([q.i]); fin = q.b; } else { out.at(-1)!.push(q.i); fin = Math.max(fin, q.b); } return out; }
function esProsa(c: Item[]) { const s = c.filter(esSeg); if (s.length < 3 || s.filter((q) => q.ps[0].tipo.mono).length > s.length * 0.5) return false; const an = Math.max(...s.map((q) => q.x1)) - Math.min(...s.map((q) => q.x0)); return s.reduce((a, q) => a + palabrasSeg(q), 0) / s.length >= 3.4 && s.filter((q) => q.x1 - q.x0 > an * 0.7).length >= s.length * 0.5; }
function parecido(cs: Seg[][]) { const o = [...cs].sort((a, b) => a.length - b.length), a = o[0], b = o.at(-1)!; return a.length ? a.filter((s) => b.some((t) => Math.abs(t.base - s.base) < 1.2)).length / a.length : 0; }

function lineaDe(f: Seg[]): Linea {
  // Une huecos de justificado y separa los puntos guía de los índices
  const o = f.sort((a, b) => a.x0 - b.x0), segs: Seg[] = [];
  for (const s of o) { const u = segs.at(-1), t = s.tam; if (u && s.x0 - u.x1 < 1.9 * t && palabrasSeg(u) + palabrasSeg(s) > 5 && o.length < 3) { s.ps[0].esp = true; segs[segs.length - 1] = seg([...u.ps, ...s.ps]); } else segs.push(s); }
  const r: Seg[] = []; for (const s of segs) { let ac: Palabra[] = []; const vacia = () => { if (ac.length) r.push(seg(ac)); ac = []; }; for (let i = 0; i < s.ps.length; i++) { const p = s.ps[i], m = /^(.*?)([.·…]{4,})(.*)$/.exec(p.t); let k = i; while (k < s.ps.length && /^[.·…]$/.test(s.ps[k].t)) k++; if (k - i > 3) { vacia(); r.push({ ...seg(s.ps.slice(i, k)), guia: true } as Seg); i = k - 1; continue; } if (m && (m[1] || m[3] || s.ps.length > 1)) { const an = (p.x1 - p.x0) / p.t.length, xa = p.x0 + an * 0.9 * m[1].length, xb = p.x1 - an * 1.1 * m[3].length; if (m[1]) ac.push({ ...p, t: m[1], x1: xa }); vacia(); r.push({ ...seg([{ ...p, t: m[2], x0: xa, x1: xb }]), guia: true } as Seg); if (m[3]) ac.push({ ...p, t: m[3], x0: xb, esp: true }); continue; } ac.push(p); } vacia(); }
  const c = caja(r); return { ...c, segs: r, tam: Math.max(...r.map((s) => s.tam)), base: r[0].base };
}
const estilo = (p: Palabra) => `${p.tipo.familia}|${p.tipo.negrita}|${p.tipo.cursiva}|${Math.round(p.tam * 2)}|${p.color}`;
const pals = (l: Linea) => l.segs.flatMap((s) => s.ps);
const negra = (l: Linea) => pals(l).every((p) => p.tipo.negrita || VINETA.test(p.t));
export function marcaDe(l: Linea): { m: string; xt: number } | null { const p = l.segs[0].ps, a = p[0], b = p[1]; if (!a || !b || !b.esp) return null; const g = b.x0 - a.x1; if (VALE_VINETA.test(a.t) || (/^[-–—*o§‐]$/.test(a.t) && (a.t !== 'o' || g > a.tam * 0.5) && g > a.tam * 0.2 && (a.t !== '—'))) return { m: a.t, xt: b.x0 }; if (NUMERO.test(a.t) && !(/^[A-Z]\.$/.test(a.t) && /^[A-Z]/.test(b.t) && g < a.tam * 0.36)) return { m: a.t, xt: b.x0 }; return null; }

function parrafos(ls: Linea[], x0: number, x1: number, mono: boolean): Parrafo[] {
  const bordes = racimos(ls.map((l) => l.x1), 0.7), votos = bordes.map((b) => ls.filter((l) => Math.abs(l.x1 - b) < 1.2).length), mv = Math.max(...votos), xr = ls.length > 4 && mv > ls.length * 0.35 ? bordes[votos.lastIndexOf(mv)] : Math.max(...ls.map((l) => l.x1)), xl = Math.min(...ls.map((l) => l.x0)), pasos: number[] = [], just = ls.length > 3 && ls.filter((l) => Math.abs(xr - l.x1) < 1.3).length > ls.length * 0.45;
  for (let i = 1; i < ls.length; i++) if (Math.abs(ls[i].tam - ls[i - 1].tam) < 0.6) pasos.push(Math.round((ls[i].base - ls[i - 1].base) * 2) / 2); const cuenta = new Map<number, number>(); for (const q of pasos) cuenta.set(q, (cuenta.get(q) ?? 0) + 1); const comun = [...cuenta].sort((a, b) => b[1] - a[1] || a[0] - b[0])[0]?.[0] ?? 0;
  const der = new Map<Linea, number>(); for (let i = 0; i < ls.length; ) { let j = i + 1; const dt = j < ls.length ? ls[j].base - ls[i].base : 0; while (j < ls.length && Math.abs(ls[j].tam - ls[i].tam) < 0.6 && Math.abs(ls[j].base - ls[j - 1].base - dt) < 0.8 && dt < 2 * ls[i].tam && (j === i + 1 || Math.abs(ls[j].x0 - ls[i + 1].x0) < 1.8) && Math.abs(ls[j].x0 - ls[i].x0) < 5 * ls[i].tam) j++; const b = ls.slice(i, j), m = Math.max(...b.map((l) => l.x1)), an = m - Math.min(...b.map((l) => l.x0)); if (b.length > 2 && xr - m > ls[i].tam && an > 9 * ls[i].tam && b.slice(0, -1).every((l) => m - l.x1 < an * 0.16) && b.reduce((a, l) => a + pals(l).length, 0) / b.length > 3.4) for (const l of b) der.set(l, m); i = Math.max(i + 1, j); }
  const gs: Linea[][] = []; let g: Linea[] = [];
  const nuevo = (a: Linea, b: Linea) => {
    if (a.segs.length > 1 || b.segs.length > 1) return true; if (!mono && a.segs[0].ps.every((q) => q.tipo.mono) && b.segs[0].ps.every((q) => q.tipo.mono)) return true; const t = Math.max(a.tam, b.tam), dt = b.base - a.base; if (Math.abs(a.tam - b.tam) > t * 0.09) return true;
    const paso = g.length > 1 ? g[1].base - g[0].base : comun && comun < 2.7 * t && comun >= 0.9 * t ? comun : 1.45 * t; if (dt > paso * 1.17 + 0.4 || (g.length < 2 && dt > 2.7 * t)) return true; if (g.length > 1 && dt < paso * 0.8) return true;
    if (marcaDe(b)) { const m = marcaDe(b)!; if (VALE_VINETA.test(m.m) || marcaDe(g[0]) || b.x0 < xl + 3 || b.x0 > a.x0 + 3) { const pro = NUMERO.test(m.m) && !marcaDe(g[0]) && xr - a.x1 < 12 && Math.abs(b.x0 - a.x0) < 1; if (!pro) return true; } }
    const pa = pals(a), pb = pals(b); if (pa.length === 1 && pb.length === 1 && /\d/.test(pa[0].t) && pa[0].t.replace(/\d+/g, '0') === pb[0].t.replace(/\d+/g, '0')) return true; if (negra(a) !== negra(b) && pa.at(-1)!.tipo.negrita !== pb[0].tipo.negrita) return true; const ea = new Set(pa.map(estilo)), eb = new Set(pb.map(estilo)); if (ea.size === 1 && eb.size === 1 && pa[0].color !== pb[0].color) return true; if (ea.size === 1 && eb.size === 1 && pa[0].tipo.familia !== pb[0].tipo.familia && pa.length > 1 && pb.length > 1) return true;
    const pri = pb[0].x1 - pb[0].x0 + 0.24 * t, iz = Math.abs(a.x0 - b.x0) < 1.8, ce = Math.abs(a.x0 + a.x1 - b.x0 - b.x1) < 4, de = Math.abs(a.x1 - b.x1) < 1.6, sang = Math.abs(b.x0 - xl) < 1.8 && a.x0 - xl < 4.5 * t, hueco = iz || sang || !(ce || de) ? (der.get(a) ?? xr) - a.x1 : ce ? xr - xl - (a.x1 - a.x0) : a.x0 - xl;
    if (hueco > pri + t * 0.32 && !/[-‐]$/.test(pa.at(-1)!.t)) return true; const cuerpoX = g.length > 1 ? g[1].x0 : null; if (!ce && !(de && !just) && cuerpoX !== null && Math.abs(b.x0 - cuerpoX) > 0.55 * t) return true; if (cuerpoX === null && Math.abs(b.x0 - a.x0) > 7 * t && !ce && !de) return true;
    return false;
  };
  for (const l of ls) { if (g.length && nuevo(g.at(-1)!, l)) { gs.push(g); g = []; } g.push(l); } if (g.length) gs.push(g);
  const ps = gs.map((q) => parrafo(q, x0, x1, xl, der.get(q[0]) ?? xr, just));
  ps.forEach((p, i) => { if (p.alin !== 'izq' || p.lineas.length > 1 || p.lista || p.tabs || p.x0 - x0 < 4 || Math.abs(p.x0 - x0 - (x1 - p.x1)) > 3.5) return; if ([ps[i - 1], ps[i + 1]].some((q) => q?.alin === 'centro' && Math.abs(q.tam - p.tam) < 3)) p.alin = 'centro'; });
  return ps;
}
function parrafo(ls: Linea[], x0: number, x1: number, xl: number, xr: number, just: boolean): Parrafo {
  const c = caja(ls), n = ls.length, t = mediana(ls.map((l) => l.tam)), sa = ls.slice(1).map((l, i) => l.base - ls[i].base), paso = sa.length ? mediana(sa) : 0; let alin: Parrafo['alin'] = 'izq'; const w = x1 - x0, uno = ls[0];
  const mc = marcaDe(uno); if (ls.some((l) => l.segs.length > 1)) alin = 'izq'; else if (mc) { const pr = ls.slice(0, -1); alin = n > 1 && pr.every((l) => Math.abs(l.x1 - xr) < 1.4) && (n > 2 || just) ? 'just' : 'izq'; } else if (n > 1) { const cu = n > 2 ? ls.slice(1) : ls, iz = cu.every((l) => Math.abs(l.x0 - cu[0].x0) < 1.8) && Math.abs(uno.x0 - cu[0].x0) < 6 * t, pr = ls.slice(0, -1), de = pr.every((l) => Math.abs(l.x1 - pr[0].x1) < 1.4), ce = ls.every((l) => Math.abs(l.x0 + l.x1 - uno.x0 - uno.x1) < 4), det = ls.every((l) => Math.abs(l.x1 - uno.x1) < 1.4); const izt = iz && Math.abs(uno.x0 - cu[0].x0) < 1.8; alin = iz && de && (n > 2 || just) && Math.abs(pr[0].x1 - xr) < 1.6 ? 'just' : izt || (iz && !ce && !det) ? 'izq' : ce ? 'centro' : det ? 'der' : 'izq'; if (alin === 'izq' && ce && Math.abs(c.x0 - x0 - (x1 - c.x1)) < Math.max(3, w * 0.02) && c.x0 - x0 > 10) alin = 'centro'; }
  else { const a = uno.x0 - x0, b = x1 - uno.x1; if (a > Math.max(5, w * 0.02) && Math.abs(a - b) < Math.max(2.6, w * 0.018) && (a > 3.5 * t || uno.x1 - uno.x0 < w * 0.86 || w < 14 * t)) alin = 'centro'; else if (b < 3 + w * 0.012 && a > Math.max(12, w * 0.3)) alin = 'der'; else if (a > w * 0.35 && b < Math.min(12, w * 0.1)) alin = 'der'; }
  const p: Parrafo = { ...c, clase: 'parrafo', lineas: ls, tramos: [], alin, tam: t, paso, col: [x0, x1], xr }; void xl; const m = mc; if (m) { const N = NUMERO.exec(m.m), q = uno.segs[0].ps[0]; p.lista = { tipo: N ? 'num' : 'punto', marca: m.m, nivel: 0, x: uno.x0, xt: m.xt, n: N ? valor(N) : 0, fmt: N ? forma(N) : '', pre: N?.[1] ?? '', suf: N?.[6] ?? '', grupo: 0, estilo: tramo(q) }; }
  if (uno.segs.length > 1) { p.tabs = []; uno.segs.forEach((s, i) => { if (!i || (s as any).guia) return; const g = (uno.segs[i - 1] as any).guia ? uno.segs[i - 1].ps[0].t[0] : undefined, der = !!g || x1 - s.x1 < Math.max(3, w * 0.012); p.tabs!.push({ x: der ? s.x1 : s.x0, der, guia: g }); }); }
  p.et = uno.segs[0].ps[0].et; p.tramos = tramosDe(p); return p;
}
const ROM: Record<string, number> = { i: 1, v: 5, x: 10, l: 50, c: 100 };
const romano = (s: string) => { let t = 0; const q = s.toLowerCase(); for (let i = 0; i < q.length; i++) t += ROM[q[i]] < (ROM[q[i + 1]] ?? 0) ? -ROM[q[i]] : ROM[q[i]]; return t; };
const valor = (m: RegExpExecArray) => (m[3] ? +m[3] : m[4] ? m[4].toLowerCase().charCodeAt(0) - 96 : romano(m[5]));
const forma = (m: RegExpExecArray) => (m[3] ? 'decimal' : m[4] ? (m[4] === m[4].toLowerCase() ? 'lowerLetter' : 'upperLetter') : m[5] === m[5].toLowerCase() ? 'lowerRoman' : 'upperRoman');
const tramo = (p: Palabra): Tramo => ({ t: p.t, tipo: p.tipo, tam: p.tam, color: p.color, url: p.url, sub: p.sub, tach: p.tach, pos: p.pos, fondo: p.fondo });
const igual = (a: Tramo, b: Tramo) => a.tipo.familia === b.tipo.familia && a.tipo.negrita === b.tipo.negrita && a.tipo.cursiva === b.tipo.cursiva && Math.abs(a.tam - b.tam) < 0.3 && a.color === b.color && a.url === b.url && !a.sub === !b.sub && !a.tach === !b.tach && a.pos === b.pos && a.fondo === b.fondo && !a.tab && !b.tab;
export const conGuion = new Set<string>();
/** Une las líneas de un párrafo en tramos de estilo uniforme y deshace la partición de palabras. */
export function tramosDe(p: Parrafo): Tramo[] {
  const out: Tramo[] = []; let primera = !!p.lista;
  p.lineas.forEach((l, li) => l.segs.forEach((s, si) => { if ((s as any).guia) return; if (si) out.push({ ...tramo(s.ps[0]), t: '\t', tab: true, sub: false, url: undefined });
    s.ps.forEach((q, qi) => { if (primera) { primera = false; return; } const t = tramo(q), u = out.at(-1), inicio = !qi && !si; let esp = q.esp && qi > 0; if (inicio && li && u) { const v = /^(.*?)([\p{L}]{2,})[-‐]$/u.exec(u.t), sig = /^[\p{Ll}]{2,}/u.exec(q.t); if (v && sig && !conGuion.has((v[2] + '-' + sig[0]).toLowerCase())) u.t = u.t.slice(0, -1); else if (!/[-‐/–]$/.test(u.t) || /\s[-–]$/.test(u.t)) esp = true; }
      if (esp && u && !u.tab) { if (igual(u, t)) { u.t += ' ' + t.t; return; } if ((u.sub && !t.sub) || (u.url && !t.url) || u.fondo || u.tach) t.t = ' ' + t.t; else u.t += ' '; } if (u && igual(u, t)) u.t += t.t; else out.push(t); }); }));
  return out;
}

export interface Girado { t: string; cx: number; cy: number; w: number; h: number; giro: number; tam: number; color: string; tipo: Tipo }
/** Junta en renglones las palabras inclinadas (marcas de agua, rótulos verticales). */
export function renglonesGirados(ps: Palabra[]): Girado[] {
  const gs: { a: number; d: number; ps: { p: Palabra; u: number; v: number }[] }[] = [];
  for (const p of ps) { if (!p.p0 || !p.p1) continue; const a = (p.giro * Math.PI) / 180, u = p.p0[0] * Math.cos(a) + p.p0[1] * Math.sin(a), v = p.p1[0] * Math.cos(a) + p.p1[1] * Math.sin(a), d = -p.p0[0] * Math.sin(a) + p.p0[1] * Math.cos(a), g = gs.find((q) => Math.abs(q.a - p.giro) < 3 && Math.abs(q.d - d) < p.tam * 0.35 && Math.abs(q.ps[0].p.tam - p.tam) < p.tam * 0.12 && q.ps.some((k) => u - k.v < p.tam * 1.5 && k.u - v < p.tam * 1.5)); if (g) g.ps.push({ p, u, v }); else gs.push({ a: p.giro, d, ps: [{ p, u, v }] }); }
  return gs.map((g) => { const o = g.ps.sort((a, b) => a.u - b.u), a = (g.a * Math.PI) / 180, p = o[0].p, u0 = o[0].u, u1 = Math.max(...o.map((q) => q.v)), m = (u0 + u1) / 2, d = g.d - p.tam * 0.27; return { t: o.map((q, i) => (i && q.u - o[i - 1].v > p.tam * 0.12 ? ' ' : '') + q.p.t).join(''), cx: m * Math.cos(a) - d * Math.sin(a), cy: m * Math.sin(a) + d * Math.cos(a), w: u1 - u0, h: p.tam * 1.2, giro: g.a, tam: p.tam, color: p.color, tipo: p.tipo }; });
}

// ── Documento ────────────────────────────────────────────────────────────────
export function* bloquesDe(p: PaginaMaqueta, dentro = false): Generator<Bloque> { for (const f of p.franjas) for (const c of f.columnas) for (const b of c.bloques) { yield b; if (dentro && b.clase === 'tabla') yield* deTabla(b); } }
function* deTabla(t: Tabla): Generator<Bloque> { for (const c of t.celdas) for (const b of c.bloques) { yield b; if (b.clase === 'tabla') yield* deTabla(b); } }

export async function analizar(doc: PDFDocumentProxy, { paginas, avance = () => {}, senal }: { paginas?: number[]; avance?: (v: number) => void; senal?: AbortSignal } = {}): Promise<Maqueta> {
  const ns = paginas ?? Array.from({ length: doc.numPages }, (_, i) => i + 1), P: Pagina[] = []; conGuion.clear();
  for (let i = 0; i < ns.length; i++) { senal?.throwIfAborted(); const l = await leerPagina(doc, ns[i]); for (const q of l.palabras) if (/\p{L}-\p{L}/u.test(q.t)) conGuion.add(q.t.toLowerCase().replace(/[^\p{L}-]/gu, '')); const p = new Pagina(l); p.dibujos(); P.push(p); avance((i + 1) / ns.length); await respira(); }
  // Cabeceras y pies repetidos
  const zona = (p: Pagina, s: Caja) => (s.y1 < p.p.alto * 0.14 ? 'a' : s.y0 > p.p.alto * 0.86 ? 'b' : ''), firma = (p: Pagina, s: Seg) => { const z = zona(p, s); return z && z + Math.round((z === 'a' ? s.base : p.p.alto - s.base) / 4) + '|' + textoDe(s.ps).replace(/\d+/g, '#').trim(); }, veces = new Map<string, number>(); for (const p of P) for (const k of new Set(p.segs.map((s) => firma(p, s)))) if (k) veces.set(k, (veces.get(k) ?? 0) + 1); const min = Math.max(2, Math.ceil(P.length * 0.28)), rep = (p: Pagina, s: Seg) => { const k = firma(p, s); if (!k) return false; const z = +k.slice(1).split('|')[0], t = k.split('|').slice(1).join('|'); return [z - 1, z, z + 1].reduce((a, y) => a + (veces.get(k[0] + y + '|' + t) ?? 0), 0) >= min || s.ps.every((q) => q.et === 'Artifact'); };
  const cab: Seg[][] = [], pie: Seg[][] = [], resto: Item[][] = [], cabF: Bloque[][] = [], pieF: Bloque[][] = [];
  /** Si casi todas las páginas se quedarían vacías, lo repetido es el contenido: un taco de vales, un listado… */
  const todoRepe = P.filter((p) => p.segs.length && !p.tablas.length && !p.figuras.length && p.segs.every((s) => rep(p, s))).length > P.length / 2;
  for (const p of P) { const r = todoRepe ? [] : p.segs.filter((s) => rep(p, s)), otros = p.segs.filter((s) => !r.includes(s)), y0 = Math.min(...otros.map((s) => s.y0), ...p.tablas.map((t) => t.y0), 1e9), y1 = Math.max(...otros.map((s) => s.y1), ...p.tablas.map((t) => t.y1), -1e9), a = r.filter((s) => zona(p, s) === 'a' && s.y1 <= y0 + 2), b = r.filter((s) => zona(p, s) === 'b' && s.y0 >= y1 - 2); cab.push(a); pie.push(b); const ma = a.length ? Math.max(...a.map((s) => s.y1)) + 7 : -1, mb = b.length ? Math.min(...b.map((s) => s.y0)) - 7 : 1e9, extra: Bloque[] = [...p.figuras, ...p.filetes]; const ca = extra.filter((e) => e.y1 <= ma && e.y1 < y0 + 2), pb = extra.filter((e) => e.y0 >= mb && e.y0 > y1 - 2); cabF.push(ca); pieF.push(pb); p.figuras = p.figuras.filter((f) => !ca.includes(f) && !pb.includes(f)); p.filetes = p.filetes.filter((f) => !ca.includes(f) && !pb.includes(f)); resto.push([...p.segs.filter((s) => !a.includes(s) && !b.includes(s))]); }
  // Márgenes comunes
  const anchos = P.map((p, i) => [...resto[i], ...p.tablas, ...p.figuras]).filter((q) => q.length).map(caja), m0 = anchos.length ? Math.max(0, percentil(anchos.map((c) => c.x0), 0.25)) : 50, m1 = anchos.length ? percentil(anchos.map((c) => c.x1), 0.75) : 545;
  const pag: PaginaMaqueta[] = []; for (let i = 0; i < P.length; i++) { const p = P[i], igualTam = Math.abs(p.p.ancho - P[0].p.ancho) < 2, its = [...resto[i], ...p.tablas, ...p.figuras, ...p.filetes], c = its.length ? caja(its) : { x0: m0, x1: m1, y0: 0, y1: 0 }, a = igualTam ? Math.min(m0, c.x0) : c.x0, b = igualTam ? Math.max(m1, c.x1) : c.x1; const franjas = p.region(its, a, b, 0), fil = new Set(p.filetes); for (const f of franjas) for (const k of f.columnas) k.bloques = k.bloques.filter((q) => q.clase !== 'filete' || fil.has(q)); const flu = (s: Seg[], ex: Bloque[]) => (s.length || ex.length ? p.flujo([...s, ...ex], a, b) : []); pag.push({ n: p.p.n, ancho: p.p.ancho, alto: p.p.alto, franjas, cabecera: flu(cab[i], cabF[i]), pie: flu(pie[i], pieF[i]), fondos: p.fondos.sort((u, v) => u.z - v.z), girados: p.p.palabras.filter((q) => q.giro), leida: p.p }); await respira(); }
  const M: Maqueta = { paginas: pag, cuerpo: 10, fuente: 'Arial', margen: [m0, m1], desfase: 0, idioma: 'es' }; jerarquia(M); listas(M); return M;
}
const percentil = (xs: number[], q: number) => { const o = [...xs].sort((a, b) => a - b); return o[Math.min(o.length - 1, Math.floor(o.length * q))]; };
function jerarquia(M: Maqueta) {
  const tam = new Map<number, number>(), fu = new Map<string, number>(); let es = 0, en = 0;
  for (const p of M.paginas) for (const b of bloquesDe(p, true)) if (b.clase === 'parrafo') for (const t of b.tramos) { const k = Math.round(t.tam * 2) / 2; tam.set(k, (tam.get(k) ?? 0) + t.t.length); fu.set(t.tipo.familia, (fu.get(t.tipo.familia) ?? 0) + t.t.length); es += (t.t.match(/\b(de|la|el|que|los|para|una|con|del)\b/gi) ?? []).length; en += (t.t.match(/\b(the|of|and|to|in|is|for|with|that)\b/gi) ?? []).length; }
  M.cuerpo = [...tam].sort((a, b) => b[1] - a[1])[0]?.[0] ?? 10; M.fuente = [...fu].sort((a, b) => b[1] - a[1])[0]?.[0] ?? 'Arial'; M.idioma = en > es ? 'en' : 'es';
  const cand: { p: Parrafo; k: string; t: number }[] = [], etiq: { p: Parrafo; n: number }[] = [];
  for (const pg of M.paginas) for (const b of bloquesDe(pg)) { if (b.clase !== 'parrafo' || b.lineas.some((l) => l.segs.length > 1)) continue; const h = /^(?:H|Heading|T[ií]tulo|Encabezado)\s?_?([1-6])/i.exec(b.et ?? ''); if (h) etiq.push({ p: b, n: +h[1] }); const tx = textoParrafo(b), pal = tx.split(/\s+/).length, neg = b.tramos.every((t) => t.tipo.negrita || !t.t.trim()); if (!/\p{L}/u.test(tx) || b.lineas.length > 3 || pal > 24) continue; const g = b.tam > M.cuerpo * 1.13; if (g && b.tam < M.cuerpo * 1.6 && /[^.][.;,]$/.test(tx.trim())) continue; if (!g && (!neg || pal > 14 || /[.,;]$/.test(tx.trim()) || b.tam < M.cuerpo * 0.97 || (b.lista?.tipo === 'punto'))) continue; cand.push({ p: b, t: Math.round(b.tam * 2) / 2, k: `${Math.round(b.tam * 2) / 2}|${neg}` }); }
  if (etiq.length > 1) { for (const e of etiq) e.p.nivel = e.n; const m = Math.max(...etiq.map((e) => e.p.tam)); for (const c of cand) if (!c.p.nivel && c.p.tam > m + 1.5) c.p.nivel = 1; return; }
  for (const pg of M.paginas) { const bs = [...bloquesDe(pg)]; bs.forEach((b, i) => { const c = cand.find((q) => q.p === b), u = bs[i - 1]; if (c && u?.clase === 'parrafo' && !cand.some((q) => q.p === u) && Math.abs(u.tam - c.p.tam) < 0.4 && c.p.tam > M.cuerpo * 1.13 && c.p.y0 - u.y1 < c.p.tam) cand.splice(cand.indexOf(c), 1); }); }
  for (const pg of M.paginas) { let tira: typeof cand = []; const fin = () => { if (tira.length > 2 && tira[0].t < M.cuerpo * 1.5) for (const c of tira) cand.splice(cand.indexOf(c), 1); tira = []; }; for (const b of bloquesDe(pg)) { const c = b.clase === 'parrafo' ? cand.find((q) => q.p === b) : undefined; if (c && (!tira.length || tira[0].k === c.k)) tira.push(c); else { fin(); if (c) tira.push(c); } } fin(); }
  const nivs = [...new Set(cand.map((c) => c.k))].sort((a, b) => { const [x, u] = a.split('|'), [y, v] = b.split('|'); return +y - +x || (u === 'true' ? -1 : 1) - (v === 'true' ? -1 : 1); }); for (const c of cand) c.p.nivel = Math.min(6, nivs.indexOf(c.k) + 1);
}
function listas(M: Maqueta) {
  let grupo = 0; const lote = (bs: Bloque[]) => {
    let abiertas: Lista[] = [], ult: Parrafo | null = null;
    for (const b of bs) {
      if (b.clase === 'tabla') { for (const c of b.celdas) lote(c.bloques); abiertas = []; ult = null; continue; } if (b.clase !== 'parrafo') { abiertas = []; continue; } const l = b.lista; if (!l) { if (abiertas.length && b.x0 < abiertas[0].xt - 3) abiertas = []; ult = b; continue; }
      while (abiertas.length && l.x < abiertas.at(-1)!.x - 4) abiertas.pop(); const u = abiertas.at(-1), mismo = u && Math.abs(u.x - l.x) <= 4 && u.tipo === l.tipo && (l.tipo === 'punto' ? true : l.suf === u.suf && (l.n === u.n + 1 || (l.fmt !== u.fmt && romano(l.marca.replace(/[().]/g, '')) === u.n + 1)));
      if (mismo) { l.grupo = u.grupo; l.nivel = u.nivel; if (l.tipo === 'num') l.fmt = u.fmt; abiertas[abiertas.length - 1] = l; } else if (u && l.x > u.x + 4) { l.grupo = ++grupo; l.nivel = Math.min(8, u.nivel + 1); abiertas.push(l); } else { abiertas = []; l.grupo = ++grupo; l.nivel = 0; abiertas.push(l); } ult = b; }
    void ult; };
  for (const p of M.paginas) for (const f of p.franjas) for (const c of f.columnas) lote(c.bloques);
  // Un número o guion suelto que no forma lista vuelve a ser texto
  for (const p of M.paginas) { const todos = [...bloquesDe(p, true)].filter((b): b is Parrafo => b.clase === 'parrafo'), n = new Map<number, number>(); for (const b of todos) if (b.lista) n.set(b.lista.grupo, (n.get(b.lista.grupo) ?? 0) + 1); for (const b of todos) if (b.lista && !VALE_VINETA.test(b.lista.marca) && n.get(b.lista.grupo) === 1 && (b.nivel || b.lista.n !== 1 || b.lista.tipo === 'punto')) { delete b.lista; b.tramos = tramosDe(b); } }
}
