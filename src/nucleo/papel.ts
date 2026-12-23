// Limpieza de fotos y escaneos: inclinación, iluminación y contraste. Trabaja con mapas de píxeles, sin librerías.

/** Luminancia en un byte por píxel. */
export function gris(im: ImageData): Uint8Array { const d = im.data, n = im.width * im.height, g = new Uint8Array(n); for (let i = 0, j = 0; i < n; i++, j += 4) g[i] = (d[j] * 77 + d[j + 1] * 150 + d[j + 2] * 29) >> 8; return g; }
/** Reduce por bloques (promedio). */
export function mengua(g: Uint8Array, w: number, h: number, f: number) { const W = Math.floor(w / f), H = Math.floor(h / f), o = new Uint8Array(W * H); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { let s = 0; for (let b = 0; b < f; b++) { const k = (y * f + b) * w + x * f; for (let a = 0; a < f; a++) s += g[k + a]; } o[y * W + x] = s / (f * f); } return { g: o, w: W, h: H }; }
/** Brillo del papel en cada zona: sirve para borrar sombras. Lo que no es papel (fotos, franjas de color, tinta) se rellena con el papel de alrededor. */
export function fondo(g: Uint8Array, w: number, h: number, celda = Math.max(6, Math.round(Math.max(w, h) / 84)), im?: ImageData) {
  const W = Math.ceil(w / celda), H = Math.ceil(h / celda), N = W * H, m = new Float32Array(N), sat = new Float32Array(N), hist = new Uint32Array(256), paso = 1 + (celda >> 4), D = im?.data;
  for (let cy = 0; cy < H; cy++) for (let cx = 0; cx < W; cx++) { hist.fill(0); let n = 0, s = 0; for (let y = cy * celda; y < Math.min(h, (cy + 1) * celda); y += paso) for (let x = cx * celda; x < Math.min(w, (cx + 1) * celda); x += paso) { const i = y * w + x; hist[g[i]]++; n++; if (D) { const j = i * 4, a = D[j], b = D[j + 1], c = D[j + 2], M = a > b ? (a > c ? a : c) : b > c ? b : c, L = a < b ? (a < c ? a : c) : b < c ? b : c; s += (M - L) / (M + 12); } } let q = n * 0.14, v = 255; while (v > 0 && (q -= hist[v]) > 0) v--; m[cy * W + cx] = v; sat[cy * W + cx] = s / n; }
  const mueve = (a: Float32Array, R: number, f: (x: number, y: number) => number) => { const t = new Float32Array(N), o = new Float32Array(N); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { let v = a[y * W + x]; for (let k = Math.max(0, x - R); k <= Math.min(W - 1, x + R); k++) v = f(v, a[y * W + k]); t[y * W + x] = v; } for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { let v = t[y * W + x]; for (let k = Math.max(0, y - R); k <= Math.min(H - 1, y + R); k++) v = f(v, t[k * W + x]); o[y * W + x] = v; } return o; };
  const cerca = mueve(m, Math.round(Math.max(W, H) / 9), Math.max), top = [...m].sort((a, b) => a - b)[Math.floor(N * 0.9)] || 1, base = [...sat].filter((_, i) => m[i] > cerca[i] * 0.85).sort((a, b) => a - b), tono = base[base.length >> 1] ?? 0, papel = new Uint8Array(N); let hay = 0; for (let i = 0; i < N; i++) if (m[i] > cerca[i] * 0.46 && m[i] > top * 0.2 && sat[i] - tono < 0.17) { papel[i] = 1; hay++; }
  let a = mueve(mueve(m, 1, Math.max), 1, Math.min); if (hay < N * 0.08) { a = mueve(m, 2, Math.max); papel.fill(1); }
  else if (hay < N) { // se extiende el papel hacia dentro de lo que no lo es
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = y * W + x; if (papel[i]) continue; for (const [k, l] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) { const X = x + k, Y = y + l; if (X >= 0 && Y >= 0 && X < W && Y < H && papel[Y * W + X] === 1) { papel[i] = 2; break; } } } // el borde del bloque mezcla los dos
    const ok = Uint8Array.from(papel, (v) => (v === 1 ? 1 : 0)), b = Float32Array.from(a, (v, i) => (ok[i] ? v : 0)); let q: number[] = []; for (let i = 0; i < N; i++) if (!ok[i]) q.push(i);
    while (q.length) { const r: number[] = [], pon: [number, number][] = []; for (const i of q) { const x = i % W, y = (i / W) | 0; let s = 0, n = 0; for (let l = -1; l <= 1; l++) for (let k = -1; k <= 1; k++) { const X = x + k, Y = y + l; if (X >= 0 && Y >= 0 && X < W && Y < H && ok[Y * W + X]) { s += b[Y * W + X]; n++; } } if (n) pon.push([i, s / n]); else r.push(i); } if (!pon.length) break; for (const [i, v] of pon) { b[i] = v; ok[i] = 1; } q = r; }
    for (let k = 0; k < 30; k++) for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = y * W + x; if (papel[i] === 1) continue; let s = 0, n = 0; if (x) { s += b[i - 1]; n++; } if (x < W - 1) { s += b[i + 1]; n++; } if (y) { s += b[i - W]; n++; } if (y < H - 1) { s += b[i + W]; n++; } b[i] = s / n; } a = b; }
  const o = new Float32Array(N); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { let s = 0, n = 0; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const X = x + dx, Y = y + dy, p = dx && dy ? 1 : dx || dy ? 2 : 5; if (X >= 0 && Y >= 0 && X < W && Y < H) { s += a[Y * W + X] * p; n += p; } } o[y * W + x] = s / n; }
  return { m: o, W, H, celda };
}
/** Valor de la malla en un píxel, interpolado. */
export function enMalla(f: ReturnType<typeof fondo>, x: number, y: number) { const u = Math.min(f.W - 1, Math.max(0, x / f.celda - 0.5)), v = Math.min(f.H - 1, Math.max(0, y / f.celda - 0.5)), a = Math.floor(u), b = Math.floor(v), c = Math.min(f.W - 1, a + 1), d = Math.min(f.H - 1, b + 1), p = u - a, q = v - b; return (f.m[b * f.W + a] * (1 - p) + f.m[b * f.W + c] * p) * (1 - q) + (f.m[d * f.W + a] * (1 - p) + f.m[d * f.W + c] * p) * q; }

