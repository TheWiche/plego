// Puerta al hilo del sonido, y el reproductor: lo que se oye es exactamente lo que se guardará.
import { computed, signal, type Signal } from '@preact/signals';
import type { Doc } from '../nucleo/documento';
import { Aviso, Cancelado } from '../nucleo/util';
import type { ApiSonido, Origen } from './obrero';
import { PASOS, cuandoSuena, dondeSuena, dura, type Info, type Onda, type Plan } from './tipos';
import { RAIZ, decimal } from '../nucleo/idioma';
type Av = (f: number | null, x?: any) => void;
type Cliente = { [K in keyof ApiSonido]: ApiSonido[K] extends (...a: [...infer A, any]) => infer R ? (...a: A) => R : never };
const nuevo = () => { const w = new Worker(new URL('./obrero.ts', import.meta.url), { type: 'module', name: 'plego-sonido' }); w.postMessage({ raiz: new URL(RAIZ, location.href).href }); return w; };
const queja = (e: string, nombre?: string): Error => { const q = nombre ? `«${nombre}»` : 'Ese archivo'; return /^mudo/.test(e) ? new Aviso(`${q} no tiene sonido.`) : /^(formato|codec)/.test(e) ? new Aviso(`${q} usa un formato de sonido que Plego no sabe leer.`) : /vacio/.test(e) ? new Aviso(`${q} no tiene ningún sonido dentro.`) : /memory|alloc|array buffer|invalid array length/i.test(e) ? new Aviso('A este dispositivo no le queda memoria para un audio tan largo. Prueba a cortarlo antes en trozos.') : /import|fetch|load/i.test(e) ? new Aviso('No se ha podido cargar una pieza de Plego. Comprueba tu conexión e inténtalo otra vez.') : new Error(e); };
export class Hilo {
  w: Worker; n = 0; xs = new Map<number, { ok: (v: any) => void; no: (e: Error) => void; av?: Av }>();
  constructor(crea: () => Worker = nuevo, private di: (e: string) => Error = queja) { this.w = crea(); this.w.onmessage = ({ data }) => { const p = this.xs.get(data.id); if (!p) return; if ('av' in data) return p.av?.(data.av, data.x); this.xs.delete(data.id); 'e' in data ? p.no(Object.assign(this.di(data.e), { crudo: data.e })) : p.ok(data.r); }; this.w.onerror = (e) => this.cierra(this.di(e.message || 'load')); }
  pide(fn: string, a: unknown[], av?: Av) { return new Promise<any>((ok, no) => { const id = ++this.n; this.xs.set(id, { ok, no, av }); this.w.postMessage({ id, fn, a }); }); }
  cierra(e: Error = new Cancelado()) { this.w.terminate(); for (const p of this.xs.values()) p.no(e); this.xs.clear(); }
}
/** Un hilo para un solo trabajo, que se puede cancelar en seco. */
export function trabajo(av?: Av, senal?: AbortSignal) { return deUsar<Cliente>(() => new Hilo(), av, senal); }
export function deUsar<C extends object>(crea: () => Hilo, av?: Av, senal?: AbortSignal) { return new Proxy({} as C, { get: (_, fn: string) => async (...a: unknown[]) => { if (senal?.aborted) throw new Cancelado(); const h = crea(), c = () => h.cierra(); senal?.addEventListener('abort', c, { once: true }); try { return await h.pide(fn, a, av); } finally { senal?.removeEventListener('abort', c); h.cierra(); } } }); }
let fijo: Hilo | null = null; const base = () => (fijo ??= new Hilo());

