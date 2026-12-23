// Escáner: encuentra la hoja en una foto, la endereza y calcula sus proporciones reales. Sin librerías.
export interface Punto { x: number; y: number }
/** Arriba izquierda, arriba derecha, abajo derecha, abajo izquierda; de 0 a 1 sobre la foto. */
export type Esquinas = [Punto, Punto, Punto, Punto];
export const ENTERA: Esquinas = [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 1, y: 1 }, { x: 0, y: 1 }];

/** Canal desenfocado: luz y dos de color, porque una hoja blanca sobre una mesa clara se distingue mejor por el tono. */
function canales(im: ImageData): Float32Array[] {
  const { width: w, height: h, data: d } = im, n = w * h, cs = [new Float32Array(n), new Float32Array(n), new Float32Array(n)], t = new Float32Array(n);
  for (let i = 0, j = 0; i < n; i++, j += 4) { const r = d[j], g = d[j + 1], b = d[j + 2]; cs[0][i] = 0.3 * r + 0.59 * g + 0.11 * b; cs[1][i] = (r - g) * 0.9; cs[2][i] = ((r + g) / 2 - b) * 0.9; }
  for (const c of cs) for (let k = 0; k < 2; k++) {
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w, a = c[i + Math.max(0, x - 2)], b = c[i + Math.max(0, x - 1)], e = c[i + Math.min(w - 1, x + 1)], f = c[i + Math.min(w - 1, x + 2)]; t[i + x] = (a + 4 * b + 6 * c[i + x] + 4 * e + f) / 16; }
    for (let y = 0; y < h; y++) { const a = Math.max(0, y - 2) * w, b = Math.max(0, y - 1) * w, o = y * w, e = Math.min(h - 1, y + 1) * w, f = Math.min(h - 1, y + 2) * w; for (let x = 0; x < w; x++) c[o + x] = (t[a + x] + 4 * t[b + x] + 6 * t[o + x] + 4 * t[e + x] + t[f + x]) / 16; }
  } return cs;
}
interface Recta { t: number; c: number; s: number; r: number; v: number }
const cruza = (a: Recta, b: Recta): Punto | null => { const d = a.c * b.s - a.s * b.c; return Math.abs(d) < 0.2 ? null : { x: (a.r * b.s - b.r * a.s) / d, y: (a.c * b.r - b.c * a.r) / d }; };
const area = (q: Punto[]) => { let s = 0; q.forEach((p, i) => { const n = q[(i + 1) % q.length]; s += p.x * n.y - n.x * p.y; }); return s / 2; };
/** Ordena las esquinas en el sentido de las agujas del reloj empezando por la de arriba a la izquierda. */
export function ordena(q: Punto[]): Esquinas { const cx = q.reduce((a, p) => a + p.x, 0) / 4, cy = q.reduce((a, p) => a + p.y, 0) / 4, o = [...q].sort((a, b) => Math.atan2(a.y - cy, a.x - cx) - Math.atan2(b.y - cy, b.x - cx)); let k = 0, m = 1e9; o.forEach((p, i) => { const s = p.x - cx + (p.y - cy); if (s < m) { m = s; k = i; } }); return [0, 1, 2, 3].map((i) => o[(k + i) % 4]) as Esquinas; }
export const convexa = (q: Punto[]) => { let s = 0; for (let i = 0; i < 4; i++) { const a = q[i], b = q[(i + 1) % 4], c = q[(i + 2) % 4], z = (b.x - a.x) * (c.y - b.y) - (b.y - a.y) * (c.x - b.x); if (Math.abs(z) < 1e-9) return false; if (!s) s = Math.sign(z); else if (Math.sign(z) !== s) return false; } return true; };

