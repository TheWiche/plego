// Limpieza de fotos y escaneos: inclinación, iluminación y contraste. Trabaja con mapas de píxeles, sin librerías.

/** Luminancia en un byte por píxel. */
export function gris(im: ImageData): Uint8Array { const d = im.data, n = im.width * im.height, g = new Uint8Array(n); for (let i = 0, j = 0; i < n; i++, j += 4) g[i] = (d[j] * 77 + d[j + 1] * 150 + d[j + 2] * 29) >> 8; return g; }
/** Reduce por bloques (promedio). */
export function mengua(g: Uint8Array, w: number, h: number, f: number) { const W = Math.floor(w / f), H = Math.floor(h / f), o = new Uint8Array(W * H); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { let s = 0; for (let b = 0; b < f; b++) { const k = (y * f + b) * w + x * f; for (let a = 0; a < f; a++) s += g[k + a]; } o[y * W + x] = s / (f * f); } return { g: o, w: W, h: H }; }
/** Brillo del papel en cada zona: sirve para borrar sombras. Devuelve una malla pequeña ya suavizada. */
export function fondo(g: Uint8Array, w: number, h: number, celda = Math.max(8, Math.round(Math.max(w, h) / 60))) {
  const W = Math.ceil(w / celda), H = Math.ceil(h / celda), m = new Float32Array(W * H), hist = new Uint32Array(256);
  for (let cy = 0; cy < H; cy++) for (let cx = 0; cx < W; cx++) { hist.fill(0); let n = 0; for (let y = cy * celda; y < Math.min(h, (cy + 1) * celda); y += 1 + (celda >> 4)) for (let x = cx * celda; x < Math.min(w, (cx + 1) * celda); x += 1 + (celda >> 4)) { hist[g[y * w + x]]++; n++; } let q = n * 0.12, v = 255; while (v > 0 && (q -= hist[v]) > 0) v--; m[cy * W + cx] = v; }
  // Las celdas llenas de tinta o foto toman el papel de sus vecinas
  const R = 2, max = new Float32Array(W * H); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { let v = 0; for (let b = -R; b <= R; b++) for (let a = -R; a <= R; a++) { const X = x + a, Y = y + b; if (X >= 0 && Y >= 0 && X < W && Y < H) v = Math.max(v, m[Y * W + X]); } max[y * W + x] = v; }
  let a = max; for (let k = 0; k < 3; k++) { const o = new Float32Array(W * H); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { let s = 0, n = 0; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const X = x + dx, Y = y + dy; if (X >= 0 && Y >= 0 && X < W && Y < H) { s += a[Y * W + X]; n++; } } o[y * W + x] = s / n; } a = o; }
  return { m: a, W, H, celda };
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
  if (f === 'original') return im; const { width: w, height: h, data: d } = im, g = gris(im), fo = fondo(g, w, h), n = w * h;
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
