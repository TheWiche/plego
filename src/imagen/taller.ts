// Reparte el trabajo de imagen entre varios hilos.
import { Cancelado, esMovil } from '../nucleo/util';
import type { api } from './obrero';
type Api = typeof api; type Fin<F> = F extends (...a: infer A) => infer R ? (...a: A) => R : never;
interface Hilo { w: Worker; ocupado: Tarea | null } interface Tarea { fn: string; a: unknown[]; av?: (f: number) => void; ok: (v: any) => void; no: (e: Error) => void; senal?: AbortSignal; ya?: boolean }
const hilos: Hilo[] = [], cola: Tarea[] = []; export const MAX = () => Math.max(1, Math.min(esMovil() ? 2 : 4, (navigator.hardwareConcurrency || 2) - 1)); let n = 0;
const nuevo = (): Hilo => { const h: Hilo = { w: new Worker(new URL('./obrero.ts', import.meta.url), { type: 'module', name: 'plego-imagen' }), ocupado: null }; h.w.onmessage = ({ data }) => { const t = h.ocupado; if (!t || data.id !== (t as any).id) return; if ('av' in data) return void t.av?.(data.av); h.ocupado = null; if ('e' in data) t.no(new Error(data.e)); else t.ok(data.r); sigue(); }; h.w.onerror = (e) => { const t = h.ocupado; hilos.splice(hilos.indexOf(h), 1); h.w.terminate(); t?.no(new Error(e.message || 'hilo')); sigue(); }; hilos.push(h); return h; };
function sigue() { while (cola.length) { const libre = hilos.find((h) => !h.ocupado) ?? (hilos.length < MAX() ? nuevo() : null); if (!libre) return; const t = cola.shift()!; if (t.ya) continue; libre.ocupado = t; const id = ((t as any).id = ++n); try { libre.w.postMessage({ id, fn: t.fn, a: t.a }); } catch (e) { libre.ocupado = null; t.no(e as Error); } } }
export function hilo(av?: (f: number) => void, senal?: AbortSignal) {
  return new Proxy({} as { [K in keyof Api]: (...a: Parameters<Api[K]> extends [...infer A, (f: number) => void] ? A : Parameters<Fin<Api[K]>>) => ReturnType<Api[K]> }, { get: (_, fn: string) => (...a: unknown[]) => new Promise((ok, no) => {
    if (senal?.aborted) return no(new Cancelado()); const t: Tarea = { fn, a, av, ok: (v) => { senal?.removeEventListener('abort', corta); ok(v); }, no: (e) => { senal?.removeEventListener('abort', corta); no(e); }, senal }, corta = () => { if (t.ya) return; t.ya = true; const h = hilos.find((x) => x.ocupado === t); if (h) { hilos.splice(hilos.indexOf(h), 1); h.w.terminate(); } no(new Cancelado()); sigue(); }; senal?.addEventListener('abort', corta); cola.push(t); sigue(); }) });
}
