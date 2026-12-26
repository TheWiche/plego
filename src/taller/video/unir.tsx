// Unir vídeos: clips en fila, se arrastran para cambiar el orden y se ven seguidos antes de guardar.
import { useMemo } from 'preact/hooks';
import type { Props, Taller } from '../tipos';
import type { Doc } from '../../nucleo/documento';
import { acota } from '../../nucleo/util';
import { minutos, ondaLista } from '../../sonido/sonido';
import { cuandoSuena, dondeSuena, type Parte } from '../../sonido/tipos';
import { Mandos, useSuena, type Suena } from '../../ui/Tira';
import { Pantalla, relojDe } from '../../ui/Pantalla';
import { recoloca, useArrastre } from '../../ui/arrastre';
import { BotonArchivo } from '../../ui/Soltar';
import { Icono } from '../../ui/Icono';
import { Color, Desliza, Grupo, Interruptor, Tiras } from '../../ui/piezas';
import { infoV, rolloDe, tieneSonido } from '../../video/video';
import { duraV, kbpsComo, par, type Lienzo, type PlanV } from '../../video/tipos';
import { INI_V, MiniV, PanelV, aVideo, despierta, haz, nota, type OV } from './comun';
import { LOCAL } from '../../nucleo/idioma';
interface O extends OV { entre: 'corte' | 'funde'; seg: number; medida: 'uno' | 'h' | 'v' | 'c'; relleno: 'difumina' | 'color' | 'llena'; color: string; iguala: boolean; lufs: Record<string, number> }
const lienzoDe = (docs: Doc[], o: O): Lienzo => { const is = docs.map(infoV), S = acota(Math.max(...is.map((i) => Math.min(i.w, i.h))), 240, 1080), r = o.medida === 'h' ? 16 / 9 : o.medida === 'v' ? 9 / 16 : o.medida === 'c' ? 1 : is[0].w / is[0].h, uno = o.medida === 'uno' && Math.min(is[0].w, is[0].h) >= S * 0.7; return { w: par(uno ? is[0].w : r >= 1 ? S * r : S), h: par(uno ? is[0].h : r >= 1 ? S : S / r), ajuste: o.relleno === 'llena' ? 'llena' : 'cabe', fondo: o.relleno === 'difumina' ? 'difumina' : o.color }; };
const planDe = (docs: Doc[], o: O): PlanV => { const m = docs.map((d) => o.lufs[d.id]).filter((x) => x > -60), meta = Math.min(-14, m.length ? Math.max(...m) : -16), partes: Parte[] = docs.map((d, i) => { const l = o.lufs[d.id], dur = infoV(d).dur; return { d: d.id, a: 0, b: dur, ...(i && o.entre === 'funde' ? { cruce: Math.min(o.seg, dur / 2.2, infoV(docs[i - 1]).dur / 2.2) } : {}), ...(o.iguala && l > -60 ? { gana: acota(meta - l, -24, 24) } : {}) }; }); return { partes, lienzo: lienzoDe(docs, o), sonido: docs.some(tieneSonido) ? { partes, ...(o.iguala ? { gana: 0, limita: true } : {}) } : null }; };
const vivo = { o: null as O | null };
const mideTodos = (docs: Doc[], pon: (p: Partial<O>) => void) => { for (const d of docs) void ondaLista(d).then((x) => { vivo.o = { ...vivo.o!, lufs: { ...vivo.o!.lufs, [d.id]: x.lufs } }; pon({ lufs: vivo.o!.lufs }); }); };
function Clip({ d, i, n, s, quita, tecla, cruza }: { d: Doc; i: number; n: number; s: Suena; quita: () => void; tecla: (e: any) => void; cruza: boolean }) {
  const { dur } = infoV(d), r = rolloDe(d).value, plan = s.plan!, q = plan.partes.length > i ? dondeSuena(plan, s.t.value) : { i: -1, t: 0 }, yo = q.i === i, k = Math.max(1, Math.min(5, Math.round(1 + Math.log2(1 + dur / 3)))), a = Math.round(64 * acota(r.w / r.h, 0.5, 1.9));
  return <article data-id={d.id} class={`clip movible ${yo ? 'suena' : ''} ${cruza && i ? 'cruza' : ''}`} tabIndex={0} aria-label={`${d.nombre}, posición ${i + 1} de ${n}. Alt y flechas para mover`} onKeyDown={tecla}><button class="clip-peli" tabIndex={-1} aria-label={`Ver desde ${d.nombre}`} onClick={() => s.ve(cuandoSuena(plan, d.id, 0) + 0.02)}>{Array.from({ length: k }, (_, j) => <span key={j} style={{ width: `${a}px` }}><MiniV d={d} t={((j + 0.5) / k) * dur} /></span>)}{yo && <i style={{ left: `${(q.t / dur) * 100}%` }} />}</button><footer><span class="fila-n">{i + 1}</span><span class="crece"><b>{d.nombre}</b><small>{minutos(dur)}</small></span><button class="redondo chico" aria-label={`Quitar ${d.nombre}`} onClick={quita}><Icono n="x" t={17} /></button></footer></article>;
}
const Mesa = ({ h, docs, op, pon, cambia, anade }: Props<O>) => {
  const plan = useMemo(() => planDe(docs, op), [docs, op.entre, op.seg, op.medida, op.relleno, op.color, op.iguala, op.lufs]), s = useSuena(useMemo(() => relojDe(plan), [plan]), docs), { caja, tecla } = useArrastre<HTMLDivElement>({ ids: docs.map((d) => d.id), activo: true, mueve: (ids, a) => cambia(recoloca(docs, ids, a)) }); vivo.o = { ...op, lufs: { ...vivo.o?.lufs, ...op.lufs } }; useMemo(() => { const f = docs.filter((d) => !(d.id in vivo.o!.lufs)); if (f.length) mideTodos(f, pon); }, [docs]);
  return <div class="mesa-video"><Pantalla {...{ s, plan, docs }} /><div class="clips" ref={caja}>{docs.map((d, i) => <Clip key={d.id} {...{ d, i, s }} n={docs.length} cruza={op.entre === 'funde'} tecla={(e) => tecla(e, d.id)} quita={() => cambia(docs.filter((x) => x !== d))} />)}<BotonArchivo acepta={h.acepta} varios alElegir={anade} clase="lote-mas"><Icono n="mas" t={20} />Añadir vídeos</BotonArchivo></div><div class="mv-pie"><Mandos s={s} total={duraV(plan)} /></div></div>;
};
const Panel = ({ docs, op, pon }: Props<O>) => { const L = lienzoDe(docs, op), distintos = docs.some((d) => Math.abs(infoV(d).w / infoV(d).h - L.w / L.h) > 0.03); return <>
  <Grupo rotulo="Entre uno y otro"><Tiras rotulo="Entre uno y otro" valor={op.entre} pon={(entre) => pon({ entre })} ops={[['corte', 'Corte seco'], ['funde', 'Fundido']]} />{op.entre === 'funde' && <div style="margin-top:16px"><Desliza t="Se funden durante" v={op.seg} min={0.3} max={3} paso={0.1} pon={(seg) => pon({ seg })} dice={(v) => `${v.toLocaleString(LOCAL, { maximumFractionDigits: 1 })} s`} /></div>}</Grupo>
  <Grupo rotulo="Forma del vídeo" ayuda={`${L.w} × ${L.h} píxeles`}><Tiras rotulo="Forma del vídeo" valor={op.medida} pon={(medida) => pon({ medida })} ops={[['uno', 'Del primero'], ['h', '16:9'], ['v', '9:16'], ['c', '1:1']]} /></Grupo>
  {distintos && <Grupo rotulo="Los que no encajan"><Tiras rotulo="Los que no encajan" valor={op.relleno} pon={(relleno) => pon({ relleno })} ops={[['difumina', 'Difuminar'], ['color', 'Color'], ['llena', 'Recortar']]} />{op.relleno === 'color' && <div style="margin-top:14px"><Color valor={op.color} pon={(color) => pon({ color })} ops={['#000000', '#ffffff', '#0c2064', '#fd6d42', '#ffc53d']} /></div>}</Grupo>}
  {docs.some(tieneSonido) && <Grupo><Interruptor on={op.iguala} pon={(iguala) => pon({ iguala })} t="Mismo volumen" d="Que ninguno suene más flojo que otro." /></Grupo>}<PanelV {...{ op, pon }} /></>; };
