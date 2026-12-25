// Datos escondidos de una foto: los lee de JPG, HEIC, PNG, WebP, TIFF y RAW, y escribe solo los que se piden conservar.
import { bytes } from '../nucleo/documento';
import { junta, trozo } from './png';
interface Campo { tag: number; tipo: number; n: number; d: Uint8Array }
export interface DatosFoto { fecha?: string; camara?: string; lugar?: [number, number]; giro: number; /** listo para insertar, sin la orientación */ tiff?: Uint8Array }
const TAM = [0, 1, 1, 2, 4, 8, 1, 1, 2, 4, 8, 4, 8, 4], QUEDA = new Set([0x010e, 0x010f, 0x0110, 0x0131, 0x0132, 0x013b, 0x8298, 0x829a, 0x829d, 0x8822, 0x8827, 0x9000, 0x9003, 0x9004, 0x9010, 0x9011, 0x9012, 0x9201, 0x9202, 0x9204, 0x9207, 0x9209, 0x920a, 0x9291, 0xa402, 0xa403, 0xa405, 0xa432, 0xa433, 0xa434]);
const es = (b: Uint8Array, i: number, s: string) => { for (let j = 0; j < s.length; j++) if (b[i + j] !== s.charCodeAt(j)) return false; return true; };
const cabTiff = (b: Uint8Array, i: number) => (b[i] === 73 && b[i + 1] === 73 && (b[i + 2] === 42 || b[i + 2] === 0x55 || b[i + 2] === 0x52) && b[i + 3] <= 0x4f) || (b[i] === 77 && b[i + 1] === 77 && b[i + 2] === 0 && b[i + 3] === 42);
/** Dónde empieza el bloque TIFF con los datos. */
function sitio(b: Uint8Array): number {
  if (cabTiff(b, 0)) return 0; const v = new DataView(b.buffer, b.byteOffset, b.byteLength);
  if (b[0] === 0xff && b[1] === 0xd8) { let i = 2; while (i + 4 < b.length && b[i] === 0xff) { const m = b[i + 1], n = v.getUint16(i + 2); if (m === 0xe1 && es(b, i + 4, 'Exif\0\0')) return i + 10; if (m === 0xda) break; i += 2 + n; } return -1; }
  if (es(b, 1, 'PNG')) { let i = 8; while (i + 12 < b.length) { const n = v.getUint32(i); if (es(b, i + 4, 'eXIf')) return i + 8; if (es(b, i + 4, 'IEND')) break; i += 12 + n; } return -1; }
  if (es(b, 0, 'RIFF') && es(b, 8, 'WEBP')) { let i = 12; while (i + 8 < b.length) { const n = v.getUint32(i + 4, true); if (es(b, i, 'EXIF')) return i + 8 + (es(b, i + 8, 'Exif\0\0') ? 6 : 0); i += 8 + n + (n & 1); } return -1; }
  if (es(b, 4, 'ftyp')) for (let i = 16, f = Math.min(b.length - 12, 6e7); i < f; i++) if (b[i] === 69 && es(b, i, 'Exif\0\0') && cabTiff(b, i + 6)) return i + 6; else if (b[i] === 67 && es(b, i, 'CMT1') && cabTiff(b, i + 4)) return i + 4; return -1;
}
export function leeExif(b: Uint8Array): DatosFoto {
  const o = sitio(b), r: DatosFoto = { giro: 1 }; if (o < 0) return r; const t = b.subarray(o), v = new DataView(t.buffer, t.byteOffset, t.byteLength), le = t[0] === 73;
  const lee = (i: number): Campo[] => { const out: Campo[] = []; if (i < 8 || i + 2 > t.length) return out; const n = v.getUint16(i, le); if (n > 400) return out; for (let k = 0, p = i + 2; k < n && p + 12 <= t.length; k++, p += 12) { const tipo = v.getUint16(p + 2, le), c = v.getUint32(p + 4, le), tam = (TAM[tipo] ?? 0) * c, q = tam > 4 ? v.getUint32(p + 8, le) : p + 8; if (tam && tam < 65000 && q + tam <= t.length) out.push({ tag: v.getUint16(p, le), tipo, n: c, d: t.slice(q, q + tam) }); } return out; };
  const num = (c?: Campo, i = 0) => { if (!c) return 0; const w = new DataView(c.d.buffer); return c.tipo === 3 ? w.getUint16(i * 2, le) : c.tipo === 4 ? w.getUint32(i * 4, le) : c.tipo === 5 ? w.getUint32(i * 8, le) / (w.getUint32(i * 8 + 4, le) || 1) : c.d[i]; }, tx = (c?: Campo) => (c ? new TextDecoder().decode(c.d).replace(/\0[\s\S]*$/, '').trim() : ''), de = (xs: Campo[], g: number) => xs.find((c) => c.tag === g);
  try {
    const a = lee(v.getUint32(4, le)), e = lee(num(de(a, 0x8769))), g = lee(num(de(a, 0x8825))); r.giro = num(de(a, 0x0112)) || 1; r.fecha = tx(de(e, 0x9003)) || tx(de(a, 0x0132)) || undefined; const m = tx(de(a, 0x010f)), mo = tx(de(a, 0x0110)); r.camara = (mo.toLowerCase().startsWith(m.toLowerCase().split(' ')[0]) ? mo : `${m} ${mo}`).trim() || undefined;
    const gr = (c?: Campo) => (c && c.n >= 3 ? num(c, 0) + num(c, 1) / 60 + num(c, 2) / 3600 : NaN), la = gr(de(g, 2)), lo = gr(de(g, 4)); if (la || lo) if (Number.isFinite(la + lo)) r.lugar = [la * (tx(de(g, 1)) === 'S' ? -1 : 1), lo * (tx(de(g, 3)) === 'W' ? -1 : 1)];
    const A = a.filter((c) => QUEDA.has(c.tag)), E = e.filter((c) => QUEDA.has(c.tag)), G = r.lugar ? g.filter((c) => c.tag < 32) : []; if (A.length + E.length + G.length) r.tiff = escribe(A, E, G, le);
  } catch { /* datos rotos: como si no hubiera */ } return r;
}
function escribe(a: Campo[], e: Campo[], g: Campo[], le: boolean): Uint8Array {
  const u32 = (n: number) => { const d = new Uint8Array(4); new DataView(d.buffer).setUint32(0, n, le); return d; }, tam = (xs: Campo[]) => 6 + xs.length * 12 + xs.reduce((s, c) => s + (c.d.length > 4 ? c.d.length + (c.d.length & 1) : 0), 0); a = [...a, ...(e.length ? [{ tag: 0x8769, tipo: 4, n: 1, d: u32(0) }] : []), ...(g.length ? [{ tag: 0x8825, tipo: 4, n: 1, d: u32(0) }] : [])]; const pe = 8 + tam(a), pg = pe + (e.length ? tam(e) : 0), out = new Uint8Array(pg + (g.length ? tam(g) : 0)), v = new DataView(out.buffer); out[0] = out[1] = le ? 73 : 77; v.setUint16(2, 42, le); v.setUint32(4, 8, le);
  const pon = (xs: Campo[], p: number) => { xs = [...xs].sort((x, y) => x.tag - y.tag); v.setUint16(p, xs.length, le); let q = p + 6 + xs.length * 12; xs.forEach((c, i) => { const k = p + 2 + i * 12; v.setUint16(k, c.tag, le); v.setUint16(k + 2, c.tipo, le); v.setUint32(k + 4, c.n, le); if (c.d.length > 4) { v.setUint32(k + 8, q, le); out.set(c.d, q); q += c.d.length + (c.d.length & 1); } else out.set(c.d, k + 8); }); };
  for (const c of a) if (c.tag === 0x8769) c.d = u32(pe); else if (c.tag === 0x8825) c.d = u32(pg); pon(a, 8); if (e.length) pon(e, pe); if (g.length) pon(g, pg); return out;
}
const cabeza = (d: Blob) => (d.size > 7e7 ? d.slice(0, 7e7) : d);
export const datosFoto = async (d: Blob) => leeExif(await bytes(cabeza(d)));
/** Mete los datos en un JPG, PNG o WebP recién hecho. */
export function conExif(b: Uint8Array, f: string, t: Uint8Array, w: number, h: number): Uint8Array {
  if (f === 'jpg') { if (t.length > 65000) return b; const s = new Uint8Array(10), n = t.length + 8; s.set([0xff, 0xe1, n >> 8, n & 255, 69, 120, 105, 102, 0, 0]); return junta([b.subarray(0, 2), s, t, b.subarray(2)]); }
  if (f === 'png') return junta([b.subarray(0, 33), trozo('eXIf', t), b.subarray(33)]);
  if (f === 'webp') { const c = (id: string, d: Uint8Array) => { const o = new Uint8Array(8 + d.length + (d.length & 1)); for (let i = 0; i < 4; i++) o[i] = id.charCodeAt(i); new DataView(o.buffer).setUint32(4, d.length, true); o.set(d, 8); return o; }; let cuerpo = b.subarray(12); if (es(b, 12, 'VP8X')) { cuerpo = cuerpo.slice(); cuerpo[8] |= 8; } else { const x = new Uint8Array(10); x[0] = 8 | (es(b, 12, 'VP8L') && b[24] & 0x10 ? 16 : 0); for (const [i, k] of [[4, w - 1], [7, h - 1]]) { x[i] = k & 255; x[i + 1] = (k >> 8) & 255; x[i + 2] = k >> 16; } cuerpo = junta([c('VP8X', x), cuerpo]); } const r = junta([b.slice(0, 12), cuerpo, c('EXIF', t)]); new DataView(r.buffer).setUint32(4, r.length - 8, true); return r; } return b;
}
