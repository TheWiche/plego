// LibreOffice compilado a WebAssembly: abre documentos de oficina en el propio dispositivo.
import { V } from '../../nucleo/pdfjs';
import { Aviso, Cancelado } from '../../nucleo/util';

interface Paso { fase: 'baja' | 'arranca' | 'convierte'; hecho: number }
type Avisa = (p: Paso) => void;
let obrero: Worker | null = null, listo: Promise<Worker> | null = null, sigue = 0, avisa: Avisa = () => {};
const espera = new Map<string, { si: (d: any) => void; no: (e: Error) => void }>();

/** Necesita memoria compartida (página aislada) y bastante RAM: en un iPhone no hay quien lo levante. */
export const hayOffice = () => typeof SharedArrayBuffer !== 'undefined' && !!globalThis.crossOriginIsolated && typeof DecompressionStream !== 'undefined' && !/iPhone|iPod/.test(navigator.userAgent) && !(((navigator as any).deviceMemory ?? 8) < 4);
export const officeListo = () => !!listo;

export function apagaOffice(motivo: Error = new Cancelado()) { obrero?.terminate(); obrero = null; listo = null; for (const e of espera.values()) e.no(motivo); espera.clear(); }

function manda<T>(w: Worker, tipo: string, datos: object, trans: Transferable[] = []): Promise<T> { const id = String(++sigue); return new Promise<T>((si, no) => { espera.set(id, { si, no }); w.postMessage({ type: tipo, id, ...datos }, trans); }); }

export function arranca(): Promise<Worker> {
  return (listo ??= (async () => {
    const abs = new URL(V + 'office/', document.baseURI).href, w = new Worker(abs + 'obrero.js'); obrero = w;
    await new Promise<void>((si, no) => {
      w.onerror = (e) => { const x = new Error(e.message || 'No se pudo arrancar el motor'); no(x); apagaOffice(x); };
      w.onmessage = ({ data }) => {
        if (data.type === 'loaded') return si();
        if (data.type === 'baja') return avisa({ fase: 'baja', hecho: data.hecho / data.total });
        if (data.type === 'progress') return avisa({ fase: 'convierte', hecho: (data.progress?.percent ?? 0) / 100 });
        const e = espera.get(data.id); if (!e) return; espera.delete(data.id);
        if (data.type === 'error') e.no(new Error(data.error)); else e.si(data);
      };
    });
    avisa({ fase: 'baja', hecho: 0 });
    await manda(w, 'init', { sofficeJs: abs + 'soffice.js', sofficeWasm: abs + 'soffice.wasm', sofficeData: abs + 'soffice.data', sofficeWorkerJs: abs + 'soffice.worker.js' });
    avisa({ fase: 'arranca', hecho: 1 }); return w;
  })().catch((e) => { listo = null; throw e; }));
}

export interface OpOffice { salida?: string; filtros?: string; clave?: string; avance?: Avisa; senal?: AbortSignal }
export async function convierte(datos: Uint8Array, ext: string, { salida = 'pdf', filtros = '', clave, avance = () => {}, senal }: OpOffice = {}): Promise<Uint8Array> {
  avisa = avance; const corta = () => apagaOffice(); senal?.addEventListener('abort', corta, { once: true });
  try {
    const w = await arranca(); senal?.throwIfAborted(); avance({ fase: 'convierte', hecho: 0.05 }); const copia = datos.slice();
    let t: ReturnType<typeof setTimeout> | undefined; const tope = new Promise<never>((_, no) => { t = setTimeout(() => { const e = new Error('tiempo'); apagaOffice(e); no(e); }, 60000 + datos.length / 20000); });
    const r = await Promise.race([manda<{ data?: Uint8Array; result?: { data: Uint8Array } }>(w, 'convert', { inputData: copia, inputExt: ext, outputFormat: salida, filterOptions: filtros, password: clave }, [copia.buffer]), tope]).finally(() => clearTimeout(t));
    const b = r.data ?? r.result?.data; if (!b?.length) throw new Error('vacío'); return b;
  } catch (e) {
    if (senal?.aborted) throw new Cancelado(); const m = String((e as Error)?.message ?? e); if (e instanceof Cancelado || e instanceof Aviso) throw e;
    if (/password/i.test(m)) throw new Aviso('clave'); throw e;
  } finally { senal?.removeEventListener('abort', corta); avisa = () => {}; }
}
