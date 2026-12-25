// WebP animado: se abre en fotogramas y se vuelve a montar guardando solo lo que cambia.
import type { Cuadro } from './escala';
import type { Fotograma } from './gif';
import { junta } from './png';
const id = (b: Uint8Array, i: number) => String.fromCharCode(b[i], b[i + 1], b[i + 2], b[i + 3]), vista = (b: Uint8Array) => new DataView(b.buffer, b.byteOffset, b.byteLength), u24 = (b: Uint8Array, i: number) => b[i] | (b[i + 1] << 8) | (b[i + 2] << 16);
function* trozos(b: Uint8Array, i: number, fin: number) { const v = vista(b); while (i + 8 <= fin) { const n = v.getUint32(i + 4, true); yield { t: id(b, i), d: b.subarray(i + 8, Math.min(fin, i + 8 + n)), todo: b.subarray(i, Math.min(fin, i + 8 + n + (n & 1))) }; i += 8 + n + (n & 1); } }
const trozo = (t: string, d: Uint8Array) => { const o = new Uint8Array(8 + d.length + (d.length & 1)); for (let i = 0; i < 4; i++) o[i] = t.charCodeAt(i); vista(o).setUint32(4, d.length, true); o.set(d, 8); return o; };
const riff = (ps: Uint8Array[]) => { const c = junta([new Uint8Array(12), ...ps]); c.set([82, 73, 70, 70]); c.set([87, 69, 66, 80], 8); vista(c).setUint32(4, c.length - 8, true); return c; };
const x8 = (w: number, h: number, alfa: boolean, anima: boolean) => { const x = new Uint8Array(10); x[0] = (alfa ? 16 : 0) | (anima ? 2 : 0); for (const [i, k] of [[4, w - 1], [7, h - 1]]) { x[i] = k & 255; x[i + 1] = (k >> 8) & 255; x[i + 2] = k >> 16; } return trozo('VP8X', x); };
interface Marco { x: number; y: number; w: number; h: number; ms: number; borra: boolean; mezcla: boolean; d: Uint8Array }
export function leeWebp(b: Uint8Array) { let w = 0, h = 0, vueltas = 0; const ms: Marco[] = []; for (const { t, d } of trozos(b, 12, b.length)) { if (t === 'VP8X') { w = u24(d, 4) + 1; h = u24(d, 7) + 1; } else if (t === 'ANIM') vueltas = d[4] | (d[5] << 8); else if (t === 'ANMF' && d.length > 24) ms.push({ x: u24(d, 0) * 2, y: u24(d, 3) * 2, w: u24(d, 6) + 1, h: u24(d, 9) + 1, ms: u24(d, 12), borra: !!(d[15] & 1), mezcla: !(d[15] & 2), d: d.subarray(16) }); } return { w, h, vueltas, ms }; }
/** Como en GIF: centésimas de segundo, y `null` si solo se ve una vez. */
export function datosWebp(b: Uint8Array) { const { w, h, vueltas, ms } = leeWebp(b); return { w, h, n: ms.length, t: ms.reduce((a, m) => a + (m.ms || 100) / 10, 0), vueltas: vueltas === 1 ? null : vueltas }; }
/** Fotogramas ya compuestos. El lienzo se reutiliza: hay que copiarlo si se guarda. */
export async function* fotogramasWebp(b: Uint8Array): AsyncGenerator<Fotograma & { i: number; n: number }> {
  const { w, h, ms } = leeWebp(b), d = new Uint8ClampedArray(w * h * 4), l = new OffscreenCanvas(1, 1), x = l.getContext('2d', { willReadFrequently: true })!; for (const [i, m] of ms.entries()) {
    const ps = [...trozos(m.d, 0, m.d.length)].filter((p) => /^(ALPH|VP8 |VP8L)$/.test(p.t)), alfa = ps.some((p) => p.t === 'ALPH'), im = await createImageBitmap(new Blob([riff([...(alfa ? [x8(m.w, m.h, true, false)] : []), ...ps.map((p) => p.todo)]) as BlobPart], { type: 'image/webp' })); l.width = m.w; l.height = m.h; x.drawImage(im, 0, 0); im.close(); const s = x.getImageData(0, 0, m.w, m.h).data;
    for (let y = 0; y < m.h && y + m.y < h; y++) for (let c = 0; c < m.w && c + m.x < w; c++) { const p = (y * m.w + c) * 4, q = ((y + m.y) * w + c + m.x) * 4, a = s[p + 3]; if (!m.mezcla || a === 255 || !d[q + 3]) { d[q] = s[p]; d[q + 1] = s[p + 1]; d[q + 2] = s[p + 2]; d[q + 3] = a; } else if (a) { const z = a / 255, k = d[q + 3] / 255, o = z + k * (1 - z); for (let j = 0; j < 3; j++) d[q + j] = (s[p + j] * z + d[q + j] * k * (1 - z)) / o; d[q + 3] = o * 255; } }
    yield { c: { w, h, d }, t: (m.ms || 100) / 10, i, n: ms.length }; if (m.borra) for (let y = m.y; y < Math.min(h, m.y + m.h); y++) d.fill(0, (y * w + m.x) * 4, (y * w + Math.min(w, m.x + m.w)) * 4);
  }
}
/** Monta el archivo; `codifica` comprime cada trozo que cambia. */
export class EscribeWebp {
  private ms: Uint8Array[] = []; private antes: Uint32Array | null = null; private w = 0; private h = 0; private alfa = false; private dur = 0; private ult: { m: Uint8Array } | null = null;
  constructor(private vueltas: number | null, private codifica: (c: Cuadro) => Promise<Uint8Array>) {}
  private tiempo(cs: number) { this.dur += cs * 10; const v = Math.round(this.dur), m = this.ult!.m; m[20] = v & 255; m[21] = (v >> 8) & 255; m[22] = v >> 16; }
  async suma({ c, t }: Fotograma) {
    const w = (this.w ||= c.w), h = (this.h ||= c.h), d = new Uint32Array(c.d.buffer.slice(c.d.byteOffset, c.d.byteOffset + c.d.byteLength)), a = this.antes; let x0 = 0, y0 = 0, x1 = w, y1 = h; if (a) { x0 = w; y0 = h; x1 = y1 = 0; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (d[y * w + x] !== a[y * w + x]) { if (x < x0) x0 = x; if (x >= x1) x1 = x + 1; if (y < y0) y0 = y; if (y >= y1) y1 = y + 1; } if (x1 <= x0) return this.tiempo(t); x0 &= ~1; y0 &= ~1; }
    this.antes = d; const W = x1 - x0, H = y1 - y0, r = new Uint32Array(W * H); for (let y = 0; y < H; y++) r.set(d.subarray((y + y0) * w + x0, (y + y0) * w + x1), y * W); const b = await this.codifica({ w: W, h: H, d: new Uint8ClampedArray(r.buffer) }), ps = [...trozos(b, 12, b.length)].filter((p) => /^(ALPH|VP8 |VP8L)$/.test(p.t)); if (ps.some((p) => p.t === 'ALPH' || (p.t === 'VP8L' && p.d[4] & 0x10))) this.alfa = true;
    const cab = new Uint8Array(16); for (const [i, k] of [[0, x0 / 2], [3, y0 / 2], [6, W - 1], [9, H - 1]]) { cab[i] = k & 255; cab[i + 1] = (k >> 8) & 255; cab[i + 2] = k >> 16; } cab[15] = 2; const m = trozo('ANMF', junta([cab, ...ps.map((p) => p.todo)])); this.ms.push(m); this.ult = { m }; this.dur = 0; this.tiempo(t);
  }
  fin() { const an = new Uint8Array(6), v = this.vueltas === null ? 1 : this.vueltas; an[4] = v & 255; an[5] = v >> 8; return riff([x8(this.w, this.h, this.alfa, true), trozo('ANIM', an), ...this.ms]); }
}
