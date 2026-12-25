// Escribe PNG: con paleta (indexado de 1 a 8 bits) o a todo color. Lo demás lo aprieta oxipng.
import { zlibSync } from 'fflate';
import type { Cuadro } from './escala';
import type { Paleta } from './cuantiza';
const T = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c; } return t; })();
export const crc = (b: Uint8Array) => { let c = 0xffffffff; for (let i = 0; i < b.length; i++) c = T[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
export function trozo(tipo: string, d: Uint8Array) { const o = new Uint8Array(d.length + 12), v = new DataView(o.buffer); v.setUint32(0, d.length); for (let i = 0; i < 4; i++) o[4 + i] = tipo.charCodeAt(i); o.set(d, 8); v.setUint32(8 + d.length, crc(o.subarray(4, 8 + d.length))); return o; }
export const junta = (xs: Uint8Array[]) => { const o = new Uint8Array(xs.reduce((a, x) => a + x.length, 0)); let p = 0; for (const x of xs) { o.set(x, p); p += x.length; } return o; };
const FIRMA = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]), cab = (w: number, h: number, bits: number, tipo: number) => { const d = new Uint8Array(13), v = new DataView(d.buffer); v.setUint32(0, w); v.setUint32(4, h); d[8] = bits; d[9] = tipo; return trozo('IHDR', d); };
export function pngPaleta(w: number, h: number, ix: Uint8Array, p: Paleta): Uint8Array {
  const bits = p.n <= 2 ? 1 : p.n <= 4 ? 2 : p.n <= 16 ? 4 : 8, fila = Math.ceil((w * bits) / 8), d = new Uint8Array((fila + 1) * h); for (let y = 0; y < h; y++) { const s = y * (fila + 1) + 1; if (bits === 8) d.set(ix.subarray(y * w, y * w + w), s); else for (let x = 0; x < w; x++) d[s + ((x * bits) >> 3)] |= ix[y * w + x] << (8 - bits - ((x * bits) & 7)); }
  const plte = new Uint8Array(p.n * 3), trns = new Uint8Array(p.n); let u = 0; for (let i = 0; i < p.n; i++) { plte.set(p.c.subarray(i * 4, i * 4 + 3), i * 3); trns[i] = p.c[i * 4 + 3]; if (trns[i] < 255) u = i + 1; }
  return junta([FIRMA, cab(w, h, bits, 3), trozo('PLTE', plte), ...(u ? [trozo('tRNS', trns.subarray(0, u))] : []), trozo('IDAT', zlibSync(d, { level: 9 })), trozo('IEND', new Uint8Array(0))]);
}
/** Todo color y rápido; con filtro Paeth no hace falta: oxipng elige el mejor después. */
export function pngLlano(o: Cuadro): Uint8Array { const { w, h, d } = o; let al = false; for (let i = 3; i < d.length; i += 4) if (d[i] < 255) { al = true; break; } const n = al ? 4 : 3, fila = w * n, r = new Uint8Array((fila + 1) * h); for (let y = 0; y < h; y++) { const s = y * (fila + 1); r[s] = y ? 2 : 0; for (let x = 0; x < w; x++) for (let c = 0; c < n; c++) { const i = (y * w + x) * 4 + c; r[s + 1 + x * n + c] = d[i] - (y ? d[i - w * 4] : 0); } } return junta([FIRMA, cab(w, h, 8, al ? 6 : 2), trozo('IDAT', zlibSync(r, { level: 6 })), trozo('IEND', new Uint8Array(0))]); }