// ───────── Lo que sabemos de cada archivo
const crudos = new Map<string, { c: Float32Array[]; sr: number } | { mudo: number }>(), marcos = new Map<string, { ini: number; dur: number }>(), infos = new Map<string, Promise<Info>>(), sabidas = new Map<string, Info>();
export const origen = (d: Doc): Origen => [d.id, crudos.get(d.id) ?? d.datos, d.nombre, marcos.get(d.id)], origenes = (ds: Doc[]) => ds.map(origen);
/** Un vídeo cuenta el tiempo por su imagen, tenga o no sonido. */
export async function comoVideo(d: Doc, i: { ini: number; dur: number; sonido: unknown }) { marcos.set(d.id, { ini: i.ini, dur: i.dur }); if (!i.sonido) crudos.set(d.id, { mudo: i.dur }); try { await infoDe(d); return !!i.sonido; } catch (e) { crudos.set(d.id, { mudo: i.dur }); await base().pide('olvida', [d.id]); await infoDe(d); return false; } }
/** Lo que Plego no sabe abrir quizá sí lo sepa el navegador. */
async function porNavegador(d: Doc): Promise<Info | null> { if (d.peso > 80e6) return null; try { const b = await new OfflineAudioContext(2, 1, 48000).decodeAudioData(await d.datos.arrayBuffer()); crudos.set(d.id, { sr: b.sampleRate, c: Array.from({ length: Math.min(2, b.numberOfChannels) }, (_, i) => b.getChannelData(i).slice()) }); await base().pide('olvida', [d.id]); return await base().pide('info', [origen(d)]); } catch { return null; } }
export function infoDe(d: Doc): Promise<Info> { let p = infos.get(d.id); if (!p) { p = base().pide('info', [origen(d)]).catch(async (e) => { if (/^(formato|codec)/.test(e.crudo)) { const i = await porNavegador(d); if (i) return i; } throw e.crudo ? queja(e.crudo, d.nombre) : e; }).then((i: Info) => { sabidas.set(d.id, i); return i; }); infos.set(d.id, p); p.catch(() => infos.delete(d.id)); } return p; }
export const infoYa = (d: Doc) => sabidas.get(d.id);
const ondas = new Map<string, Signal<Onda | null>>();
/** El dibujo del sonido. Va llegando de izquierda a derecha. */
export function ondaDe(d: Doc): Signal<Onda | null> {
  let s = ondas.get(d.id); if (s) return s; s = signal<Onda | null>(null); ondas.set(d.id, s); const q = s;
  cola = cola.then(async () => { const i = await infoDe(d), P = Math.ceil(i.dur * PASOS) + 2, pico = new Float32Array(P), rms = new Float32Array(P); let v: Onda = { pasos: P, n: 0, pico, rms, lista: false, lufs: -70, techo: -120 }; q.value = v; const r = await trabajo((_, x) => { const m = Math.min(x.pico.length, P - x.de); if (m > 0) { pico.set(x.pico.subarray(0, m), x.de); rms.set(x.rms.subarray(0, m), x.de); } q.value = v = { ...v, n: Math.min(P, x.de + x.pico.length) }; }).onda(origen(d)); if (Math.abs(r.dur - i.dur) > 0.05) { i.dur = r.dur; durado.value++; } q.value = { pasos: r.n, n: r.n, pico: r.pico, rms: r.rms, lista: true, lufs: r.lufs, techo: r.techo }; }).catch((e) => { console.warn(e); q.value = { pasos: 1, n: 1, pico: new Float32Array(1), rms: new Float32Array(1), lista: true, lufs: -70, techo: -120 }; }); return s;
}
let cola: Promise<unknown> = Promise.resolve();
/** Cambia cuando la duración real de un archivo no era la que decía. */ export const durado = signal(0);
export const ondaLista = (d: Doc) => new Promise<Onda>((ok) => { const s = ondaDe(d); if (s.peek()?.lista) return ok(s.peek()!); const q = s.subscribe((v) => { if (v?.lista) { setTimeout(() => q()); ok(v); } }); });