/** Busca la hoja en una imagen pequeña (unos 360 píxeles). `nota` va de 0 a 1. */
export function detecta(im: ImageData): { esq: Esquinas; nota: number } | null {
  const { width: w, height: h } = im, n = w * h, cs = canales(im), mag = new Float32Array(n), gx = new Float32Array(n), gy = new Float32Array(n);
  for (const c of cs) for (let y = 1; y < h - 1; y++) for (let x = 1, i = y * w + 1; x < w - 1; x++, i++) { const a = c[i - w - 1], b = c[i - w], e = c[i - w + 1], f = c[i - 1], g = c[i + 1], j = c[i + w - 1], k = c[i + w], l = c[i + w + 1], X = e + 2 * g + l - a - 2 * f - j, Y = j + 2 * k + l - a - 2 * b - e, m = Math.hypot(X, Y); if (m > mag[i]) { mag[i] = m; gx[i] = X / (m || 1); gy[i] = Y / (m || 1); } }
  // Solo la cresta de cada borde
  const hist = new Uint32Array(512); for (let i = 0; i < n; i++) hist[Math.min(511, mag[i] | 0)]++; let q = n * 0.86, um = 0; while (um < 511 && (q -= hist[um]) > 0) um++; um = Math.max(7, Math.min(um, 60));
  const borde = new Uint8Array(n), xs: number[] = []; for (let y = 2; y < h - 2; y++) for (let x = 2, i = y * w + 2; x < w - 2; x++, i++) { const m = mag[i]; if (m < um) continue; const dx = Math.round(gx[i]), dy = Math.round(gy[i]) * w; if (m >= mag[i + dx + dy] && m > mag[i - dx - dy]) { borde[i] = 1; xs.push(i); } }
  if (xs.length < 60) return null;
  // Rectas: cada punto vota solo cerca de la dirección de su borde
  const T = 180, D = Math.ceil(Math.hypot(w, h)), R = 2 * D + 1, ac = new Float32Array(T * R), co = Array.from({ length: T }, (_, t) => Math.cos((t * Math.PI) / T)), si = co.map((_, t) => Math.sin((t * Math.PI) / T));
  for (const i of xs) { const x = i % w, y = (i / w) | 0, t0 = Math.round((Math.atan2(gy[i], gx[i]) * T) / Math.PI), p = Math.min(1.6, 0.6 + mag[i] / 90); for (let k = -5; k <= 5; k++) { const t = (t0 + k + 2 * T) % T, r = x * co[t] + y * si[t] + D, a = Math.floor(r), f = r - a, z = t * R + a, pk = p * (1 - Math.abs(k) / 9); ac[z] += pk * (1 - f); ac[z + 1] += pk * f; } }
  const rectas: Recta[] = [], min = Math.min(w, h) * 0.14, cand: [number, number, number][] = []; for (let t = 0; t < T; t++) for (let r = 1; r < R - 1; r++) { const v = ac[t * R + r]; if (v > min && v >= ac[t * R + r - 1] && v > ac[t * R + r + 1] && v >= ac[((t + 1) % T) * R + (t + 1 < T ? r : 2 * D - r)] && v > ac[((t + T - 1) % T) * R + (t ? r : 2 * D - r)]) cand.push([v, t, r]); }
  cand.sort((a, b) => b[0] - a[0]); for (const [v, t, r] of cand) { const c = co[t], s = si[t], rr = r - D; if (rectas.some((o) => { const dt = Math.abs(o.t - t), da = Math.min(dt, T - dt), or = dt > T / 2 ? -o.r : o.r, x = w / 2, y = h / 2, d = Math.abs(x * c + y * s - rr - (dt > T / 2 ? -1 : 1) * (x * o.c + y * o.s - o.r)); return da < 6 && (Math.abs(or - rr) < 7 || d < 7); })) continue; rectas.push({ t, c, s, r: rr, v }); if (rectas.length >= 26) break; }
  // Parejas de lados enfrentados y, con ellas, cuadriláteros
  const dif = (a: number, b: number) => { const d = Math.abs(a - b) % T; return Math.min(d, T - d); }, pares: [Recta, Recta, number][] = [], cx = w / 2, cy = h / 2, dist = (a: Recta) => cx * a.c + cy * a.s - a.r; for (let i = 0; i < rectas.length; i++) for (let j = i + 1; j < rectas.length; j++) { const a = rectas[i], b = rectas[j]; if (dif(a.t, b.t) > 32) continue; const sg = Math.abs(a.t - b.t) > T / 2 ? -1 : 1; if (Math.abs(dist(a) - sg * dist(b)) < Math.min(w, h) * 0.17) continue; pares.push([a, b, sg]); }
  const apoyo = (a: Punto, b: Punto) => { const L = Math.hypot(b.x - a.x, b.y - a.y), nx = -(b.y - a.y) / L, ny = (b.x - a.x) / L, m = Math.max(12, Math.round(L / 2.5)); let s = 0, t = 0, dentro = 0; const cabo = [0, 0], nc = [0, 0]; for (let k = 0; k <= m; k++) { const f = 0.02 + (0.96 * k) / m, x = a.x + (b.x - a.x) * f, y = a.y + (b.y - a.y) * f, z = f < 0.18 ? 0 : f > 0.82 ? 1 : -1; if (z >= 0) nc[z]++; if (x < 2 || y < 2 || x > w - 3 || y > h - 3) { t += 0.55; s += 0.12; if (z >= 0) cabo[z] += 0.5; continue; } t++; for (const o of [0, 1, -1, 2, -2]) { const X = Math.round(x + nx * o), Y = Math.round(y + ny * o); if (X < 1 || Y < 1 || X >= w - 1 || Y >= h - 1) continue; const i = Y * w + X; if (borde[i] && Math.abs(gx[i] * nx + gy[i] * ny) > 0.86) { s++; if (z >= 0) cabo[z]++; dentro += gx[i] * nx + gy[i] * ny > 0 ? 1 : -1; break; } } } return { s: s / t, dentro: dentro / t, ini: Math.min(1, (cabo[0] / nc[0]) * 1.25), fin: Math.min(1, (cabo[1] / nc[1]) * 1.25) }; };
  // Si dos lados enfrentados siguen más allá de la esquina, el papel no acaba ahí: es una franja o un renglón de dentro
  const sigue = (a: Punto, b: Punto) => { const L = Math.hypot(b.x - a.x, b.y - a.y), tx = (b.x - a.x) / L, ty = (b.y - a.y) / L, l = Math.max(12, L * 0.13); let s = 0, t = 0; for (let k = 0; k <= 12; k++) { const d = 4 + (l * k) / 12, x = b.x + tx * d, y = b.y + ty * d; t++; if (x < 3 || y < 3 || x > w - 4 || y > h - 4) continue; for (const o of [0, 1, -1, 2, -2]) { const i = Math.round(y + tx * o) * w + Math.round(x - ty * o); if (borde[i] && Math.abs(gx[i] * -ty + gy[i] * tx) > 0.86) { s++; break; } } } return s / t; };
  let mejor: { q: Esquinas; nota: number } | null = null; const mg = 0.06, vale = (p: Punto) => p.x > -w * mg && p.x < w * (1 + mg) && p.y > -h * mg && p.y < h * (1 + mg), cache = new Map<string, ReturnType<typeof apoyo>>();
  for (let i = 0; i < pares.length; i++) for (let j = i + 1; j < pares.length; j++) {
    const [a, b] = pares[i], [c, d] = pares[j]; if (dif(a.t, c.t) < 48 || dif(b.t, d.t) < 48 || dif(a.t, d.t) < 48 || dif(b.t, c.t) < 48) continue; const p1 = cruza(a, c), p2 = cruza(a, d), p3 = cruza(b, d), p4 = cruza(b, c); if (!p1 || !p2 || !p3 || !p4 || ![p1, p2, p3, p4].every(vale)) continue;
    const Q = ordena([p1, p2, p3, p4]); if (!convexa(Q)) continue; const A = Math.abs(area(Q)) / (w * h); if (A < 0.1) continue; const lados = [0, 1, 2, 3].map((k) => Math.hypot(Q[(k + 1) % 4].x - Q[k].x, Q[(k + 1) % 4].y - Q[k].y)); if (Math.min(...lados) < Math.min(w, h) * 0.16 || Math.max(lados[0], lados[2]) > 3.2 * Math.min(lados[0], lados[2]) || Math.max(lados[1], lados[3]) > 3.2 * Math.min(lados[1], lados[3])) continue;
    const cota = (0.42 + 0.58 * Math.sqrt(Math.min(1, A / 0.72))); if (mejor && cota * 1.12 <= mejor.nota) continue; const ap = [0, 1, 2, 3].map((k) => { const u = Q[k], v = Q[(k + 1) % 4], kk = `${u.x | 0},${u.y | 0},${v.x | 0},${v.y | 0}`; let r = cache.get(kk); if (!r) cache.set(kk, (r = apoyo(u, v))); return r; });
    const s = ap.map((x) => x.s), m = Math.min(...s), media = (s[0] + s[1] + s[2] + s[3]) / 4; if (m < 0.22 || media < 0.42) continue; const claro = ap.reduce((x, y) => x + y.dentro, 0) / 4; let nota = (0.62 * media + 0.38 * m) * cota * (1 + 0.12 * Math.max(0, claro)); { let c = 0; for (let k = 0; k < 4; k++) c += Math.min(ap[k].ini, ap[(k + 3) % 4].fin) / 4; nota *= 0.62 + 0.38 * c; /* en una hoja de verdad los lados llegan hasta las esquinas */ } if (mejor && nota <= mejor.nota) continue; for (let k = 0; k < 4; k++) nota *= 1 - 0.4 * Math.min(sigue(Q[(k + 3) % 4], Q[k]), sigue(Q[(k + 2) % 4], Q[(k + 1) % 4])); if (!mejor || nota > mejor.nota) mejor = { q: Q, nota };
  }
  if (!mejor || mejor.nota < 0.36) return null; const afinada = afina(cs[0], w, h, mejor.q); return { esq: afinada.map((p) => ({ x: Math.min(1, Math.max(0, p.x / w)), y: Math.min(1, Math.max(0, p.y / h)) })) as Esquinas, nota: Math.min(1, mejor.nota) };
}
/** Ajusta cada lado al borde real que tiene cerca y recalcula las esquinas donde se cruzan. */
export function afina(g: Float32Array | Uint8Array, w: number, h: number, q: Esquinas, alcance = Math.max(3, Math.round(Math.max(w, h) / 110))): Esquinas {
  const val = (x: number, y: number) => { const a = Math.min(w - 2, Math.max(0, x)), b = Math.min(h - 2, Math.max(0, y)), i = Math.floor(a), j = Math.floor(b), p = a - i, r = b - j, k = j * w + i; return (g[k] * (1 - p) + g[k + 1] * p) * (1 - r) + (g[k + w] * (1 - p) + g[k + w + 1] * p) * r; };
  const rs = [0, 1, 2, 3].map((k) => {
    const a = q[k], b = q[(k + 1) % 4], L = Math.hypot(b.x - a.x, b.y - a.y) || 1, tx = (b.x - a.x) / L, ty = (b.y - a.y) / L, nx = -ty, ny = tx, ps: { u: number; d: number; m: number }[] = []; const N = 60;
    for (let i = 0; i < N; i++) { const u = L * (0.05 + (0.9 * i) / (N - 1)), x = a.x + tx * u, y = a.y + ty * u; if (x < 3 || y < 3 || x > w - 4 || y > h - 4) continue; let bd = 0, bm = 0; for (let d = -alcance; d <= alcance; d += 0.5) { const m = Math.abs(val(x + nx * (d + 1.5), y + ny * (d + 1.5)) - val(x + nx * (d - 1.5), y + ny * (d - 1.5))) * (1 - 0.35 * Math.abs(d / alcance)); if (m > bm) { bm = m; bd = d; } } if (bm > 5) ps.push({ u, d: bd, m: bm }); }
    let m = 0, c = 0; if (ps.length >= 12) { let usa = ps; for (let v = 0; v < 4; v++) { let S = 0, Su = 0, Sd = 0, Suu = 0, Sud = 0; for (const p of usa) { S += 1; Su += p.u; Sd += p.d; Suu += p.u * p.u; Sud += p.u * p.d; } const det = S * Suu - Su * Su; if (!det) break; m = (S * Sud - Su * Sd) / det; c = (Sd - m * Su) / S; const res = usa.map((p) => Math.abs(p.d - m * p.u - c)).sort((x, y) => x - y), t = Math.max(0.6, 2.2 * res[Math.floor(res.length / 2)]); const nu = ps.filter((p) => Math.abs(p.d - m * p.u - c) <= t); if (nu.length < 10) break; usa = nu; } }
    const p = { x: a.x + nx * c, y: a.y + ny * c }, r = { x: b.x + nx * (c + m * L), y: b.y + ny * (c + m * L) }, l = Math.hypot(r.x - p.x, r.y - p.y) || 1, C = -(r.y - p.y) / l, S = (r.x - p.x) / l; return { t: 0, c: C, s: S, r: p.x * C + p.y * S, v: 0 };
  });
  const out = [0, 1, 2, 3].map((k) => { const p = cruza(rs[(k + 3) % 4], rs[k]); return p && Math.hypot(p.x - q[k].x, p.y - q[k].y) < alcance * 3.2 ? p : q[k]; }) as Esquinas; return convexa(out) ? out : q;
}

