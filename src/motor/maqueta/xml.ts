// Piezas comunes para escribir documentos de Office (OOXML).
import { zipSync } from 'fflate';
import type { Tipo } from './leer';
import { aBlob } from './leer';
import { letraDe, LETRAS } from '../letras';
import type { Parrafo, Tramo } from './analizar';
export const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/g, '');
export const CAB = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';
export const col = (c: string) => c.replace('#', '').toUpperCase();
export const emu = (pt: number) => Math.round(pt * 12700);
export const dxa = (pt: number) => Math.round(pt * 20);
/** Alto natural de una línea respecto al cuerpo, según la tipografía. */
const ALTO: Record<string, number> = { Arial: 1.149, 'Times New Roman': 1.149, 'Courier New': 1.133, Calibri: 1.2207, Cambria: 1.172, Verdana: 1.215, Georgia: 1.136, Tahoma: 1.207, 'Segoe UI': 1.33, Consolas: 1.17, Garamond: 1.125, 'Trebuchet MS': 1.161, 'Arial Narrow': 1.149, 'Century Gothic': 1.226, Aptos: 1.28 };
const BAJO: Record<string, number> = { Calibri: 0.25, Cambria: 0.222, 'Segoe UI': 0.251, Garamond: 0.263, Aptos: 0.285 };
const nuestra = (f: string) => { const k = letraDe(f); return k ? LETRAS[k]?.alto : undefined; };
export const altoLinea = (f: string) => { const a = nuestra(f); return ALTO[f] ?? (a ? a[0] + a[1] : 1.2); };
/** Lo que el renglón baja de la línea de base. */
export const bajoLinea = (f: string) => BAJO[f] ?? (f in ALTO ? 0.21 : nuestra(f)?.[1] ?? 0.21);
export const conocida = (f: string) => f in ALTO || !!nuestra(f);
export class Medios {
  mapa = new Map<string, { ruta: string; bytes: Uint8Array }>(); n = 0;
  async mete(l: HTMLCanvasElement): Promise<string> { const b = await aBlob(l), bytes = new Uint8Array(await b.arrayBuffer()), h = bytes.length + ':' + bytes.slice(0, 4000).reduce((a, x) => (a * 31 + x) >>> 0, 7) + ':' + bytes.slice(-2000).reduce((a, x) => (a * 33 + x) >>> 0, 5), y = [...this.mapa].find(([k]) => k === h); if (y) return y[1].ruta; const ruta = `img${++this.n}.${b.type === 'image/png' ? 'png' : 'jpg'}`; this.mapa.set(h, { ruta, bytes }); return ruta; }
}
export function empaqueta(partes: Record<string, string | Uint8Array>, tipo: string): Blob { const t = new TextEncoder(), z: Record<string, [Uint8Array, { level: 0 | 6 }]> = {}; for (const [k, v] of Object.entries(partes)) z[k] = [typeof v === 'string' ? t.encode(v) : v, { level: /\.(png|jpg)$/.test(k) ? 0 : 6 }]; return new Blob([zipSync(z) as BlobPart], { type: tipo }); }
export const nucleo = (titulo: string, idioma: string) => CAB + `<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"><dc:title>${esc(titulo)}</dc:title><dc:creator>Plego</dc:creator><dc:language>${idioma}</dc:language><dcterms:created xsi:type="dcterms:W3CDTF">${new Date().toISOString().slice(0, 19)}Z</dcterms:created></cp:coreProperties>`;
export const tieneTexto = (ts: Tramo[]) => ts.some((t) => t.t.trim());
export const lineasDe = (p: Parrafo) => p.lineas.length;
export type { Tipo };