export const unir: Taller<O> = {
  fija: true, minimo: 2, ini: () => { vivo.o = null; return { ...INI_V, entre: 'corte', seg: 0.8, medida: 'uno', relleno: 'difumina', color: '#000000', iguala: true, lufs: {} }; }, Mesa, Panel,
  falta: (docs) => docs.length < 2 && 'Añade al menos otro vídeo para unirlos.', etiqueta: (docs) => (docs.length > 1 ? `Unir ${docs.length} vídeos` : 'Unir'),
  async hace(docs, o, { avance, senal }) { let op = o; if (o.iguala && docs.some(tieneSonido)) { avance(null, 'Midiendo el volumen'); const lufs = { ...o.lufs }; for (const d of docs) if (!(d.id in lufs)) lufs[d.id] = (await ondaLista(d)).lufs; op = { ...o, lufs }; } const plan = planDe(docs, op), is = docs.map(infoV), { w, h } = plan.lienzo, fps = Math.min(60, Math.max(...is.map((i) => i.fps))), luz = await despierta(); try { const r = await haz({ ...plan, fps }, docs, { f: o.f, kbps: Math.round(Math.max(...is.map((i) => kbpsComo(i, w, h, fps))) * o.cal), akbps: 192 }, [], (x) => x !== null && avance(x, 'Pegando la película'), senal); return { archivos: [aVideo(docs[0], r.b, 'unido', o.f)], titulo: `${docs.length} vídeos en uno`, nota: nota(r, duraV(plan)) }; } finally { luz(); } },
};
