// El estuche: los útiles de una mesa de trabajo, a la izquierda en el ordenador y arriba en el móvil.
import type { ComponentChildren } from 'preact';
import { useEffect, useRef } from 'preact/hooks';
import { escribiendo } from './trazo';
import { Icono } from './Icono';
import '../estilos/util.css';
export interface Util<T extends string> { v: T; t: string; i: string; /** letra de atajo */ k?: string; no?: boolean; n?: number }
export function Estuche<T extends string>({ ops, valor, pon, children }: { ops: (Util<T> | null)[]; valor: T | null; pon: (v: T) => void; children?: ComponentChildren }) {
  const caja = useRef<HTMLDivElement>(null), r = useRef({ ops, pon }); r.current = { ops, pon };
  useEffect(() => { const f = (e: KeyboardEvent) => { if (e.ctrlKey || e.metaKey || e.altKey || escribiendo(e)) return; const o = r.current.ops.find((x) => x?.k === e.key.toLowerCase()); if (o && !o.no) { e.preventDefault(); r.current.pon(o.v); } }; addEventListener('keydown', f); return () => removeEventListener('keydown', f); }, []);
  useEffect(() => { const c = caja.current!, b = c.querySelector<HTMLElement>('[aria-pressed=true]'); if (b && c.scrollWidth > c.clientWidth) c.scrollTo({ left: b.offsetLeft - c.clientWidth / 2 + b.offsetWidth / 2, behavior: 'smooth' }); }, [valor]);
  return <div class="estuche" ref={caja} role="toolbar" aria-label="Útiles">{ops.map((o, i) => (o ? <button key={o.v} aria-pressed={valor === o.v} disabled={o.no} title={o.k ? `${o.t} (${o.k.toUpperCase()})` : o.t} onClick={() => pon(o.v)}><Icono n={o.i} t={23} /><span>{o.t}</span>{!!o.n && <b>{o.n}</b>}</button> : <i key={i} />))}{children}</div>;
}
export const Deshacer = ({ h }: { h: { atras: () => void; delante: () => void; puedeA: boolean; puedeD: boolean } }) => <div class="deshacer"><button class="redondo" aria-label="Deshacer" title="Deshacer (Ctrl + Z)" disabled={!h.puedeA} onClick={h.atras}><Icono n="deshacer" t={21} /></button><button class="redondo" aria-label="Rehacer" title="Rehacer (Ctrl + Y)" disabled={!h.puedeD} onClick={h.delante}><Icono n="rehacer" t={21} /></button></div>;
