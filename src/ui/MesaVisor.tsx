// Mesa con un documento a la vista y, si hay varios, pestañas para cambiar entre ellos.
import type { ComponentChildren } from 'preact';
import type { Doc } from '../nucleo/documento';
import type { Props } from '../taller/tipos';
import { BotonArchivo, criba } from './Soltar';
import { Icono } from './Icono';
export function Pestanas({ h, docs, ver, pon, cambia, anade, children }: Pick<Props, 'h' | 'docs' | 'cambia' | 'anade'> & { ver: Doc; pon: (id: string) => void; children?: ComponentChildren }) {
  if (docs.length < 2 && !children && !h.varios) return null;
  return <div class="pestanas">{docs.length > 1 ? docs.map((d) => <div key={d.id} class={`pestana ${d === ver ? 'si' : ''}`}><button onClick={() => pon(d.id)} aria-pressed={undefined} title={d.nombre}>{d.nombre}</button><button aria-label={`Quitar ${d.nombre}`} onClick={() => cambia(docs.filter((x) => x !== d))}><Icono n="x" t={16} /></button></div>) : null}{children}{h.varios && <BotonArchivo acepta={h.acepta} varios clase="boton mesa chico" alElegir={(f) => { const x = criba(f, h.acepta, true); if (x.length) anade(x); }}><Icono n="mas" t={18} />{h.acepta[0] === 'pdf' ? 'Añadir PDF' : 'Añadir otro'}</BotonArchivo>}</div>;
}
