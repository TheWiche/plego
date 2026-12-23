// Llamadas al hilo de trabajo que hace el esfuerzo pesado (qpdf, PDFium, pdf-lib).
import type { Motor } from './motor.worker';
import { Aviso, Cancelado } from '../nucleo/util';

export type Progreso = (fraccion: number, texto?: string) => void;
type Remoto = { [K in keyof Motor]: Motor[K] extends (...a: infer A) => infer R ? (...a: A) => Promise<Awaited<R>> : never };
type Pendiente = { ok: (v: any) => void; mal: (e: Error) => void; avance?: Progreso };

let obrero: Worker | null = null;
let siguiente = 1;
const pendientes = new Map<number, Pendiente>();

function arrancar() {
  const w = new Worker(new URL('./motor.worker.ts', import.meta.url), { type: 'module', name: 'plego-motor' });
  w.onmessage = ({ data }) => {
    const p = pendientes.get(data.id);
    if (!p) return;
    if ('avance' in data) return p.avance?.(data.avance, data.texto);
    pendientes.delete(data.id);
    if ('error' in data) p.mal(data.aviso ? new Aviso(data.error) : new Error(data.error)); else p.ok(data.valor);
  };
  w.onerror = (e) => { const err = new Error(e.message || 'El motor se ha detenido'); for (const p of pendientes.values()) p.mal(err); pendientes.clear(); w.terminate(); if (obrero === w) obrero = null; };
  return w;
}
/** `motor(avance).unir(...)` ejecuta la función en el hilo de trabajo. */
export function motor(avance?: Progreso): Remoto {
  return new Proxy({} as Remoto, {
    get: (_, fn: string) => (...args: unknown[]) => new Promise((ok, mal) => {
      obrero ??= arrancar();
      const id = siguiente++;
      pendientes.set(id, { ok, mal, avance });
      obrero.postMessage({ id, fn, args });
    }),
  });
}
/** Detiene lo que esté en marcha (el hilo se vuelve a crear cuando haga falta). */
export function cancelarMotor() {
  obrero?.terminate(); obrero = null;
  for (const p of pendientes.values()) p.mal(new Cancelado());
  pendientes.clear();
}
