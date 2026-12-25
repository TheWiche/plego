// Fotos sobre la mesa: miniatura, hoja de contactos, carrete para cambiar de una a otra y cortina de antes y después.
import type { ComponentChildren } from 'preact';
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { abrir, type Doc } from '../nucleo/documento';
import { info, type Info } from '../imagen/foto';
import { peso } from '../nucleo/util';
import type { Props } from '../taller/tipos';
import { BotonArchivo, criba } from './Soltar';
import { recoloca, useArrastre } from './arrastre';
import { useVisible } from './Miniatura';
import { Visor, type Fuente } from './Visor';
import { Icono } from './Icono';
import '../estilos/imagen.css';

export type Dato = Info & { mini: HTMLCanvasElement };
export function useInfo(d: Doc | undefined): Dato | null | undefined { const [x, pon] = useState<{ d: Doc; i: Dato | undefined } | null>(null); useEffect(() => { if (!d) return; let vivo = true; info(d).then((i) => vivo && pon({ d, i }), () => vivo && pon({ d, i: undefined })); return () => { vivo = false; }; }, [d?.datos]); return x && x.d === d ? x.i : null; }
/** Datos de todas, según se van sabiendo. */
export function useInfos(docs: Doc[]) { const m = useRef(new Map<string, Dato>()).current, [, r] = useState(0); useEffect(() => { let vivo = true; for (const d of docs) if (!m.has(d.id)) info(d).then((i) => { m.set(d.id, i); if (vivo) r((x) => x + 1); }, () => {}); return () => { vivo = false; }; }, [docs]); return m; }
export function MiniFoto({ d, estilo }: { d: Doc; estilo?: Record<string, string | number> }) {
  const [caja, visible] = useVisible<HTMLDivElement>('600px'), lz = useRef<HTMLCanvasElement>(null), i = useInfo(visible ? d : undefined);
  useEffect(() => { const l = lz.current; if (!i || !l) return; l.width = i.mini.width; l.height = i.mini.height; l.getContext('2d')!.drawImage(i.mini, 0, 0); }, [i]);
  return <div ref={caja} class={`mini-foto ${i === null ? 'cargando' : ''}`}>{i === undefined && visible ? <div class="mini-tipo t-html"><Icono n="ojo" t={30} /><b>No se lee</b></div> : <canvas ref={lz} style={{ ...(i ? { aspectRatio: `${i.w}/${i.h}` } : {}), ...estilo }} class={i?.alfa ? 'ajedrez' : ''} />}</div>;
}
/** Hoja de contactos: todas las fotos a la vez. */
export function Rollo({ h, docs, cambia, anade, ordena, alTocar, sel, marco, pie, estilo, extra }: Pick<Props, 'h' | 'docs' | 'cambia' | 'anade'> & { ordena?: boolean; alTocar?: (d: Doc) => void; sel?: string | null; marco?: (d: Doc, i: Dato | undefined) => ComponentChildren; pie?: (d: Doc, i: Dato | undefined) => ComponentChildren; estilo?: (d: Doc, i: Dato | undefined) => Record<string, string | number>; extra?: (d: Doc) => ComponentChildren }) {
  const is = useInfos(docs), { caja, tecla } = useArrastre<HTMLDivElement>({ ids: docs.map((d) => d.id), activo: !!ordena, mueve: (ids, a) => cambia(recoloca(docs, ids, a)) });
  return <div class={`rollo ${docs.length === 1 ? 'una' : ''}`} ref={caja}>{docs.map((d, k) => { const i = is.get(d.id); return <article key={d.id} data-id={d.id} class={`foto ${ordena ? 'movible' : ''} ${sel === d.id ? 'sel' : ''}`} tabIndex={ordena ? 0 : undefined} aria-label={`${d.nombre}${ordena ? `, posición ${k + 1} de ${docs.length}. Alt y flechas para mover` : ''}`} onKeyDown={ordena ? (e) => tecla(e, d.id) : undefined}>
    <div class={`foto-caja ${alTocar ? 'toca' : ''}`} {...(alTocar ? { role: 'button', tabIndex: 0, 'aria-label': `Girar ${d.nombre}`, onClick: () => alTocar(d), onKeyDown: (e: KeyboardEvent) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); alTocar(d); } } } : {}) as any}>{marco?.(d, i) ?? <MiniFoto d={d} estilo={estilo?.(d, i)} />}{ordena && docs.length > 1 && <span class="ficha-n">{k + 1}</span>}</div>
    {(h.varios || extra) && <div class="foto-ac">{extra?.(d)}{h.varios && <button class="redondo chico" aria-label={`Quitar ${d.nombre}`} onClick={() => cambia(docs.filter((x) => x !== d))}><Icono n="x" t={18} /></button>}</div>}
    <b title={d.nombre}>{d.nombre}</b><small>{pie?.(d, i) ?? (i ? `${i.w} × ${i.h} · ${peso(d.peso)}` : peso(d.peso))}</small></article>; })}
    {h.varios && <BotonArchivo acepta={h.acepta} varios alElegir={(fs) => { const x = criba(fs, h.acepta, true); if (x.length) anade(x); }} clase="foto-mas"><Icono n="mas" t={28} /><span>Añadir más</span></BotonArchivo>}</div>;
}
/** Antes y después en la hoja final. */
export function ComparaFotos({ antes, despues }: { antes: Blob; despues: Blob }) { const [d, pon] = useState<Doc | null>(null); useEffect(() => { let vivo = true; abrir(antes, 'original').then((x) => vivo && pon(x)).catch(() => {}); return () => { vivo = false; }; }, [antes]); return d ? <div class="comparador"><h3>Compara antes y después</h3><div class="compara-foto"><Cortina doc={d} despues={despues} /></div></div> : null; }
/** Tira de película al pie para pasar de una foto a otra. */
export function Carrete({ h, docs, ver, pon, cambia, anade, pie }: Pick<Props, 'h' | 'docs' | 'cambia' | 'anade'> & { ver: Doc; pon: (id: string) => void; pie?: (d: Doc) => ComponentChildren }) {
  const caja = useRef<HTMLDivElement>(null); useEffect(() => { const c = caja.current, e = c?.querySelector<HTMLElement>('.si'); if (c && e) c.scrollTo({ left: e.offsetLeft - c.clientWidth / 2 + e.offsetWidth / 2, behavior: 'smooth' }); }, [ver.id]); if (!h.varios) return null;
  return <div class={`carrete ${docs.length < 2 ? 'sola' : ''}`} ref={caja}>{docs.length > 1 && docs.map((d) => <div key={d.id} class={`cuadro ${d === ver ? 'si' : ''}`}><button aria-label={`Ver ${d.nombre}`} aria-current={d === ver ? 'true' : undefined} onClick={() => pon(d.id)}><MiniFoto d={d} />{pie && <small>{pie(d)}</small>}</button><button class="cuadro-x" aria-label={`Quitar ${d.nombre}`} onClick={() => cambia(docs.filter((x) => x !== d))}><Icono n="x" t={14} /></button></div>)}<BotonArchivo acepta={h.acepta} varios alElegir={(fs) => { const x = criba(fs, h.acepta, true); if (x.length) anade(x); }} clase="cuadro-mas"><Icono n="mas" t={22} /><span>{docs.length > 1 ? 'Añadir' : 'Añadir más fotos'}</span></BotonArchivo></div>;
}
/** La foto que se mira de entre todas. */
export function useCual(docs: Doc[]) { const [id, pon] = useState(docs[0].id), k = Math.max(0, docs.findIndex((d) => d.id === id)); return [docs[k], pon] as const; }
export function useUrl(b: Blob | null | undefined) { const u = useMemo(() => (b ? URL.createObjectURL(b) : ''), [b]); useEffect(() => () => { if (u) setTimeout(() => URL.revokeObjectURL(u), 3000); }, [u]); return u; }
/** Antes y después sobre la misma foto. La cortina se arrastra; con la rueda o dos dedos se amplía. */
export function Cortina({ doc, despues, rotulos = ['Antes', 'Después'], espera, fuente }: { doc: Doc; despues: Blob | null; rotulos?: [ComponentChildren, ComponentChildren]; espera?: boolean; fuente?: Fuente }) {
  const [x, ponX] = useState(50), u = useUrl(despues), i = useInfo(doc), a = useUrl(i?.anima ? doc.datos : null), [lista, ponL] = useState('');
  const agarra = (e: PointerEvent) => { if (e.button) return; e.preventDefault(); e.stopPropagation(); const r = (e.currentTarget as Element).closest('.visor-capa')!.getBoundingClientRect(), m = (k: PointerEvent) => ponX(Math.min(100, Math.max(0, ((k.clientX - r.left) / r.width) * 100))), f = () => { removeEventListener('pointermove', m); removeEventListener('pointerup', f); removeEventListener('pointercancel', f); }; addEventListener('pointermove', m); addEventListener('pointerup', f); addEventListener('pointercancel', f); if (e.pointerType === 'mouse') m(e); };
  return <Visor doc={doc} fuente={fuente} clase={`cortina ${i?.alfa ? 'con-alfa' : ''}`} capa={() => <div class="cortina-c" style={{ '--x': x + '%' }} onPointerDown={(e) => { if (e.pointerType === 'mouse') agarra(e); }}>{a && <img src={a} alt="" />}{u && <div class="cortina-d"><img src={u} alt="Resultado" onLoad={() => ponL(u)} style={{ visibility: lista === u ? 'visible' : undefined }} /></div>}<span class="cortina-r a">{rotulos[0]}</span><span class="cortina-r b">{espera ? <Icono n="girad" t={16} clase="girando" /> : null}{rotulos[1]}</span>
    <button class="cortina-l" aria-label="Mover la cortina" {...({ role: 'slider', 'aria-valuenow': Math.round(x), 'aria-valuemin': 0, 'aria-valuemax': 100 } as any)} onPointerDown={agarra} onKeyDown={(e) => { const d = { ArrowLeft: -4, ArrowRight: 4 }[e.key]; if (d) { e.preventDefault(); ponX(Math.min(100, Math.max(0, x + d))); } }}><i><Icono n="izq" t={15} g={3} /><Icono n="der" t={15} g={3} /></i></button></div>} />;
}
