// Mesa de montaje: lo que usan las plantillas para colocar piezas y hacer correr el texto de una hoja a otra.
import type { Ctx, Estilo, Hoja, Marco, PFoto, PForma, PTexto, Pieza, Tinta } from './tipos';
import { caja } from './caminos';
import { icono, type Adorno } from './adornos';
import { altoDe, anchoDe, familia, parte, variante } from './letras';
import { encima } from './paletas';
import { LOCAL } from '../nucleo/idioma';
export type OT = Partial<Omit<PTexto, 'k' | 'x' | 'y' | 'w' | 'h' | 't' | 's'>>; export type OS = Partial<Omit<PForma, 'k' | 'x' | 'y' | 'w' | 'h' | 'd'>>; export type OF = Partial<Omit<PFoto, 'k' | 'x' | 'y' | 'w' | 'h' | 'foto'>>;
export const lee = (d: any, k: string): any => k.split('.').reduce((o, q) => (o == null ? o : Array.isArray(o) && !/^\d+$/.test(q) ? o.find((x) => x._ === q) : o[q]), d);
export class Obra {
  hs: Hoja[] = []; h!: Hoja; private n = 0; readonly w: number; readonly al: number; readonly d: any; readonly e: Estilo;
  constructor(public c: Ctx) { this.w = c.w; this.al = c.h; this.d = c.d; this.e = c.e; }
  hoja(fondo: Tinta = 'p', gr?: Hoja['gr'], de?: number) { this.h = { fondo, gr, ps: [], de }; this.hs.push(this.h); this.n = 0; return this; }
  va(p: Pieza) { let id = p.id, i = 2; while (this.h.ps.some((q) => q.id === id)) id = `${p.id}~${i++}`; p.id = id; this.h.ps.push(p); return p; }
  private id(k: string) { return `h${this.hs.length}${k}${++this.n}`; }
  s(d: string, x: number, y: number, w: number, h: number, c: Tinta | null, o: OS = {}) { this.va({ id: this.id('s'), k: 's', d, x, y, w, h, c, fijo: true, ...o }); }
  caja(x: number, y: number, w: number, h: number, c: Tinta | null, rad = 0, o: OS = {}) { this.s('rect', x, y, w, h, c, { rad, ...o }); }
  elipse(x: number, y: number, w: number, h: number, c: Tinta | null, o: OS = {}) { this.s('elipse', x, y, w, h, c, o); }
  linea(x: number, y: number, w: number, c: Tinta, g = 1, o: OS = {}) { this.caja(x, y - g / 2, w, g, c, 0, o); }
  /** Adorno de `w` de ancho que conserva su proporción (o la que se le pida). */
  ad(a: Adorno, x: number, y: number, w: number, c: Tinta | null, o: OS & { h?: number } = {}) { const { h = (w * a.vb[1]) / a.vb[0], ...r } = o; this.s(a.d, x, y, w, h, c, { vb: a.vb, ...r }); return h; }
  icono(k: string, x: number, y: number, t: number, c: Tinta, o: OS = {}) { this.ad(icono(k), x, y, t, c, o); }
  t(id: string, t: string | undefined, x: number, y: number, w: number, h: number, s: number, o: OT = {}) { if (!t?.trim()) return; this.va({ id, k: 't', t, x, y, w, h, s, l: 'b', c: 't', ...o }); }
  /** Texto que sale tal cual de un dato: se puede escribir encima. */
  dato(k: string, x: number, y: number, w: number, h: number, s: number, o: OT = {}) { this.t(k, lee(this.d, k), x, y, w, h, s, { campo: k, ...o }); }
  foto(k: string, x: number, y: number, w: number, h: number, o: OF = {}) { this.va({ id: k, k: 'f', foto: lee(this.d, k) ?? null, x, y, w, h, campo: k, ...o }); }
  /** Logotipo: solo si lo hay. Devuelve si ocupa sitio. */
  logo(k: string, x: number, y: number, w: number, h: number, o: OF = {}) { if (!lee(this.d, k)) return false; this.foto(k, x, y, w, h, { entera: true, enc: { x: 0, y: 0.5, z: 1 }, ...o }); return true; }
  qr(id: string, t: string, x: number, y: number, l: number, c: Tinta = 't') { if (t) this.va({ id, k: 'q', t, x, y, w: l, h: l, c }); }
  alto(t: string | undefined, s: number, w: number, o: OT = {}) { return t?.trim() ? altoDe(t, o.l ?? 'b', s, w, this.e, o) : 0; }
  ancho(t: string | undefined, s: number, o: OT = {}) { return t ? anchoDe(t, o.l ?? 'b', s, this.e, o) : 0; }
  sobre(t: Tinta) { return encima(t, this.e); }
  /** El tamaño más grande con el que un texto cabe en una caja sin partir palabras. */
  cabe(t: string | undefined, w: number, h: number, max: number, o: OT = {}) { if (!t) return max; let s = max; const ps = (o.may ? t.toLocaleUpperCase(LOCAL) : t).split(/\s+/); while (s > max * 0.25 && (ps.some((p) => this.ancho(p, s, { ...o, may: false }) > w) || this.alto(t, s, w, o) > h)) s *= 0.96; const l = (q: number) => this.lineas(t, q, w, o), suelta = (xs: string[]) => xs.length > 1 && t.length < 70 && xs.some((x) => x.trim().length < 4 && t.trim().length > 6); if (suelta(l(s))) for (let q = s; q > s * 0.68; q *= 0.96) if (!suelta(l(q))) { s = q; break; } return s; }
  lineas(t: string, s: number, w: number, o: OT = {}) { return parte(o.may ? t.toLocaleUpperCase(LOCAL) : t, variante(familia(o.l ?? 'b', this.e), o.n, o.i), s, o.esp ?? 0, w).ls; }
  /** Etiqueta con fondo del ancho de su texto. */
  pildora(id: string, t: string | undefined, x: number, y: number, s: number, c: Tinta, o: OT & { al?: 'i' | 'c' | 'd'; px?: number; py?: number; rad?: number; borde?: boolean; max?: number } = {}) { if (!t?.trim()) return 0; const { px = s * 0.9, py = s * 0.5, rad, borde, al = 'i', max, ...r } = o, w = Math.min(max ?? 1e9, this.ancho(t, s, r) + px * 2), h = s * 1.25 + py * 2, X = al === 'c' ? x - w / 2 : al === 'd' ? x - w : x; this.caja(X, y, w, h, borde ? null : c, rad ?? h / 2, borde ? { bc: c, bg: Math.max(0.8, s * 0.09) } : {}); this.t(id, t, X + px * 0.4, y, w - px * 0.8, h, s, { al: 'c', v: 'm', c: borde ? c : this.sobre(c), ...r }); return w; }
}
export interface Bloque { /** dato */ k?: string; id?: string; t?: string; s?: number; /** aire antes */ a?: number; o?: OT; /** el título: lo más grande que quepa */ grande?: number; /** lo que no es texto */ h?: number; pinta?: (y: number, h: number, k: number) => void; dw?: number }
/** Apila bloques en una caja; si no caben, encoge el conjunto. Devuelve dónde empieza y acaba. */
export function pila(o: Obra, x: number, y: number, w: number, h: number, xs: (Bloque | false | null | undefined)[], v: 'a' | 'm' | 'b' | 'r' = 'm'): [number, number] {
  const bs = xs.filter((b): b is Bloque => !!b && (b.h !== undefined || !!(b.t ?? lee(o.d, b.k!) ?? '').toString().trim())), mide = (k: number) => { let t = 0; const ls = bs.map((b, i) => { const a = i ? (b.a ?? 0) * k : 0, W = w - 2 * (b.dw ?? 0); if (b.h !== undefined) { t += a + b.h * k; return { b, a, h: b.h * k, s: 0, W }; } const q = String(b.t ?? lee(o.d, b.k!)), ot: OT = { int: 1.2, ...b.o }, s = b.grande ? o.cabe(q, W, h * b.grande, b.s! * k, ot) : b.s! * k, H = o.alto(q, s, W, ot); t += a + H; return { b, a, h: H, s, W }; }); return { t, ls }; };
  let k = 1, m = mide(1); while (m.t > h && k > 0.4) { k *= 0.95; m = mide(k); } const sobra = Math.max(0, h - m.t), y0 = v === 'm' ? y + sobra / 2 : v === 'b' ? y + sobra : y, e = v === 'r' && bs.length > 1 ? Math.min(sobra / (bs.length - 1), h * 0.06) : 0; let Y = v === 'r' ? y + (sobra - e * (bs.length - 1)) / 2 : y0; const ini = Y;
  m.ls.forEach(({ b, a, h: H, s, W }, i) => { Y += a + (i ? e : 0); if (b.pinta) b.pinta(Y, H, k); else if (b.h === undefined) { const q = String(b.t ?? lee(o.d, b.k!)); o.t(b.id ?? b.k!, q, x + (b.dw ?? 0), Y, W, H, s, { int: 1.2, min: 0.5, campo: b.t === undefined ? b.k : undefined, ...b.o }); } Y += H; }); return [ini, Y];
}
/** Columna por la que baja el contenido; al llegar al final sigue en la hoja siguiente. */
export class Flujo {
  y: number; i: number;
  constructor(public o: Obra, public x: number, public w: number, y: number, public fin: number, public arriba: number, private nueva: () => void) { this.y = y; this.i = o.hs.indexOf(o.h); }
  /** Reserva `h` de alto y deja la obra apuntando a la hoja que toque. */
  hueco(h: number) { if (this.y + h > this.fin && this.y > this.arriba + 1) { this.i++; if (!this.o.hs[this.i]) this.nueva(); this.y = this.arriba; } this.o.h = this.o.hs[this.i]; const y = this.y; this.y += h; return y; }
  aire(h: number) { if (this.y > this.arriba + 1) this.y += h; }
  texto(id: string, t: string | undefined, s: number, o: OT = {}, dx = 0, dw = 0) { if (!t?.trim()) return; const w = this.w - dx - dw, h = this.o.alto(t, s, w, o); if (h <= this.fin - this.arriba) { const y = this.hueco(h); this.o.t(id, t, this.x + dx, y, w, h, s, { campo: id, min: 0.9, ...o }); } else t.split('\n').forEach((p, i) => { const a = this.o.alto(p || ' ', s, w, o), y = this.hueco(a); this.o.t(`${id}/${i}`, p, this.x + dx, y, w, a, s, { min: 0.9, ...o }); }); }
}
/** Marco exterior de la hoja. */
export const orla = (o: Obra, m: number, g: number, c: Tinta, r = 0) => o.caja(m, m, o.w - 2 * m, o.al - 2 * m, null, r, { bc: c, bg: g });
export type { Marco }; export { caja };
