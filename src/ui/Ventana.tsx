// Ventana que se desliza sobre la tira: un tramo de duración limitada, para tonos y GIF.
import { useRef } from 'preact/hooks';
import { acota } from '../nucleo/util';
import { minutos } from '../sonido/sonido';
import type { PTiraExtra } from './Tira';
export function useVentanaTira({ ini, largo, dur, min = 3, max, pon, nombre }: { ini: number; largo: number; dur: number; min?: number; max: number; pon: (p: { ini?: number; largo?: number }) => void; nombre: string }): Pick<Required<PTiraExtra>, 'trozos' | 'asas' | 'capa'> & { mueve: (ini: number) => void } {
  const arr = useRef<null | { x: number; ini: number }>(null), mueve = (a: number) => pon({ ini: acota(a, 0, dur - largo) }), z = ini + largo, dec = largo < 10;
  return { mueve, trozos: [...(ini > 0.01 ? [{ a: 0, b: ini, fuera: true, k: 'a' }] : []), { a: ini, b: z, k: 'm' }, ...(z < dur - 0.01 ? [{ a: z, b: dur, fuera: true, k: 'z' }] : [])],
    capa: (x, _w, seg) => <div class="ventana-tono" role="slider" tabIndex={0} aria-label="Momento elegido" aria-valuemin={0} aria-valuemax={+(dur - largo).toFixed(1)} aria-valuenow={+ini.toFixed(1)} aria-valuetext={`De ${minutos(ini, true)} a ${minutos(z, true)}`} style={{ left: `${x(ini)}px`, width: `${x(z) - x(ini)}px` }} onPointerDown={(e) => { e.stopPropagation(); e.currentTarget.setPointerCapture(e.pointerId); arr.current = { x: e.clientX, ini }; }} onPointerMove={(e) => { const a = arr.current; if (a && Math.abs(e.clientX - a.x) > 3) mueve(a.ini + seg(e.clientX - a.x)); }} onPointerUp={() => { arr.current = null; }} onPointerCancel={() => { arr.current = null; }} onKeyDown={(e) => { const k = ({ ArrowLeft: -0.5, ArrowRight: 0.5 } as Record<string, number>)[e.key]; if (k) { e.preventDefault(); mueve(ini + k * (e.shiftKey ? 10 : 1)); } }}><span>{minutos(ini, dec)} – {minutos(z, dec)}</span></div>,
    asas: [{ id: 'a', t: ini, min: Math.max(0, z - max), max: z - min, pon: (t) => pon({ ini: t, largo: z - t }), nombre: `Principio ${nombre}`, lado: 'ini' }, { id: 'z', t: z, min: ini + min, max: Math.min(dur, ini + max), pon: (t) => pon({ largo: t - ini }), nombre: `Final ${nombre}`, lado: 'fin' }] };
}
