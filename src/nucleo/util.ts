import { LOCAL } from './idioma';
export const espera = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
/** Cede el hilo para que la interfaz siga respondiendo. */
export const respira = () => new Promise<void>((r) => { const c = new MessageChannel(); c.port1.onmessage = () => r(); c.port2.postMessage(0); });
export const uid = () => Math.random().toString(36).slice(2, 10);
export const acota = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
export const plural = (n: number, uno: string, varios = uno + 's') => `${n.toLocaleString(LOCAL)} ${n === 1 ? uno : varios}`;

export function peso(b: number) {
  if (b < 1000) return `${b} B`;
  const u = ['kB', 'MB', 'GB']; let i = -1;
  do { b /= 1000; i++; } while (b >= 1000 && i < 2);
  return `${b.toLocaleString(LOCAL, { maximumFractionDigits: b < 10 ? 1 : 0 })} ${u[i]}`;
}
export const sinExt = (n: string) => n.replace(/\.[^.]+$/, '');
export const nombreCon = (n: string, sufijo: string, ext = 'pdf') => `${sinExt(n)}${sufijo ? '-' + sufijo : ''}.${ext}`;

/** «1, 3-5, 8-» → [1,3,4,5,8…n]. Devuelve null si no se entiende. */
export function leerPaginas(texto: string, total: number): number[] | null {
  const out: number[] = [];
  for (const t of texto.split(/[,;\s]+/).filter(Boolean)) {
    const m = /^(\d+)?(?:([-–])(\d+)?)?$/.exec(t);
    if (!m || (!m[1] && !m[3])) return null;
    const a = m[1] ? +m[1] : 1, b = m[2] ? (m[3] ? +m[3] : total) : a;
    if (a < 1 || b < 1 || a > total || b > total) return null;
    if (a <= b) for (let i = a; i <= b; i++) out.push(i); else for (let i = a; i >= b; i--) out.push(i);
  }
  return out;
}
/** [1,2,3,7] → «1-3, 7» */
export function escribirPaginas(ps: number[]) {
  const o = [...new Set(ps)].sort((a, b) => a - b), r: string[] = [];
  for (let i = 0; i < o.length; i++) { const a = o[i]; while (o[i + 1] === o[i] + 1) i++; r.push(a === o[i] ? `${a}` : `${a}-${o[i]}`); }
  return r.join(', ');
}
/** Igual que escribirPaginas pero respetando el orden dado (para qpdf). */
export function rangoOrdenado(ps: number[]) {
  const r: string[] = [];
  for (let i = 0; i < ps.length; i++) { const a = ps[i]; while (ps[i + 1] === ps[i] + 1) i++; r.push(a === ps[i] ? `${a}` : `${a}-${ps[i]}`); }
  return r.join(',');
}
export const colorHex = (r: number, g: number, b: number) => '#' + [r, g, b].map((v) => acota(Math.round(v), 0, 255).toString(16).padStart(2, '0')).join('');
export const hexRgb = (h: string) => { const n = parseInt(h.replace('#', '').padEnd(6, '0').slice(0, 6), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255] as const; };
export const esMovil = () => matchMedia('(pointer: coarse)').matches && Math.min(screen.width, screen.height) < 820;
export const esTactil = () => matchMedia('(pointer: coarse)').matches;

/** Ejecuta tareas con un máximo en paralelo. */
export async function enCola<T, R>(xs: T[], n: number, f: (x: T, i: number) => Promise<R>): Promise<R[]> {
  const out: R[] = new Array(xs.length); let k = 0;
  await Promise.all(Array.from({ length: Math.min(n, xs.length) }, async () => { while (k < xs.length) { const i = k++; out[i] = await f(xs[i], i); } }));
  return out;
}
export class Aviso extends Error {} // Error con texto pensado para la persona
export class Cancelado extends Error { constructor() { super('Cancelado'); } }
export const limpiaNombre = (n: string) => n.replace(/[\\/:*?"<>|\u0000-\u001f]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 150);
