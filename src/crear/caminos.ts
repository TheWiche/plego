// Trazados: solo M, L, C y Z en absoluto, para que sirvan igual en pantalla y en PDF.
export const n2 = (x: number) => +x.toFixed(2);
type P = [number, number]; export type Mat = [number, number, number, number, number, number];
export type Orden = [c: 'M' | 'L' | 'C' | 'Z', ...n: number[]];
const guardados = new Map<string, Orden[]>();
export function ordenes(d: string): Orden[] { let o = guardados.get(d); if (!o) { o = []; for (const m of d.matchAll(/([MLCZ])([^MLCZ]*)/g)) { const ns = (m[2].match(/-?\d*\.?\d+(?:e-?\d+)?/g) ?? []).map(Number), k = m[1] as Orden[0], q = k === 'C' ? 6 : k === 'Z' ? 0 : 2; if (!q) o.push(['Z']); else for (let i = 0; i + q <= ns.length; i += q) o.push([k === 'M' && i ? 'L' : k, ...ns.slice(i, i + q)]); } if (guardados.size > 3000) guardados.clear(); guardados.set(d, o); } return o; }
export const mat = (d: string, [a, b, c, e, f, g]: Mat) => ordenes(d).map(([k, ...n]) => { let s = k as string; for (let i = 0; i < n.length; i += 2) s += `${i ? ' ' : ''}${n2(a * n[i] + c * n[i + 1] + f)} ${n2(b * n[i] + e * n[i + 1] + g)}`; return s; }).join('');
export const mueve = (d: string, x: number, y: number) => mat(d, [1, 0, 0, 1, x, y]), escala = (d: string, k: number, q = k) => mat(d, [k, 0, 0, q, 0, 0]);
/** Gira `g` grados alrededor de un punto. */
export const gira = (d: string, g: number, x = 0, y = 0) => { const r = (g * Math.PI) / 180, c = Math.cos(r), s = Math.sin(r); return mat(d, [c, s, -s, c, x - c * x + s * y, y - s * x - c * y]); };
const K = 0.5523;
export const elipse = (x: number, y: number, a: number, b = a) => `M${n2(x + a)} ${n2(y)}C${n2(x + a)} ${n2(y + b * K)} ${n2(x + a * K)} ${n2(y + b)} ${n2(x)} ${n2(y + b)}C${n2(x - a * K)} ${n2(y + b)} ${n2(x - a)} ${n2(y + b * K)} ${n2(x - a)} ${n2(y)}C${n2(x - a)} ${n2(y - b * K)} ${n2(x - a * K)} ${n2(y - b)} ${n2(x)} ${n2(y - b)}C${n2(x + a * K)} ${n2(y - b)} ${n2(x + a)} ${n2(y - b * K)} ${n2(x + a)} ${n2(y)}Z`;
/** Rectángulo con radios (uno o los cuatro, desde arriba a la izquierda en el sentido del reloj). */
export function caja(x: number, y: number, w: number, h: number, r: number | number[] = 0) { const m = Math.min(w, h) / 2, [a, b, c, d] = (Array.isArray(r) ? r : [r, r, r, r]).map((v) => Math.min(Math.max(0, v), m)), q = 1 - K, t = (n: number) => n2(n), X = x + w, Y = y + h; return `M${t(x + a)} ${t(y)}L${t(X - b)} ${t(y)}` + (b ? `C${t(X - b * q)} ${t(y)} ${t(X)} ${t(y + b * q)} ${t(X)} ${t(y + b)}` : '') + `L${t(X)} ${t(Y - c)}` + (c ? `C${t(X)} ${t(Y - c * q)} ${t(X - c * q)} ${t(Y)} ${t(X - c)} ${t(Y)}` : '') + `L${t(x + d)} ${t(Y)}` + (d ? `C${t(x + d * q)} ${t(Y)} ${t(x)} ${t(Y - d * q)} ${t(x)} ${t(Y - d)}` : '') + `L${t(x)} ${t(y + a)}` + (a ? `C${t(x)} ${t(y + a * q)} ${t(x + a * q)} ${t(y)} ${t(x + a)} ${t(y)}` : '') + 'Z'; }
export const poli = (ps: P[], cierra = true) => ps.map(([x, y], i) => `${i ? 'L' : 'M'}${n2(x)} ${n2(y)}`).join('') + (cierra ? 'Z' : '');
/** Curva suave que pasa por los puntos. */
export function suave(ps: P[], cierra = true, t = 1) { const n = ps.length, g = (i: number) => (cierra ? ps[(i + n) % n] : ps[Math.max(0, Math.min(n - 1, i))]); let d = `M${n2(ps[0][0])} ${n2(ps[0][1])}`; for (let i = 0; i < (cierra ? n : n - 1); i++) { const a = g(i - 1), b = g(i), c = g(i + 1), e = g(i + 2), k = t / 6; d += `C${n2(b[0] + (c[0] - a[0]) * k)} ${n2(b[1] + (c[1] - a[1]) * k)} ${n2(c[0] - (e[0] - b[0]) * k)} ${n2(c[1] - (e[1] - b[1]) * k)} ${n2(c[0])} ${n2(c[1])}`; } return d + (cierra ? 'Z' : ''); }
/** Azar que siempre sale igual. */
export const azar = (s: number) => () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
/** Silueta de una foto en su caja. */
export function silueta(m: string | undefined, w: number, h: number, rad = 0): string {
  if (m === 'circulo') return elipse(w / 2, h / 2, w / 2, h / 2); if (m === 'arco') { const r = Math.min(w / 2, h); return `M0 ${n2(h)}L0 ${n2(r)}C0 ${n2(r * (1 - K))} ${n2(w / 2 - (w / 2) * K)} 0 ${n2(w / 2)} 0C${n2(w / 2 + (w / 2) * K)} 0 ${n2(w)} ${n2(r * (1 - K))} ${n2(w)} ${n2(r)}L${n2(w)} ${n2(h)}Z`; }
  if (m === 'mancha') return escala(mancha(5), w / 100, h / 100); if (m === 'hoja') return caja(0, 0, w, h, [Math.min(w, h) / 2, 0, Math.min(w, h) / 2, 0]); if (m === 'hex') return poli([[w / 2, 0], [w, h * 0.25], [w, h * 0.75], [w / 2, h], [0, h * 0.75], [0, h * 0.25]]);
  if (m === 'flor') { const ps: P[] = []; for (let i = 0; i < 48; i++) { const a = (i / 48) * Math.PI * 2, r = 0.44 + 0.06 * Math.cos(a * 8); ps.push([w * (0.5 + r * Math.cos(a)), h * (0.5 + r * Math.sin(a))]); } return suave(ps); }
  if (m === 'papel') { const e = Math.min(w, h) * 0.16; return poli([[e, 0], [w, 0], [w, h], [0, h], [0, e]]); } return caja(0, 0, w, h, rad);
}
export function mancha(s: number, n = 9, v = 0.26) { const r = azar(s), ps: P[] = Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2, q = 50 * (1 - v * r()); return [50 + q * Math.cos(a), 50 + q * Math.sin(a)]; }), xs = ps.map((p) => p[0]), ys = ps.map((p) => p[1]), [a, b, c, d] = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)]; return suave(ps.map(([x, y]) => [((x - a) / (c - a)) * 100, ((y - b) / (d - b)) * 100])); }
