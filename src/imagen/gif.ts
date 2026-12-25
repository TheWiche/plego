// Lee y escribe GIF animados: paleta por fotograma cuando compensa, solo se guarda lo que cambia y compresión LZW con pérdida opcional.
import { GifReader } from 'omggif';
import type { Cuadro } from './escala';
import { indexa, paleta, type Paleta } from './cuantiza';
export interface Fotograma { c: Cuadro; /** centésimas de segundo */ t: number }
/** Recorre los fotogramas ya compuestos. El lienzo se reutiliza: hay que copiarlo si se guarda. */
export function* fotogramas(b: Uint8Array): Generator<Fotograma & { i: number; n: number }> {
  const g = new GifReader(b as any), n = g.numFrames(), w = g.width, h = g.height, d = new Uint8ClampedArray(w * h * 4); let guarda: Uint8ClampedArray | null = null;
  for (let i = 0; i < n; i++) { const f = g.frameInfo(i); if (f.disposal === 3) guarda = d.slice(); g.decodeAndBlitFrameRGBA(i, d as any); yield { c: { w, h, d }, t: f.delay, i, n }; if (f.disposal === 2) for (let y = f.y; y < f.y + f.height; y++) d.fill(0, (y * w + f.x) * 4, (y * w + f.x + f.width) * 4); else if (f.disposal === 3 && guarda) d.set(guarda); }
}
export function datosGif(b: Uint8Array) { const g = new GifReader(b as any); let t = 0; for (let i = 0; i < g.numFrames(); i++) t += g.frameInfo(i).delay || 10; return { w: g.width, h: g.height, n: g.numFrames(), t, vueltas: g.loopCount() }; }
class Bytes { b = new Uint8Array(1 << 16); n = 0; pon(v: number) { if (this.n === this.b.length) { const x = new Uint8Array(this.n * 2); x.set(this.b); this.b = x; } this.b[this.n++] = v; } corto(v: number) { this.pon(v & 255); this.pon((v >> 8) & 255); } todos(x: ArrayLike<number>) { for (let i = 0; i < x.length; i++) this.pon(x[i]); } fin() { return this.b.slice(0, this.n); } }
/** LZW. Con `perdida`, acepta el color de la cadena más larga aunque no sea exacto. */
function lzw(o: Bytes, ix: Uint8Array, bits: number, pal: Paleta, perdida: number, hueco: number) {
  const min = Math.max(2, bits), CL = 1 << min, FIN = CL + 1; o.pon(min); const blo = new Uint8Array(255); let bn = 0, ac = 0, an = 0, cod = min + 1; const echa = (c: number) => { ac |= c << an; an += cod; while (an >= 8) { blo[bn++] = ac & 255; ac >>>= 8; an -= 8; if (bn === 255) { o.pon(255); o.todos(blo); bn = 0; } } };
  const hijo = new Int16Array(4096), hermano = new Int16Array(4096), col = new Uint8Array(4096); let sig = FIN + 1; const limpia = () => { hijo.fill(-1); hermano.fill(-1); sig = FIN + 1; cod = min + 1; }; limpia(); echa(CL); const c = pal.c, dist = (a: number, b: number) => { const x = a * 4, y = b * 4, r = c[x] - c[y], g = c[x + 1] - c[y + 1], z = c[x + 2] - c[y + 2]; return r * r * 0.7 + g * g * 1.3 + z * z * 0.5; }, tope = perdida * perdida;
  let p = ix[0]; for (let i = 1; i < ix.length; i++) { const k = ix[i]; let q = hijo[p], mejor = -1, md = tope + 1; while (q !== -1) { if (col[q] === k) { mejor = q; break; } if (perdida && k !== hueco && col[q] !== hueco) { const e = dist(col[q], k); if (e < md) { md = e; mejor = q; } } q = hermano[q]; } if (mejor !== -1) { p = mejor; continue; } echa(p); if (sig < 4096) { if (sig === 1 << cod && cod < 12) cod++; col[sig] = k; hermano[sig] = hijo[p]; hijo[p] = sig++; } else { echa(CL); limpia(); } p = k; }
  echa(p); echa(FIN); if (an) { blo[bn++] = ac & 255; if (bn === 255) { o.pon(255); o.todos(blo); bn = 0; } } if (bn) { o.pon(bn); o.todos(blo.subarray(0, bn)); } o.pon(0);
}
export interface OpGif { colores: number; perdida: number; vueltas: number | null; difumina: number }
/** Escribe fotograma a fotograma, sin tenerlos todos en memoria. */
export class EscribeGif {
  private o = new Bytes(); private antes: Uint8ClampedArray | null = null; private ult: Fotograma | null = null; private w = 0; private h = 0; private n = 0; constructor(private op: OpGif) {}
  suma(f: Fotograma) { if (!this.n++) { this.w = f.c.w; this.h = f.c.h; const o = this.o; o.todos([71, 73, 70, 56, 57, 97]); o.corto(this.w); o.corto(this.h); o.todos([0x70, 0, 0]); if (this.op.vueltas !== null) { o.todos([0x21, 0xff, 11]); o.todos([...'NETSCAPE2.0'].map((x) => x.charCodeAt(0))); o.todos([3, 1]); o.corto(this.op.vueltas); o.pon(0); } } if (this.ult) this.escribe(this.ult, f); this.ult = { c: { ...f.c, d: f.c.d.slice() }, t: f.t }; }
  private escribe({ c, t }: Fotograma, sig: Fotograma | null) {
    const { w, h } = this, d = c.d, a = this.antes, tol = this.op.perdida ? 6 + this.op.perdida / 4 : 0; let x0 = 0, y0 = 0, x1 = w, y1 = h; const igual = (i: number) => a !== null && Math.abs(d[i] - a[i]) <= tol && Math.abs(d[i + 1] - a[i + 1]) <= tol && Math.abs(d[i + 2] - a[i + 2]) <= tol && d[i + 3] >= 128 && a[i + 3] >= 128;
    if (a) { x0 = w; y0 = h; x1 = y1 = 0; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (!igual((y * w + x) * 4)) { if (x < x0) x0 = x; if (x >= x1) x1 = x + 1; if (y < y0) y0 = y; if (y >= y1) y1 = y + 1; } if (x1 <= x0) { x0 = y0 = 0; x1 = y1 = 1; } }
    // Si el siguiente deja huecos donde ahora hay algo, este se borra al terminar
    let borra = false; if (sig) for (let i = 3; i < d.length; i += 4) if (d[i] >= 128 && sig.c.d[i] < 128) { borra = true; break; } if (borra) { x0 = y0 = 0; x1 = w; y1 = h; }
    const W = x1 - x0, H = y1 - y0, r = new Uint8ClampedArray(W * H * 4); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = ((y + y0) * w + x + x0) * 4, j = (y * W + x) * 4; if (a && igual(i)) continue; r[j] = d[i]; r[j + 1] = d[i + 1]; r[j + 2] = d[i + 2]; r[j + 3] = d[i + 3] < 128 ? 0 : 255; } const q: Cuadro = { w: W, h: H, d: r };
    const p = paleta([q], this.op.colores, true), ix = indexa(q, p, this.op.difumina, true), hueco = p.c[3] === 0 ? 0 : -1, bits = Math.max(1, Math.ceil(Math.log2(Math.max(2, p.n)))), o = this.o; o.todos([0x21, 0xf9, 4, ((borra ? 2 : 1) << 2) | (hueco === 0 ? 1 : 0)]); o.corto(Math.max(2, Math.round(t))); o.todos([0, 0, 0x2c]); o.corto(x0); o.corto(y0); o.corto(W); o.corto(H); o.pon(0x80 | (bits - 1)); for (let i = 0; i < 1 << bits; i++) { o.pon(p.c[i * 4] ?? 0); o.pon(p.c[i * 4 + 1] ?? 0); o.pon(p.c[i * 4 + 2] ?? 0); } lzw(o, ix, bits, p, this.op.perdida, hueco);
    if (borra) this.antes = null; else { /* se compara con el original que había al pintar, no con su versión en paleta */ const s = this.antes ?? new Uint8ClampedArray(w * h * 4); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const k = ix[y * W + x], j = ((y + y0) * w + x + x0) * 4; if (k === hueco) continue; s[j] = d[j]; s[j + 1] = d[j + 1]; s[j + 2] = d[j + 2]; s[j + 3] = 255; } this.antes = s; }
  }
  fin() { if (this.ult) this.escribe(this.ult, null); this.o.pon(0x3b); return this.o.fin(); }
}