// ───────── Reproductor
let ctx: AudioContext | null = null;
export function contexto() { try { (navigator as any).audioSession && ((navigator as any).audioSession.type = 'playback'); } catch { /* solo en iPhone */ } if (!ctx || ctx.state === 'closed') ctx = new AudioContext({ latencyHint: 'interactive' }); if (ctx.state !== 'running') void ctx.resume(); return ctx; }
interface Pedido { id: number; plan: Plan; hasta?: number; bucle?: [number, number]; fuentes: Set<AudioBufferSourceNode>; t0: number; cuando: number; lleva: number; fin: boolean; os: Origen[]; g: GainNode }
export const toca = { suena: signal(false), espera: signal(false), t: signal(0), quien: signal(0) };
let ped: Pedido | null = null, np = 0, raf = 0;
const suelta = (p: Pedido) => { void base().pide('calla', [p.id]).catch(() => {}); const c = ctx!; p.g.gain.setTargetAtTime(0, c.currentTime, 0.008); setTimeout(() => { p.fuentes.forEach((f) => { try { f.stop(); } catch { /* ya */ } }); p.g.disconnect(); }, 60); };
export function calla() { if (ped) { suelta(ped); ped = null; } cancelAnimationFrame(raf); toca.suena.value = toca.espera.value = false; }
const reloj = () => { const p = ped; if (!p || !ctx) return; if (p.cuando >= 0) { const t = p.t0 + Math.max(0, ctx.currentTime - p.cuando - (ctx.outputLatency || 0)); toca.t.value = p.bucle && t >= p.bucle[1] ? p.bucle[1] : t; if (p.bucle && t >= p.bucle[1]) return void suenaPlan(p.plan, p.os, p.bucle[0], { bucle: p.bucle }, toca.quien.value); if (p.hasta !== undefined && t >= p.hasta) { toca.t.value = p.hasta; return calla(); } if (p.fin && t >= p.t0 + p.lleva) { toca.t.value = p.t0 + p.lleva; return calla(); } toca.espera.value = !p.fin && ctx.currentTime > p.cuando + p.lleva; } raf = requestAnimationFrame(reloj); };
export function suenaPlan(plan: Plan, os: Origen[], t0: number, op: { hasta?: number; bucle?: [number, number] } = {}, quien = 0) {
  const c = contexto(); if (ped) suelta(ped); cancelAnimationFrame(raf); const g = c.createGain(); g.connect(c.destination); const p: Pedido = (ped = { id: ++np, plan, os, t0, fuentes: new Set(), cuando: -1, lleva: 0, fin: false, g, ...op }); toca.quien.value = quien; toca.suena.value = true; toca.espera.value = true; toca.t.value = t0; const sr = c.sampleRate;
  const llega: Av = (_, b: { c: Float32Array[]; n: number }) => { if (ped !== p || !b.n) return; if (p.cuando < 0) { p.cuando = c.currentTime + 0.03; toca.espera.value = false; } else if (p.cuando + p.lleva < c.currentTime) p.cuando = c.currentTime + 0.03 - p.lleva; const a = c.createBuffer(b.c.length, b.n, sr); b.c.forEach((x, i) => a.copyToChannel(x as Float32Array<ArrayBuffer>, i)); const f = c.createBufferSource(); f.buffer = a; f.connect(g); f.start(p.cuando + p.lleva); p.lleva += b.n / sr; p.fuentes.add(f); f.onended = () => { p.fuentes.delete(f); if (ped === p) { void base().pide('pide', [p.id]); if (document.hidden) reloj(); } }; };
  base().pide('suena', [p.id, plan, os, t0, sr], llega).then(() => { p.fin = true; if (ped === p && p.cuando < 0) calla(); }, (e) => { if (ped === p) { calla(); console.warn(e); } }); raf = requestAnimationFrame(reloj);
}
/** Traslada el instante que suena a otro plan distinto, para cambiar ajustes sin perder el sitio. */
export const alMismoSitio = (de: Plan, a: Plan, t: number) => { if (!de.partes.length || !a.partes.length) return 0; const p = dondeSuena(de, t); return Math.min(cuandoSuena(a, de.partes[p.i].d, p.t), dura(a)); };
export const sonando = computed(() => toca.suena.value);
export const minutos = (s: number, dec = false) => { s = Math.max(0, s); if (dec) s = Math.round(s * 10) / 10; const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), x = dec ? decimal((Math.floor((s % 60) * 10 + 1e-6) / 10).toFixed(1)) : String(Math.floor(s % 60)); return `${h ? h + ':' : ''}${h ? String(m).padStart(2, '0') : m}:${x.padStart(dec ? 4 : 2, '0')}`; };