/** Inclinación del texto en grados (positiva = baja hacia la derecha) y lo claro que está. */
export function inclinacion(g0: Uint8Array, w0: number, h0: number, max = 8): { grados: number; nota: number } {
  const f = Math.max(1, Math.round(Math.max(w0, h0) / 1100)), { g, w, h } = f > 1 ? mengua(g0, w0, h0, f) : { g: g0, w: w0, h: h0 }, fo = fondo(g, w, h), xs: number[] = [], ys: number[] = [];
  for (let y = 1; y < h - 1; y++) for (let x = Math.round(w * 0.03); x < w * 0.97; x++) { const b = enMalla(fo, x, y), v = g[y * w + x]; if (v < b * 0.68 && !(g[(y + 1) * w + x] < b * 0.68)) { xs.push(x); ys.push(y); } } // solo el borde inferior de cada trazo: marca la línea base
  if (xs.length < 300) return { grados: 0, nota: 0 }; const paso = Math.max(1, Math.floor(xs.length / 60000)), H = h + w, nota = (a: number) => { const c = Math.cos(a), s = Math.sin(a), hi = new Float32Array(H + 2); for (let i = 0; i < xs.length; i += paso) hi[Math.round(ys[i] * c - xs[i] * s + w * 0.5)]++; let r = 0; for (let i = 1; i < H; i++) { const d = hi[i] - hi[i - 1]; r += d * d; } return r; };
  let mejor = 0, mn = -1; const prueba = (d: number) => { const n = nota((d * Math.PI) / 180); if (n > mn) { mn = n; mejor = d; } }; for (let d = -max; d <= max; d += 0.5) prueba(d); for (const p of [0.1, 0.02]) { const c = mejor; for (let k = -5; k <= 5; k++) prueba(c + k * p); }
  const cero = nota(0); return { grados: mn > cero * 1.04 ? Math.round(mejor * 100) / 100 : 0, nota: mn };
}
export type Filtro = 'original' | 'color' | 'documento' | 'gris' | 'bn';
/** Papel blanco y tinta nítida. Modifica la imagen que recibe. */
export function limpia(im: ImageData, f: Filtro): ImageData {
  if (f === 'original') return im; const { width: w, height: h, data: d } = im, g = gris(im), fo = fondo(g, w, h, undefined, im), n = w * h;
  if (f === 'bn') { // umbral local de Sauvola con integrales
    const R = Math.max(7, Math.round(Math.max(w, h) / 110)), I = new Float64Array((w + 1) * (h + 1)), Q = new Float64Array((w + 1) * (h + 1)); const nor = new Uint8Array(n); for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i++) nor[i] = Math.min(255, (g[i] * 250) / Math.max(40, enMalla(fo, x, y)));
    for (let y = 1; y <= h; y++) { let s = 0, q = 0; for (let x = 1; x <= w; x++) { const v = nor[(y - 1) * w + x - 1]; s += v; q += v * v; const k = y * (w + 1) + x; I[k] = I[k - w - 1] + s; Q[k] = Q[k - w - 1] + q; } }
    for (let y = 0, i = 0; y < h; y++) { const y0 = Math.max(0, y - R), y1 = Math.min(h, y + R + 1); for (let x = 0; x < w; x++, i++) { const x0 = Math.max(0, x - R), x1 = Math.min(w, x + R + 1), A = (y1 - y0) * (x1 - x0), s = I[y1 * (w + 1) + x1] - I[y0 * (w + 1) + x1] - I[y1 * (w + 1) + x0] + I[y0 * (w + 1) + x0], q = Q[y1 * (w + 1) + x1] - Q[y0 * (w + 1) + x1] - Q[y1 * (w + 1) + x0] + Q[y0 * (w + 1) + x0], m = s / A, ds = Math.sqrt(Math.max(0, q / A - m * m)), t = Math.min(208, m * (1 + 0.3 * (ds / 128 - 1))), v = nor[i] < t ? 0 : 255; d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = v; } } return im;
  }
  // Curva: el papel se va a blanco y la tinta se oscurece
  const curva = new Uint8Array(1024), A = f === 'color' ? 0.06 : 0.16, Z = f === 'color' ? 0.99 : 0.88; for (let i = 0; i < 1024; i++) { const x = Math.min(1, Math.max(0, (i / 800 - A) / (Z - A))); curva[i] = 255 * (f === 'color' ? x : x * x * (3 - 2 * x) * 0.5 + x * 0.5); }
  for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i += 4) { const b = 800 / Math.max(f === 'color' ? 90 : 45, enMalla(fo, x, y)); if (f === 'gris') { const v = curva[Math.min(1023, (g[i >> 2] * b) | 0)]; d[i] = d[i + 1] = d[i + 2] = v; } else { d[i] = curva[Math.min(1023, (d[i] * b) | 0)]; d[i + 1] = curva[Math.min(1023, (d[i + 1] * b) | 0)]; d[i + 2] = curva[Math.min(1023, (d[i + 2] * b) | 0)]; } }
  return im;
}
