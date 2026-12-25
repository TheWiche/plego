// Seguir un dedo, un lápiz o el ratón sobre una página, en puntos del PDF.
import { useEffect, useRef, useState } from 'preact/hooks';
import { pellizco, type Vista } from './Visor';
export interface Al { mueve?: (x: number, y: number, e: PointerEvent) => void; suelta: (movido: boolean, x: number, y: number, e: PointerEvent) => void; /** entra un segundo dedo o el sistema se queda el gesto */ deja?: () => void; umbral?: number }
export const enPagina = (e: PointerEvent, v: Vista) => { const q = (e.currentTarget as Element).closest('.visor-capa')!.getBoundingClientRect(); return [(e.clientX - q.left) / v.esc, (e.clientY - q.top) / v.esc] as const; };
export function trazo(e: PointerEvent, v: Vista, al: Al) {
  if (e.button || !e.isPrimary) return; const capa = (e.currentTarget as Element).closest('.visor-capa')! as HTMLElement, id = e.pointerId, x0 = e.clientX, y0 = e.clientY, u = al.umbral ?? (e.pointerType === 'mouse' ? 2 : 5); let movido = false, vivo = true; e.preventDefault(); getSelection()?.removeAllRanges(); const p = (k: PointerEvent) => { const q = capa.getBoundingClientRect(); return [(k.clientX - q.left) / v.esc, (k.clientY - q.top) / v.esc] as const; };
  const fuera = () => { vivo = false; removeEventListener('pointermove', m); removeEventListener('pointerup', f); removeEventListener('pointercancel', c); }, c = (k: PointerEvent) => { if (k.pointerId !== id || !vivo) return; fuera(); al.deja?.(); };
  const m = (k: PointerEvent) => { if (k.pointerId !== id || !vivo) return; if (pellizco.activo) { fuera(); al.deja?.(); return; } if (!movido && Math.hypot(k.clientX - x0, k.clientY - y0) < u) return; movido = true; const [x, y] = p(k); al.mueve?.(x, y, k); }, f = (k: PointerEvent) => { if (k.pointerId !== id || !vivo) return; fuera(); if (pellizco.activo) { al.deja?.(); return; } const [x, y] = p(k); al.suelta(movido, x, y, k); };
  addEventListener('pointermove', m); addEventListener('pointerup', f); addEventListener('pointercancel', c);
}
/** Historial para mesas de trabajo: `marca` antes de un arrastre, `vivo` mientras dura, `haz` para un cambio suelto. */
export function useDeshacer<T>(valor: T, pon: (v: T) => void) {
  const h = useRef<{ a: T[]; d: T[] }>({ a: [], d: [] }), v = useRef(valor), ultimo = useRef({ g: '', t: 0 }), [, m] = useState(0); v.current = valor; const re = () => m((x) => x + 1);
  const o = useRef({ ya: () => v.current, marca: () => {}, vivo: (_: T) => {}, /** `grupo`: los cambios seguidos del mismo mando cuentan como uno */ haz: (_: T, _grupo?: string) => {}, atras: () => {}, delante: () => {}, /** borra la última marca: no ha pasado nada */ olvida: () => {} }).current;
  o.marca = () => { h.current.a.push(v.current); if (h.current.a.length > 120) h.current.a.shift(); h.current.d = []; re(); }; o.vivo = (n) => { v.current = n; pon(n); }; o.haz = (n, g) => { const ahora = performance.now(), u = ultimo.current; if (!g || u.g !== g || ahora - u.t > 900) o.marca(); ultimo.current = { g: g ?? '', t: ahora }; o.vivo(n); };
  o.olvida = () => { h.current.a.pop(); re(); };
  o.atras = () => { const x = h.current.a.pop(); if (x === undefined) return; h.current.d.push(v.current); o.vivo(x); re(); }; o.delante = () => { const x = h.current.d.pop(); if (x === undefined) return; h.current.a.push(v.current); o.vivo(x); re(); };
  useEffect(() => { const k = (e: KeyboardEvent) => { if (!(e.ctrlKey || e.metaKey) || e.altKey || escribiendo(e)) return; const t = e.key.toLowerCase(); if (t === 'z') { e.preventDefault(); e.shiftKey ? o.delante() : o.atras(); } else if (t === 'y') { e.preventDefault(); o.delante(); } }; addEventListener('keydown', k); return () => removeEventListener('keydown', k); }, []);
  return Object.assign(o, { puedeA: h.current.a.length > 0, puedeD: h.current.d.length > 0 });
}
export const escribiendo = (e: Event) => !!(e.target as Element).closest?.('input:not([type=checkbox],[type=radio],[type=range],[type=color]),textarea,select,[contenteditable]') || !!document.querySelector('dialog[open]');
