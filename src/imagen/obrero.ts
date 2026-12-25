// Hilo que codifica imágenes. Cada hilo carga solo los codificadores que usa.
import '../nucleo/antiguos';
import { simd } from 'wasm-feature-detect';
import { ajusta, type Ajustes, type Tono } from './ajustes';
import { afila, conAlfa, encima, escala, gira, inclina, recorta, silueta, sobre, type Cuadro } from './escala';
import { indexa, paleta } from './cuantiza';
import { pngLlano, pngPaleta } from './png';
import { EscribeWebp, fotogramasWebp } from './webp';
import { EscribeGif, fotogramas, type OpGif } from './gif';
export type Formato = 'jpg' | 'png' | 'webp' | 'avif' | 'gif' | 'svg';
export interface Codigo { f: Exclude<Formato, 'svg'>; /** 0 a 100; en PNG, 100 = sin pérdida */ q: number; /** peso máximo en bytes */ tope?: number; fondo?: readonly number[] }
export interface Hecho { b: Uint8Array; w: number; h: number; q: number }
const usa = <T,>(f: () => Promise<T>) => { let p: Promise<T> | null = null; return () => (p ??= f()); }, em = (m: any, url: string) => m.default({ noInitialRun: true, locateFile: () => url });
const jpeg = usa(async () => em(await import('@jsquash/jpeg/codec/enc/mozjpeg_enc.js'), (await import('@jsquash/jpeg/codec/enc/mozjpeg_enc.wasm?url')).default));
const webp = usa(async () => ((await simd()) ? em(await import('@jsquash/webp/codec/enc/webp_enc_simd.js'), (await import('@jsquash/webp/codec/enc/webp_enc_simd.wasm?url')).default) : em(await import('@jsquash/webp/codec/enc/webp_enc.js'), (await import('@jsquash/webp/codec/enc/webp_enc.wasm?url')).default)));
const avif = usa(async () => em(await import('@jsquash/avif/codec/enc/avif_enc.js'), (await import('@jsquash/avif/codec/enc/avif_enc.wasm?url')).default));
const oxi = usa(async () => { const m = await import('@jsquash/oxipng/codec/pkg/squoosh_oxipng.js'), u = (await import('@jsquash/oxipng/codec/pkg/squoosh_oxipng_bg.wasm?url')).default; await (m as any).default(u); return m as any; });
const aprieta = async (b: Uint8Array, n: number) => { try { const r = (await oxi()).optimise(b, n, false, true) as Uint8Array; return r.length < b.length ? r : b; } catch { return b; } };
async function una(c: Cuadro, f: Codigo['f'], q: number): Promise<Uint8Array> {
  const { w, h, d } = c; if (f === 'jpg') return new Uint8Array((await jpeg()).encode(d, w, h, { quality: q, baseline: false, arithmetic: false, progressive: w * h > 4e4, optimize_coding: true, smoothing: 0, color_space: 3, quant_table: 3, trellis_multipass: false, trellis_opt_zero: false, trellis_opt_table: false, trellis_loops: 1, auto_subsample: false, chroma_subsample: q >= 88 ? 1 : 2, separate_chroma_quality: false, chroma_quality: q }));
  if (f === 'webp') return new Uint8Array((await webp()).encode(d, w, h, { quality: q, target_size: 0, target_PSNR: 0, method: w * h > 8e6 ? 3 : 4, sns_strength: 50, filter_strength: 60, filter_sharpness: 0, filter_type: 1, partitions: 0, segments: 4, pass: 1, show_compressed: 0, preprocessing: 0, autofilter: 0, partition_limit: 0, alpha_compression: 1, alpha_filtering: 1, alpha_quality: 100, lossless: q >= 100 ? 1 : 0, exact: 0, image_hint: 0, emulate_jpeg_size: 0, thread_level: 0, low_memory: 0, near_lossless: 100, use_delta_palette: 0, use_sharp_yuv: q >= 80 ? 1 : 0 }));
  if (f === 'avif') return new Uint8Array((await avif()).encode(new Uint8Array(d.buffer, d.byteOffset, d.length), w, h, { quality: q, qualityAlpha: -1, denoiseLevel: 0, tileColsLog2: 0, tileRowsLog2: 0, speed: w * h > 3e6 ? 9 : 7, subsample: q >= 85 ? 3 : 1, chromaDeltaQ: false, sharpness: 0, tune: 0, enableSharpYUV: false, bitDepth: 8, lossless: false }));
  if (f === 'gif') { const g = new EscribeGif({ colores: 256, perdida: 0, vueltas: null, difumina: 0.85 }); g.suma({ c, t: 0 }); return g.fin(); }
  if (q >= 100) return aprieta(pngLlano(c), w * h > 6e6 ? 1 : 2); const p = paleta([c], coloresDe(q)), l = pngPaleta(w, h, indexa(c, p, p.n < 250 && q > 90 ? 0 : 0.7), p); return aprieta(l, w * h > 4e6 ? 1 : 2);
}
const coloresDe = (q: number) => (q >= 60 ? 256 : q >= 40 ? 128 : q >= 25 ? 64 : 32);
/** Busca la mejor calidad que quepa en `tope`; si ni la más baja cabe, encoge la imagen. */
async function hastaTope(c: Cuadro, k: Codigo): Promise<Hecho> {
  const T = k.tope!, min = k.f === 'png' ? 20 : 34; let x = c; for (let v = 0; v < 9; v++) {
    let r: Hecho | null = null, ult: Uint8Array; if (k.f === 'png' || k.f === 'gif') { for (const q of k.f === 'gif' ? [80] : v ? [70, 30] : [100, 70, 45, 30, 20]) { ult = await una(x, k.f, q); if (ult.length <= T) { r = { b: ult, w: x.w, h: x.h, q }; break; } } }
    else { let a = min, b = Math.min(94, k.q); ult = await una(x, k.f, a); if (ult.length <= T) { r = { b: ult, w: x.w, h: x.h, q: a }; for (let i = 0; i < 6 && b - a > 1; i++) { const q = Math.round((a + b) / 2), y = await una(x, k.f, q); if (y.length <= T) { a = q; r = { b: y, w: x.w, h: x.h, q }; if (y.length > T * 0.95) break; } else b = q; } } }
    if (r) return r; const e = Math.min(0.88, Math.max(0.25, Math.sqrt(T / ult!.length) * 0.97)), w = Math.max(8, Math.round(x.w * e)), h = Math.max(8, Math.round(x.h * e)); if (w === x.w && h === x.h) return { b: ult!, w, h, q: min }; x = escala(c, w, h); if (w <= 8 && h <= 8) return { b: await una(x, k.f, min), w, h, q: min };
  } return { b: await una(x, k.f, min), w: x.w, h: x.h, q: min };
}
export interface Trato { /** grados, antes que nada */ fino?: number; recorta?: [number, number, number, number]; cuartos?: number; h?: boolean; v?: boolean; medida?: [number, number]; /** ancho, alto y color del lienzo final */ margen?: number[]; encima?: Cuadro }
const trata = (c: Cuadro, t: Trato) => { if (t.fino && c.w > 2 && c.h > 2) c = inclina(c, t.fino); if (t.recorta) c = recorta(c, ...t.recorta); if (t.cuartos || t.h || t.v) c = gira(c, t.cuartos ?? 0, t.h, t.v); if (t.medida) c = escala(c, ...t.medida); if (t.margen) { const [w, h, r, g, b, a] = t.margen, d = new Uint8ClampedArray(w * h * 4), u = new Uint32Array(d.buffer); u.fill(((a << 24) | (b << 16) | (g << 8) | r) >>> 0); const x = Math.round((w - c.w) / 2), y = Math.round((h - c.h) / 2); for (let i = Math.max(0, -y); i < c.h && y + i < h; i++) for (let k = Math.max(0, -x); k < c.w && x + k < w; k++) { const p = (i * c.w + k) * 4, q = ((y + i) * w + x + k) * 4, z = c.d[p + 3] / 255, m = a / 255, s = z + m * (1 - z); if (!s) continue; for (let j = 0; j < 3; j++) d[q + j] = (c.d[p + j] * z + d[q + j] * m * (1 - z)) / s; d[q + 3] = s * 255; } c = { w, h, d }; } if (t.encima) { c = { ...c, d: c.d.slice() }; encima(c, t.encima); } return c; };
const cuadros = (b: Uint8Array) => (b[0] === 0x52 ? fotogramasWebp(b) : fotogramas(b));
export const api = {
  async codifica(c: Cuadro, t: Trato, k: Codigo): Promise<Hecho> { c = trata(c, t); if (k.f === 'jpg') sobre(c, k.fondo ?? [255, 255, 255]); return k.tope ? hastaTope(c, k) : { b: await una(c, k.f, k.q), w: c.w, h: c.h, q: k.q }; },
  async trata(c: Cuadro, t: Trato): Promise<Cuadro> { return trata(c, t); },
  async alfa(c: Cuadro) { return conAlfa(c.d); },
  async ajusta(c: Cuadro, a: Ajustes, t: Tono | null): Promise<Cuadro> { return ajusta(c, a, t); },
  async silueta(c: Cuadro, m: Cuadro): Promise<Cuadro> { return silueta(c, m); },
  async crece(c: Cuadro, w: number, h: number): Promise<Cuadro> { return afila(escala(c, w, h), 0.35); },
  async oxipng(b: Uint8Array) { return aprieta(b, 3); },
  /** Animación de principio a fin, de GIF o WebP a GIF o WebP: nunca están todos los fotogramas en memoria. */
  async anima(b: Uint8Array, t: Trato, o: OpGif & { /** con calidad, sale en WebP */ q?: number }, avance: (f: number) => void): Promise<Hecho> { const q = o.q, g = q === undefined ? new EscribeGif(o) : new EscribeWebp(o.vueltas, (c) => una(c, 'webp', q)); let w = 0, h = 0; for await (const f of cuadros(b)) { const c = trata(f.c, t); w = c.w; h = c.h; await g.suma({ c, t: f.t }); avance((f.i + 1) / f.n); } return { b: g.fin(), w, h, q: 0 }; },
  async nuevoGif(cs: Cuadro[], tiempos: number[], o: OpGif, avance: (f: number) => void): Promise<Hecho> { const g = new EscribeGif(o); cs.forEach((c, i) => { g.suma({ c, t: tiempos[i] }); avance((i + 1) / cs.length); }); return { b: g.fin(), w: cs[0].w, h: cs[0].h, q: 0 }; },
  async fotogramas(b: Uint8Array): Promise<{ w: number; h: number; fs: { d: Uint8ClampedArray; t: number }[] }> { const fs: { d: Uint8ClampedArray; t: number }[] = []; let w = 0, h = 0; for await (const f of cuadros(b)) { w = f.c.w; h = f.c.h; fs.push({ d: f.c.d.slice(), t: f.t }); if (fs.length * w * h > 2e8) break; } return { w, h, fs }; },
};
const mueve = (v: any): Transferable[] => { const o: Transferable[] = [], ve = (x: any) => { if (!x || typeof x !== 'object') return; if (ArrayBuffer.isView(x)) { if (!(x.buffer instanceof ArrayBuffer) || o.includes(x.buffer)) return; o.push(x.buffer); } else for (const k of Object.values(x)) ve(k); }; ve(v); return o; };
if (typeof WorkerGlobalScope !== 'undefined' && self instanceof WorkerGlobalScope) self.onmessage = async ({ data: { id, fn, a } }: MessageEvent) => { try { const r = await (api as any)[fn](...a, (f: number) => self.postMessage({ id, av: f })); self.postMessage({ id, r }, { transfer: mueve(r) } as any); } catch (e) { self.postMessage({ id, e: String((e as Error)?.message ?? e) }); } };
