// Traducir en el dispositivo: descarga los modelos abiertos de Mozilla una sola vez y reparte las frases entre varios obreros.
import { decompress } from 'fzstd';
import { V } from './pdfjs';
import { Aviso, Cancelado, esMovil } from './util';
import { guardado } from './bandeja';
const LISTA = 'https://firefox.settings.services.mozilla.com/v1/buckets/main/collections/translations-models-v2/records?_limit=3000', CDN = 'https://firefox-settings-attachments.cdn.mozilla.net/', ALMACEN = 'plego-modelos';
interface Pieza { u: string; n: number; h: string } interface Par { modelo: Pieza; atajos: Pieza; vocs: Pieza[]; ver: string } type Lista = Record<string, Par>; type Avance = (f: number | null, t?: string) => void;
let lista: Promise<Lista> | null = null;
const almacen = () => (typeof caches === 'undefined' ? Promise.resolve(null) : caches.open(ALMACEN).catch(() => null));
export function modelos(): Promise<Lista> {
  return (lista ??= (async () => {
    const g = guardado.lee<{ t: number; l: Lista } | null>('modelos', null); if (g && Date.now() - g.t < 6e8) return g.l; try { const r = await fetch(LISTA); if (!r.ok) throw new Error('' + r.status); const d = (await r.json()).data as any[], l: Record<string, any> = {}; const ver = (v: string) => v.split('.').reduce((a, x) => a * 1000 + (parseInt(x) || 0), 0); const pares = new Map<string, any[]>(); for (const x of d) { if (x.filter_expression || /a|b/.test(x.version)) continue; const k = x.sourceLanguage + '>' + x.targetLanguage; (pares.get(k) ?? pares.set(k, []).get(k)!).push(x); }
      for (const [k, xs] of pares) { const vs = [...new Set(xs.map((x) => x.version + '|' + x.architecture))].sort((a, b) => ver(b.split('|')[0]) - ver(a.split('|')[0])); for (const v of vs) { const de = (t: string): Pieza | undefined => { const x = xs.find((q) => q.fileType === t && q.version + '|' + q.architecture === v); return x && { u: x.attachment.location, n: x.attachment.size, h: x.decompressedHash }; }, m = de('model'), a = de('lex'), vo = de('vocab'), s = de('srcvocab'), t = de('trgvocab'); if (m && a && (vo || (s && t))) { l[k] = { modelo: m, atajos: a, vocs: vo ? [vo] : [s, t], ver: v }; break; } } } if (Object.keys(l).length < 10) throw new Error('lista vacía'); guardado.pon('modelos', { t: Date.now(), l }); return l; } catch (e) { if (g) return g.l; lista = null; throw new Aviso('No se ha podido consultar la lista de idiomas. Comprueba tu conexión.'); }
  })());
}
/** Pasos para ir de un idioma a otro: directo o pasando por el inglés. */
export function camino(l: Lista, de: string, a: string): string[] | null { if (l[`${de}>${a}`]) return [`${de}>${a}`]; return l[`${de}>en`] && l[`en>${a}`] ? [`${de}>en`, `en>${a}`] : null; }
const piezas = (l: Lista, ks: string[]) => ks.flatMap((k) => [l[k].modelo, l[k].atajos, ...l[k].vocs]);
/** Megas que faltan por descargar para ese par. */
export async function falta(de: string, a: string): Promise<number | null> { const l = await modelos(), c = camino(l, de, a); if (!c) return null; const s = await almacen(); let n = 0; for (const p of piezas(l, c)) if (!s || !(await s.match(CDN + p.u))) n += p.n; return n; }
export async function olvidaModelos() { if (typeof caches !== 'undefined') await caches.delete(ALMACEN); suelta(); }
async function trae(p: Pieza, senal: AbortSignal | undefined, suma: (n: number) => void): Promise<Uint8Array> {
  const s = await almacen(), u = CDN + p.u; let r = await s?.match(u), b: Uint8Array; if (r) { b = new Uint8Array(await r.arrayBuffer()); suma(p.n); } else { try { r = await fetch(u, { signal: senal }); } catch (e) { if (senal?.aborted) throw new Cancelado(); throw new Aviso('Se ha cortado la descarga del idioma. Inténtalo otra vez.'); } if (!r.ok || !r.body) throw new Aviso('El idioma no está disponible ahora mismo. Inténtalo más tarde.'); b = new Uint8Array(p.n); let i = 0; const l = r.body.getReader(); try { for (;;) { const { done, value } = await l.read(); if (done) break; if (i + value.length > b.length) { const g = new Uint8Array((i + value.length) * 1.3 | 0); g.set(b.subarray(0, i)); b = g; } b.set(value, i); i += value.length; suma(value.length); } } catch { if (senal?.aborted) throw new Cancelado(); throw new Aviso('Se ha cortado la descarga del idioma. Inténtalo otra vez.'); } b = b.subarray(0, i); }
  const nuevo = !r.headers.get('x-plego'); const o = b[0] === 0x28 && b[1] === 0xb5 ? decompress(b) : b; if (nuevo) { const h = [...new Uint8Array(await crypto.subtle.digest('SHA-256', o as BufferSource))].map((x) => x.toString(16).padStart(2, '0')).join(''); if (p.h && h !== p.h) throw new Aviso('El idioma ha llegado dañado. Inténtalo otra vez.'); await s?.put(u, new Response(b as BlobPart as Blob, { headers: { 'x-plego': '1' } })).catch(() => {}); } return o;
}
interface Obrero { w: Worker; sig: number; pend: Map<number, [(v: any) => void, (e: Error) => void]>; tiene: Set<string> }
let obreros: Obrero[] = [], ocioso = 0;
const crea = (): Obrero => { const o: Obrero = { w: new Worker(V + 'traduce/obrero.js'), sig: 0, pend: new Map(), tiene: new Set() }; o.w.onmessage = ({ data }) => { const p = o.pend.get(data.id); o.pend.delete(data.id); if (p) data.e ? p[1](new Error(data.e)) : p[0](data.r); }; o.w.onerror = (e) => { for (const p of o.pend.values()) p[1](new Error(e.message || 'obrero')); o.pend.clear(); }; return o; }, llama = (o: Obrero, fn: string, a: any): Promise<any> => new Promise((bien, mal) => { const id = ++o.sig; o.pend.set(id, [bien, mal]); o.w.postMessage({ id, fn, a }); });
export function suelta() { for (const o of obreros) { o.w.terminate(); for (const p of o.pend.values()) p[1](new Cancelado()); } obreros = []; }
const memoria = new Map<string, string>();
/** Traduce una lista de textos. Con `html`, respeta las etiquetas (<b>, <i>, <a>…) y las recoloca. */
export async function traduce(textos: string[], de: string, a: string, { html = false, avance = () => {}, senal }: { html?: boolean; avance?: Avance; senal?: AbortSignal } = {}): Promise<string[]> {
  const l = await modelos(), c = camino(l, de, a); if (!c) throw new Aviso('Todavía no hay traductor para esa combinación de idiomas.'); clearTimeout(ocioso); const corta = () => suelta(); senal?.addEventListener('abort', corta);
  try {
    const pre = `${c.join('+')}|${html ? 1 : 0}|`, dist = [...new Set(textos)].filter((t) => t.trim() && !memoria.has(pre + t)), letras = dist.reduce((s, t) => s + t.length, 0); if (dist.length) {
      const n = Math.max(1, Math.min(esMovil() ? 1 : 4, Math.floor((navigator.hardwareConcurrency || 2) / 2), Math.ceil(letras / 2500))), total = piezas(l, c).reduce((s, p) => s + p.n, 0); let ya = 0; const baja = (k: number) => { ya += k; avance(0.3 * Math.min(1, ya / total), 'Preparando el idioma'); }; while (obreros.length < n) obreros.push(crea()); const van = obreros.slice(0, n);
      for (const k of c) { const sin = van.filter((o) => !o.tiene.has(k)); if (!sin.length) { baja(piezas(l, [k]).reduce((s, p) => s + p.n, 0)); continue; } const [modelo, atajos, ...vocs] = await Promise.all([l[k].modelo, l[k].atajos, ...l[k].vocs].map((p) => trae(p, senal, baja))); for (const o of sin) { await llama(o, 'carga', { clave: k, modelo, atajos, vocs }); o.tiene.add(k); } } if (senal?.aborted) throw new Cancelado();
      const tandas: string[][] = []; let t: string[] = [], s = 0; for (const x of dist) { t.push(x); s += x.length; if (s > 900) { tandas.push(t); t = []; s = 0; } } if (t.length) tandas.push(t); let sig = 0, hechas = 0; avance(0.3, 'Traduciendo');
      await Promise.all(van.map(async (o) => { while (sig < tandas.length) { const x = tandas[sig++], r: string[] = await llama(o, 'traduce', { claves: c, textos: x, html }); r.forEach((y, i) => memoria.set(pre + x[i], y)); hechas += x.reduce((q, y) => q + y.length, 0); avance(0.3 + (0.7 * hechas) / letras, 'Traduciendo'); if (senal?.aborted) throw new Cancelado(); } }));
    } return textos.map((t) => (t.trim() ? memoria.get(pre + t) ?? t : t));
  } catch (e) { if (senal?.aborted) throw new Cancelado(); if (e instanceof Aviso || e instanceof Cancelado) throw e; suelta(); throw new Aviso('El traductor se ha quedado sin memoria en este dispositivo. Prueba con menos páginas.'); } finally { senal?.removeEventListener('abort', corta); ocioso = setTimeout(suelta, 180000) as unknown as number; }
}
