// Archivos sobre la mesa como tarjetas de papel.
import type { ComponentChildren } from 'preact';
import type { Doc } from '../nucleo/documento';
import { peso, plural } from '../nucleo/util';
import { BotonArchivo, criba } from './Soltar';
import { recoloca, useArrastre } from './arrastre';
import { Miniatura } from './Miniatura';
import { Icono } from './Icono';
import type { Props } from '../taller/tipos';

export function Pila({ h, docs, cambia, anade, ordena, gira, extra, pie }: Pick<Props, 'h' | 'docs' | 'cambia' | 'anade'> & { ordena?: boolean; gira?: boolean; extra?: (d: Doc, i: number) => ComponentChildren; pie?: (d: Doc) => ComponentChildren }) {
  const { caja, tecla } = useArrastre<HTMLDivElement>({ ids: docs.map((d) => d.id), activo: !!ordena, mueve: (ids, a) => cambia(recoloca(docs, ids, a)) });
  return <div class={`pila ${docs.length === 1 && !h.varios ? 'sola' : ''}`} ref={caja}>{docs.map((d, i) => <article key={d.id} data-id={d.id} class={`ficha ${ordena ? 'movible' : ''}`} tabIndex={ordena ? 0 : undefined} aria-label={`${d.nombre}${ordena ? `, posición ${i + 1} de ${docs.length}. Alt y flechas para mover` : ''}`} onKeyDown={ordena ? (e) => tecla(e, d.id) : undefined}>
    <div class="ficha-hoja"><Miniatura doc={d} n={1} giro={d.giro.value} ancho={230} />{ordena && docs.length > 1 && <span class="ficha-n">{i + 1}</span>}{extra?.(d, i)}<div class="ficha-ac">{gira && <button class="redondo chico" aria-label={`Girar ${d.nombre}`} onClick={() => (d.giro.value += 90)}><Icono n="girad" t={19} /></button>}{(h.varios || docs.length > 1) && <button class="redondo chico" aria-label={`Quitar ${d.nombre}`} onClick={() => cambia(docs.filter((x) => x !== d))}><Icono n="x" t={19} /></button>}</div></div>
    <b title={d.nombre}>{d.nombre}</b><small>{pie?.(d) ?? <>{d.tipo === 'pdf' && d.paginas.value > 0 && `${plural(d.paginas.value, 'página')} · `}{peso(d.peso)}</>}</small></article>)}
    {h.varios && <BotonArchivo acepta={h.acepta} varios alElegir={(fs) => { const x = criba(fs, h.acepta, true); if (x.length) anade(x); }} clase="ficha-mas"><Icono n="mas" t={30} /><span>Añadir más</span></BotonArchivo>}</div>;
}
