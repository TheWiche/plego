// Lo que se sabe de cada foto del escáner: dónde está la hoja, cómo va girada y con qué filtro.
import { signal, type Signal } from '@preact/signals';
import type { Doc } from './documento';
import { ENTERA, afina, detecta, type Esquinas } from './escaner';
import { aMapa, deMapa } from './fotos';
import { pixeles, produce, type Corte, type Hecha, type Pedido } from './hoja';
import { gris, type Filtro } from './papel';
import { esMovil } from './util';
export interface Ajuste { esq: Esquinas; giro: number; filtro: Filtro | null; estado: 'busca' | 'hallada' | 'entera' | 'mano' | 'mal' }
export interface Muestra { im: ImageData; w: number; h: number }
const ajustes = new WeakMap<Blob, Signal<Ajuste>>(), muestras = new WeakMap<Blob, Promise<Muestra>>(), vistas = new WeakMap<Blob, Promise<string>>();
export const ajusteDe = (d: Doc) => { let s = ajustes.get(d.datos); if (!s) { s = signal<Ajuste>({ esq: ENTERA, giro: 0, filtro: null, estado: 'busca' }); ajustes.set(d.datos, s); } return s; };
let cola: Promise<unknown> = Promise.resolve();
/** Reduce la foto y busca la hoja. Una a una, para no llenar la memoria. */
export function muestraDe(d: Doc): Promise<Muestra> {
  let p = muestras.get(d.datos); if (p) return p; p = cola.then(async () => {
    const s = ajusteDe(d), m = await aMapa(d.datos, d.nombre, 1200), W = m.width, H = m.height, a = async (max: number) => { const k = Math.min(1, max / Math.max(W, H)), b = await createImageBitmap(m, { resizeWidth: Math.max(1, Math.round(W * k)), resizeHeight: Math.max(1, Math.round(H * k)), resizeQuality: 'high' }), im = pixeles(b); b.close(); return im; };
    if (s.value.estado === 'busca') s.value = { ...s.value, ...halla(await a(360), pixeles(m)) }; const im = await a(560); m.close(); return { im, w: W, h: H };
  }); cola = p.catch(() => {}); muestras.set(d.datos, p); p.catch(() => { ajusteDe(d).value = { ...ajusteDe(d).peek(), estado: 'mal' }; }); return p;
}
/** Busca en pequeño y afina en grande. */
export function halla(chica: ImageData, grande?: ImageData): { esq: Esquinas; estado: 'hallada' | 'entera' } {
  const r = detecta(chica); if (!r) return { esq: ENTERA, estado: 'entera' }; if (!grande) return { esq: r.esq, estado: 'hallada' }; const { width: w, height: h } = grande, q = afina(gris(grande), w, h, r.esq.map((p) => ({ x: p.x * w, y: p.y * h })) as Esquinas, Math.max(4, Math.round(Math.max(w, h) / 170))); return { esq: q.map((p) => ({ x: Math.min(1, Math.max(0, p.x / w)), y: Math.min(1, Math.max(0, p.y / h)) })) as Esquinas, estado: 'hallada' };
}
export async function vuelveABuscar(d: Doc) { const m = await aMapa(d.datos, d.nombre, 1200), k = 360 / Math.max(m.width, m.height), b = await createImageBitmap(m, { resizeWidth: Math.round(m.width * k), resizeHeight: Math.round(m.height * k), resizeQuality: 'high' }), r = halla(pixeles(b), pixeles(m)); b.close(); m.close(); return r; }
/** Foto derecha y ligera para mover las esquinas encima. */
export const vistaDe = (d: Doc) => { let p = vistas.get(d.datos); if (!p) { p = (async () => { const m = await aMapa(d.datos, d.nombre, esMovil() ? 1400 : 2000), u = URL.createObjectURL(await deMapa(m, 'image/jpeg', 0.86)); m.close(); return u; })(); vistas.set(d.datos, p); p.catch(() => vistas.delete(d.datos)); } return p; };

let obrero: Worker | null | undefined, sig = 0; const espera = new Map<number, { ok: (h: Hecha) => void; no: (e: Error) => void }>();
/** Procesa una hoja a tamaño completo en otro hilo (o aquí mismo si el navegador no deja). */
export async function hojaFinal(d: Doc, c: Corte): Promise<Hecha> {
  const mapa = await aMapa(d.datos, d.nombre, esMovil() ? 4000 : 0); if (obrero === undefined) try { if (typeof OffscreenCanvas === 'undefined' || !new OffscreenCanvas(1, 1).getContext('2d')) throw 0; obrero = new Worker(new URL('./hoja.worker.ts', import.meta.url), { type: 'module', name: 'plego-hoja' }); obrero.onmessage = ({ data }) => { const e = espera.get(data.id); espera.delete(data.id); if (data.error) e?.no(new Error(data.error)); else e?.ok(data.r); }; obrero.onerror = () => { obrero = null; for (const e of espera.values()) e.no(new Error('hilo')); espera.clear(); }; } catch { obrero = null; }
  const p: Pedido = { ...c, mapa }; if (!obrero) return produce(p); const id = ++sig; return new Promise((ok, no) => { espera.set(id, { ok, no }); obrero!.postMessage({ id, p }, [mapa]); });
}