/** Ancho y alto de la hoja en píxeles de la foto, deshaciendo la perspectiva (método de Zhang para pizarras). */
export function medida(q: Esquinas, w: number, h: number): { ancho: number; alto: number } {
  const d = (a: Punto, b: Punto) => Math.hypot((a.x - b.x) * w, (a.y - b.y) * h), ancho = Math.max(d(q[0], q[1]), d(q[3], q[2])), alto = Math.max(d(q[0], q[3]), d(q[1], q[2])); type V = [number, number, number]; const m = ([0, 1, 3, 2] as const).map((i) => [(q[i].x - 0.5) * w, (q[i].y - 0.5) * h, 1] as V), x = (a: V, b: V): V => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], e = (a: V, b: V) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const [m1, m2, m3, m4] = m, k2 = e(x(m1, m4), m3) / e(x(m2, m4), m3), k3 = e(x(m1, m4), m2) / e(x(m3, m4), m2), n2 = m2.map((v, i) => k2 * v - m1[i]) as V, n3 = m3.map((v, i) => k3 * v - m1[i]) as V, G = Math.max(w, h); let r = ancho / alto;
  if (Number.isFinite(k2) && Number.isFinite(k3)) { // Con la óptica normal de un móvil; si la foto permite calcularla y así sale un papel conocido, con esa
    const con = (f2: number) => Math.sqrt(((n2[0] ** 2 + n2[1] ** 2) / f2 + n2[2] ** 2) / ((n3[0] ** 2 + n3[1] ** 2) / f2 + n3[2] ** 2)), raro = (z: number) => { const R = Math.max(z, 1 / z); return Math.min(Math.abs(R - 1.414), Math.abs(R - 1.294)); }, f2 = -(n2[0] * n3[0] + n2[1] * n3[1]) / (n2[2] * n3[2]), z1 = con((0.76 * G) ** 2), z2 = f2 > (0.5 * G) ** 2 && f2 < (2.6 * G) ** 2 ? con(f2) : z1, z = raro(z1) < 0.06 || raro(z2) > 0.04 ? z1 : z2; if (z > r * 0.6 && z < r * 1.7) r = z; }
  return ancho / alto > r ? { ancho, alto: ancho / r } : { ancho: alto * r, alto };
}
/** Transformación que lleva el rectángulo de salida al cuadrilátero de la foto. */
function homografia(q: Punto[]): number[] {
  const [a, b, c, d] = q, dx1 = b.x - c.x, dx2 = d.x - c.x, dx3 = a.x - b.x + c.x - d.x, dy1 = b.y - c.y, dy2 = d.y - c.y, dy3 = a.y - b.y + c.y - d.y; let g = 0, hh = 0; const det = dx1 * dy2 - dx2 * dy1; if (Math.abs(det) > 1e-9) { g = (dx3 * dy2 - dx2 * dy3) / det; hh = (dx1 * dy3 - dx3 * dy1) / det; }
  return [b.x - a.x + g * b.x, d.x - a.x + hh * d.x, a.x, b.y - a.y + g * b.y, d.y - a.y + hh * d.y, a.y, g, hh];
}
/** Recorta la hoja y la deja plana, con interpolación suave. */
export function aplana(im: ImageData, q: Esquinas, W: number, H: number): ImageData {
  const { width: w, height: h, data: s } = im, o = new ImageData(W, H), d = o.data, m = homografia(q.map((p) => ({ x: p.x * w - 0.5, y: p.y * h - 0.5 }))), mx = w - 1.001, my = h - 1.001;
  for (let y = 0, k = 0; y < H; y++) { const v = (y + 0.5) / H, ax = m[1] * v + m[2], ay = m[4] * v + m[5], az = m[7] * v + 1; for (let x = 0; x < W; x++, k += 4) { const u = (x + 0.5) / W, z = 1 / (m[6] * u + az); let X = (m[0] * u + ax) * z, Y = (m[3] * u + ay) * z; X = X < 0 ? 0 : X > mx ? mx : X; Y = Y < 0 ? 0 : Y > my ? my : Y; const i = X | 0, j = Y | 0, p = X - i, r = Y - j, a = (j * w + i) * 4, b = a + w * 4, k1 = (1 - p) * (1 - r), k2 = p * (1 - r), k3 = (1 - p) * r, k4 = p * r; d[k] = s[a] * k1 + s[a + 4] * k2 + s[b] * k3 + s[b + 4] * k4; d[k + 1] = s[a + 1] * k1 + s[a + 5] * k2 + s[b + 1] * k3 + s[b + 5] * k4; d[k + 2] = s[a + 2] * k1 + s[a + 6] * k2 + s[b + 2] * k3 + s[b + 6] * k4; d[k + 3] = 255; } } return o;
}
/** Gira un mapa de píxeles en cuartos de vuelta. */
export function cuarto(im: ImageData, giro: number): ImageData { const g = (((giro / 90) % 4) + 4) % 4; if (!g) return im; const { width: w, height: h } = im, o = new ImageData(g % 2 ? h : w, g % 2 ? w : h), a = new Uint32Array(im.data.buffer, im.data.byteOffset, w * h), b = new Uint32Array(o.data.buffer); for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i++) b[g === 1 ? x * h + (h - 1 - y) : g === 2 ? (h - 1 - y) * w + (w - 1 - x) : (w - 1 - x) * h + y] = a[i]; return o; }
/** Nitidez de la foto: por debajo de 1 está movida o desenfocada. */
export function nitidez(im: ImageData): number { const { width: w, height: h, data: d } = im, g = new Float32Array(w * h); for (let i = 0; i < g.length; i++) g[i] = d[i * 4] * 0.3 + d[i * 4 + 1] * 0.59 + d[i * 4 + 2] * 0.11; const v: number[] = []; for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) { const i = y * w + x; v.push(Math.abs(4 * g[i] - g[i - 1] - g[i + 1] - g[i - w] - g[i + w])); } v.sort((a, b) => a - b); return (v[Math.floor(v.length * 0.985)] ?? 0) / 22; }
export const PAPEL_ESC: Record<string, { ancho: number; alto: number }> = { a4: { ancho: 595.28, alto: 841.89 }, carta: { ancho: 612, alto: 792 } };
/** Tamaño de la página: reconoce A4 y Carta por sus proporciones; lo demás conserva las suyas. */
export function tamano(ancho: number, alto: number, papel: string, america = /^(en-US|en-CA|es-(MX|CO|VE|CL|GT|CR|PA|DO|SV|HN|NI|PR|US))/i.test(navigator.language)): { ancho: number; alto: number } {
  const hor = ancho > alto, r = Math.max(ancho, alto) / Math.min(ancho, alto), gira = (p: { ancho: number; alto: number }) => (hor ? { ancho: p.alto, alto: p.ancho } : p); if (PAPEL_ESC[papel]) return gira(PAPEL_ESC[papel]); if (papel === 'auto') { if (america ? Math.abs(r - 1.294) < 0.07 : Math.abs(r - 1.294) < 0.035) return gira(PAPEL_ESC.carta); if (Math.abs(r - 1.414) < 0.11) return gira(PAPEL_ESC.a4); }
  const L = Math.min(841.89, 595.28 * r), C = L / r; return gira({ ancho: C, alto: L });
}
