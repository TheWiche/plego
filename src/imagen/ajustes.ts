// Revelado: luz, color, filtros, viñeta y grano. Todo por píxel, igual en la vista previa que en la foto entera.
import { afila, type Cuadro } from './escala';
/** De −100 a 100 (0 = sin tocar); nitidez, viñeta, grano y velo, de 0 a 100. */
export interface Ajustes { luz: number; contraste: number; luces: number; sombras: number; calidez: number; matiz: number; saturacion: number; viveza: number; nitidez: number; vineta: number; grano: number; velo: number }
export const CERO: Ajustes = { luz: 0, contraste: 0, luces: 0, sombras: 0, calidez: 0, matiz: 0, saturacion: 0, viveza: 0, nitidez: 0, vineta: 0, grano: 0, velo: 0 };
/** Tiñe según la luz: de `s` en las sombras a `l` en las luces. `n`: pasa antes a grises. */
export interface Tono { s: [number, number, number]; l: [number, number, number]; f: number; n?: boolean }
export interface Filtro { id: string; t: string; a: Partial<Ajustes>; tono?: Tono }
export const FILTROS: Filtro[] = [
  { id: 'claro', t: 'Día claro', a: { luz: 16, sombras: 22, viveza: 26, contraste: 8 } },
  { id: 'dorada', t: 'Tarde dorada', a: { calidez: 34, luces: -16, viveza: 20, contraste: 10, vineta: 12 } },
  { id: 'costa', t: 'Costa', a: { calidez: -24, luz: 10, viveza: 24, contraste: 12, sombras: 10 } },
  { id: 'carrete', t: 'Carrete', a: { velo: 38, contraste: 14, saturacion: -14, calidez: 10, grano: 22 } },
  { id: 'verano', t: 'Verano del 78', a: { velo: 26, calidez: 22, saturacion: 8, matiz: 10, vineta: 18, grano: 12 }, tono: { s: [58, 24, 70], l: [255, 214, 150], f: 0.2 } },
  { id: 'bosque', t: 'Bosque', a: { matiz: -26, contraste: 18, saturacion: -8, luces: -18, vineta: 14 }, tono: { s: [10, 44, 40], l: [236, 240, 200], f: 0.16 } },
  { id: 'cine', t: 'Cine', a: { contraste: 22, saturacion: -10, vineta: 16 }, tono: { s: [0, 58, 78], l: [255, 196, 140], f: 0.26 } },
  { id: 'neon', t: 'Neón', a: { contraste: 26, saturacion: 34, viveza: 30, matiz: 18 }, tono: { s: [38, 0, 110], l: [255, 130, 210], f: 0.18 } },
  { id: 'cafe', t: 'Café', a: { contraste: 10, velo: 12, vineta: 14 }, tono: { s: [48, 26, 12], l: [255, 236, 206], f: 0.92, n: true } },
  { id: 'tinta', t: 'Tinta', a: { saturacion: -100, contraste: 46, vineta: 10 } },
  { id: 'niebla', t: 'Niebla', a: { saturacion: -100, velo: 34, luz: 14, contraste: -10 } },
  { id: 'cianotipia', t: 'Cianotipia', a: { contraste: 20 }, tono: { s: [4, 26, 92], l: [244, 248, 255], f: 1, n: true } },
  { id: 'riso', t: 'Dos tintas', a: { contraste: 34 }, tono: { s: [12, 32, 100], l: [255, 196, 170], f: 1, n: true } },
];
/** Ajustes propios más los del filtro, según su fuerza (0 a 1). */
export function suma(a: Ajustes, f: Filtro | undefined, k: number): { a: Ajustes; t: Tono | null } { if (!f) return { a, t: null }; const r = { ...a }; for (const [n, v] of Object.entries(f.a) as [keyof Ajustes, number][]) r[n] = Math.max(-100, Math.min(100, r[n] + v * k)); return { a: r, t: f.tono ? { ...f.tono, f: f.tono.f * k } : null }; }
export const nada = (a: Ajustes, t: Tono | null) => !t && Object.values(a).every((v) => !v);
function curva(a: Ajustes, ganancia: number): Uint8ClampedArray {
  const o = new Uint8ClampedArray(256), g = 2 ** (-a.luz / 75), c = a.contraste / 100, l = a.luces / 100, s = a.sombras / 100, v = a.velo / 100; for (let i = 0; i < 256; i++) { let x = (i / 255) ** g; x += s * (s > 0 ? 1.8 : 0.9) * x * (1 - x) ** 3; x += l * (l > 0 ? 0.9 : 1.8) * (1 - x) * x ** 3; if (c > 0) { const q = x < 0.5 ? 2 * x * x * (1 + 0) : 1 - 2 * (1 - x) ** 2; x += (q - x) * c * 1.25; } else x = 0.5 + (x - 0.5) * (1 + c * 0.62); x = v * 0.2 + x * (1 - v * 0.25); o[i] = x * ganancia * 255; } return o;
}
export function ajusta(o: Cuadro, a: Ajustes, t: Tono | null): Cuadro {
  if (nada(a, t)) return o; const { w, h, d } = o, k = a.calidez / 100, m = a.matiz / 100, R = curva(a, 1 + 0.16 * k + 0.05 * m), G = curva(a, 1 + 0.02 * k - 0.11 * m), B = curva(a, 1 - 0.2 * k + 0.05 * m), sat = a.saturacion > 0 ? 1 + a.saturacion / 80 : 1 + a.saturacion / 100, viv = a.viveza / 100, vin = a.vineta / 100, gr = a.grano * 0.42, paso = Math.max(1, Math.round(Math.max(w, h) / 1500)), tf = t?.f ?? 0, gris = t?.n ? tf : 0, color = sat !== 1 || viv || t, cx = w / 2, cy = h / 2, R2 = cx * cx + cy * cy;
  for (let y = 0, i = 0; y < h; y++) { const dy = (y - cy) ** 2; for (let x = 0; x < w; x++, i += 4) {
    let r = R[d[i]], g = G[d[i + 1]], b = B[d[i + 2]]; if (color) { const y0 = r * 0.299 + g * 0.587 + b * 0.114; let s = sat; if (viv) { const M = r > g ? (r > b ? r : b) : g > b ? g : b, N = r < g ? (r < b ? r : b) : g < b ? g : b; s *= 1 + viv * (1 - (M - N) / 255) * 0.9; } if (gris) s *= 1 - gris; r = y0 + (r - y0) * s; g = y0 + (g - y0) * s; b = y0 + (b - y0) * s; if (t) { const q = Math.min(1, Math.max(0, y0 / 255)); r += (t.s[0] + (t.l[0] - t.s[0]) * q - r) * tf; g += (t.s[1] + (t.l[1] - t.s[1]) * q - g) * tf; b += (t.s[2] + (t.l[2] - t.s[2]) * q - b) * tf; } }
    if (vin) { const q = ((x - cx) ** 2 + dy) / R2, z = q > 0.16 ? 1 - vin * 0.85 * ((q - 0.16) / 0.84) ** 1.3 : 1; r *= z; g *= z; b *= z; }
    if (gr) { let n = (((x / paso) | 0) * 374761393 + ((y / paso) | 0) * 668265263) | 0; n = Math.imul(n ^ (n >>> 13), 1274126177); n ^= n >>> 16; const e = (((n & 255) + ((n >>> 8) & 255)) / 255 - 1) * gr; r += e; g += e; b += e; }
    d[i] = r; d[i + 1] = g; d[i + 2] = b; } }
  if (a.nitidez) afila(o, a.nitidez / 75, paso); return o;
}
/** Propone luz y color mirando cómo se reparte la foto. */
export function automatico(c: Cuadro): Partial<Ajustes> {
  const H = new Uint32Array(256), { d } = c; let n = 0, r = 0, g = 0, b = 0, sat = 0; for (let i = 0; i < d.length; i += 4) { if (d[i + 3] < 128) continue; const y = (d[i] * 77 + d[i + 1] * 150 + d[i + 2] * 29) >> 8; H[y]++; n++; if (y > 20 && y < 235) { r += d[i]; g += d[i + 1]; b += d[i + 2]; } sat += Math.max(d[i], d[i + 1], d[i + 2]) - Math.min(d[i], d[i + 1], d[i + 2]); } if (!n) return {};
  const en = (p: number) => { let s = 0; for (let i = 0; i < 256; i++) if ((s += H[i]) >= n * p) return i; return 255; }, lo = en(0.01), hi = en(0.99), me = en(0.5), q1 = en(0.2), q3 = en(0.85), z = (v: number, t: number) => Math.round(Math.max(-t, Math.min(t, v))); let luz = Math.log2(Math.log(Math.max(8, me) / 255) / Math.log(0.46)) * 75 * 0.55; if (hi > 250 && luz > 0) luz *= 0.6; const rango = hi - lo, med = (r + g + b) / 3 || 1;
  return { luz: z(luz, 45), contraste: z((225 - rango) * 0.42, 38), sombras: z((60 - q1) * 0.55, 40) > 0 ? z((60 - q1) * 0.55, 40) : 0, luces: q3 > 215 ? z((215 - q3) * 0.9, 40) : 0, calidez: z(((b - r) / med) * 34, 16), matiz: z(((g - (r + b) / 2) / med) * 30, 10), viveza: z((70 - sat / n) * 0.45, 30) > 0 ? z((70 - sat / n) * 0.45, 30) : 6, saturacion: 0, nitidez: 14 };
}
