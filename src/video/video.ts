// Puerta al hilo del vídeo, con lo que se sabe de cada archivo y su tira de fotogramas.
import { signal, type Signal } from '@preact/signals';
import type { Doc } from '../nucleo/documento';
import { Aviso, esMovil } from '../nucleo/util';
import { Hilo, comoVideo, deUsar, origenes } from '../sonido/sonido';
import type { ApiVideo, Cartel } from './obrero';
import type { Capa, GuardaV, InfoV, PlanV } from './tipos';
import { RAIZ } from '../nucleo/idioma';
type Av = (f: number | null, x?: any) => void;
type Cliente = { [K in keyof ApiVideo]: ApiVideo[K] extends (...a: [...infer A, any]) => infer R ? (...a: A) => R : never };
const nuevo = () => { const w = new Worker(new URL('./obrero.ts', import.meta.url), { type: 'module', name: 'plego-video' }); w.postMessage({ raiz: new URL(RAIZ, location.href).href }); return w; };
const NOM: Record<string, string> = { hevc: 'HEVC (H.265)', av1: 'AV1', vp9: 'VP9', vp8: 'VP8', avc: 'H.264' };
const queja = (e: string, nombre?: string): Error => { const q = nombre ? `«${nombre}»` : 'Ese archivo'; return /^formato/.test(e) ? new Aviso(`${q} no se puede leer: está dañado o su formato no es de los que Plego conoce.`) : /^sinimagen/.test(e) ? new Aviso(`${q} no tiene imagen, solo sonido. Prueba en Plego Audio.`) : /^codec/.test(e) ? noLee(e.slice(6).trim(), nombre) : /^sincodificador/.test(e) ? new Aviso('Este navegador todavía no sabe crear vídeos. Abre Plego en Chrome, Edge o Safari actualizados.') : /^sinwebm/.test(e) ? new Aviso('Este navegador no sabe crear vídeos WebM. Elige MP4.') : /^sinopus/.test(e) ? new Aviso('Este navegador no sabe guardar el sonido de un WebM. Elige MP4.') : /^vacio/.test(e) ? new Aviso('No ha quedado ninguna imagen que guardar.') : /memory|alloc|array buffer|invalid array length|quota/i.test(e) ? new Aviso('A este dispositivo no le queda memoria para eso. Prueba con un tamaño menor o corta antes el vídeo.') : /import|fetch|load/i.test(e) ? new Aviso('No se ha podido cargar una pieza de Plego. Comprueba tu conexión e inténtalo otra vez.') : new Error(e); };
export const noLee = (c: string, nombre?: string) => new Aviso(`${nombre ? `«${nombre}»` : 'Ese vídeo'} está en ${NOM[c] ?? 'un formato'} y este navegador no sabe leerlo. ${c === 'hevc' ? 'Suele abrirse en Safari o en Chrome y Edge actualizados. En el iPhone puedes grabar en «Más compatible» desde los ajustes de la cámara.' : 'Prueba con Chrome, Edge o Safari actualizados.'}`);
export const trabajoV = (av?: Av, senal?: AbortSignal) => deUsar<Cliente>(() => new Hilo(nuevo, queja), av, senal);
let fijo: Hilo | null = null; const base = () => (fijo ??= new Hilo(nuevo, queja));

const sabidos = new Map<string, InfoV>(), suenan = new Map<string, boolean>();
export const infoV = (d: Doc) => sabidos.get(d.id)!, tieneSonido = (d: Doc) => !!suenan.get(d.id), cartel = (d: Doc): Cartel => [d.id, d.datos], carteles = (ds: Doc[]) => ds.map(cartel);
/** Se llama al abrir: mira la imagen y prepara el sonido para que corran con el mismo reloj. */
export async function abreV(d: Doc) { if (sabidos.has(d.id)) return; let i: InfoV; try { i = await base().pide('info', [cartel(d)]); } catch (e) { const c = (e as any).crudo; throw c ? queja(c, d.nombre) : e; } if (!i.w || !i.h) throw queja('formato', d.nombre); if (!i.lee) throw noLee(i.codec, d.nombre); suenan.set(d.id, await comoVideo(d, i)); sabidos.set(d.id, i); }
/** Se abrió por su imagen, no solo por su sonido. */
export const visto = (d: Doc) => sabidos.has(d.id);
export const claveV = (d: Doc, t: number): Promise<number> => base().pide('clave', [cartel(d), t]);

/** Fotogramas en pequeño repartidos por el vídeo; se piden más al acercarse. */
export interface Rollo { w: number; h: number; xs: { t: number; b: ImageBitmap }[]; lista: boolean }
const rollos = new Map<string, Signal<Rollo>>(), pedidos = new Map<string, Promise<unknown>>(), ALTO = 128;
const pide = (d: Doc, s: Signal<Rollo>, ts: number[]) => { const p = (pedidos.get(d.id) ?? Promise.resolve()).then(async () => { const f = ts.filter((t) => !s.peek().xs.some((x) => Math.abs(x.t - t) < 0.02)); if (!f.length) return; let ya = 0; const nuevos: Rollo['xs'] = [], echa = () => { if (!nuevos.length) return; const xs = [...s.peek().xs, ...nuevos.splice(0)].sort((a, b) => a.t - b.t); s.value = { ...s.peek(), xs }; }; await trabajoV((_, x) => { nuevos.push(x); if (performance.now() - ya > 90) { ya = performance.now(); echa(); } }).tira(cartel(d), f, ALTO); echa(); }).catch((e) => console.warn(e)); pedidos.set(d.id, p); return p; };
export function rolloDe(d: Doc): Signal<Rollo> { let s = rollos.get(d.id); if (s) return s; const i = infoV(d), w = Math.round((ALTO * i.w) / i.h); s = signal<Rollo>({ w, h: ALTO, xs: [], lista: false }); rollos.set(d.id, s); const q = s, n = Math.max(3, Math.min(esMovil() ? 26 : 44, Math.ceil(i.dur * 3), Math.ceil(2400 / w) + 2)); void pide(d, q, Array.from({ length: n }, (_, k) => ((k + 0.5) / n) * i.dur)).then(() => { q.value = { ...q.peek(), lista: true }; }); return s; }
const ult = new Map<string, string>();
/** Afina la tira en el tramo que se está mirando. */
export function afina(d: Doc, a: number, b: number, n: number) { const s = rollos.get(d.id); if (!s) return; const i = infoV(d), P = [0.05, 0.1, 0.2, 0.5, 1, 2, 5, 10, 20, 30, 60, 120], p = P.find((q) => q >= (b - a) / n) ?? 300, k = `${p}|${Math.floor(a / p)}|${Math.ceil(b / p)}`; if (ult.get(d.id) === k || s.peek().xs.length > 420) return; ult.set(d.id, k); const ts: number[] = []; for (let q = Math.floor(a / p); q <= Math.ceil(b / p); q++) { const t = (q + 0.5) * p; if (t < i.dur) ts.push(t); } void pide(d, s, ts.filter((t) => !s.peek().xs.some((x) => Math.abs(x.t - t) < p * 0.45))); }

export const guardaV = (p: PlanV, ds: Doc[], g: GuardaV, capas: Capa[], av: Av, senal?: AbortSignal) => trabajoV(av, senal).guarda(p, carteles(ds), origenes(ds), g, capas);
/** Lo que puede crear este navegador. */
export const puede = (() => { let p: Promise<{ mp4: boolean; webm: boolean }> | null = null; return () => (p ??= (async () => { const v = async (codec: string) => typeof VideoEncoder !== 'undefined' && (await VideoEncoder.isConfigSupported({ codec, width: 1280, height: 720, bitrate: 3e6, framerate: 30 }).then((r) => !!r.supported, () => false)), o = typeof AudioEncoder !== 'undefined' && (await AudioEncoder.isConfigSupported({ codec: 'opus', sampleRate: 48000, numberOfChannels: 2, bitrate: 96000 }).then((r) => !!r.supported, () => false)); return { mp4: typeof VideoEncoder !== 'undefined', webm: o && ((await v('vp09.00.31.08')) || (await v('vp8'))) }; })()); })();
